/* PhotoHub local CMYK export helper, protocol 1.
 *
 * This program accepts a genuine, uncompressed CMYK TIFF and writes one local
 * six-plane PRN. It never creates a device, loads a device transport library,
 * uploads a job, or sends a print command. ColorEngineAPI.dll and ICC files are
 * supplied by the caller's installed host; neither is redistributed here.
 *
 * The two private recipe entry points below are pinned to verified local SDK
 * hashes and signatures. An unknown SDK must fail before a call. This table
 * applies only to this isolated conversion process, not the Studio controller.
 * Build for Windows x64; link bcrypt. No additional runtime installation.
 */
#define WIN32_LEAN_AND_MEAN
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0602
#endif
#include <windows.h>
#include <bcrypt.h>
#include <tlhelp32.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
#include <math.h>
#include <io.h>

#define PATH_CAP 32768
#define CONFIG_CAP 65536
#define DEFAULT_BUDGET (256ULL * 1024 * 1024)
#define MAX_BUDGET (1024ULL * 1024 * 1024)
#define MAX_SOURCE_BYTES (1024ULL * 1024 * 1024)
#define PROTOCOL 1
static const char protocolMarker[] = "PHLOCALINK:1";
typedef struct {
    const char *sha256;
    size_t ctor, load, format, colorType, skipCms;
} LocalRecipe;
static const LocalRecipe recipes[] = {
    {"fe02383d03fcecb18be2d57aadcb46ccc1f4a56347d91c947a598d442e2d4e5b",
        0x31a0a0, 0x31f950, 0x240, 0x244, 0x2a8},
    {"2f870cd1b18f8d2a9e7edffd215d46e087c2687e81b345aa54df23bba23091d3",
        0x31e450, 0x323d20, 0x258, 0x25c, 0x2c0}
};
static const uint8_t ctorSignature[16] = {
    0x48,0x89,0x5c,0x24,0x18,0x48,0x89,0x74,0x24,0x20,0x48,0x89,0x4c,0x24,0x08,0x57
};
static const uint8_t loadSignature[16] = {
    0x4c,0x8b,0xdc,0x49,0x89,0x5b,0x18,0x49,0x89,0x73,0x20,0x57,0x41,0x54,0x41,0x55
};

typedef struct {
    char source[PATH_CAP * 3];
    double dpi[2], size[2];
    uint64_t budget;
} Config;
typedef struct { const char *at, *end; } Json;
typedef struct {
    HANDLE file;
    uint8_t *seen;
    uint32_t header[12], expectedWidth, expectedHeight, rows;
    uint64_t bytes, budget;
    int started, failed, partialOwned;
} Sink;
typedef struct {
    HANDLE file, mapping;
    const uint8_t *data;
    uint64_t size;
    uint32_t width, height;
    int be;
} Tiff;

static HANDLE resultOut = INVALID_HANDLE_VALUE;
static WCHAR outputPath[PATH_CAP], partialPath[PATH_CAP];
static char outputUtf8[PATH_CAP * 3];
static const char *errorCode = "INTERNAL_ERROR", *errorMessage = "Local export failed.";
static Sink sink = { .file = INVALID_HANDLE_VALUE };
static SRWLOCK sinkLock = SRWLOCK_INIT;
static HMODULE sdk;
static void *headVtable, *rowVtable, *blockVtable;
static int nativeResult = -1, reported;

