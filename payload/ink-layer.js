/* PhotoHub 0.8.8.15. Editor-side processing is separate from native ink control. */
/* Layer-local channel settings, native project serialization, and print-space policy. */
(() => {
 'use strict';
 const key='photoHubInkMask',kind='phCm',enc=new TextEncoder(),orders=new WeakMap(),metadataBindings=new WeakMap();
 function preserveMetadata(o){
  if(!o||metadataBindings.has(o))return;
  const descriptor=Object.getOwnPropertyDescriptor(o,'customInkModeConfig');
  if(descriptor?.configurable===false)return;
  const state={exact:0,value:o.customInkModeConfig};
  const get=descriptor?.get?()=>descriptor.get.call(o):()=>state.value;
  const set=descriptor?.set?v=>descriptor.set.call(o,v):v=>{state.value=v;};
  Object.defineProperty(o,'customInkModeConfig',{configurable:true,enumerable:descriptor?.enumerable!==false,get,set(next){
   if(!state.exact){const old=get(),saved=Object.entries(old||{}).filter(([k])=>/^photoHub[A-Z]/.test(k));if(saved.length){const merged=next&&typeof next==='object'&&!Array.isArray(next)?{...next}:{};for(const [k,v]of saved)if(!Object.prototype.hasOwnProperty.call(merged,k))merged[k]=v;next=merged;}}
   set(next);
  }});metadataBindings.set(o,state);
 }
 async function exactMetadata(o,fn){const state=metadataBindings.get(o);if(!state)return fn();state.exact++;try{return await fn();}finally{state.exact--;}}
 function preserveUndo(o,command){for(const name of ['undo','redo'])if(typeof command?.[name]==='function'){const original=command[name];command[name]=function(...args){return exactMetadata(o,()=>original.apply(this,args));};}}
 function record(canvas,obj){let list=orders.get(canvas);if(!list)orders.set(canvas,list=[]);list.push({obj,op:obj.globalCompositeOperation||'source-over',opacity:obj.opacity});}
 function inherit(canvas){function walk(o,parent=15,parentDensity=[100,100,100,100]){o[key]=value(o)&parent;const d=window.EPCInkDensity;if(d){const rates=d.value(o).map((v,c)=>Math.round(v*parentDensity[c]/100));if(rates.some(v=>v!==100))o.customInkModeConfig=d.config(o,rates);for(const c of o.getObjects?.()||[])walk(c,o[key],rates);}else for(const c of o.getObjects?.()||[])walk(c,o[key]);}for(const o of canvas.getObjects())walk(o);return canvas;}
 const table=Uint32Array.from({length:256},(_,v)=>{for(let k=0;k<8;k++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v>>>0;});
 function crc(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
 const u32=v=>new Uint8Array([v>>>24,v>>>16&255,v>>>8&255,v&255]);
 function concat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length;}return a;}
 const valid=v=>Number.isInteger(v)&&v>=0&&v<=15;
 const value=o=>valid(o?.[key])?o[key]:valid(o?.customInkModeConfig?.[key])?o.customInkModeConfig[key]:15;
 const config=(o,mask)=>({...((o?.customInkModeConfig&&typeof o.customInkModeConfig==='object'&&!Array.isArray(o.customInkModeConfig))?o.customInkModeConfig:{}),[key]:mask});
 function serialize(o){preserveMetadata(o);for(const child of o.getObjects?.()||[])serialize(child);for(const method of ['toObject','toJSON']){let p=Object.getPrototypeOf(o),base;while(p){if(Object.prototype.hasOwnProperty.call(p,method))base=p;p=Object.getPrototypeOf(p);}const marker='__photoHubInkSerialization_v2_'+method;if(!base||base[marker])continue;
  const original=base[method];base[method]=function(...args){const result=original.apply(this,args);if(result&&typeof result==='object'&&(Object.prototype.hasOwnProperty.call(this,key)||valid(this.customInkModeConfig?.[key])||this.customInkModeConfig?.photoHubPlateRole!==undefined)){result[key]=value(this);result.customInkModeConfig=config(this,value(this));}if(result&&this.customInkModeConfig?.photoHubColorRegion){result.perPixelTargetFind=true;result.customInkModeConfig=config(this,value(this));}return result;};Object.defineProperty(base,marker,{value:true});
 }}
 function combine(bits,alpha,index,mask,sa,op='source-over'){
  if(!sa)return;const da=alpha[index],old=bits[index];
  if(op==='destination-out'){alpha[index]=Math.round(da*(255-sa)/255);if(!alpha[index])bits[index]=0;return;}
  if(op==='destination-over'){if(da===255)return;bits[index]=da?old|mask:mask;alpha[index]=Math.round(da+sa*(255-da)/255);return;}
  if(op==='source-atop'){if(!da)return;bits[index]=sa===255?mask:old|mask;return;}
  bits[index]=sa===255||!da?mask:old|mask;alpha[index]=Math.round(sa+da*(255-sa)/255);
 }
 function pack(bits,width,height){
  if(width*height!==bits.length||!width||!height)throw Error('墨路区域尺寸无效');
  let runs=0;for(let i=0;i<bits.length;){const b=bits[i];let j=i+1;while(j<bits.length&&bits[j]===b&&j-i<0xffffffff)j++;runs++;i=j;}
  let payload,mode;if(runs*5<Math.ceil(bits.length/2)){mode=2;payload=new Uint8Array(runs*5);let at=0;for(let i=0;i<bits.length;){const b=bits[i];let j=i+1;while(j<bits.length&&bits[j]===b&&j-i<0xffffffff)j++;payload.set(u32(j-i),at);payload[at+4]=b;at+=5;i=j;}}
  else{mode=1;payload=new Uint8Array(Math.ceil(bits.length/2));for(let i=0;i<bits.length;i++)payload[i>>1]|=bits[i]<<((1-(i&1))*4);}
  return concat([enc.encode('PHL1'),u32(width),u32(height),u32(mode),payload]);
 }
 async function attach(src,policy,strip=false){if(!policy&&!strip)return src;const bytes=new Uint8Array(await(await fetch(src)).arrayBuffer());if(bytes.length<20||bytes[0]!==137||bytes[1]!==80)throw Error('原版打印图片不是 PNG，已停止添加墨路策略');
  const parts=[bytes.subarray(0,8)];
  function chunk(name, payload){const body=concat([enc.encode(name),payload]);parts.push(u32(payload.length),body,u32(crc(body)));}
  let end=false;
  for(let at=8;at<bytes.length;){
   if(at+12>bytes.length)throw Error('打印 PNG 损坏');
   const n=new DataView(bytes.buffer,bytes.byteOffset+at,4).getUint32(0),name=String.fromCharCode(...bytes.subarray(at+4,at+8));
   if(at+n+12>bytes.length)throw Error('打印 PNG 长度错误');
   if(name==='IEND'){
    if(policy)chunk(kind,policy);
    if(policy?.editorRoles)chunk('phEd',policy.editorRoles);
    if(policy?.translucent)chunk(policy.translucentMedia==='dtf'?'phDt':'phTr',policy.translucent);
    end=true;
   }
   if(name!==kind&&name!=='phEd'&&name!=='phTr'&&name!=='phDt')parts.push(bytes.subarray(at,at+n+12));
   at+=n+12;if(name==='IEND')break;
  }
  if(!end)throw Error('打印 PNG 缺少结尾');const blob=new Blob(parts,{type:'image/png'});return await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob);});
 }
 function unpackPolicy(p){
  const v=new DataView(p.buffer,p.byteOffset,p.byteLength);if(p.length<16||String.fromCharCode(...p.subarray(0,4))!=='PHL1')throw Error('墨路策略格式错误');
  const width=v.getUint32(4),height=v.getUint32(8),mode=v.getUint32(12),count=width*height;if(!width||!height||count>268435456)throw Error('墨路策略尺寸错误');const bits=new Uint8Array(count);
  if(mode===1){if(p.length!==16+Math.ceil(count/2))throw Error('墨路策略长度错误');for(let i=0;i<count;i++)bits[i]=p[16+(i>>1)]>>((1-(i&1))*4)&15;}
  else if(mode===2){let at=0;if((p.length-16)%5)throw Error('墨路策略行程错误');for(let i=16;i<p.length;i+=5){const n=v.getUint32(i),mask=p[i+4];if(!n||mask>15||at+n>count)throw Error('墨路策略行程越界');bits.fill(mask,at,at+n);at+=n;}if(at!==count)throw Error('墨路策略像素缺失');}
  else throw Error('墨路策略编码不支持');return {width,height,bits};
 }
 async function readPolicy(source){
  const bytes=new Uint8Array(await(await fetch(source)).arrayBuffer());
  if(bytes.length<24||bytes[0]!==137||bytes[1]!==80)return null;
  const view=new DataView(bytes.buffer);let found, translucent,translucentMedia,editorRoles;
  for(let at=8;at<bytes.length;){
   if(at+12>bytes.length)throw Error('旋转源 PNG 损坏');
   const n=view.getUint32(at);if(at+n+12>bytes.length)throw Error('旋转源 PNG 长度错误');
   const name=String.fromCharCode(...bytes.subarray(at+4,at+8));
   if(name===kind||name==='phEd'||name==='phTr'||name==='phDt'){
    if(crc(bytes.subarray(at+4,at+8+n))!==view.getUint32(at+8+n))throw Error('墨路策略校验错误');
    const payload=bytes.subarray(at+8,at+8+n);
    if(name==='phEd'){if(editorRoles)throw Error('重复兼容分色图层');editorRoles=unpackPolicy(payload);}
    else if(name!==kind){if(translucent)throw Error('重复半透明墨版');translucent=window.EPCPlanarInk.unpack(payload);translucentMedia=name==='phDt'?'dtf':'standard';}
    else{if(found)throw Error('重复墨路策略');found=payload[3]===51?window.EPCPlanarInk.unpack(payload):payload[3]===50?window.EPCInkDensity.unpack(payload):unpackPolicy(payload);}
   }
   at+=n+12;if(name==='IEND')break;
  }
  if(editorRoles){
   if(!found||editorRoles.width!==found.width||editorRoles.height!==found.height)throw Error('兼容墨版与彩图尺寸不符');
   found.editorRoles=editorRoles.bits;
  }
  if(translucent){
   if(found?.channels!==6||translucent.width!==found.width||translucent.height!==found.height)throw Error('半透明墨版与彩图尺寸不符');
   found.translucent=translucent.rates;found.translucentMedia=translucentMedia;
  }
  if(!found)return null;
  if(view.getUint32(16)!==found.width||view.getUint32(20)!==found.height)throw Error('旋转源墨路策略与图片尺寸不同');return found;
 }
 async function rotatePolicy(source,rotated,deviceRoll=false){
  const found=await readPolicy(source);if(!found)return rotated;
  if(found.rates){
   const channels=found.channels||4;
   function reverse(field){
    const out=new Uint8Array(field.length);
    for(let i=0,n=found.width*found.height;i<n;i++)for(let c=0;c<channels;c++)out[(n-1-i)*channels+c]=field[i*channels+c];
    return out;
   }
   const out=reverse(found.rates);
   if(deviceRoll)rotated=await window.EPCRollContone.render(rotated,out,found.width,found.height,channels);
   const packed=(channels===6?window.EPCPlanarInk:window.EPCInkDensity).pack(out,found.width,found.height);
   if(found.translucent){packed.translucent=window.EPCPlanarInk.pack(reverse(found.translucent),found.width,found.height);packed.translucentMedia=found.translucentMedia;}
   return attach(rotated,packed);
  }
  found.bits.reverse();return attach(rotated,pack(found.bits,found.width,found.height));
 }
 async function policy(canvas,width=canvas.width,height=canvas.height){
  const controller=window.__EPC_LAYER_INK;
  const isTranslucent=o=>o.visible!==false&&!o._skipPrint&&(o.customInkModeConfig?.photoHubPlanarInk?.translucent===true||(o.getObjects?.()||[]).some(isTranslucent));
  const sceneTranslucent=canvas.getObjects().some(isTranslucent);
  if(!controller?.hasCustom()&&!sceneTranslucent)return null;
  const density=window.EPCInkDensity,planar=sceneTranslucent||controller?.hasPlanar?.(),advanced=planar||controller?.hasDensity?.(),channels=planar?6:4;width=Math.floor(width);height=Math.round(height);if(planar&&width*height>16*1024*1024)throw Error('平面渐变超过 1600 万像素单段预算，未缩小图片');if(advanced&&width*height>32*1024*1024)throw Error('逐图层墨路比例超过 3200 万像素预算，未降低打印分辨率');if(!width||!height||width*height>268435456)throw Error('逐图层墨路区域超过当前 2.68 亿像素内存预算，未降低打印分辨率');
  const editorRoles=window.__EPC_CONFIG?.inkBackend==='editor'&&controller?.editorPlan?.().color?new Uint8Array(width*height):null;
  const composition=window.__EPC_COMPOSITION?.sync?.()||{mode:'overlap',ignoreSemi:false},heightCoverage=planar?new Uint8Array(width*height):null;const rates=advanced?new Uint8Array(width*height*channels).fill(planar?255:100):null;const bits=new Uint8Array(width*height),alpha=new Uint8Array(bits.length),scratch=document.createElement('canvas');scratch.width=width;scratch.height=height;const ctx=scratch.getContext('2d',{willReadFrequently:true});
  const flatInk=window.EPCPlanarInk;
  let plates,translucent,translucentMedia;
  // A flattened group has one pixel stream. Never silently replace child settings with the group's defaults.
  function differentChildInk(parent){
   const parentRates=density.value(parent);
   const differs=o=>o.visible!==false&&!o._skipPrint&&(
    (value(o)!==15&&value(o)!==value(parent))||
    (density.custom(o)&&density.value(o).some((rate,i)=>rate!==parentRates[i]))||
    flatInk.custom(o)||(o.getObjects?.()||[]).some(differs));
   return (parent.getObjects?.()||[]).some(differs);
  }
  const hasPlate=o=>flatInk.plateRole(o)!=='auto'||flatInk.settings(o).translucent||(o.getObjects?.()||[]).some(hasPlate);
  try{for(const entry of orders.get(canvas)||canvas.getObjects().map(obj=>({obj,op:obj.globalCompositeOperation||'source-over',opacity:obj.opacity}))){const {obj,op,opacity}=entry;
   if(obj.visible===false||obj._skipPrint||String(obj.id||'').toLowerCase().includes('workspace')||obj._isOutlineTag||obj._isOutlineTitle)continue;
   const role=planar?flatInk.plateRole(obj):'auto';
   const coupled=planar&&flatInk.settings(obj).translucent===true;
   const direct=editorRoles&&!coupled&&(value(obj)!==15||density.custom(obj)||flatInk.custom(obj));
   const passTag=coupled?window.EPCRollContone.layerPassTag(obj):2;
   if(coupled){
    const issue=flatInk.translucentIssue(obj);if(issue)throw Error(issue);
    const media=flatInk.settings(obj).translucentMedia||'standard';
    if(translucentMedia&&translucentMedia!==media)throw Error('同一次打印不能混用「半透明」与「DTF 半透明」');
    translucentMedia=media;
    translucent ||= new Uint8Array(width*height*6);
   }
   if(editorRoles&&obj.getObjects&&differentChildInk(obj))throw Error('组内有独立墨量设置，请先解组以保留各图层比例');
   if(planar&&(obj.getObjects?.()||[]).some(hasPlate))throw Error('当前组已合并渲染，请先解组后使用逐墨版叠印');
   if(role!=='auto'){
    if(!flatInk.flat(obj))throw Error('逐墨版叠印仅支持平面图片、矩形色块或文字');
    plates ||= flatInk.plateCompositor(rates,width*height);
   }
   ctx.clearRect(0,0,width,height);const saved=obj.globalCompositeOperation,savedOpacity=obj.opacity;obj.globalCompositeOperation='source-over';obj.opacity=opacity;
   try{await EPCComposition.renderNative(obj,ctx);}finally{obj.globalCompositeOperation=saved;obj.opacity=savedOpacity;}
   const r=obj.getBoundingRect(true),left=Math.max(0,Math.floor(r.left)-2),top=Math.max(0,Math.floor(r.top)-2),right=Math.min(width,Math.ceil(r.left+r.width)+2),bottom=Math.min(height,Math.ceil(r.top+r.height)+2);
   if(right<=left||bottom<=top)continue;const data=ctx.getImageData(left,top,right-left,bottom-top).data,mask=value(obj),source=planar?window.EPCPlanarInk.sampler(obj,mask):advanced?density.corrected(obj).map((v,c)=>mask&1<<c?v:0):null,sampleBuffer=planar?new Uint8Array(6):null,raised=!!(obj.textureType||obj.isRaised||Number(obj.thickness)>0);
   for(let y=top;y<bottom;y++){for(let x=left;x<right;x++){const index=y*width+x,offset=((y-top)*(right-left)+x-left)*4,sa=data[offset+3];if(planar&&sa){if(op==='destination-out'){if(sa===255)heightCoverage[index]=0;}else if(composition.mode==='top'){if(!composition.ignoreSemi||sa===255)heightCoverage[index]=raised?1:0;}else if(raised)heightCoverage[index]=1;}
    if(translucent){
     const at=index*6;
     if(sa&&((coupled&&alpha[index])||translucent[at]>=2))throw Error('半透明图层与其他可打印像素重叠，请移开图层或合并为保留透明度的图片后再打印');
     if(coupled&&!sa&&!alpha[index]&&!translucent[at])translucent[at]=1;
     if(!coupled&&sa&&translucent[at]===1)translucent[at]=0;
    }
    if(editorRoles&&sa){
     if(op==='destination-out'){if(sa===255)editorRoles[index]=0;}
     else if(role==='auto'){
      if((editorRoles[index]&14)&&sa<255)throw Error('半透明普通图层与已分版图层重叠，请为重叠图层都指定墨版');
      if(op!=='destination-over'||!alpha[index])editorRoles[index]=direct?1:0;
     }else{
      if(alpha[index]&&!(editorRoles[index]&14))throw Error('普通图层与独立墨版重叠，请为底层也指定墨版，以免底色丢失');
      editorRoles[index]=(editorRoles[index]&14)|({cmy:2,k:4,w:8})[role];
     }
    }
    if(advanced&&sa){
     const sampled=planar?source(data,x+.5,y+.5,offset,sampleBuffer):source;
     if(coupled)window.EPCRollContone.sampleTranslucent(translucent,index*6,data,offset,sampled,passTag);
     if(editorRoles&&role!=='auto')window.EPCEditorInk.samplePlate(sampled,role,data,offset);
     if(!plates?.blend(index,sampled,sa,alpha[index],role,op))density.combine(rates,index,sampled,sa,alpha[index],op,channels);
    }
    combine(bits,alpha,index,mask,sa,op);}if((y-top)%64===63)await new Promise(resolve=>setTimeout(resolve,0));}
   await new Promise(resolve=>setTimeout(resolve,0));
  }if(planar)for(let i=0;i<heightCoverage.length;i++){if(heightCoverage[i]&&(rates[i*6+4]!==255||rates[i*6+5]!==255))throw Error('白墨或光油渐变与浮雕像素重叠；请调整范围，或使用顶面模式让该区域采用平面工艺。浮雕高度未更改');if(i&&i%131072===0)await new Promise(resolve=>setTimeout(resolve,0));}
  const packed=planar?window.EPCPlanarInk.pack(rates,width,height):advanced?density.pack(rates,width,height):pack(bits,width,height);
  if(editorRoles)packed.editorRoles=pack(editorRoles,width,height);
  if(translucent){packed.translucent=flatInk.pack(translucent,width,height);packed.translucentMedia=translucentMedia;}
  return packed;
  }finally{orders.delete(canvas);scratch.width=scratch.height=0;}
 }
 function install({host,api,status}){
  window.__EPC_LAYER_INK?.dispose();let disposed=false,working=false,armed=null;
  const editorOnly=window.__EPC_CONFIG?.inkBackend==='editor';
  // Capabilities here describe editable project metadata, not a native RIP.
  const readSettings=()=>editorOnly?Promise.resolve({
   backend:'editor',nativeReady:false,ready:true,busy:false,mask:15,
   layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true
  }):api('/ink/status');
  function canvas(){const ed=host.editor();if(!ed?.canvas)throw Error('请打开可编辑项目');return ed;}
  function layers(){try{return canvas().canvas.getObjects().filter(o=>!String(o.id||'').toLowerCase().includes('workspace'));}catch{return[];}}
  function customLayers(){const has=o=>o.visible!==false&&!o._skipPrint&&(value(o)!==15||window.EPCInkDensity?.custom(o)||window.EPCPlanarInk?.custom(o)||(o.getObjects?.()||[]).some(has));return layers().filter(has);}
  function hasCustom(){return customLayers().length>0;}
  let allowCompositeProject;
  function allowComposite(on){
   allowCompositeProject=on?host.project():undefined;
  }
  function editorPlan(){
   if(!editorOnly)return {};
   const objects=customLayers(),p=window.EPCPlanarInk;
   let color=false,alpha=false,black=false;
   const visit=o=>{
    if(o.visible===false||o._skipPrint)return;
    const role=p.plateRole(o),s=p.settings(o),mask=value(o);
    if(s.translucent){alpha=true;return;}
    if(mask!==15||window.EPCInkDensity.custom(o)||p.custom(o)){
     color=true;
     if(role==='k'||(role==='auto'&&!!(mask&8)&&(mask===8||s.fields.K||window.EPCInkDensity.value(o)[3]!==100)))black=true;
    }
    for(const item of o.getObjects?.()||[])visit(item);
   };
   objects.forEach(visit);
   const allowed=allowCompositeProject!=null&&host.project()===allowCompositeProject;
   const issue=black&&!allowed?'K 由 Studio 再分色，可能混彩。需要纯 K 请导出五路墨版，或在墨水模式中确认接受兼容分色':'';
   return {color,black,allowed,alpha,issue};
  }
  async function checkPacket(segments,job,roll){
   if(!editorOnly)return;
   const plan=editorPlan();
   if(plan.issue)throw Error(plan.issue);
   if(!plan.color)return;
   if(!window.EPCEditorInk)throw Error('兼容分色组件未就绪');
   await window.EPCEditorInk.prepare(segments,job,roll);
  }
  function selected(){const ed=canvas(),o=ed.canvas.getActiveObject();if(!o||String(o.id||'').toLowerCase().includes('workspace')||o.type==='activeSelection')return null;serialize(o);return o;}
  async function set(mask,nextDensity,nextPlanar,castEdit,nextPlateRole,nextTranslucent){if(!Number.isInteger(mask)||mask<0||mask>15)throw Error('无效墨路选择');if(working)throw Error('正在保存图层墨路');const ed=canvas(),o=selected(),project=host.project();
   if(!o)throw Error('请先选择一个图层');
   working=true;
   try{if(await window.__EPC_APP.actions.finish.run()===false)throw Error('当前图片编辑未能完成，未更改墨路');if(canvas()!==ed||host.project()!==project||selected()!==o)throw Error('所选图层已改变，未修改墨路');serialize(o);const before=value(o),nextConfig=nextDensity?window.EPCInkDensity.config(o,nextDensity):config(o,mask);if(nextPlanar){if(!window.EPCPlanarInk.flat(o))throw Error('请选择平面图片、矩形色块或文字图层再设置墨量');nextConfig[window.EPCPlanarInk.key]=window.EPCPlanarInk.validate(nextPlanar);}if(castEdit){
     const d=window.EPCInkDensity;
     if(castEdit.axes.some(n=>n!==0))nextConfig[d.castKey]={version:1,axes:castEdit.axes};
     else delete nextConfig[d.castKey];
    }
    if(nextTranslucent!==undefined){
     const p=window.EPCPlanarInk,settings=p.settings(o);
     if(nextTranslucent){
      const issue=p.translucentIssue(o,nextTranslucent);
      if(issue)throw Error(issue);
      settings.translucent=true;
     }else delete settings.translucent;
     if(nextTranslucent==='dtf')settings.translucentMedia='dtf';
     else delete settings.translucentMedia;
     nextConfig[p.key]=p.validate(settings);
    }
    if(nextPlateRole!==undefined){
     const p=window.EPCPlanarInk;
     p.validatePlateRole(nextPlateRole);
     if(nextPlateRole==='auto')delete nextConfig[p.plateKey];
     else{
      if(p.settings(o).translucent)throw Error('请先切回普通墨量模式，再分配独立墨版');
      if(!p.flat(o))throw Error('请选择平面图片、矩形色块或文字图层再分配墨版');
      nextConfig[p.plateKey]=nextPlateRole;
     }
    }
    nextConfig[key]=mask;if(before===mask&&JSON.stringify(nextConfig)===JSON.stringify(config(o,mask)))return;
    const state=await readSettings();if((nextPlanar||nextPlateRole!==undefined||nextTranslucent!==undefined)&&!state.planarGradientSupported)throw Error('平面墨路组件尚未更新，请安装完整新版并重新启动');if((nextDensity||castEdit)&&!state.densityPolicySupported)throw Error('当前原生组件不支持墨路比例，请安装完整新版并重新启动');if(state.busy)throw Error('RIP 任务正在运行，暂不能更改图层墨路');if(canvas()!==ed||host.project()!==project||selected()!==o)throw Error('所选图层已经改变，未修改墨路');
    const result=await exactMetadata(o,()=>ed.executeCommand('propertyCommand',{ids:[o.id],properties:[key,'customInkModeConfig'],oldValues:{[o.id]:[before,o.customInkModeConfig]},newValues:{[o.id]:[mask,nextConfig]}}));preserveUndo(o,result);if(!result||value(o)!==mask||o.toObject().customInkModeConfig?.[key]!==mask)throw Error('原版未确认图层墨路保存');if(nextDensity&&JSON.stringify(o.toObject().customInkModeConfig?.photoHubInkDensity?.cmyk)!==JSON.stringify(nextDensity))throw Error('原版未确认图层比例保存');if(nextPlanar&&JSON.stringify(o.toObject().customInkModeConfig?.photoHubPlanarInk)!==JSON.stringify(nextConfig.photoHubPlanarInk))throw Error('原版未确认图层渐变保存');if(castEdit&&JSON.stringify(window.EPCInkDensity.cast(o.toObject()))!==JSON.stringify(castEdit.axes))throw Error('原版未确认图层去色偏保存');
    if(nextPlateRole!==undefined&&window.EPCPlanarInk.plateRole(o.toObject())!==nextPlateRole)throw Error('原版未确认图层墨版保存');
    if(nextTranslucent!==undefined){
     const stored=window.EPCPlanarInk.settings(o.toObject());
     if((stored.translucent?(stored.translucentMedia||'standard'):false)!==nextTranslucent)throw Error('原版未确认半透明模式保存');
    }
    ed.canvas.requestRenderAll();status('当前图层的墨路已保存，可使用原版保存、撤销和重做。');
   }finally{working=false;}
  }
  async function beforeExport(){if(disposed)return;const needed=hasCustom();for(const o of layers())serialize(o);if(hasPlanar()){const state=await readSettings();if(!state.planarGradientSupported)throw Error('平面渐变组件版本不兼容，请安装完整新版');const visit=o=>{
   if(o.visible===false||o._skipPrint)return;
   const p=window.EPCPlanarInk;
   if(p.settings(o).translucent){
    const issue=p.translucentIssue(o);
    if(issue)throw Error((o.name||o.id||'当前图层')+'：'+issue);
   }
   if(p.custom(o)&&!p.flat(o))throw Error('此图层的墨量设置需要平面图片、矩形色块或文字图层，请检查工艺');
   for(const c of o.getObjects?.()||[])visit(c);
  };layers().forEach(visit);}if(hasDensity()){const state=await readSettings();if(!state.densityPolicySupported)throw Error('当前原生组件尚未更新到比例控制版本，请关闭 AnkerMake 后安装完整新版');}
   if(editorOnly){
    armed=false;
    const plan=editorPlan();
    if(plan.issue)throw Error(plan.issue);
    return;
   }
   await api('/ink/policy/arm',{enabled:needed});armed=needed;
  }
  const hasDensity=()=>{const has=o=>o.visible!==false&&!o._skipPrint&&(window.EPCInkDensity?.custom(o)||(o.getObjects?.()||[]).some(has));return layers().some(has);};
  const hasPlanar=()=>{const has=o=>o.visible!==false&&!o._skipPrint&&(window.EPCPlanarInk?.custom(o)||(o.getObjects?.()||[]).some(has));return layers().some(has);};
  function hasTranslucent(){
   const visit=o=>o.visible!==false&&!o._skipPrint&&
    (window.EPCPlanarInk?.settings(o).translucent||(o.getObjects?.()||[]).some(visit));
   return layers().some(visit);
  }
  function castObject(id){
   const o=selected();
   if(!o||o.id!==id||o.type==='group'||o.type==='activeSelection')throw Error('请选择要调色的单个图层');
   return o;
  }
  function getCast(id){return window.EPCInkDensity.cast(castObject(id));}
  function setCast(id,values){
   const object=castObject(id),axes=window.EPCInkDensity.validateCast(values);
   return set(value(object),undefined,undefined,{axes});
  }
  function getPlateRole(id){return window.EPCPlanarInk.plateRole(castObject(id));}
  function setPlateRole(id,role){
   const object=castObject(id);
   return set(value(object),undefined,undefined,undefined,window.EPCPlanarInk.validatePlateRole(role));
  }
  function setTranslucent(id,enabled,medium='standard'){
   const object=castObject(id);
   if(medium==='roll')medium='standard'; // Existing 0.8.8.9 callers.
   if(typeof enabled!=='boolean'||!['standard','dtf'].includes(medium))throw Error('请选择普通、半透明或 DTF 半透明');
   return set(value(object),undefined,undefined,undefined,undefined,enabled?medium:false);
  }
  const apiObject={readSettings,editorPlan,allowComposite,checkPacket,getCast,setCast,getPlateRole,setPlateRole,setTranslucent,hasTranslucent,hasPlanar,planar:o=>window.EPCPlanarInk.settings(o),setPlanar:v=>set(value(selected()),undefined,v),selected,value,set,customLayers,hasCustom,hasDensity,density:o=>window.EPCInkDensity?.value(o)||[100,100,100,100],setDensity:rates=>set(value(selected()),rates),beforeExport,policy,attach,record,inherit,async attachCanvas(c,src,color=true){if(!color)return src;return attach(src,await policy(c));},get working(){return working},get armed(){return armed},dispose(){disposed=true;}};
  window.__EPC_LAYER_INK=apiObject;for(const o of layers())serialize(o);
  const liveCanvas=host.editor()?.canvas;
  const added=e=>{if(e?.target&&!String(e.target.id||'').toLowerCase().includes('workspace'))serialize(e.target);};
  const selection=e=>{for(const o of e?.selected||[])serialize(o);};
  liveCanvas?.on?.('object:added',added);liveCanvas?.on?.('selection:created',selection);liveCanvas?.on?.('selection:updated',selection);
  const dispose=apiObject.dispose;apiObject.dispose=()=>{liveCanvas?.off?.('object:added',added);liveCanvas?.off?.('selection:created',selection);liveCanvas?.off?.('selection:updated',selection);dispose();};
  return apiObject;
 }
 window.EPCLayerInk={install,value,serialize,combine,pack,unpackPolicy,readPolicy,rotatePolicy,policy,attach,inherit};
})();
