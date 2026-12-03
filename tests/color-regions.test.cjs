const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const window={};vm.runInNewContext(fs.readFileSync('raster-src/color-regions.js','utf8'),{window,setTimeout,Uint8Array,Uint16Array,Uint32Array,Uint8ClampedArray,Map,Math,Number,Error});
const {segment,extract}=window.EPCColorRegions;
(async()=>{
 // Two disconnected red islands, one blue stripe, semi-transparent edges,
 // and transparent RGB garbage. Rectangular dimensions detect swapped axes.
 const w=9,h=3,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(x===4?[0,0,250,255]:[250,0,0,x===3?128:255],(y*w+x)*4);
 data.set([17,29,43,0],0);
 const a=await segment(data,w,h,{colors:2,connected:true,minArea:1});
 assert.equal(a.regions.length,3);assert.notEqual(a.labels[1],a.labels[8]);assert.equal(a.labels[0],0);
 const union=new Uint8ClampedArray(data.length),cover=new Uint8Array(w*h);
 for(const r of a.regions){const part=extract(data,a.labels,r.id);for(let p=0;p<w*h;p++)if(part[p*4+3]){cover[p]++;union.set(part.subarray(p*4,p*4+4),p*4);}}
 for(let p=0;p<w*h;p++){assert.equal(cover[p],data[p*4+3]?1:0);if(data[p*4+3])assert.deepEqual([...union.subarray(p*4,p*4+4)],[...data.subarray(p*4,p*4+4)]);}
 const croppedUnion=new Uint8ClampedArray(data.length);
 for(const r of a.regions){const b=r.bounds,part=window.EPCColorRegions.crop(data,a.labels,r.id,w,b);for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){const i=(y*b.width+x)*4;if(part[i+3])croppedUnion.set(part.subarray(i,i+4),((y+b.top)*w+x+b.left)*4);}}
 for(let p=0;p<w*h;p++)if(data[p*4+3])assert.deepEqual([...croppedUnion.subarray(p*4,p*4+4)],[...data.subarray(p*4,p*4+4)]);
 const matrix=[0,.3,-.5,0,10,20],original={width:180,height:60,scaleX:.3,scaleY:.5,angle:90,opacity:.7,calcTransformMatrix:()=>matrix},bounds={left:2,top:0,width:3,height:2},placed=window.EPCColorRegions.placement(original,w,h,bounds);
 for(const [x,y]of [[0,0],[3,2],[1,1]]){const ox=((bounds.left+x)/w-.5)*original.width,oy=((bounds.top+y)/h-.5)*original.height,nx=(x/bounds.width-.5)*placed.width,ny=(y/bounds.height-.5)*placed.height;assert(Math.abs(matrix[0]*ox+matrix[2]*oy+matrix[4]-(matrix[0]*nx+matrix[2]*ny+placed.left))<1e-9);assert(Math.abs(matrix[1]*ox+matrix[3]*oy+matrix[5]-(matrix[1]*nx+matrix[3]*ny+placed.top))<1e-9);}
 assert.equal(placed.perPixelTargetFind,true);assert.equal(placed.originX,'center');
 const grouped=await segment(data,w,h,{colors:2,connected:false});assert.equal(grouped.regions.length,2);assert.equal(grouped.labels[1],grouped.labels[8]);
 const repeated=await segment(data,w,h,{colors:2,connected:true,minArea:1});assert.deepEqual([...a.labels],[...repeated.labels]);
 const tiny=await segment(data,w,h,{colors:2,connected:true,minArea:100,maxRegions:2});assert.equal(tiny.regions.reduce((n,r)=>n+r.pixels,0),w*h-1,'tiny components retained as remainder');
 await assert.rejects(segment(data,w,h,{colors:2,valid:()=>false}),/取消/);
 await assert.rejects(segment(data,w,h,{colors:1}),/参数/);
 await assert.rejects(segment(new Uint8ClampedArray(data.length),w,h),/完全透明/);
 assert.throws(()=>extract(data,new Uint16Array(2),1));
 console.log('PASS color regions: disconnected regions, exact original RGBA, semi-alpha, no missing/overlapping pixels, bounded remainders, cancellation and non-square axes');
})().catch(e=>{console.error(e);process.exit(1);});