static int fail(const char *code, const char *message) {
    if (!sink.failed) { errorCode = code; errorMessage = message; }
    sink.failed = 1;
    return 0;
}
static int readable(const void *ptr, size_t size) {
    uintptr_t p = (uintptr_t)ptr, end = p + size;
    if (!p || end < p) return 0;
    while (p < end) {
        MEMORY_BASIC_INFORMATION m;
        if (!VirtualQuery((void *)p, &m, sizeof m) || m.State != MEM_COMMIT ||
            (m.Protect & (PAGE_GUARD | PAGE_NOACCESS))) return 0;
        uintptr_t next = (uintptr_t)m.BaseAddress + m.RegionSize;
        if (next <= p) return 0;
        p = next < end ? next : end;
    }
    return 1;
}
static int fullPath(const WCHAR *in, WCHAR *out) {
    if (!in || !*in) return 0;
    size_t len=wcslen(in);
    int drive=len>=3 && ((in[0]>=L'A' && in[0]<=L'Z') || (in[0]>=L'a' && in[0]<=L'z')) &&
        in[1]==L':' && (in[2]==L'\\' || in[2]==L'/');
    int unc=len>=5 && in[0]==L'\\' && in[1]==L'\\' && in[2]!=L'\\' && in[2]!=L'?' && in[2]!=L'.';
    if (!drive && !unc) return 0;
    DWORD n = GetFullPathNameW(in, PATH_CAP, out, NULL);
    return n && n < PATH_CAP && wcslen(out) < PATH_CAP - 80;
}
static int utf8ToWide(const char *in, WCHAR *out) {
    return MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, in, -1, out, PATH_CAP) > 0;
}
static int wideToUtf8(const WCHAR *in, char *out, int cap) {
    return WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, in, -1, out, cap, NULL, NULL) > 0;
}
static int joinPath(const WCHAR *dir, const WCHAR *leaf, WCHAR *out) {
    int n = swprintf(out, PATH_CAP, L"%ls\\%ls", dir, leaf);
    return n > 0 && n < PATH_CAP;
}
static int fileExists(const WCHAR *path) {
    DWORD a = GetFileAttributesW(path);
    return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY);
}
static int directoryExists(const WCHAR *path) {
    DWORD a = GetFileAttributesW(path);
    return a != INVALID_FILE_ATTRIBUTES && (a & FILE_ATTRIBUTE_DIRECTORY);
}
static void cleanupPartial(void) {
    if (sink.file != INVALID_HANDLE_VALUE) {
        CloseHandle(sink.file); sink.file = INVALID_HANDLE_VALUE;
    }
    if (sink.partialOwned && *partialPath) DeleteFileW(partialPath);
}
static char *jsonEscape(const char *s) {
    size_t n = strlen(s), i = 0;
    char *out = malloc(n * 6 + 1);
    if (!out) return NULL;
    for (size_t j = 0; j < n; j++) {
        unsigned char c = (unsigned char)s[j];
        if (c == '"' || c == '\\') { out[i++] = '\\'; out[i++] = (char)c; }
        else if (c < 32) { snprintf(out + i, 7, "\\u%04x", c); i += 6; }
        else out[i++] = (char)c;
    }
    out[i] = 0; return out;
}
static void report(int ok, int versionOnly) {
    if (reported) return;
    reported = 1;
    char *path = jsonEscape(outputUtf8), *message = jsonEscape(ok ?
        "Local CMYK export completed; no device command was issued." : errorMessage);
    char *buffer = malloc(PATH_CAP * 20);
    if (!path || !message || !buffer) {
        static const char oom[] = "{\"ok\":false,\"protocol\":1,\"code\":\"OUT_OF_MEMORY\",\"message\":\"Cannot serialize local result.\"}\n";
        DWORD done; WriteFile(resultOut, oom, sizeof oom - 1, &done, NULL); return;
    }
    if (versionOnly) snprintf(buffer, PATH_CAP * 20,
        "{\"ok\":true,\"protocol\":%d,\"marker\":\"%s\",\"mode\":\"local-cmyk-export\",\"deviceCommands\":false}\n",
        PROTOCOL, protocolMarker);
    else snprintf(buffer, PATH_CAP * 20,
        "{\"ok\":%s,\"protocol\":%d,\"marker\":\"%s\",\"code\":\"%s\",\"message\":\"%s\",\"output\":\"%s\","
        "\"width\":%u,\"height\":%u,\"dpiX\":%u,\"dpiY\":%u,\"planes\":%u,\"bits\":%u,\"stride\":%u,"
        "\"rows\":%u,\"bytes\":%llu,\"channelOrder\":\"KCMYW1W2\",\"sdkCode\":%d,\"deviceCommands\":false}\n",
        ok ? "true" : "false", PROTOCOL, protocolMarker, ok ? "OK" : errorCode, message, path,
        sink.header[5], sink.header[4], sink.header[1], sink.header[2], sink.header[7], sink.header[8],
        sink.header[3], sink.rows, (unsigned long long)(ok ? sink.bytes : 0), nativeResult);
    DWORD done; WriteFile(resultOut, buffer, (DWORD)strlen(buffer), &done, NULL);
    free(path); free(message); free(buffer);
}
static LONG WINAPI exceptionFilter(EXCEPTION_POINTERS *ex) {
    (void)ex;
    fail("SDK_EXCEPTION", "The pinned local SDK raised an exception; no completed output was retained.");
    cleanupPartial(); report(0, 0); ExitProcess(10);
    return EXCEPTION_EXECUTE_HANDLER;
}

