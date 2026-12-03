/* Local-only original ColorEngine task harness. No device library or device callback.
   memory-files uses the original file parser with the SDK memory row/block sink. */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAIL %d win=%lu\n",__LINE__,GetLastError());ExitProcess(2);}}while(0)
static LONG*hookState;static HMODULE dll;static int result=-999,files;static char outRoot[32768];
static uint32_t currentHeader[12];static SRWLOCK outputGate=SRWLOCK_INIT;
static void*sym(const char*n){void*p=GetProcAddress(dll,n);if(!p){fprintf(stderr,"missing %s\n",n);ExitProcess(3);}return p;}
static const char*str(void*s){return *(size_t*)((char*)s+24)>15?*(char**)s:(char*)s;}
static void makeString(void*s,const char*p){memset(s,0,32);*(size_t*)((char*)s+24)=15;void*(*fn)(void*,const char*,size_t)=sym("?assign@?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@QEAAAEAV12@QEBD_K@Z");fn(s,p,strlen(p));}
static uint8_t*readFile(const char*name,size_t*size){FILE*f=fopen(name,"rb");CHECK(f);CHECK(!fseek(f,0,SEEK_END));*size=ftell(f);rewind(f);uint8_t*p=malloc(*size+1);CHECK(p&&fread(p,1,*size,f)==*size);p[*size]=0;fclose(f);return p;}
static void*clone(void*self,void*dest){memcpy(dest,self,16);return dest;}
static void clean(void*self,int heap){}
static void unused(void){}
static void finished(void*self,int*code){result=*code;printf("Native task result=0x%X\n",result);fflush(stdout);}
static int skipRows(void*self,uint8_t*head){printf("Native skip-row query: width=%u height=%u; no rows skipped\n",*(uint32_t*)(head+0x64),*(uint32_t*)(head+0x60));return 0;}
static uint8_t fileDone(void*self,uint8_t*item){const char*p=str(item+0x48);char target[32768];snprintf(target,sizeof target,"%s/final-%03d.prn",outRoot,files++);printf("Native file callback: %s -> %s\n",p,target);fflush(stdout);CHECK(CopyFileA(p,target,FALSE));return 1;}
/* Head callback returns cache slots, not a boolean. Block callback returns the
   next requested PRN index, not a success/error code. Keep every plane/frame.
   This fixture admits one Print2D head per run; a second group fails explicitly
   rather than silently reusing the first group's dimensions or PRN indices. */
