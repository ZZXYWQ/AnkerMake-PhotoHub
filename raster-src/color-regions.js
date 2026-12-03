/* Color segmentation only chooses membership. Output keeps the source RGBA. */
(()=>{'use strict';
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
const distance=(a,b)=>(a[0]-b[0])**2*.2126+(a[1]-b[1])**2*.7152+(a[2]-b[2])**2*.0722;
async function segment(data,width,height,{colors=6,connected=true,minArea=16,maxRegions=32,valid=()=>true}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16*1024*1024||data.length!==width*height*4)throw Error('色块拆分目前支持不超过 1600 万像素的原图，未缩小图片');
 if(!Number.isInteger(colors)||colors<2||colors>16||!Number.isInteger(minArea)||minArea<1||!Number.isInteger(maxRegions)||maxRegions<colors||maxRegions>128)throw Error('色块拆分参数无效');
 const check=async()=>{await pause();if(!valid())throw Error('项目或图片已变化，拆分已取消');};
 const n=width*height,hist=new Map(),keys=new Uint16Array(n);
 for(let i=0;i<n;i++){const p=i*4,key=(data[p]>>3)<<10|(data[p+1]>>3)<<5|data[p+2]>>3;keys[i]=key;if(data[p+3]){const b=hist.get(key)||[0,0,0,0];for(let c=0;c<3;c++)b[c]+=data[p+c]*data[p+3];b[3]+=data[p+3];hist.set(key,b);}if(i&&i%131072===0)await check();}
 const bins=[...hist.entries()].map(([key,b])=>({key,weight:b[3],rgb:b.slice(0,3).map(v=>v/b[3])})).sort((a,b)=>b.weight-a.weight||a.key-b.key);
 if(!bins.length)throw Error('图片完全透明，没有可拆分色块');
 const palette=[bins[0].rgb.slice()];
 while(palette.length<Math.min(colors,bins.length)){let best=null,score=-1;for(const b of bins){const s=Math.min(...palette.map(p=>distance(p,b.rgb)))*b.weight;if(s>score){score=s;best=b;}}if(score<=0)break;palette.push(best.rgb.slice());}
 const nearest=rgb=>{let at=0,best=Infinity;for(let c=0;c<palette.length;c++){const d=distance(rgb,palette[c]);if(d<best){best=d;at=c;}}return at;};
 for(let iteration=0;iteration<8;iteration++){const sums=palette.map(()=>[0,0,0,0]);for(const b of bins){const s=sums[nearest(b.rgb)];for(let c=0;c<3;c++)s[c]+=b.rgb[c]*b.weight;s[3]+=b.weight;}sums.forEach((s,i)=>{if(s[3])palette[i]=s.slice(0,3).map(v=>v/s[3]);});await check();}
 const lookup=new Uint8Array(32768);for(const b of bins)lookup[b.key]=nearest(b.rgb);
 const labels=new Uint16Array(n),regions=[];
 if(!connected){for(let c=0;c<palette.length;c++)regions.push({id:c+1,color:palette[c].map(Math.round),pixels:0});for(let i=0;i<n;i++){if(data[i*4+3]){labels[i]=lookup[keys[i]]+1;regions[labels[i]-1].pixels++;}if(i&&i%131072===0)await check();}}
 else{
  const queue=new Uint32Array(n),seen=new Uint8Array(n),components=[];
  // Remember at most maxRegions candidate components. Tiny regions go to a
  // same-color remainder layer; every visible pixel is retained exactly once.
  for(let i=0;i<n;i++){if(!data[i*4+3]||seen[i])continue;const color=lookup[keys[i]],component={seed:i,color,count:0};let read=0,write=1;queue[0]=i;seen[i]=1;
   const push=j=>{if(!seen[j]&&data[j*4+3]&&lookup[keys[j]]===color){seen[j]=1;queue[write++]=j;}};
   while(read<write){const p=queue[read++],x=p%width;if(x)push(p-1);if(x+1<width)push(p+1);if(p>=width)push(p-width);if(p+width<n)push(p+width);if(read%131072===0)await check();}
   component.count=write;if(write>=minArea){components.push(component);components.sort((a,b)=>b.count-a.count||a.seed-b.seed);if(components.length>maxRegions-palette.length)components.pop();}if(i%131072===0)await check();
  }
  const selected=new Map(components.map((c,i)=>[c.seed,i+1]));seen.fill(0);
  for(let i=0;i<n;i++){if(!data[i*4+3]||seen[i])continue;const color=lookup[keys[i]],id=selected.get(i)||components.length+color+1;let read=0,write=1;queue[0]=i;seen[i]=1;
   const push=j=>{if(!seen[j]&&data[j*4+3]&&lookup[keys[j]]===color){seen[j]=1;queue[write++]=j;}};
   while(read<write){const p=queue[read++],x=p%width;labels[p]=id;if(x)push(p-1);if(x+1<width)push(p+1);if(p>=width)push(p-width);if(p+width<n)push(p+width);if(read%131072===0)await check();}if(i%131072===0)await check();
  }
  components.forEach((c,i)=>regions.push({id:i+1,color:palette[c.color].map(Math.round),pixels:c.count}));
  palette.forEach((color,c)=>regions.push({id:components.length+c+1,color:color.map(Math.round),pixels:0,remainder:true}));
  for(let i=0;i<n;i++){if(labels[i]>components.length)regions[labels[i]-1].pixels++;if(i&&i%131072===0)await check();}
 }
 const visible=regions.filter(r=>r.pixels),boxes=new Map(visible.map(r=>[r.id,{left:width,top:height,right:0,bottom:0}]));
 for(let i=0;i<n;i++){const box=boxes.get(labels[i]);if(box){const x=i%width,y=Math.floor(i/width);box.left=Math.min(box.left,x);box.top=Math.min(box.top,y);box.right=Math.max(box.right,x+1);box.bottom=Math.max(box.bottom,y+1);}if(i&&i%131072===0)await check();}
 for(const r of visible){const b=boxes.get(r.id),left=Math.max(0,b.left-2),top=Math.max(0,b.top-2);r.bounds={left,top,width:Math.min(width,b.right+2)-left,height:Math.min(height,b.bottom+2)-top};}
 await check();return {width,height,labels,regions:visible};
}
function extract(data,labels,id){if(data.length!==labels.length*4)throw Error('色块像素尺寸不一致');const out=new Uint8ClampedArray(data.length);for(let i=0;i<labels.length;i++)if(labels[i]===id)out.set(data.subarray(i*4,i*4+4),i*4);return out;}
function crop(data,labels,id,sourceWidth,bounds){const {left,top,width,height}=bounds,out=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const source=(y+top)*sourceWidth+x+left;if(labels[source]===id)out.set(data.subarray(source*4,source*4+4),(y*width+x)*4);}return out;}
function placement(o,sourceWidth,sourceHeight,bounds){
 const m=o.calcTransformMatrix(),x=((bounds.left+bounds.width/2)/sourceWidth-.5)*o.width,y=((bounds.top+bounds.height/2)/sourceHeight-.5)*o.height;
 const geometry=Object.fromEntries(['scaleX','scaleY','angle','skewX','skewY','flipX','flipY','opacity','subPrintModel','colorLayerNum','whiteLayerNum','varnishLayerNum','colorInkDensity','whiteInkDensity','varnishInkDensity'].filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
 return {...geometry,left:m[0]*x+m[2]*y+m[4],top:m[1]*x+m[3]*y+m[5],width:bounds.width*o.width/sourceWidth,height:bounds.height*o.height/sourceHeight,originX:'center',originY:'center',textureType:'',thickness:0,isRaised:false,perPixelTargetFind:true};
}
function regionConfig(o,sourceWidth,sourceHeight,bounds,region){
 const config=JSON.parse(JSON.stringify(o.customInkModeConfig||{})),planar=config.photoHubPlanarInk;
 if(planar)for(const f of Object.values(planar.fields||{}))if(f.mode==='linear'){f.a=[(f.a[0]*sourceWidth-bounds.left)/bounds.width,(f.a[1]*sourceHeight-bounds.top)/bounds.height];f.b=[(f.b[0]*sourceWidth-bounds.left)/bounds.width,(f.b[1]*sourceHeight-bounds.top)/bounds.height];}
 config.photoHubColorRegion={sourceId:o.id,id:region.id,color:region.color,sourceBounds:{...bounds}};return config;
}
const bound=new WeakSet();
function install(host){const c=host.editor()?.canvas;if(!c)return;const prepare=o=>{if(o?.customInkModeConfig?.photoHubColorRegion)o.perPixelTargetFind=true;};c.getObjects().forEach(prepare);if(!bound.has(c)){bound.add(c);c.on?.('object:added',e=>prepare(e.target));}}
function fingerprint(o){return JSON.stringify(['id','width','height','left','top','scaleX','scaleY','angle','skewX','skewY','flipX','flipY','opacity','cropX','cropY','visible','_cacheHash','_hash','textureType','thickness','customInkModeConfig'].map(k=>o[k]));}
function create({editor,host,finish,addImage,status}){
 let working=false;
 async function split({colors=6,connected=1,minArea=16}={}){
  if(working)throw Error('正在拆分色块');working=true;
  let canvas;const added=[];let ed,project,o,signature,hiding=false,oldVisible=true;
  try{await finish();ed=editor();project=host.project();o=ed.canvas.getActiveObject();
   if(!o||o.type!=='image'||o.group||o._parentId||o.clipPath||o.cropX||o.cropY||o.filters?.length||o.textureType||Number(o.thickness)>0||o.globalCompositeOperation&&o.globalCompositeOperation!=='source-over')throw Error('请选择未裁剪、未设置浮雕的普通图片；拆分后再分别设置工艺');
   const originalOrder=ed.canvas.getObjects().slice();signature=fingerprint(o);const valid=()=>editor()===ed&&host.project()===project&&ed.canvas.getObjects().includes(o)&&fingerprint(o)===signature;
   const image=await host.original(o);if(!valid())throw Error('图片已变化');const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
   if(width*height>16*1024*1024)throw Error('色块拆分目前支持不超过 1600 万像素的原图，未缩小图片');
   if(width<(o.pixelWidth||o.width)||height<(o.pixelHeight||o.height))throw Error('原图缓存未就绪，未使用缩略图拆分');
   canvas=EPCRasterOps.canvas(width,height);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const source=ctx.getImageData(0,0,width,height).data;
   status('正在识别颜色与独立连通区域…');const result=await segment(source,width,height,{colors:Number(colors),connected:!!Number(connected),minArea:Number(minArea),valid});
   if(result.regions.length<2)throw Error('只有一个色块，无需拆分');
   for(const [i,region]of result.regions.entries()){
    if(!valid())throw Error('图片或项目已变化，未继续添加');status('正在创建色块 '+(i+1)+' / '+result.regions.length+'…');
    const b=region.bounds;canvas.width=b.width;canvas.height=b.height;const pixels=ctx.createImageData(b.width,b.height);pixels.data.set(crop(source,result.labels,region.id,width,b));ctx.putImageData(pixels,0,0);const url=canvas.toDataURL('image/png');if(!url.startsWith('data:image/png;base64,'))throw Error('色块超出画布导出能力，未缩小图片');
    const geometry=placement(o,width,height,b);
    const object=await addImage(url,b.width,b.height,100,'PhotoHub-region-'+(i+1)+'.png',true,target=>{added.push(target);Object.assign(target,geometry,{_layerNameCus:'色块 '+(i+1)+(region.remainder?' · 同色余区':''),customInkModeConfig:regionConfig(o,width,height,b,region)});target.setCoords();});if(!added.includes(object))added.push(object);
   }
   const currentBase=ed.canvas.getObjects().filter(item=>!added.includes(item));if(currentBase.length!==originalOrder.length||currentBase.some((item,i)=>item!==originalOrder[i]))throw Error('画布图层顺序已变化，未继续应用');
   // Native LayerCommand.execute records a pre-applied move. Its own redo
   // performs that move and keeps the native data-object order synchronized.
   const sourceIndex=originalOrder.indexOf(o),canvasIndex={},canvasTargetIndex={};added.forEach((item,i)=>{canvasIndex[item.id]=ed.canvas.getObjects().indexOf(item);canvasTargetIndex[item.id]=sourceIndex+1+i;});
   ed.stopSaveHistory?.();try{const order=await ed.executeCommand('layerCommand',{ids:added.map(item=>item.id),index:{...canvasIndex},targetIndex:{...canvasTargetIndex},canvasIndex,canvasTargetIndex});if(!order?.redo||await order.redo()!==true)throw Error('原版未确认色块图层顺序');}finally{ed.startSaveHistory?.(true);}
   if(!valid())throw Error('源图片已变化，未隐藏');oldVisible=o.visible!==false;hiding=true;
   const command=await ed.executeCommand('propertyCommand',{ids:[o.id],properties:['visible'],oldValues:{[o.id]:[oldVisible]},newValues:{[o.id]:[false]}});
   if(!command||o.visible!==false)throw Error('原版未确认隐藏源图');ed.canvas.setActiveObject(added[0]);ed.canvas.requestRenderAll();status('已拆成 '+added.length+' 个独立色块，可选择每个图层单独设置工艺模式。原图已隐藏保留，可在图层中恢复。');return {count:added.length};
  }catch(error){
   // Follow the PSD import's rollback: remove only this operation's objects.
   if(ed&&host.project()===project){for(const last of added)if(ed.canvas.getObjects().includes(last))ed.canvas.remove(last);if(o&&ed.canvas.getObjects().includes(o)){if(hiding)o.set({visible:oldVisible});ed.canvas.setActiveObject(o);}ed.canvas.requestRenderAll();}
   throw error;
  }finally{if(canvas)canvas.width=canvas.height=0;working=false;}
 }
 return {split,get working(){return working;}};
}
window.EPCColorRegions={segment,extract,crop,placement,regionConfig,install,create};
})();
