/* Exact native string allocator plus production policy binding/filter code.
   This process has no device library, hardware callback, or print command. */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include "ink_filter.h"
#include "layer_policy.h"
#include "policy_png.h"
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAIL spot binding line %d\n",__LINE__);return 2;}}while(0)
int main(int argc,char**argv){
 CHECK(argc==6);WCHAR host[32768],hook[32768],library[32768],png[3][32768];MultiByteToWideChar(CP_UTF8,0,argv[1],-1,host,32768);CHECK(SetDllDirectoryW(host));swprintf(library,32768,L"%ls\\ColorEngineAPI.dll",host);HMODULE native=LoadLibraryW(library);CHECK(native);MultiByteToWideChar(CP_UTF8,0,argv[2],-1,hook,32768);HMODULE module=LoadLibraryW(hook);CHECK(module);
 void*(*assign)(void*,const char*,size_t)=(void*)GetProcAddress(native,"?assign@?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@QEAAAEAV12@QEBD_K@Z");CHECK(assign);
 int(*bind)(void*)=(void*)GetProcAddress(module,"PhotoHubTestBindPolicyParam");void(*end)(void)=(void*)GetProcAddress(module,"PhotoHubTestEndPolicy");int(*filter)(uint8_t*,size_t,uint32_t,const uint32_t*,PHInkAudit*)=(void*)GetProcAddress(module,"PhotoHubTestFilterActive");CHECK(bind&&end&&filter);
 WCHAR name[80];swprintf(name,80,L"Local\\PhotoHubInk-%lu",GetCurrentProcessId());LONG*state=0;for(int i=0;i<300;i++){HANDLE map=OpenFileMappingW(FILE_MAP_ALL_ACCESS,0,name);if(map){state=MapViewOfFile(map,FILE_MAP_ALL_ACCESS,0,0,184);if(state&&state[3])break;if(state&&state[4])return 3;}Sleep(20);}CHECK(state&&state[3]);
 PHPolicy policy[3]={{0}};for(int i=0;i<3;i++){MultiByteToWideChar(CP_UTF8,0,argv[i+3],-1,png[i],32768);CHECK(ph_load_policy_png(png[i],policy+i)==1);}
 uint32_t h[12]={0x5555,720,1440,288,576,1152,0,6,2,8};size_t length=(size_t)h[3]*h[4]*6;uint8_t*data=malloc(length),*expected=malloc(length);CHECK(data&&expected);
 for(int test=0;test<3;test++){
  uint8_t param[0x900]={0};const unsigned offsets[]={0x60,0x20,0x40};for(int i=0;i<3;i++){uint8_t*s=param+offsets[i];*(size_t*)(s+24)=15;if(test==2||(test==0&&i==1)||(test==1&&i==2))assign(s,argv[i+3],strlen(argv[i+3]));}
  CHECK(bind(param));memset(data,255,length);memcpy(expected,data,length);
  if(test<2)CHECK(ph_filter_policy(expected,length,h[4],0,h,policy+(test==0?1:2),0));
  else{CHECK(ph_filter_policy_channels(expected,length,h[4],0,h,policy,0,15));CHECK(ph_filter_policy_channels(expected,length,h[4],0,h,policy+1,0,16));CHECK(ph_filter_policy_channels(expected,length,h[4],0,h,policy+2,0,32));}
  PHInkAudit audit={0};CHECK(filter(data,length,h[4],h,&audit));CHECK(audit.bytes==length);CHECK(!memcmp(data,expected,length));end();
 }
 for(int i=0;i<3;i++)ph_policy_free(policy+i);free(data);free(expected);
 puts("PASS exact native white-only and varnish-only source binding without color carrier, independent three-source policies, final dots byte-exact and audit bytes counted once");return 0;
}
