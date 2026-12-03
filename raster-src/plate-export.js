/* Registered grayscale TIFF pages in C, M, Y, K, W order. Ink values are 0..255. */
(() => {
 'use strict';
 const names=['C','M','Y','K','W'];
 function tiff({width,height,planes},dpi){
  const count=width*height;
  if(!Number.isSafeInteger(count)||count<1||!Number.isInteger(dpi)||dpi<1)throw Error('墨版尺寸或分辨率无效');
  const entries=15,dirSize=2+12*entries+4,rational=8+dirSize*names.length;
  const payload=rational+8,stride=count+(count%2);
  if(payload+stride*names.length>0xffffffff)throw Error('分版文件超出 TIFF 尺寸范围');
  const header=new ArrayBuffer(payload),v=new DataView(header);
  const short=(p,n)=>v.setUint16(p,n,true),long=(p,n)=>v.setUint32(p,n,true);
  short(0,0x4949);short(2,42);long(4,8);long(rational,dpi);long(rational+4,1);
  const parts=[header];
  for(const [i,name] of names.entries()){
   const data=planes[name];if(!(data instanceof Uint8Array)||data.length!==count)throw Error('墨版数据不完整：'+name);
   const dir=8+i*dirSize;short(dir,entries);let at=dir+2;
   function entry(tag,type,n,value){
    short(at,tag);short(at+2,type);long(at+4,n);long(at+8,value);at+=12;
   }
   entry(256,4,1,width);entry(257,4,1,height);entry(258,3,1,8);
   entry(259,3,1,1);entry(262,3,1,0); // WhiteIsZero: dense ink appears dark in a plate viewer.
   entry(273,4,1,payload+i*stride);entry(277,3,1,1);entry(278,4,1,height);
   entry(279,4,1,count);entry(282,5,1,rational);entry(283,5,1,rational);
   entry(284,3,1,1);entry(285,2,2,name.charCodeAt(0));entry(296,3,1,2);
   entry(297,3,2,i+(names.length<<16));
   long(at,i===names.length-1?0:dir+dirSize);parts.push(data);
   if(stride>count)parts.push(new Uint8Array(1));
  }
  return new Blob(parts,{type:'image/tiff'});
 }
 async function save({host,finish}){
  const editor=host.editor(),project=host.project(),original=editor?.canvas;
  if(!original||!project)throw Error('请先打开画布');
  const workspace=original.getObjects().find(o=>/workspace/i.test(String(o.id||'')));
  if(!workspace||workspace.angle||workspace.skewX||workspace.skewY)throw Error('无法确定当前画布的纸面边界');
  const w=workspace.width*workspace.scaleX,h=workspace.height*workspace.scaleY;
  const center=workspace.getCenterPoint(),sourceDpi=Number(host.dpi()),dpi=300;
  if(![w,h,sourceDpi].every(n=>Number.isFinite(n)&&n>0)||![center.x,center.y].every(Number.isFinite))throw Error('无法确定当前画布的物理尺寸');
  const width=Math.round(w*dpi/sourceDpi),height=Math.round(h*dpi/sourceDpi);
  if(width<1||height<1||width*height>16*1024*1024)throw Error('当前五版导出支持单页 1600 万像素，请缩小纸面范围');
  const scene={width:w,height:h,viewportTransform:[1,0,0,1,w/2-center.x,h/2-center.y],
   clipPath:original.clipPath,backgroundImage:original.backgroundImage,overlayImage:original.overlayImage,
   getWidth:()=>w,getHeight:()=>h,getObjects:()=>original.getObjects().filter(o=>o!==workspace)};
  const name='PhotoHub-CMYKW.tif';
  let file;
  if(typeof window.showSaveFilePicker==='function'){
   try{file=await window.showSaveFilePicker({suggestedName:name,types:[{description:'五页分色 TIFF',accept:{'image/tiff':['.tif']}}]});}
   catch(error){if(error.name==='AbortError')return false;if(error.name!=='SecurityError'&&error.name!=='NotAllowedError')throw error;}
  }
  if(await finish()===false||host.editor()!==editor||host.project()!==project)throw Error('项目已变化，请重新导出');
  if(original.getActiveObject?.()?.type==='activeSelection')throw Error('请退出多选，以便按各图层的纸面位置导出');
  const nativeRender=window.EPCComposition?.renderNative;
  const result=await window.EPCMappedPlates.render(scene,{width,height,render:nativeRender});
  if(host.editor()!==editor||host.project()!==project)throw Error('项目已变化，请重新导出');
  const blob=tiff(result,dpi);
  if(file){
   const stream=await file.createWritable();
   try{await stream.write(blob);await stream.close();}catch(error){try{await stream.abort();}catch{}throw error;}
  }else{
   const link=document.createElement('a'),url=URL.createObjectURL(blob);
   link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  return {width,height,dpi,written:!!file};
 }
 window.EPCPlateExport={tiff,save};
})();