/* The minimal configuration is deliberately not an arbitrary SDK recipe. */
static void ws(Json *j) { while (j->at < j->end && (*j->at==' ' || *j->at=='\t' || *j->at=='\r' || *j->at=='\n')) j->at++; }
static int take(Json *j, char c) { ws(j); if (j->at == j->end || *j->at != c) return 0; j->at++; return 1; }
static int hex4(Json *j, uint32_t *value) {
    *value = 0;
    for (int i = 0; i < 4; i++) {
        if (j->at == j->end) return 0;
        unsigned char c = *j->at++;
        int x = c >= '0' && c <= '9' ? c-'0' : c >= 'a' && c <= 'f' ? c-'a'+10 : c >= 'A' && c <= 'F' ? c-'A'+10 : -1;
        if (x < 0) return 0;
        *value = (*value << 4) | (unsigned)x;
    }
    return 1;
}
static int parseString(Json *j, char *out, size_t cap) {
    if (!take(j, '"')) return 0;
    size_t n = 0;
    while (j->at < j->end) {
        uint32_t c = (unsigned char)*j->at++;
        if (c == '"') {
            out[n] = 0;
            return MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, out, -1, NULL, 0) > 0;
        }
        if (c < 32) return 0;
        if (c == '\\') {
            if (j->at == j->end) return 0;
            c = (unsigned char)*j->at++;
            if (c == 'u') {
                if (!hex4(j, &c) || c == 0) return 0;
                if (c >= 0xd800 && c <= 0xdbff) {
                    if (j->end-j->at < 2 || *j->at++ != '\\' || *j->at++ != 'u') return 0;
                    uint32_t lo; if (!hex4(j, &lo) || lo < 0xdc00 || lo > 0xdfff) return 0;
                    c = 0x10000 + ((c-0xd800)<<10) + lo-0xdc00;
                } else if (c >= 0xdc00 && c <= 0xdfff) return 0;
                char enc[4]; size_t bytes;
                if (c < 0x80) { enc[0]=(char)c; bytes=1; }
                else if (c < 0x800) { enc[0]=(char)(0xc0|(c>>6)); enc[1]=(char)(0x80|(c&63)); bytes=2; }
                else if (c < 0x10000) { enc[0]=(char)(0xe0|(c>>12)); enc[1]=(char)(0x80|((c>>6)&63)); enc[2]=(char)(0x80|(c&63)); bytes=3; }
                else { enc[0]=(char)(0xf0|(c>>18)); enc[1]=(char)(0x80|((c>>12)&63)); enc[2]=(char)(0x80|((c>>6)&63)); enc[3]=(char)(0x80|(c&63)); bytes=4; }
                if (n+bytes >= cap) return 0;
                memcpy(out+n, enc, bytes); n += bytes; continue;
            }
            switch (c) {
                case '"': case '\\': case '/': break;
                case 'b': c='\b'; break; case 'f': c='\f'; break;
                case 'n': c='\n'; break; case 'r': c='\r'; break; case 't': c='\t'; break;
                default: return 0;
            }
        }
        if (n+1 >= cap) return 0;
        out[n++] = (char)c;
    }
    return 0;
}
static int number(Json *j, double *out) {
    ws(j); const char *start = j->at;
    if (j->at < j->end && *j->at == '-') j->at++;
    if (j->at == j->end || *j->at < '0' || *j->at > '9') return 0;
    if (*j->at == '0') j->at++;
    else while (j->at < j->end && *j->at >= '0' && *j->at <= '9') j->at++;
    if (j->at < j->end && *j->at == '.') {
        j->at++; const char *first = j->at;
        while (j->at < j->end && *j->at >= '0' && *j->at <= '9') j->at++;
        if (first == j->at) return 0;
    }
    if (j->at < j->end && (*j->at == 'e' || *j->at == 'E')) {
        j->at++; if (j->at < j->end && (*j->at == '+' || *j->at == '-')) j->at++;
        const char *first = j->at;
        while (j->at < j->end && *j->at >= '0' && *j->at <= '9') j->at++;
        if (first == j->at) return 0;
    }
    size_t len = j->at-start; if (!len || len >= 64) return 0;
    char value[64]; memcpy(value, start, len); value[len]=0;
    char *end; *out = strtod(value, &end);
    return !*end && isfinite(*out);
}
static int pair(Json *j, double out[2]) {
    return take(j,'[') && number(j,out) && take(j,',') && number(j,out+1) && take(j,']');
}
static int loadConfig(const WCHAR *name, Config *c) {
    HANDLE f = CreateFileW(name, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (f == INVALID_HANDLE_VALUE) return fail("CONFIG_OPEN", "Cannot open the local export configuration.");
    LARGE_INTEGER size; DWORD done;
    if (!GetFileSizeEx(f,&size) || size.QuadPart <= 0 || size.QuadPart > CONFIG_CAP) {
        CloseHandle(f); return fail("CONFIG_SIZE", "Configuration must be a UTF-8 JSON object smaller than 64 KiB.");
    }
    char *bytes = calloc((size_t)size.QuadPart+1,1);
    if (!bytes || !ReadFile(f,bytes,(DWORD)size.QuadPart,&done,NULL) || done != size.QuadPart) {
        CloseHandle(f); free(bytes); return fail("CONFIG_READ", "Cannot read the configuration completely.");
    }
    CloseHandle(f);
    Json j = {bytes,bytes+size.QuadPart}; unsigned keys=0; c->budget=DEFAULT_BUDGET;
    if (size.QuadPart >= 3 && !memcmp(bytes,"\xef\xbb\xbf",3)) j.at+=3;
    int valid = take(&j,'{');
    while (valid) {
        char key[64];
        if (!parseString(&j,key,sizeof key) || !take(&j,':')) { valid=0; break; }
        unsigned bit=0;
        if (!strcmp(key,"srcImgPath")) { bit=1; valid=parseString(&j,c->source,sizeof c->source); }
        else if (!strcmp(key,"printDpi")) { bit=2; valid=pair(&j,c->dpi); }
        else if (!strcmp(key,"printSize")) { bit=4; valid=pair(&j,c->size); }
        else if (!strcmp(key,"maxOutputBytes")) {
            double budget; bit=8; valid=number(&j,&budget) && budget>=48 && budget<=MAX_BUDGET && floor(budget)==budget;
            if (valid) c->budget=(uint64_t)budget;
        } else valid=0;
        if (!valid || !bit || (keys&bit)) { valid=0; break; }
        keys|=bit;
        if (take(&j,'}')) break;
        if (!take(&j,',')) { valid=0; break; }
    }
    ws(&j); valid=valid && j.at==j.end && (keys&7)==7;
    free(bytes);
    if (!valid) return fail("CONFIG_SCHEMA", "Expected only srcImgPath, printDpi, printSize and optional maxOutputBytes; duplicate keys are forbidden.");
    if (c->dpi[0]!=720 || c->dpi[1]!=1440) return fail("UNSUPPORTED_DPI", "This verified local export supports 720 x 1440 DPI only.");
    if (c->size[0]<=0 || c->size[1]<=0 || c->size[0]>10000 || c->size[1]>10000)
        return fail("CONFIG_DIMENSIONS", "Physical width and height must be positive and at most 10000 mm.");
    double w=floor(c->size[0]/25.4*c->dpi[0]+0.5), h=floor(c->size[1]/25.4*c->dpi[1]+0.5);
    if (w<1 || h<1 || w>1000000 || h>1000000) return fail("CONFIG_DIMENSIONS", "Raster dimensions exceed the local export bounds.");
    sink.expectedWidth=(uint32_t)w; sink.expectedHeight=(uint32_t)h; sink.budget=c->budget;
    uint64_t stride=(((uint64_t)sink.expectedWidth+31)/32)*8;
    if (48+stride*6*sink.expectedHeight > c->budget) return fail("OUTPUT_BUDGET", "Expected PRN exceeds maxOutputBytes.");
    return 1;
}

static uint16_t t16(const Tiff *t, uint64_t at) {
    return t->be ? ((uint16_t)t->data[at]<<8)|t->data[at+1] : t->data[at]|((uint16_t)t->data[at+1]<<8);
}
static uint32_t t32(const Tiff *t, uint64_t at) {
    return t->be ? ((uint32_t)t16(t,at)<<16)|t16(t,at+2) : t16(t,at)|((uint32_t)t16(t,at+2)<<16);
}
static int range(const Tiff *t, uint64_t at, uint64_t bytes) { return at<=t->size && bytes<=t->size-at; }
static int tagValue(const Tiff *t, uint64_t ent, uint32_t index, uint32_t *out) {
    uint16_t type=t16(t,ent+2); uint32_t n=t32(t,ent+4);
    unsigned bytes=type==3 ? 2 : type==4 ? 4 : 0;
    if (!bytes || index>=n) return 0;
    uint64_t pos=(uint64_t)n*bytes<=4 ? ent+8 : t32(t,ent+8);
    if (!range(t,pos,(uint64_t)n*bytes)) return 0;
    *out=bytes==2 ? t16(t,pos+(uint64_t)index*2) : t32(t,pos+(uint64_t)index*4); return 1;
}
static void closeTiff(Tiff *t) {
    if (t->data) UnmapViewOfFile(t->data);
    if (t->mapping) CloseHandle(t->mapping);
    if (t->file!=INVALID_HANDLE_VALUE) CloseHandle(t->file);
    t->data=NULL; t->mapping=NULL; t->file=INVALID_HANDLE_VALUE;
}
static int openTiff(const WCHAR *path, Tiff *t) {
    memset(t,0,sizeof *t); t->file=INVALID_HANDLE_VALUE;
    t->file=CreateFileW(path,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    LARGE_INTEGER size;
    if (t->file==INVALID_HANDLE_VALUE || !GetFileSizeEx(t->file,&size) || size.QuadPart<8 || (uint64_t)size.QuadPart>MAX_SOURCE_BYTES)
        return fail("TIFF_OPEN", "Cannot open a bounded CMYK TIFF source.");
    t->size=(uint64_t)size.QuadPart;
    t->mapping=CreateFileMappingW(t->file,NULL,PAGE_READONLY,0,0,NULL);
    t->data=t->mapping ? MapViewOfFile(t->mapping,FILE_MAP_READ,0,0,0) : NULL;
    if (!t->data) return fail("TIFF_READ", "Cannot map the CMYK TIFF source.");
    if (!memcmp(t->data,"II",2)) t->be=0;
    else if (!memcmp(t->data,"MM",2)) t->be=1;
    else return fail("TIFF_FORMAT", "Input is not a classic TIFF file.");
    if (t16(t,2)!=42) return fail("TIFF_FORMAT", "Only classic TIFF is supported.");
    uint64_t ifd=t32(t,4);
    if (!range(t,ifd,2)) return fail("TIFF_LAYOUT", "TIFF directory is outside the source file.");
    uint16_t entries=t16(t,ifd);
    if (!entries || entries>4096 || !range(t,ifd+2,(uint64_t)entries*12+4) || t32(t,ifd+2+(uint64_t)entries*12))
        return fail("TIFF_LAYOUT", "Expected one bounded TIFF image directory.");
    uint64_t width=0,height=0,bits=0,compression=0,photo=0,offsets=0,samples=0,rows=0,counts=0,planar=0,inkset=0;
    for (unsigned i=0;i<entries;i++) {
        uint64_t e=ifd+2+i*12; uint16_t tag=t16(t,e); uint64_t *slot=NULL;
        switch(tag) {
            case 256:slot=&width;break;case 257:slot=&height;break;case 258:slot=&bits;break;
            case 259:slot=&compression;break;case 262:slot=&photo;break;case 273:slot=&offsets;break;
            case 277:slot=&samples;break;case 278:slot=&rows;break;case 279:slot=&counts;break;
            case 284:slot=&planar;break;case 332:slot=&inkset;break;
            case 338: return fail("TIFF_FORMAT", "Extra TIFF sample channels are not accepted.");
        }
        if (slot) {
            if (*slot) return fail("TIFF_LAYOUT", "Duplicate TIFF layout tags are forbidden.");
            if (slot!=&bits && slot!=&offsets && slot!=&counts && t32(t,e+4)!=1)
                return fail("TIFF_LAYOUT", "Scalar TIFF layout tags must contain exactly one value.");
            *slot=e;
        }
    }
    uint32_t compressionValue=1,planarValue=1,inksetValue=1,photoValue=0,sampleValue=0,rps=0,v=0;
    if (!width || !height || !bits || !photo || !samples || !rows || !offsets || !counts ||
        !tagValue(t,width,0,&t->width) || !tagValue(t,height,0,&t->height) ||
        !tagValue(t,photo,0,&photoValue) || !tagValue(t,samples,0,&sampleValue) || !tagValue(t,rows,0,&rps) ||
        (compression && !tagValue(t,compression,0,&compressionValue)) ||
        (planar && !tagValue(t,planar,0,&planarValue)) || (inkset && !tagValue(t,inkset,0,&inksetValue)))
        return fail("TIFF_LAYOUT", "TIFF is missing required CMYK raster tags.");
    if (!t->width || !t->height || t->width>1000000 || t->height>1000000 ||
        compressionValue!=1 || photoValue!=5 || sampleValue!=4 || planarValue!=1 || inksetValue!=1 || !rps ||
        t32(t,bits+4)!=4 || (uint64_t)t->width*t->height*4>MAX_SOURCE_BYTES)
        return fail("TIFF_FORMAT", "Expected uncompressed, contiguous, 8-bit CMYK TIFF with four samples.");
    for (unsigned i=0;i<4;i++) if (!tagValue(t,bits,i,&v) || v!=8)
        return fail("TIFF_FORMAT", "All four TIFF samples must be 8-bit CMYK.");
    uint64_t strips=((uint64_t)t->height+rps-1)/rps;
    if (!strips || strips>1000000 || t32(t,offsets+4)!=strips || t32(t,counts+4)!=strips)
        return fail("TIFF_LAYOUT", "TIFF strip coverage does not match its height.");
    uint64_t priorEnd=0;
    for (uint32_t i=0;i<strips;i++) {
        uint32_t at,bytes; uint64_t row=(uint64_t)i*rps, n=t->height-row; if(n>rps)n=rps;
        if (!tagValue(t,offsets,i,&at) || !tagValue(t,counts,i,&bytes) ||
            bytes!=(uint64_t)t->width*4*n || !range(t,at,bytes) || at<8 || (i && at<priorEnd))
            return fail("TIFF_LAYOUT", "TIFF strip bytes are incomplete, overlapping, or out of range.");
        priorEnd=(uint64_t)at+bytes;
    }
    return 1;
}

static const LocalRecipe *verifyHash(HANDLE file) {
    BCRYPT_ALG_HANDLE alg=NULL; BCRYPT_HASH_HANDLE hash=NULL; uint8_t digest[32],buffer[65536];
    const LocalRecipe *match=NULL; DWORD done; LARGE_INTEGER zero; zero.QuadPart=0;
    if (BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)<0 ||
        BCryptCreateHash(alg,&hash,NULL,0,NULL,0,0)<0 || !SetFilePointerEx(file,zero,NULL,FILE_BEGIN)) goto end;
    for (;;) {
        if (!ReadFile(file,buffer,sizeof buffer,&done,NULL)) goto end;
        if (!done) break;
        if (BCryptHashData(hash,buffer,done,0)<0) goto end;
    }
    if (BCryptFinishHash(hash,digest,sizeof digest,0)<0) goto end;
    char actual[65]; for(unsigned i=0;i<32;i++)snprintf(actual+i*2,3,"%02x",digest[i]);
    for(size_t i=0;i<sizeof recipes/sizeof recipes[0];i++)
        if(!strcmp(actual,recipes[i].sha256)) {match=recipes+i;break;}
end:
    if(hash)BCryptDestroyHash(hash); if(alg)BCryptCloseAlgorithmProvider(alg,0);
    return match;
}
static void *symbol(const char *name) {
    void *p=(void *)GetProcAddress(sdk,name);
    if(!p)fail("SDK_EXPORT", "The pinned local SDK is missing a required export.");
    return p;
}
static int noDeviceModules(void) {
    HANDLE snap=CreateToolhelp32Snapshot(TH32CS_SNAPMODULE,GetCurrentProcessId());
    if(snap==INVALID_HANDLE_VALUE)return fail("MODULE_AUDIT", "Cannot inspect local helper modules.");
    MODULEENTRY32W m; memset(&m,0,sizeof m);m.dwSize=sizeof m;
    int ok=1;
    for(BOOL next=Module32FirstW(snap,&m);next;next=Module32NextW(snap,&m)) {
        WCHAR name[MAX_MODULE_NAME32+1];wcsncpy(name,m.szModule,MAX_MODULE_NAME32);name[MAX_MODULE_NAME32]=0;CharLowerBuffW(name,(DWORD)wcslen(name));
        if(wcsstr(name,L"ankernet") || wcsstr(name,L"ankerplugin")) {ok=0;break;}
    }
    CloseHandle(snap);
    return ok ? 1 : fail("DEVICE_MODULE", "A device transport module was unexpectedly loaded; local export was refused.");
}
static int makeString(void *s,const char *text) {
    memset(s,0,32);*(size_t *)((uint8_t *)s+24)=15;
    void *(*assign)(void *,const char *,size_t)=symbol("?assign@?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@QEAAAEAV12@QEBD_K@Z");
    if(!assign)return 0; assign(s,text,strlen(text));return 1;
}
static void *cloneFunctor(void *self,void *dest) {memcpy(dest,self,16);return dest;}
static void cleanFunctor(void *self,int heap) {(void)self;(void)heap;}
static void unusedFunctor(void) {}
static int writeAt(uint64_t at,const void *data,DWORD size) {
    LARGE_INTEGER pos;pos.QuadPart=(LONGLONG)at;DWORD done;
    return SetFilePointerEx(sink.file,pos,NULL,FILE_BEGIN) && WriteFile(sink.file,data,size,&done,NULL) && done==size;
}
static int validatePadding(const uint8_t *data,uint32_t nrows) {
    uint32_t width=sink.header[5],stride=sink.header[3],used=(width+3)/4;
    unsigned lowBits=(4-(width%4))*2;
    for(uint32_t row=0;row<nrows;row++)for(unsigned plane=0;plane<6;plane++) {
        const uint8_t *p=data+((uint64_t)row*6+plane)*stride;
        if(width%4 && (p[used-1]&((1u<<lowBits)-1)))return 0;
        for(uint32_t b=used;b<stride;b++)if(p[b])return 0;
    }
    return 1;
}
static int receiveItem(void *self,void *shared) {
    (void)self; int ret=1;
    AcquireSRWLockExclusive(&sinkLock);
    if(sink.failed)goto done;
    if(!readable(shared,sizeof(void *))) {fail("SDK_ITEM", "SDK callback did not supply a readable shared item.");goto done;}
    uint8_t *item=*(uint8_t **)shared;
    if(!readable(item,0x80)) {fail("SDK_ITEM", "SDK callback item is unreadable.");goto done;}
    void *vt=*(void **)item;
    if(vt==headVtable) {
        if(sink.started) {fail("PRN_MULTIPLE_HEADS", "Only a single local PRN frame is accepted.");goto done;}
        memcpy(sink.header,item+0x50,48);
        uint32_t *h=sink.header;
        uint64_t stride=(((uint64_t)sink.expectedWidth+31)/32)*8;
        if(h[0]!=0x5555 || h[1]!=720 || h[2]!=1440 || h[3]!=stride || h[4]!=sink.expectedHeight ||
            h[5]!=sink.expectedWidth || h[7]!=6 || h[8]!=2) {
            fail("PRN_HEADER", "SDK output dimensions, DPI, stride, or six-plane 2-bit layout did not match the request.");goto done;
        }
        sink.bytes=48+(uint64_t)h[3]*h[4]*6;
        if(sink.bytes>sink.budget) {fail("OUTPUT_BUDGET", "SDK output exceeds maxOutputBytes.");goto done;}
        sink.seen=calloc(h[4],1);
        if(!sink.seen) {fail("OUT_OF_MEMORY", "Cannot allocate output row coverage.");goto done;}
        sink.file=CreateFileW(partialPath,GENERIC_READ|GENERIC_WRITE,0,NULL,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,NULL);
        if(sink.file==INVALID_HANDLE_VALUE) {
            fail("OUTPUT_OPEN", "Cannot create the unique local partial output.");goto done;
        }
        sink.partialOwned=1;
        if(!writeAt(0,h,48)) {fail("OUTPUT_WRITE", "Cannot write the local PRN header completely.");goto done;}
        sink.started=1;
    } else if(vt==rowVtable || vt==blockVtable) {
        uint32_t row=*(uint32_t *)(item+0x4c),n=vt==rowVtable ? 1 : *(uint32_t *)(item+0x64);
        uint32_t available=*(uint32_t *)(item+0x60);uint8_t *data=*(uint8_t **)(item+0x58);
        uint64_t bytes=(uint64_t)sink.header[3]*6*n;
        if(!sink.started || !n || row>=sink.header[4] || n>sink.header[4]-row || bytes>available || bytes>MAXDWORD ||
            !data || !readable(data,(size_t)bytes)) {
            fail("PRN_BLOCK", "SDK returned a null, incomplete, oversized, or out-of-range raster block.");goto done;
        }
        for(uint32_t i=0;i<n;i++)if(sink.seen[row+i]) {fail("PRN_DUPLICATE_ROWS", "SDK returned duplicate raster rows.");goto done;}
        if(!validatePadding(data,n)) {fail("PRN_PADDING", "Nonzero ink appeared in output row padding.");goto done;}
        if(!writeAt(48+(uint64_t)row*sink.header[3]*6,data,(DWORD)bytes)) {fail("OUTPUT_WRITE", "Cannot write the local PRN completely.");goto done;}
        memset(sink.seen+row,1,n);sink.rows+=n;
    } else {
        fail("SDK_ITEM_TYPE", "SDK returned an unsupported local raster item type.");goto done;
    }
    ret=0;
done:
    ReleaseSRWLockExclusive(&sinkLock); return ret;
}

static char *buildRecipe(const Config *c,const WCHAR *iccDir,const WCHAR *src) {
    WCHAR wide[PATH_CAP]; char srcUtf8[PATH_CAP*3],dstUtf8[PATH_CAP*3],profile[PATH_CAP*3],srgb[PATH_CAP*3];
    if(!wideToUtf8(src,srcUtf8,sizeof srcUtf8) || !wideToUtf8(partialPath,dstUtf8,sizeof dstUtf8) ||
        !joinPath(iccDir,L"720x1440_SML_generic.icm",wide) || !fileExists(wide) || !wideToUtf8(wide,profile,sizeof profile) ||
        !joinPath(iccDir,L"srgb.icc",wide) || !fileExists(wide) || !wideToUtf8(wide,srgb,sizeof srgb)) {
        fail("ICC_FILES", "The installed ICC directory is missing required local profiles.");return NULL;
    }
    char *s=jsonEscape(srcUtf8),*d=jsonEscape(dstUtf8),*p=jsonEscape(profile),*r=jsonEscape(srgb);
    char *recipe=malloc(PATH_CAP*60);
    if(!s || !d || !p || !r || !recipe) {free(s);free(d);free(p);free(r);free(recipe);fail("OUT_OF_MEMORY", "Cannot construct the fixed local CMYK recipe.");return NULL;}
    snprintf(recipe,PATH_CAP*60,
        "{\"alphaReplaceGloss\":false,\"alphaReplaceWhite\":false,\"canvas_width\":%.17g,\"canvas_height\":%.17g,"
        "\"colorType\":\"CMYK\",\"ht_level\":4,\"ht_level_values\":[0,1,2,3],\"imgQuality\":300,"
        "\"outFIleChannelOrd\":\"KCMYW1W2\",\"outPath\":\"%s\",\"printCMSProfile\":\"%s\","
        "\"printDpi\":[720,1440],\"printMode\":1,\"printQuality\":2,\"printSize\":[%.17g,%.17g],"
        "\"spotImgPathW1\":\"\",\"spotImgPathW2\":\"\",\"srcCMSProfile\":\"%s\","
        "\"srcImgFormat\":\"TIFF\",\"srcImgPath\":\"%s\",\"subPrintType\":-1,\"skipCMS\":true}",
        c->size[0],c->size[1],d,p,c->size[0],c->size[1],r,s);
    free(s);free(d);free(p);free(r);return recipe;
}
static int runLocal(const WCHAR *host,const WCHAR *iccDir,const char *recipe) {
    WCHAR dllPath[PATH_CAP];
    if(!joinPath(host,L"ColorEngineAPI.dll",dllPath))return fail("SDK_PATH", "Installed SDK path is too long.");
    HANDLE pinned=CreateFileW(dllPath,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    if(pinned==INVALID_HANDLE_VALUE)return fail("SDK_OPEN", "Cannot open the caller's installed ColorEngineAPI.dll.");
    const LocalRecipe *profile=verifyHash(pinned);
    if(!profile) {CloseHandle(pinned);return fail("SDK_UNSUPPORTED", "ColorEngineAPI.dll does not match the verified local CMYK export SDK.");}
    if(!SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_DEFAULT_DIRS) || !SetCurrentDirectoryW(host)) {
        CloseHandle(pinned);return fail("SDK_DIRECTORY", "Cannot initialize safe installed SDK dependency lookup.");
    }
    DLL_DIRECTORY_COOKIE cookie=AddDllDirectory(host);
    if(!cookie) {CloseHandle(pinned);return fail("SDK_DIRECTORY", "Cannot select the installed SDK dependency directory.");}
    sdk=LoadLibraryExW(dllPath,NULL,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_DEFAULT_DIRS);
    RemoveDllDirectory(cookie);
    if(!sdk) {CloseHandle(pinned);return fail("SDK_LOAD", "Cannot load the verified installed SDK and its dependencies.");}
    const uint8_t *base=(const uint8_t *)sdk;
    if(!readable(base+profile->ctor,sizeof ctorSignature) || !readable(base+profile->load,sizeof loadSignature) ||
        memcmp(base+profile->ctor,ctorSignature,sizeof ctorSignature) || memcmp(base+profile->load,loadSignature,sizeof loadSignature)) {
        CloseHandle(pinned);return fail("SDK_SIGNATURE", "Loaded SDK private entry points do not match the verified signatures.");
    }
    if(!noDeviceModules()) {CloseHandle(pinned);return 0;}
    int (*updateIcc)(void *,void *)=symbol("?updateIccRule@ColorEngine@AnkerMake@@SAHAEBV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@V34@@Z");
    void *(*engineCtor)(void *)=symbol("??0ColorEngine@AnkerMake@@QEAA@XZ");
    void (*engineInit)(void *)=symbol("?init@ColorEngine@AnkerMake@@AEAAXXZ");
    void *(*create)(void *,int)=symbol("?create@RipService@AnkerMake@@SA?AV?$shared_ptr@VRipService@AnkerMake@@@std@@W4RipType@2@@Z");
    int (*process)(void *,void *,int,void *)=symbol("?process@AnkerRipService@AnkerMake@@UEAAHVripParams@RipData@@HV?$function@$$A6AHAEBV?$shared_ptr@UPrintItem@AnkerMake@@@std@@@Z@std@@@Z");
    headVtable=symbol("??_7PrintHeadItem@AnkerMake@@6B@");rowVtable=symbol("??_7PrintRowItem@AnkerMake@@6B@");blockVtable=symbol("??_7PrintBlockItem@AnkerMake@@6B@");
    if(sink.failed) {CloseHandle(pinned);return 0;}
    char iccUtf8[PATH_CAP*3];
    if(!wideToUtf8(iccDir,iccUtf8,sizeof iccUtf8-2)) {CloseHandle(pinned);return fail("ICC_PATH", "Cannot encode the installed ICC directory.");}
    size_t len=strlen(iccUtf8);if(iccUtf8[len-1]!='/' && iccUtf8[len-1]!='\\'){iccUtf8[len++]='/';iccUtf8[len]=0;}
    uint8_t rule[32],fallback[32];
    if(!makeString(rule,iccUtf8) || !makeString(fallback,"")) {CloseHandle(pinned);return 0;}
    int rc=updateIcc(rule,fallback);
    if(rc) {nativeResult=rc;CloseHandle(pinned);return fail("ICC_LOAD", "The installed SDK could not load its local ICC configuration.");}
    uint8_t engine[0x300]={0},rip[0x650]={0},text[32],service[16]={0};
    engineCtor(engine);engineInit(engine);
    void (*ripCtor)(void *)=(void *)(base+profile->ctor);
    void (*load)(void *,void *)=(void *)(base+profile->load);
    ripCtor(rip);
    if(!makeString(text,recipe)) {CloseHandle(pinned);return 0;}
    load(rip,text);
    if(*(uint32_t *)(rip+profile->colorType)!=4 || *(uint32_t *)(rip+profile->format)!=1 || rip[profile->skipCms]!=1) {
        CloseHandle(pinned);return fail("SDK_RECIPE", "SDK did not retain TIFF, CMYK, and skipCMS in the fixed local recipe.");
    }
    if(!noDeviceModules()) {CloseHandle(pinned);return 0;}
    create(service,0);
    if(!*(void **)service) {CloseHandle(pinned);return fail("SDK_SERVICE", "Cannot create the verified local raster service.");}
    uint8_t object[16]={0},callback[64]={0};
    void *vt[6]={cloneFunctor,cloneFunctor,receiveItem,unusedFunctor,cleanFunctor,unusedFunctor};
    *(void **)object=vt;*(void **)(callback+56)=object;
    nativeResult=process(*(void **)service,rip,0,callback);
    CloseHandle(pinned);
    if(sink.failed)return 0;
    if(nativeResult)return fail("SDK_PROCESS", "The installed SDK could not complete the local CMYK raster.");
    if(!noDeviceModules())return 0;
    if(!sink.started || sink.rows!=sink.header[4])return fail("PRN_MISSING_ROWS", "The local PRN has missing raster rows.");
    for(uint32_t y=0;y<sink.header[4];y++)if(!sink.seen[y])return fail("PRN_MISSING_ROWS", "The local PRN has incomplete row coverage.");
    LARGE_INTEGER size;
    if(!GetFileSizeEx(sink.file,&size) || size.QuadPart<0 || (uint64_t)size.QuadPart!=sink.bytes || !FlushFileBuffers(sink.file))
        return fail("PRN_INCOMPLETE", "The completed local output has an unexpected length or could not be flushed.");
    if(!CloseHandle(sink.file)) {sink.file=INVALID_HANDLE_VALUE;return fail("OUTPUT_CLOSE", "Cannot close the completed local output.");}
    sink.file=INVALID_HANDLE_VALUE;
    if(!MoveFileExW(partialPath,outputPath,MOVEFILE_WRITE_THROUGH))
        return fail("OUTPUT_COMMIT", "Cannot commit the completed PRN; an existing output is never replaced.");
    sink.partialOwned=0;partialPath[0]=0; return 1;
}

int wmain(int argc,WCHAR **argv) {
    HANDLE process=GetCurrentProcess();
    if(!DuplicateHandle(process,GetStdHandle(STD_OUTPUT_HANDLE),process,&resultOut,0,FALSE,DUPLICATE_SAME_ACCESS))return 12;
    /* Capture the result pipe first. Native diagnostics must not contaminate its JSON. */
    SetStdHandle(STD_OUTPUT_HANDLE,GetStdHandle(STD_ERROR_HANDLE));
    _dup2(_fileno(stderr),_fileno(stdout));setvbuf(stdout,NULL,_IONBF,0);setvbuf(stderr,NULL,_IONBF,0);
    SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX|SEM_NOOPENFILEERRORBOX);
    SetUnhandledExceptionFilter(exceptionFilter);
    if(argc==2 && !wcscmp(argv[1],L"--version")) {report(1,1);CloseHandle(resultOut);return 0;}
    const WCHAR *hostArg=NULL,*iccArg=NULL,*configArg=NULL,*outArg=NULL;
    for(int i=1;i<argc;i+=2) {
        const WCHAR **slot=NULL;
        if(!wcscmp(argv[i],L"--host-dir"))slot=&hostArg;
        else if(!wcscmp(argv[i],L"--icc-dir"))slot=&iccArg;
        else if(!wcscmp(argv[i],L"--config"))slot=&configArg;
        else if(!wcscmp(argv[i],L"--output"))slot=&outArg;
        if(!slot || *slot || i+1>=argc) {fail("ARGUMENTS", "Use --host-dir --icc-dir --config --output exactly once each.");break;}
        *slot=argv[i+1];
    }
    WCHAR host[PATH_CAP],icc[PATH_CAP],configPath[PATH_CAP],source[PATH_CAP],sourceFull[PATH_CAP];
    Config config;memset(&config,0,sizeof config);Tiff tiff;memset(&tiff,0,sizeof tiff);tiff.file=INVALID_HANDLE_VALUE;
    char *recipe=NULL;int ok=0;
    if(sink.failed)goto end;
    if(!hostArg || !iccArg || !configArg || !outArg || !fullPath(hostArg,host) || !fullPath(iccArg,icc) ||
        !fullPath(configArg,configPath) || !fullPath(outArg,outputPath) || !wideToUtf8(outputPath,outputUtf8,sizeof outputUtf8)) {
        fail("ARGUMENTS", "All four arguments must be valid absolute Windows paths.");goto end;
    }
    if(!directoryExists(host) || !directoryExists(icc)) {fail("DIRECTORY", "The installed host and ICC directories must exist.");goto end;}
    if(GetFileAttributesW(outputPath)!=INVALID_FILE_ATTRIBUTES) {fail("OUTPUT_EXISTS", "The local output path already exists; it will not be replaced.");goto end;}
    if(!loadConfig(configPath,&config) || !utf8ToWide(config.source,source) || !fullPath(source,sourceFull)) {
        if(!sink.failed)fail("SOURCE_PATH", "srcImgPath must be an absolute UTF-8 Windows path.");goto end;
    }
    if(!openTiff(sourceFull,&tiff))goto end;
    uint8_t random[8];
    if(BCryptGenRandom(NULL,random,sizeof random,BCRYPT_USE_SYSTEM_PREFERRED_RNG)<0) {fail("RANDOM", "Cannot create a unique local partial output name.");goto end;}
    uint64_t nonce;memcpy(&nonce,random,sizeof nonce);
    swprintf(partialPath,PATH_CAP,L"%ls.partial.%lu.%016llx",outputPath,GetCurrentProcessId(),(unsigned long long)nonce);
    recipe=buildRecipe(&config,icc,sourceFull);if(!recipe)goto end;
    ok=runLocal(host,icc,recipe);
end:
    if(!ok)cleanupPartial();
    closeTiff(&tiff);free(recipe);free(sink.seen);
    report(ok,0);CloseHandle(resultOut);
    return ok ? 0 : 2;
}
