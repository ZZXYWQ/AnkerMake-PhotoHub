const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const context={window:{},Uint8Array};vm.createContext(context);vm.runInContext(fs.readFileSync('raster-src/device-coverage.js','utf8'),context);const api=context.window.EPCDeviceCoverage;
const w=1000,h=400,rates=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++)rates.set([50,0,100,20],i*4);
const c=api.coverage(rates,w,h,'C'),m=api.coverage(rates,w,h,'M'),y=api.coverage(rates,w,h,'Y');
const sum=a=>a.reduce((n,v)=>n+v,0);assert.equal(sum(m),0);assert.equal(sum(y),w*h);assert.ok(Math.abs(sum(c)/(w*h)-.5)<.003);
// The previous random mask could meet the total while leaving visible white
// clusters. Check both axes and the coverage of each small neighbourhood.
for(let row=0;row<24;row++) for(let col=0;col<24;col++){
 const pos=row*w+col;
 assert.equal(c[pos]+c[pos+1],1);
 assert.equal(c[pos]+c[pos+w],1);
}
const ramp=new Uint8Array(16*16*4);
let previous=new Uint8Array(16*16);
for(let rate=0;rate<=100;rate++){
 ramp.fill(rate);
 const cells=api.coverage(ramp,16,16,'C',4,100,13,17);
 assert.ok(Math.abs(sum(cells)-rate*256/100)<=0.5);
 assert.ok(cells.every((on,i)=>on>=previous[i]));
 previous=cells;
}
for(const ox of [0,231,669]){const width=ox===0?231:ox===231?438:331;const tile=new Uint8Array(width*h*4);for(let row=0;row<h;row++)tile.set(rates.subarray((row*w+ox)*4,(row*w+ox+width)*4),row*width*4);const p=api.coverage(tile,width,h,'C',4,100,ox,0);for(let row=0;row<h;row++)assert.deepEqual(p.subarray(row*width,(row+1)*width),c.subarray(row*w+ox,row*w+ox+width));}
const rgba=Uint8Array.from([10,20,30,255,40,50,60,255]);api.applyRGBA(rgba,Uint8Array.from([1,0]));assert.deepEqual(Array.from(rgba),[10,20,30,255,0,0,0,0]);
const e=api.effective(Uint8Array.from([1,0]),'C');assert.deepEqual(Array.from(e),[100,0,0,0,0,0,0,0]);
assert.deepEqual(Array.from(api.rasterPolicy(2,'C')),[100,0,0,0,100,0,0,0]);
const white=new Uint8Array(300*300*6);for(let i=0;i<300*300;i++)white[i*6+4]=128;const wc=api.coverage(white,300,300,'W',6,255);assert.ok(Math.abs(sum(wc)/wc.length-128/255)<.005);
assert.throws(()=>api.coverage(rates,w,h,'W'));assert.throws(()=>api.applyRGBA(new Uint8Array(3),new Uint8Array(1)));
const nativeIds=Uint8Array.from([2,2,2,255,2,2,2,255,1,1,1,255,9,9,9,255,2,2,2,0]);
api.applySpotRecipe(nativeIds,Uint8Array.from([0,1,0,0,0]),2,1);
assert.deepEqual([...nativeIds],[1,1,1,255,2,2,2,255,1,1,1,255,9,9,9,255,2,2,2,0]);
assert.throws(()=>api.applySpotRecipe(nativeIds,new Uint8Array(5),1,1));
const gloss=new Uint8Array(16*16*6);
for(let n=0;n<256;n++)gloss[n*6+5]=128;
assert.equal(sum(api.coverage(gloss,16,16,'G',6,255)),129);
assert.equal(sum(api.coverage(gloss,16,16,'W',6,255)),0);
console.log('PASS final single-ink coverage: 0/50/100, separate six-channel white, unequal segment phase, original on-pixels preserved, effective policy avoids double scaling');
