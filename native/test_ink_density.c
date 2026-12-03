#include <stdio.h>
#include "ink_filter.h"
#include "layer_policy.h"
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAIL density line %d\n",__LINE__);return 1;}}while(0)
int main(void){
 /* Deliberately rectangular, anisotropic output; test row/block equivalence. */
 const uint8_t packed[]={'P','H','L','2',0,0,0,4,0,0,0,2,0,0,0,2,0,0,0,8,0,25,50,100};
 PHPolicy p={0};CHECK(ph_policy_decode(&p,packed,sizeof packed));CHECK(!p.bits&&p.density&&p.width==4&&p.height==2);
 uint32_t h[12]={0x5555,600,300,2,2,8,0,6,2};uint8_t data[24],rows[24];memset(data,255,24);memcpy(rows,data,24);
 CHECK(ph_filter_policy(data,24,2,0,h,&p,0));CHECK(ph_filter_policy(rows,12,1,0,h,&p,0));CHECK(ph_filter_policy(rows+12,12,1,1,h,&p,0));CHECK(!memcmp(rows,data,24));
 for(int y=0;y<2;y++){for(int b=0;b<2;b++){CHECK(data[(y*6+1)*2+b]==0);CHECK(data[(y*6+0)*2+b]==255);CHECK(data[(y*6+4)*2+b]==255);CHECK(data[(y*6+5)*2+b]==255);}}
 /* Statistical dot density, every input level and every percentage. Output
    never exceeds an original dot; zero and 100 are exact, not approximate. */
 for(unsigned percent=0;percent<=100;percent++)for(unsigned level=0;level<=3;level++){
  uint64_t total=0;for(unsigned y=0;y<173;y++)for(unsigned x=0;x<257;x++){unsigned dot=ph_scale_dot(level,percent,x,y,1);CHECK(dot<=level);if(!percent)CHECK(!dot);if(percent==100)CHECK(dot==level);total+=dot;}
  double expected=257.0*173*level*percent/100,delta=total-expected;if(delta<0)delta=-delta;CHECK(delta<257.0*173*.012);
 }
 uint8_t bad[sizeof packed];memcpy(bad,packed,sizeof bad);bad[sizeof bad-1]=101;CHECK(!ph_policy_decode(&p,bad,sizeof bad));CHECK(p.density[0]==0);ph_policy_free(&p);
 puts("PASS native ink density: percentages 0..100, C/M/Y/K mapping, zero and 100 exact, W planes unchanged, anisotropic non-square axes, row/block identity, malformed rejected");return 0;
}
