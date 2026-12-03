#include <stdio.h>
#include "ink_filter.h"
#include "layer_policy.h"
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAIL planar line %d\n",__LINE__);return 1;}}while(0)
int main(void){
 const uint8_t field[]={'P','H','L','3',0,0,0,5,0,0,0,2,0,0,0,2,0,0,0,10,0,255,255,255,51,214};
 PHPolicy p={0};CHECK(ph_policy_decode(&p,field,sizeof field));CHECK(p.densityChannels==6);
 uint32_t h[12]={0x5555,300,300,2,2,5,0,6,2};uint8_t block[24],rows[24];memset(block,255,24);memcpy(rows,block,24);
 CHECK(ph_filter_policy(block,24,2,0,h,&p,0));CHECK(ph_filter_policy(rows,12,1,0,h,&p,0));CHECK(ph_filter_policy(rows+12,12,1,1,h,&p,0));CHECK(!memcmp(block,rows,24));
 for(unsigned y=0;y<2;y++)for(unsigned x=0;x<5;x++)for(unsigned c=0;c<6;c++){
  unsigned got=(block[(y*6+c)*2+x/4]>>((3-x%4)*2))&3;
  unsigned expected=c==1?0:c==4?ph_scale_dot_unit(3,51,255,x,y,c):c==5?ph_scale_dot_unit(3,214,255,x,y,c):3;CHECK(got==expected);
 }
 /* White and varnish padding belongs to the original stream. */
 CHECK((block[4*2+1]&0x3f)==0x3f);CHECK((block[5*2+1]&0x3f)==0x3f);
 for(unsigned amount=0;amount<=255;amount++){
  uint64_t sum=0;for(unsigned y=0;y<127;y++)for(unsigned x=0;x<257;x++){unsigned d=ph_scale_dot_unit(3,amount,255,x,y,4);CHECK(d<=3);sum+=d;}
  double expected=257.0*127*3*amount/255,delta=sum-expected;if(delta<0)delta=-delta;CHECK(delta<257.0*127*.012);
 }
 ph_policy_free(&p);CHECK(!ph_policy_decode(&p,field,sizeof field-1));
 puts("PASS six planar channels: native KCMY/W/varnish mapping, 8-bit density, exact zero/full, spatial rounding, row/block identity, unchanged spot padding");return 0;
}