typedef struct { FILE *file; uint8_t *seen; uint32_t rows; } LocalFrame;
static LocalFrame *frames;
static uint32_t frameCount;
static uint64_t blockCalls, nullBlocks;
static int memoryHead(void *self, uint8_t *item) {
 AcquireSRWLockExclusive(&outputGate);
 CHECK(!frames);
 memcpy(currentHeader,item+0x50,48);
 frameCount=*(uint32_t*)(item+0x48);
 CHECK(frameCount && frameCount<=4096 && currentHeader[0]==0x5555 &&
       currentHeader[3] && currentHeader[4] && currentHeader[7]==6 && currentHeader[8]==2);
 frames=calloc(frameCount,sizeof *frames); CHECK(frames);
 uint64_t total=48ULL+(uint64_t)currentHeader[3]*6*currentHeader[4];
 for(uint32_t i=0;i<frameCount;i++) {
  char name[32768]; snprintf(name,sizeof name,"%s/final-%03u.prn",outRoot,i);
  frames[i].file=fopen(name,"w+b");
  CHECK(frames[i].file && fwrite(currentHeader,1,48,frames[i].file)==48);
  CHECK(!_fseeki64(frames[i].file,total-1,SEEK_SET));
  CHECK(fputc(0,frames[i].file)!=EOF);
  frames[i].seen=calloc(currentHeader[4],1); CHECK(frames[i].seen); files++;
 }
 printf("MEMORY BEGIN prns=%u dims=%ux%u rowPlane=%u\n",
        frameCount,currentHeader[5],currentHeader[4],currentHeader[3]);
 ReleaseSRWLockExclusive(&outputGate);
 return (int)frameCount;
}
static int memoryBlock(void *self, uint8_t *item) {
 AcquireSRWLockExclusive(&outputGate);
 uint32_t idx=*(uint32_t*)(item+0x48),y=*(uint32_t*)(item+0x4c);
 uint32_t rows=*(uint32_t*)(item+0x64),len=*(uint32_t*)(item+0x60);
 uint8_t *data=*(uint8_t**)(item+0x58);
 CHECK(frames && idx<frameCount && rows && y<currentHeader[4] && rows<=currentHeader[4]-y);
 size_t size=(size_t)currentHeader[3]*6*rows;
 CHECK(!data || size<=len);
 LocalFrame *frame=frames+idx;
 for(uint32_t r=0;r<rows;r++) { CHECK(!frame->seen[y+r]); frame->seen[y+r]=1; }
 frame->rows+=rows;
 if(data) {
  CHECK(!_fseeki64(frame->file,48ULL+(uint64_t)y*currentHeader[3]*6,SEEK_SET));
  CHECK(fwrite(data,1,size,frame->file)==size);
 } else nullBlocks++; /* SDK blank block: preallocated output remains zero. */
 blockCalls++;
 int next=frame->rows==currentHeader[4] && idx+1<frameCount ? (int)idx+1 : (int)idx;
 ReleaseSRWLockExclusive(&outputGate);
 return next;
}
static void finishMemoryFrames(void) {
 if(!frames)return;
 for(uint32_t i=0;i<frameCount;i++) {
  CHECK(frames[i].rows==currentHeader[4]); /* Missing rows must not count as zero-output success. */
  CHECK(!fclose(frames[i].file)); free(frames[i].seen);
 }
 free(frames); frames=0;
 printf("MEMORY COMPLETE blocks=%llu frames=%u rowsPerFrame=%u nullBlocks=%llu\n",
        blockCalls,frameCount,currentHeader[4],nullBlocks);
}
int main(int argc,char**argv){CHECK(argc>=4);setvbuf(stdout,0,_IONBF,0);WCHAR host[32768],path[32768];MultiByteToWideChar(CP_UTF8,0,argv[1],-1,host,32768);CHECK(SetDllDirectoryW(host));swprintf(path,32768,L"%ls\\ColorEngineAPI.dll",host);dll=LoadLibraryW(path);CHECK(dll);printf("REA updateIccRule=0x%llx getIccDir=0x%llx\n",0x7ffefc390000ULL+(uintptr_t)sym("?updateIccRule@ColorEngine@AnkerMake@@SAHAEBV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@V34@@Z")-(uintptr_t)dll,0x7ffefc390000ULL+(uintptr_t)sym("?getIccDir@ColorEngine@AnkerMake@@SA?AV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@XZ")-(uintptr_t)dll);printf("REA splitHandlers=0x%llx\n",0x7ffefc390000ULL+(uintptr_t)sym("?split_to_sub_handlers@Print2DModeHandler@AnkerMake@@UEAA?AV?$vector@V?$shared_ptr@VPrintModeHandler@AnkerMake@@@std@@V?$allocator@V?$shared_ptr@VPrintModeHandler@AnkerMake@@@std@@@2@@std@@_N@Z")-(uintptr_t)dll);if(argc>6&&!strcmp(argv[5],"symbol")){IMAGE_NT_HEADERS64*nt=(void*)((uint8_t*)dll+((IMAGE_DOS_HEADER*)dll)->e_lfanew);IMAGE_EXPORT_DIRECTORY*ex=(void*)((uint8_t*)dll+nt->OptionalHeader.DataDirectory[0].VirtualAddress);DWORD*names=(void*)((uint8_t*)dll+ex->AddressOfNames);for(DWORD i=0;i<ex->NumberOfNames;i++){const char*n=(void*)((uint8_t*)dll+names[i]);if(!strncmp(n,argv[6],strlen(argv[6])))printf("%s -> 0x%llx\n",n,0x7ffefc390000ULL+(uintptr_t)sym(n)-(uintptr_t)dll);}return 0;}strcpy(outRoot,argv[2]);CHECK(SetCurrentDirectoryA(argv[3]));
 {uint8_t ruleDir[32],fallback[32];char localICC[32768];snprintf(localICC,sizeof localICC,"%s/icc-runtime/",outRoot);makeString(ruleDir,localICC);makeString(fallback,"");int(*update)(void*,void*)=sym("?updateIccRule@ColorEngine@AnkerMake@@SAHAEBV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@V34@@Z");printf("Native ICC load result=0x%X\n",update(ruleDir,fallback));}
 {uint8_t iccPath[32]={0};void*(*getDir)(void*)=sym("?getIccDir@ColorEngine@AnkerMake@@SA?AV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@XZ");getDir(iccPath);printf("Native ICC dir=%s\n",str(iccPath));}
 /* The historical private constructor offsets were not a verified ABI.
    Do not execute them: the old parse probe faults on the pinned SDK. */
 if(argc>5&&!strcmp(argv[5],"parse")){fprintf(stderr,"Unverified private parser ABI; use file or memory-files local output validation instead.\n");return 8;}
 uint8_t engine[0x300]={0},param[0x4b8]={0},mode[0x98]={0},done[16],file[16];void *doneV[6]={clone,clone,finished,unused,clean,unused},*fileV[6]={clone,clone,fileDone,unused,clean,unused};*(void**)done=doneV;*(void**)file=fileV;
 void*(*ctor)(void*)=sym("??0ColorEngine@AnkerMake@@QEAA@XZ");ctor(engine);void(*init)(void*)=sym("?init@ColorEngine@AnkerMake@@AEAAXXZ");init(engine);*(void**)(engine+0x50)=done;
 uint8_t skipFunction[64]={0},skipObject[16]={0};void*skipV[6]={clone,clone,skipRows,unused,clean,unused};*(void**)skipObject=skipV;*(void**)(skipFunction+56)=skipObject;void(*setSkip)(void*,void*)=sym("?setSkipBlankRowsCallback@ColorEngine@AnkerMake@@QEAAXV?$function@$$A6AHUPrintHeadItem@AnkerMake@@@Z@std@@@Z");setSkip(engine,skipFunction);
 *(void**)mode=sym("??_7FileStreamMode@AnkerMake@@6B@");*(void**)(mode+0x40)=file;*(void**)(param+0x58)=mode;
 uint8_t mh[16]={0},mb[16]={0};void *mhv[6]={clone,clone,memoryHead,unused,clean,unused},*mbv[6]={clone,clone,memoryBlock,unused,clean,unused};if(argc>5&&(!strcmp(argv[5],"memory")||!strcmp(argv[5],"memory-files"))){*(void**)mh=mhv;*(void**)mb=mbv;memset(mode,0,sizeof mode);*(void**)mode=sym("??_7MemoryStreamMode@AnkerMake@@6B@");*(uint32_t*)(mode+8)=1;*(void**)(mode+0x48)=mh;*(void**)(mode+0x88)=mb;}
 *(uint32_t*)(param+8)=0;makeString(param+0x10,argv[2]);makeString(param+0x30,"");makeString(param+0x68,"");
 if(argc>5&&!strcmp(argv[5],"memory")){char name[32768];size_t n;snprintf(name,sizeof name,"%s/memory-complex.json",outRoot);uint8_t*json=readFile(name,&n);makeString(param+0x68,(char*)json);free(json);
  void*(*nm)(size_t)=(void*)GetProcAddress(GetModuleHandleW(L"ucrtbase.dll"),"malloc");CHECK(nm);uint8_t*pairs=nm(64),*images=nm(160),*outer=nm(24);memset(pairs,0,64);memset(images,0,160);memset(outer,0,24);makeString(pairs,"PSD0");snprintf(name,sizeof name,"%s/package/config.json",outRoot);json=readFile(name,&n);makeString(pairs+32,(char*)json);free(json);*(void**)(param+0x88)=pairs;*(void**)(param+0x90)=*(void**)(param+0x98)=pairs+64;
  for(int i=0;i<2;i++){const char*base=i?"PicCusMaskInk0":"PicCusInk0";makeString(images+i*80,base);snprintf(name,sizeof name,"%s/package/%s.png",outRoot,base);uint8_t*data=readFile(name,&n);*(void**)(images+i*80+32)=data;*(size_t*)(images+i*80+40)=n;makeString(images+i*80+48,"png");}
  *(void**)outer=images;*(void**)(outer+8)=*(void**)(outer+16)=images+160;*(void**)(param+0xa0)=outer;*(void**)(param+0xa8)=*(void**)(param+0xb0)=outer+24;
 }
 if(argc>4&&strcmp(argv[4],"none")){WCHAR hook[32768];MultiByteToWideChar(CP_UTF8,0,argv[4],-1,hook,32768);CHECK(LoadLibraryW(hook));WCHAR map[100];swprintf(map,100,L"Local\\PhotoHubInk-%lu",GetCurrentProcessId());LONG*s=0;for(int n=0;n<300;n++){HANDLE m=OpenFileMappingW(FILE_MAP_ALL_ACCESS,0,map);if(m){s=MapViewOfFile(m,FILE_MAP_ALL_ACCESS,0,0,184);if(s[3])break;if(s[4]){printf("hook init fault=%ld\n",s[4]);return 5;}}Sleep(20);}CHECK(s&&s[3]);s[10]=17;LONG seq=InterlockedIncrement(s+8);for(int n=0;n<100&&s[9]!=seq;n++)Sleep(20);CHECK(s[9]==seq&&!s[11]);hookState=s;}
 /* Reproduce an already-prepared job after a bridge reconnect: the policy is
    in the PNG, but no process-wide arm acknowledgement survived. */
 if(hookState&&argc>5&&!strcmp(argv[5],"unarmed")){hookState[10]=16;LONG seq=InterlockedIncrement(hookState+8);for(int n=0;n<100&&hookState[9]!=seq;n++)Sleep(20);CHECK(hookState[9]==seq&&!hookState[11]&&!hookState[42]);}
 printf("Executing local-only native task in %s; sink=local PRN only\n",argv[2]);void(*execute)(void*,void*)=sym("?excuteTask@ColorEngine@AnkerMake@@AEAAXUTaskParam@2@@Z");execute(engine,param);finishMemoryFrames();if(hookState){printf("HOOK fault=%ld busy=%ld policyRequired=%ld policyActive=%ld rows=%lld files=%lld bytes=%lld pixels=%lld\n",hookState[4],hookState[7],hookState[42],hookState[43],*(long long*)(hookState+12),*(long long*)(hookState+14),*(long long*)(hookState+16),*(long long*)(hookState+44));char auditName[32768];snprintf(auditName,sizeof auditName,"%s/hook-audit.bin",outRoot);FILE*a=fopen(auditName,"wb");CHECK(a);fwrite(hookState,1,184,a);fclose(a);}printf("COMPLETE result=0x%X files=%d physicalPrintDispatched=false\n",result,files);return result||!files?4:0;
}
