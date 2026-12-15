/* 5.2.1 editing backend. Render tonal values into the actual job PNGs before
 * the host rotates them. The device may still re-separate the RGB carrier.
 * A native plate proof remains separate from this compatibility path. */
(() => {
 'use strict';
 const laneBits={cmy:2,k:4,w:8};
 function samplePlate(q,role,rgba,i){
  if(role==='cmy')for(let k=0;k<3;k++)q[k]=Math.round(q[k]*(255-rgba[i+k])/255);
  if(role==='k')q[3]=Math.round(q[3]*(1-(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])/255));
 }
 function processPixel(data,i,policy,n,role,roll){
  const mapped=role>1, channels=policy.channels||4, max=channels===6?255:100;
  const rates=policy.rates, j=n*channels;
  let c,m,y,k;
  if(mapped){
   c=rates[j];m=rates[j+1];y=rates[j+2];k=rates[j+3];
  }else{
   const neutral=255-Math.max(data[i],data[i+1],data[i+2]);
   const b=policy.bits?.[n]??15;
   c=(255-data[i]-neutral)*(rates?rates[j]/max:(b&1?1:0));
   m=(255-data[i+1]-neutral)*(rates?rates[j+1]/max:(b&2?1:0));
   y=(255-data[i+2]-neutral)*(rates?rates[j+2]/max:(b&4?1:0));
   k=neutral*(rates?rates[j+3]/max:(b&8?1:0));
  }
  if(roll&&!k&&(!!c+!!m+!!y)===1&&
     (mapped?role===laneBits.cmy:channels===4||(!rates[j+4]&&!rates[j+5]))){
   const lane=c?0:m?1:2;
   const table=window.EPCRollContone.calibrated(lane,Math.round((c+m+y)*100/255));
   data.set(table,i);
  }else{
   data[i]=255-Math.min(255,Math.round(c+k));
   data[i+1]=255-Math.min(255,Math.round(m+k));
   data[i+2]=255-Math.min(255,Math.round(y+k));
  }
  // Mapped plate values already include object opacity.
  if(mapped)data[i+3]=255;
 }
 async function raster(src,p){
  const img=await createImageBitmap(await (await fetch(src)).blob());
  try{
   if(img.width!==p.width||img.height!==p.height)throw Error('分色图与原版输出尺寸不同，已停止生成');
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),w=img.width,h=img.height;
   ctx.drawImage(img,0,0);
   const image=ctx.getImageData(0,0,w,h);
   return {data:image.data,encode(){ctx.putImageData(image,0,0);return canvas.toDataURL('image/png');},
    dispose(){canvas.width=canvas.height=0;}};
  }finally{img.close();}
 }
 function recipeCatalog(job){
  // Reserve existing IDs from the whole job before adding any new recipe.
  // Otherwise a newly allocated ID can mean something different in a later segment.
  const list=[];
  const keys=['subPrintModel','whiteLayerNum','colorLayerNum','varnishLayerNum'];
  const same=(a,b)=>keys.every(k=>a[k]===b[k]);
  for(const input of [job.maskList,...job.printLayerData.map(layer=>layer.maskList)]){
   for(const item of input||[]){
    const prior=list.find(r=>r.maskId===item.maskId);
    if(!prior)list.push(item);
    else if(!same(prior,item))throw Error('工艺遮罩编号冲突');
   }
  }
  const originals=new Map(list.map(r=>[r.maskId,r])),cache=new Map();
  function select(id,white,gloss,mapped){
   const key=id*64+mapped*4+(white?2:0)+(gloss?1:0);
   if(cache.has(key))return cache.get(key);
   const before=originals.get(id);
   if(!before)throw Error('原版工艺未登记，已停止输出');
   const model=before.subPrintModel;
   if(![0,1,2,3,4,6,7].includes(model))throw Error('当前工艺尚不能调节专色，请恢复 W 和 G 默认值');
   const c=mapped>1?(mapped&6?Math.max(1,before.colorLayerNum||1):-1):before.colorLayerNum;
   const w=white&&before.whiteLayerNum>0?before.whiteLayerNum:-1;
   const g=gloss&&before.varnishLayerNum>0?before.varnishLayerNum:-1;
   if(c<=0&&w<=0&&g<=0){cache.set(key,0);return 0;}
   if(c<=0&&w>0&&g>0)throw Error('白墨与光油组合不支持此分版方式');
   const type=c>0?(g>0?(w>0?7:6):(w>0?(model===3||model===4?4:0):1)):(w>0?3:2);
   const recipe={...before,subPrintModel:type,colorLayerNum:c,whiteLayerNum:w,varnishLayerNum:g};
   let result=list.find(r=>same(r,recipe));
   if(!result){
    const used=new Set(list.map(r=>r.maskId));let next=1;
    while(used.has(next))next++;
    if(next>255)throw Error('原版工艺遮罩已无空闲编号');
    result={...recipe,maskId:next};list.push(result);
   }
   cache.set(key,result.maskId);return result.maskId;
  }
  return {select,list};
 }
 async function prepare(segments,job,roll){
  const ink=window.EPCLayerInk,coverage=window.EPCDeviceCoverage;
  if(!segments.length)throw Error('没有可生成的墨量数据');
  if(!Array.isArray(job.printLayerData)||job.printLayerData.length!==segments.length)throw Error('墨版数量与打印段不同');
  const catalog=job.printLayerData.some(layer=>layer.printType===3)?recipeCatalog(job):null;
  const rewritten=[];
  for(const [index,part] of segments.entries()){
   const layer=job.printLayerData?.[index],type=layer?.printType;
   if(!part.dataUrl||![0,1,2,3].includes(type))throw Error('无法识别当前打印墨版，已停止生成');
   const p=await ink.readPolicy(part.dataUrl);
   if(!p?.editorRoles)throw Error('未找到对应图层的墨量数据，请返回画布重新生成');
   const {width,height,editorRoles:roles,channels,rates}=p;
   if(!roles.some(Boolean)){rewritten.push(null);continue;}
   const combined=type===3,process=type===1||combined;
   const pos=layer.position||[0,0],x0=Math.round(pos[0]),y0=Math.round(pos[1]);
   if(!Number.isInteger(x0)||!Number.isInteger(y0))throw Error('墨版原点无效');
   const image=await raster(part.dataUrl,p);
   let mask;
   try{
    if(combined&&part.dataMaskUrl)mask=await raster(part.dataMaskUrl,p);
    const recipes=combined?catalog:null;
    const rgb=image.data,ids=mask?.data;
    let maskChanged=false;
    for(let n=0,i=0,j=0;n<roles.length;n++,i+=4,j+=6){
     const role=roles[n];
     if(!role||p.translucent?.[j]>=2)continue;
     if(process&&(role!==8||!combined))processPixel(rgb,i,p,n,role,roll);
     if(channels!==6)continue;
     const w=rates[j+4],g=rates[j+5];
     if(w===255&&g===255&&role===1)continue;
     const x=x0+n%width,y=y0+Math.floor(n/width);
     const white=coverage.coversWhite(w,x,y),gloss=coverage.covers(g,x,y);
     if(type===0&&!white)rgb.fill(0,i,i+4);
     if(type===2&&!gloss)rgb.fill(0,i,i+4);
     if(!combined)continue;
     if(!ids)throw Error('未找到专色工艺遮罩，已停止生成');
     if(!ids[i+3]||!ids[i])continue;
     if(ids[i]!==ids[i+1]||ids[i]!==ids[i+2])throw Error('原版工艺遮罩编号无效');
     const next=recipes.select(ids[i],white,gloss,role);
     if(next!==ids[i]){
      ids.fill(next,i,i+3);
      if(!next){ids[i+3]=0;rgb.fill(0,i,i+4);}
      maskChanged=true;
     }
    }
    let color=image.encode();
    // Leave the existing translucent code its original independent field.
    // Other pixels have already been adjusted. Never scale them a second time.
    if(p.translucent){
     for(let n=0;n<roles.length;n++)if(roles[n])rates.fill(255,n*6,n*6+6);
     const packed=window.EPCPlanarInk.pack(rates,width,height);
     packed.translucent=window.EPCPlanarInk.pack(p.translucent,width,height);
     packed.translucentMedia=p.translucentMedia;
     color=await ink.attach(color,packed);
    }
    rewritten.push({color,mask:maskChanged?mask.encode():null,recipes:maskChanged?recipes.list:null});
   }finally{image.dispose();mask?.dispose();}
  }
  rewritten.forEach((r,i)=>{
   if(!r)return;
   segments[i].dataUrl=r.color;
   if(r.mask){
    segments[i].dataMaskUrl=r.mask;
    job.printLayerData[i].maskList=r.recipes.slice();
   }
  });
  if(catalog&&Array.isArray(job.maskList)&&rewritten.some(r=>r?.mask))job.maskList=catalog.list.slice();
 }
 window.EPCEditorInk={samplePlate,processPixel,prepare};
})();
