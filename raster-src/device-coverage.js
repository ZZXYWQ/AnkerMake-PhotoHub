/* Flat single-ink transport prototype. Apply coverage after native mask binarization. */
(()=>{'use strict';
const names=['C','M','Y','K','W','G'];
// A dispersed-dot threshold table. At half coverage every 2×2 cell has
// two diagonally opposite marks. Adjacent blank pixels cannot form streaks.
function dispersedThresholds() {
 let ranks = [0];
 for (let width = 1; width < 16; width *= 2) {
  const side = 2 * width;
  const next = new Uint8Array(side * side);
  for (let y = 0; y < side; y++) {
   for (let x = 0; x < side; x++) {
    const quadrant = (y >= width ? 2 : 0) + (x >= width ? 1 : 0);
    next[y * side + x] = 4 * ranks[(y % width) * width + (x % width)] + [0, 2, 3, 1][quadrant];
   }
  }
  ranks = next;
 }
 return ranks;
}
const thresholds = dispersedThresholds();
function covers(rate,x,y) {
 if(rate===0)return false;
 if(rate===255)return true;
 return (thresholds[(y&15)*16+(x&15)]+0.5)*255 < rate*256;
}
// A toroidal 64 × 64 void-and-cluster screen for the ordinary white plate.
// Each of the 256 ranks occurs 16 times. Sparse white is distributed without
// aligning its rows and columns with the colour screen in the device RIP.
const whiteRankBase64 =
  'SzAO2lHJHpTOAqYcdJbvTMv8MH8Sj+bSmHP2XZx8TL5a3mv6p1vpGXwGvyqDrM6bboNOzzHCQGi9pEjJ9FBy0LDzi2+zCEbqMn9f/kcGYq0e' +
  'WKC98ih5PQC9QRfVKP0IpzQSQ4zYbq5D1Gj2D045Jb4Z/JEU8JoYhQjfbDSGvxh6VaYh+oWnWbXeJa/Uw4U413YFPs9Ptf1W4IKuZ8eUbueD' +
  '1bgXMsgm5Yk1ldl68l/joztntHpO0PtXmSO2BO873BHNPWAu1HIUkU18M5wT5JK27GCLDp1qJJEw81APPLUjS5lX8H5Pml65G1i+Hq+TBXfF' +
  'J+YDpSlxOMPtTZFinyuQarrilw73QcLsCW3xUmomSRqmce0fy6jZCnef44Fd9M0EcqXBB/8TdemjQmXSM0rYWopHymPktIwYd6flFsP5RukA' +
  'gErIoypkoNezIM6o+X/A2zG5Sn44W7tD0Cq9E6F9OeMiP4zXqTvNAPt8Fof4tQ/zrCCVPQ3yYNEtQYJYCqR3Mq4bV3XkiRo3XI1AAcdePAmT' +
  'WtYE94nnH2yP7UFqJ8azZPJwUyCETY4s3MOpayaYN2/XgFTInkgIuG7XsYnHWtT9i966BEjvfsH2dJ4ukOl1+yOZr20VoU2wA1fXrPmOUg2g' +
  'L7LH9Wm6n1o7EFTQe+BOCPyvHXneif6aIzzdKRaaQmckOZTMq1MoEthJ4RisTMFm4kDGLNKA/8kviAtKGtuCyugLlTUX6Ap145buQacZwJ4t' +
  'beU4vidaE+pmTPZwvAvJqPNccQ/UkKddt4Rt0A6CNhGLVepkORubYrlz5pptKERed95ZftFJtSF/uAJk8YNb0kmXAWSrQsh9uI2qPYbuTnkW' +
  'tiz7P2fsNQf/JUSb37X1dqsGlMB15T/zJco4v/yMryJAv6UnjvVe1S+NyyQ9tg3udc72gtqiMwbSHOVeK9mdQOCBmLwXfc+VVcDvYipRkyDY' +
  'SPcUVK0MkFOoYRelB83umgP9ZDiiDURw/02Y6GuOJq09HVEPb/FfNnacArONEGjGVQLcT7EibqY5irIDz2fCNW+0gsws3XrTAIHhUmoyf09v' +
  'zBW8dOrHqRS8dhLZN8JdiMWb5SmSr/pT3cVyNP6kH+w5cJ/4RuUS2xly66FBDOegJeBCbaMZRPayPpjzuxnmsDyJ3VAphVg51SywT6H0GONo' +
  'NLZWzRa+iydF6FrQSH+yjssZL4u5WH7JTzOA/baJTWIDkfxbu5RvLNYfekjYjA9e8R2VtATenYth+YcDe0epC/x4A4JDnw1mqReGCrkvYxDv' +
  'W3rQBJ34I5TiE1h0G9Pzp8QVNeshy2CHtwqpZCjIo3lH0WX3cyHqDkHLZd8q0I9L16fsay/w2XvA7ptx99ZKqb9A8WowQ7NmwqgqyZo6cClL' +
  'ediFTaUO/lPnN5f2UTDYCagsQspTu32nI7ibWH+8JWQ4HdKzSZU2IlM8xx2SKoMJlyKv1XnmDjuI3kjoDruK77BmBbXiPJ0pw3PSAX+6Yf1+' +
  'wZEQoTHcUO84Dfc/Eu6ayYZZdgTFX7HbaQOsWOht38hfik0ZoVzRcQBhrX9U0Qs9n88wemjNXIkfRa7rFZA/G1jmevRoBZZwh81rstl0U64V' +
  '/yrjhfcRjfB/0zW6GFE06Q37w47xJ7T0kDD6F5xg5CBY95Yb5gaz+WKSNm/iorbYNyKtRdG0F+FLnSaQNQboQ5OqTRxvQKUrS51z/qKItnWl' +
  'Lm0/ClSeQxzBa9sow49xuRBPv4A+ns8Q31W/Jk8MbZxdxYoe/l4uxABb+syAvG3aYdCZt9Raww7jIkUG2CBE21q74ITI53nYUKg5fEv/NIPa' +
  'pCzzblEudKsY1InyxIH4B+cxeUmQrn7mqkFiH6EzC4M76y4G+4hlsZBbymf1ggGYG6oraRQ2mgeI8LAboQHoZUON1hm8hu09mnY1Yx5CsU5w' +
  'qN7ECe08bhTAi9xP+MSzFXlSlHIe2jrzf5w4qFLI63hF/Za9YPjKXBPgZ9VVsiTKCF2q5QPHZf8LreaY2i3MkRFgKp1mIcqZLvANaZIlXPar' +
  'yuI3pVHFEyzkDb0mjzdfxAdO34Ampj52L72BOpRz9bl7KkaWVx6zSM1UAWqHGu88t/RR04j7VXtJttA94JdDCmchvfEBdaC3VHrcZfgRs9qD' +
  'MakOSOyLxptODO3RElM3nPps3DCB144tfKf7v1yi126EErpDBLHZFqOBAnIZ2YahSYJdjtZGavwgmUfPdJ8dWvRwutNmA+Qc+atjLKSC3hrG' +
  'EKW+9WkV6sQiRzN7BU0hrDXnb6EyX+woWfTCVbUn584OsSjrFs2GPbEGiytC5Y/IIVaTM7RScTeKwkfnuGhIild6QQZPozphktyt7MOY/c1b' +
  'liTxxo9wzpM0pXz3YjV3/kGcZjaiDMXvWOHEaLACPKLhEf1+odrKIHgFkBcu0O6uJuySznaw9RtrEFYpiEAKetxIggtCG7lK1iBABZC/VR7I' +
  '4nu8811yJKd8Fv9QeO6GRnTCJD8JXpfuzlb9fZ4AONtnuSTiCUnRh57LdORio8AUsGbWq/17CGnro8rgFqmTYQZMHIxD2ZFLN7qZL9IZuyil' +
  'X92I9rpLL2mvPL5accGZEVaHM5devCz6PQesJPIyVfghlFAqnOGyiittS4HyOrWG1anlLbcBze1eDIerV2nV8gtOq28TpdcdmgzgIvJKftI/' +
  '/rVy7RR8T7fdVMdzip7JOep1y1w6E1f6ELcuZM4j+TJbDnn8aZ8hdcn0PuYSjTmZzRroO4XydMiDQ6mNCucinmgezTqj42cgfpsWReQAaoQL' +
  'vRfogNS/duaZ2wB4UZttx5OuTjaF3rNOJnCgxExxuDFnlcBdAzZT92PSMmuyW8ThCKtWhAHPkjbsYdUot0repkBvrSaVRao7WYir7b8M30Em' +
  '1BbqWQkzkNsHgy38AOp/3lEnz6DduSaZFrz7QpIxekuN+S3AQ/exCcCgd/+WHWH3jk3wZhuFCs0gSDSOHqR881+KtMqj+GeqwVzTqZNWIq4M' +
  '/3hIjA996k93nx3UErboItN0rF8cc1CFPBFdNLvSDzHGArrZ7mm8/nLUXudNtwSfL29GHn4/F/MjQGgX2sJCnWO1GvBsrj3HAtxkhfZZnWpB' +
  'FZngidgr9c6yjetzTJzid6FaM7ErTZAPsoEtyms54L4T15fhulSWe+S7hTdz7oMy4z/AWy3ijFkvrUfGNQSxw+pSDDrFo2UaTtoFKIO0ZCP7' +
  'RJIcfaLkPyTwmxH7j1V/9FMrYwLRMaQITvemWgXGH6WPB9agEbX4eecNco/efV4rgfu0WwTimn03pMr4FTrMhgvdX/UDxmLQUXVBqiPHCqR3' +
  'sPyOc+9gyY8pFNOUaNxRcfqCTm8jQpcdzKIgQPAR0qBvJI9DcSe46GxDW5i7UuhsxEe0NneMpAi91YRj60gfzjwawkkQsjzZd700+0a0FMgo' +
  'OsvqhdO5Ykz/u1Wpkzi+R9bvqcb8Vw+SvQvZdBuqMJmE01cY4S/5YBvlMrWUae2HXaYu1YIZaOZMrn0kh+5dmrYcq1kzB+WGKG7PH2n1B2Qd' +
  'fDEUh0DWHvCIMfWNRNcRJZ/tvkqzfDiSVgF21ie7Bt946ZNZ9KIJlWEO4DqnAnjzZQyV9nasOZsFgONJhKzhmsFP02ObsnplSq1fAL5x/T1k' +
  'CJRpH57ruc6o/jpYm0bJE08hwjBIxyfyy55s0U3bP4fkRcEhVt2+7zOwFckuVQ1s56YB9TYlxeAi0Z3pVKzG43st9MUFTW0XRokPsfVtMZ+1' +
  '/XGqh+t5P4tTK7kdlhDELKZq1JEVSWONVtlulP2vO40pf8FW66EIgD5pLQ9/HU+w0kN42own3Z9h4nsajOZehj4A3xZcrwa/GOSB+XKuUdh+' +
  'AD37eKXHGvigA0J90hjySd4bc0GPXb/6i7HhmPA0jQ2gXzOt+Xo2vCbLPtMMvh/PnGPANNpx/mKmO1ol62MV8aFgtzAK5z17KsPkI07Bc7Fg' +
  'lKvVEuUpUhbKR2K4zFz/JOPBElfLC/FRl2eqSe9vUOWARZcepEeRzAS10p05jrxMHdGI2myXslFoqpBinREx0Qj/MGiyeqPcNngDhBVzqEqI' +
  'bJtEqGWNsAL6KYOiMrgQKPXJVewwFHjzSoQYxnQv2XCWQVQjvw7V8DgK+deF7kF9UsGKR/EGbpP5pVLfPNe8AfEi6IQa4Dt1ulXhCH34ka1s' +
  'FYt2xOJemCxm20f7Dq3zBcXsgPpGiBx3tkUqVrmiyyafFs46ul0dwirtmR5+LlrMfTLVvk4k0YcXxGDTQFvXNuO7CUCsI8DqrwuRp1eBOmGj' +
  'E2cypWDLn+lsxgJkGHD0XeGAJZnm0ERrB8Bl9pWoP7deB234nmDqRJUqtB94A5hJYKDZUooQPnniJ2zoHL3jLbaP2QHlK1IQiafhl+oykAWt' +
  'TPt2UBKrjdSvQhLQcg38mK43jrcPNKr8aozspMX8ghzuLWv9zGCgVMU30JZMinVFyFaue5TCONQeP4FMtdU7bMYNtC2G9DUgWIPkUCncSx/r' +
  'ehhG227MBErbFldCK7DMdZYBqH4w8gWKsRFl/AncF+ofPv8XZPB2WvQmzA946IscnlzgvWF3pP0wkrLEfpBm0VLC6YSiJ3y/M3TPkmsKVDy6' +
  '1UYUs9JLce9EpijBnF+DnnPPS7SaBqu9bpxepiRU79M+lQBG3BFwyQRnGvQuuwKbLmYJVPOUWa32Dbfs1o/3Glnpjm4imN0sg9Z0UTav9Su+' +
  'CIwv3kWGNN8c/kTOszN8a/ofxJI9UKfxRKFZrELihfew1jbHEuAjhT5cIHwxqmqBNLz4O8MVXLsA7ZPOC0hs2lvpaxnF+RBSjrgEapMLwSWu' +
  'VX/nttiGLHbbCstyG10hRI+paEWkbMqa36ZKxRHkyZwcU2arePaWO2Ia53m4HKQ1lrh8WJ1qzXY12oT2St+bOdBlKQdhHea5lTWH/KTYvXAT' +
  '7iWK/glPKnAC9WOTK00E2IjkB81FIa3Ihi1c3YT5Ug/wKdY6sSfxoFglr2ITgu4MofhyncdXE0ntYRBQOYHOU953wTLTrOu+itQ+unv/pnMo' +
  'oDSMWd9x/kvAlzoDw27PRawAiesMS7wU4Teiy1Bwt0eLL+k7gqhtvymRt+kHnjC2AVeVY34TOVclnwzWWTfG8Uy76RmcMhSjDPGwTJMgo4Fk' +
  '41B3xZdjgMNy6R6WLeIY01O4GP/PBeOi23klZvmIRKLyGeVHl/qzgO9qILSRGV8PfWav0YRh3HQiZel42jH+GMidHz7XLPpGAYlA/sJcfa8C' +
  'knlfJ4k4VBVFyaxWFNhrwz6yIcxvCcdK34dG7G6qz/Y+CkztuDvIjDHMEkK4WY4utmjyiw6ulVvUs2UJpzz3aeHAP57wdbpn8ow437krgA2R' +
  'ad1TqjVjGqkuwgXdM4khmMN7KQKYUPqmVpnmawbsRN0IqFh13SPtL3sbkdsknA==';
let whiteRanks;
function coversWhite(rate,x,y) {
 if(rate<=0)return false;
 if(rate>=255)return true;
 if(!whiteRanks)whiteRanks=Uint8Array.from(atob(whiteRankBase64),c=>c.charCodeAt(0));
 return (whiteRanks[(y&63)*64+(x&63)]+0.5)*255 < rate*256;
}
function coverage(rates,width,height,channel,channels=4,maximum=100,originX=0,originY=0){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16*1024*1024||![4,6].includes(channels)||![100,255].includes(maximum)||rates.length!==width*height*channels)throw Error('单路覆盖尺寸无效');
 const index=names.indexOf(channel);if(index<0||index>=channels)throw Error('策略没有所选墨路');
 if(!Number.isInteger(originX)||!Number.isInteger(originY))throw Error('缺少全图覆盖坐标');
 const result=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=y*width+x,rate=rates[at*channels+index];if(rate>maximum)throw Error('墨路比例越界');
  if(rate===maximum){result[at]=1;continue;}if(!rate)continue;
  const rank = thresholds[((y + originY) & 15) * 16 + ((x + originX) & 15)];
  result[at] = (rank + 0.5) * maximum < rate * 256 ? 1 : 0;
 }
 return result;
}
function applyRGBA(data,mask){if(data.length!==mask.length*4)throw Error('覆盖图与像素尺寸不同');for(let i=0;i<mask.length;i++)if(!mask[i])data.fill(0,i*4,i*4+4);return data;}
// The off recipe still prints the original backing colour. Preserve its alpha
// and leave every craft other than this specific colour-plus-spot recipe alone.
function applySpotRecipe(data, coverageMask, withSpotId, backingId) {
 if (data.length !== coverageMask.length * 4 || withSpotId === backingId ||
     ![withSpotId, backingId].every(id => Number.isInteger(id) && id >= 1 && id <= 255)) {
  throw Error('专色工艺编号或遮罩尺寸无效');
 }
 for (let index = 0; index < coverageMask.length; index++) {
  const offset = index * 4;
  if (data[offset + 3] === 0 || coverageMask[index] || data[offset] !== withSpotId ||
      data[offset + 1] !== withSpotId || data[offset + 2] !== withSpotId) continue;
  data[offset] = data[offset + 1] = data[offset + 2] = backingId;
 }
 return data;
}
function effective(mask,channel,channels=4,maximum=100){const c=names.indexOf(channel);if(c<0||c>=channels)throw Error('无效有效策略墨路');const data=new Uint8Array(mask.length*channels);for(let i=0;i<mask.length;i++)if(mask[i])data[i*channels+c]=maximum;return data;}
function rasterPolicy(count,channel,channels=4,maximum=100){const c=names.indexOf(channel);if(c<0||c>=channels)throw Error('无效单路墨路');const data=new Uint8Array(count*channels);for(let i=0;i<count;i++)data[i*channels+c]=maximum;return data;}
async function png(src){const response=await fetch(src);if(!response.ok)throw Error('覆盖图片读取失败');return new Uint8Array(await response.arrayBuffer());}
function policy(bytes){if(bytes[0]!==137||bytes[1]!==80)throw Error('覆盖输入不是PNG');const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let found=null;for(let at=8;at<bytes.length;){if(at+12>bytes.length)throw Error('覆盖PNG损坏');const n=view.getUint32(at);if(at+n+12>bytes.length)throw Error('覆盖PNG长度错误');const name=String.fromCharCode(...bytes.subarray(at+4,at+8));if(name==='phCm'){if(found)throw Error('重复覆盖策略');const p=bytes.subarray(at+8,at+8+n),sig=String.fromCharCode(...p.subarray(0,4));found=sig==='PHL3'?window.EPCPlanarInk.unpack(p):sig==='PHL2'?window.EPCInkDensity.unpack(p):null;if(!found)throw Error('单路比例要求密度策略');found.channels=sig==='PHL3'?6:4;found.maximum=sig==='PHL3'?255:100;}at+=n+12;if(name==='IEND')break;}return found;}
async function pixels(bytes){const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);bitmap.close();return {canvas:c,ctx,image:ctx.getImageData(0,0,c.width,c.height)};}
function install({channel,originX=0,originY=0}={}){
 if(!names.includes(channel))throw Error('请选择单独的墨路');
 const ink=window.EPCLayerInk;if(typeof ink?.rotatePolicy!=='function')throw Error('原版打印策略接口未就绪');
 window.__PH_DEVICE_COVERAGE?.dispose();const original=ink.rotatePolicy;
 let pending=null,disposed=false;const stats={channel,pairs:0,images:0,maskImages:0,rateHistogram:{},offPixels:0};
 const wrapped=async(source,rotated)=>{
  const next=await original(source,rotated);if(disposed)return next;
  const bytes=await png(next),p=policy(bytes);
  if(p){
   if(pending)throw Error('前一覆盖图缺少工艺遮罩，未继续打印');
   const c=names.indexOf(channel),mask=coverage(p.rates,p.width,p.height,channel,p.channels,p.maximum,originX,originY),item=await pixels(bytes);
   try{if(item.canvas.width!==p.width||item.canvas.height!==p.height)throw Error('覆盖策略与实际PNG不一致');
    for(let i=0;i<mask.length;i++)if(item.image.data[i*4+3]){const rate=p.rates[i*p.channels+c];stats.rateHistogram[rate]=(stats.rateHistogram[rate]||0)+1;if(!mask[i])stats.offPixels++;}
    // Encode the ratio once in the final craft mask. Preserve source colour
    // bytes, and leave this plane at 100 in the optional local dot policy.
    const packed=(p.channels===6?window.EPCPlanarInk:window.EPCInkDensity).pack(rasterPolicy(mask.length,channel,p.channels,p.maximum),p.width,p.height);
    const output=await ink.attach(next,packed);
    pending={mask,width:p.width,height:p.height};stats.images++;return output;
   }finally{item.canvas.width=item.canvas.height=0;}
  }
  if(pending){const item=await pixels(bytes);try{
    if(item.canvas.width!==pending.width||item.canvas.height!==pending.height)throw Error('所选单路遮罩尺寸不匹配');
    for(let i=0;i<item.image.data.length;i+=4)if(item.image.data[i+3]&&(item.image.data[i]!==item.image.data[i+1]||item.image.data[i]!==item.image.data[i+2]))throw Error('所选单路工艺遮罩不是灰度ID图');
    applyRGBA(item.image.data,pending.mask);item.ctx.putImageData(item.image,0,0);pending=null;stats.maskImages++;stats.pairs++;return item.canvas.toDataURL('image/png');
   }finally{item.canvas.width=item.canvas.height=0;}}
  return next;
 };
 ink.rotatePolicy=wrapped;
 const api={stats,assertComplete(){if(pending)throw Error('覆盖图未匹配到工艺遮罩');},dispose(){if(pending)throw Error('正在等待工艺遮罩，暂不能移除覆盖处理');disposed=true;if(ink.rotatePolicy===wrapped)ink.rotatePolicy=original;if(window.__PH_DEVICE_COVERAGE===api)delete window.__PH_DEVICE_COVERAGE;}};
 window.__PH_DEVICE_COVERAGE=api;return api;
}
window.EPCDeviceCoverage={coverage,covers,coversWhite,applyRGBA,applySpotRecipe,effective,rasterPolicy,install};
})();
