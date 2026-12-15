/* PhotoHub 0.8.8.15. Verified editor modules only. */
/* Version-checked adapters for the installed online editor. Original source stays on its server. */
(()=>{
const profiles=[
 {print:'PrintFileLayerManager-emMpUQft.js',gray:'printCanvasUtil-BGHFT_Zz.js',packet:'src-CeiAY1Ls.js'},
 {print:'PrintFileLayerManager-CxXRHlrQ.js',gray:'printCanvasUtil-BJGZdxl9.js',packet:'src-OddYZXyi.js'},
 {print:'PrintFileLayerManager-BSYwaey3.js',gray:'printCanvasUtil-DCnatMjR.js',packet:'src-DUDi_LrV.js'}
];
const expected={
 'src-DUDi_LrV.js':'31e975beaa10040e87ef3299f120712c5f9d2cd0605a86b9a49d63cd3fbea11c',
 'printCanvasUtil-DCnatMjR.js':'64295f83f8d41ec6297f5cbd8cf95abccc81e1821ad724d91799808281330669',
 'PrintFileLayerManager-BSYwaey3.js':'ac1bd048a8881969fc677846a83ff8087be010b00c192a7224b8a5ce5e1d46b7',
 'PrintFileLayerManager-emMpUQft.js':'602185844d03d385f6009735631245983fd39ced6949e0cf57679cc88eeb77e4',
 'printCanvasUtil-BGHFT_Zz.js':'c9eff7b02a982f4d6775a25258b18823184b701d72d31db65f6c16c2e2aac63c',
 'src-CeiAY1Ls.js':'fe3d1aa08e10473756c2b7171f346dd4cb39f9b6216ae4f9d7b619ad90eab7eb',
 'PrintFileLayerManager-CxXRHlrQ.js':'ce61bbde985ef8c389b3069dfb528f94395352f6a23f77facb2b623d9eeae41c',
 'printCanvasUtil-BJGZdxl9.js':'f73320a0020d2197786bf7df4a389dd8b2086164c762acd9cb2034509924ce42',
 'src-OddYZXyi.js':'0d5d8770f045db9ab2b4ff617bdadd39edf50dd99105b57cde417f785ea09f53'
};
const patches={
 'printCanvasUtil-BGHFT_Zz.js':[
 ['if(t!==g.GLOSS&&t!==g.GILD&&!e.textureType)continue;',"if(window.__EPC_COMPOSITION.sync().mode!=='top')continue;"],
 ['await Ce(r,()=>{Q.renderInCropCoords(r,w,p,m)}),e+1<i.length','await window.EPCComposition.renderNative(r,w,c=>Q.renderInCropCoords(r,c,p,m)),await window.__EPC_COMPOSITION.own(w,r,c=>window.EPCComposition.renderNative(r,c,d=>Q.renderInCropCoords(r,d,p,m))),e+1<i.length'],
 ['e.globalCompositeOperation=`destination-out`,await Ce(e,()=>{Q.contourClipPathRender(e,w)}),e.globalCompositeOperation=`source-over`','await window.__EPC_COMPOSITION.erase(w,e,c=>window.EPCComposition.renderNative(e,c))'],
 ['n.imgComplete=!0,_.drawImage(O,w,T,E,D),O.close()','n.imgComplete=!0,window.__EPC_COMPOSITION.merge(_,O,w,T,E,D),O.close()'],
 ['if(v||(y=``),y&&!e){',"if((window.__EPC_COMPOSITION.sync().mode==='top'||v)||(y=``),y&&!e&&window.__EPC_COMPOSITION.sync().mode!=='top'){"]
 ],
 'src-CeiAY1Ls.js':[
 ['o.reverse(),t.rollSegmentSizes&&t.rollSegmentSizes.reverse();','const epcRollOrder=window.EPCRollPacket.order(o,t.rollSegmentSizes);o=epcRollOrder.cuts;if(epcRollOrder.sizes)t.rollSegmentSizes=epcRollOrder.sizes;'],
 ['let a=r.toDataURL();return r.width=0,r.height=0,r.remove(),a','let a=r.toDataURL();r.width=0,r.height=0,r.remove();return window.EPCLayerInk?await window.EPCLayerInk.rotatePolicy(e,a,true):a'],
 ['t.dataMaskUrl&&=await K(t.dataMaskUrl)),t.dataUrl)', 't.dataMaskUrl&&=await K(t.dataMaskUrl)),await window.EPCRollContone.translucent(t,i.printLayerData[e],{roll:T,is3dPrint:i.is3dPrint,job:i}),T&&!i.is3dPrint&&t.dataUrl&&t.dataMaskUrl&&await window.EPCRollContone?.backedWhite(t,i.printLayerData[e]),t.dataUrl)'],
 // Read the dimensions of the exact PNG bytes already written into the TAR.
 // Validate segment rasters without rewriting whole-job device geometry.
 // A desktop RIP fixture does not establish the device protocol contract.
 ['C.print_file=d;let E=``;','C.print_file=d;await window.__EPC_LAYER_INK?.checkPacket?.(n,i,T);await window.EPCRollContone.prepareTranslucent(n,i,T);let epcPacketImages=[],E=``;'],
 ['if(w.append(r,o),C.dataUrl_fileSize=o.length/1024','if(w.append(r,o),T&&window.__EPC_PRINT_PIPELINE?.mode===`optimized`&&epcPacketImages.push(window.EPCRollPacket.imageSize(o)),C.dataUrl_fileSize=o.length/1024'],
 ['let D=JSON.parse(JSON.stringify(i));D.printLayerData.forEach','let D=JSON.parse(JSON.stringify(i));if(T&&window.__EPC_PRINT_PIPELINE?.mode===`optimized`){if(!window.EPCRollPacket)throw Error(`卷材分段几何保护尚未加载，未生成打印包`);D=window.EPCRollPacket.normalize(D,epcPacketImages,{roll:true,mode:`optimized`});}D.printLayerData.forEach']
 ],
 'PrintFileLayerManager-emMpUQft.js':[
 // The original probe allocates the entire object's bounds at print DPI,
 // even for one roll segment. Long images exceed the browser canvas limit;
 // that lost context is then reused for the ink mask. Probe only the visible
 // intersection, with the same pixel scale and object position. Print pixels,
 // segment dimensions and craft settings are not changed by this check.
 ['let t=Math.ceil(v),n=Math.ceil(y),r=a.getCanvas(t,n)','let epcRollOptimized=window.__EPC_PRINT_PIPELINE?.mode===`optimized`;if(!epcRollOptimized&&(v>32767||y>32767||v*y>268435456))throw Object.assign(Error(`图片超出原版打印生成范围，请在打印箭头中选择“超限图片优化算法”；未下发打印任务`),{photoHubPrintPipeline:true});let t=Math.ceil(epcRollOptimized?D:v),n=Math.ceil(epcRollOptimized?ee:y);if(t>32767||n>32767||t*n>268435456)throw Object.assign(Error(`当前打印段超过画布能力，未生成空数据；请检查打印段尺寸`),{photoHubPrintPipeline:true});let r=a.getCanvas(t,n)'],
 ['c.translate(-h,-_),e.render(c)','c.translate(epcRollOptimized?-S:-h,epcRollOptimized?-w:-_),e.render(c)'],
 ['let l=Math.max(0,-h),u=Math.max(0,-_),d=Math.min(s.width-l,D),f=Math.min(s.height-u,ee)','let l=epcRollOptimized?0:Math.max(0,-h),u=epcRollOptimized?0:Math.max(0,-_),d=Math.min(s.width-l,D),f=Math.min(s.height-u,ee)']
 ]
};
// The new bundle preserves these exact patch anchors and public class exports.
// Every source still passes its own full SHA and every anchor count at runtime.
patches[profiles[1].print]=patches[profiles[0].print];
patches[profiles[1].gray]=patches[profiles[0].gray];
patches[profiles[1].packet]=patches[profiles[0].packet];
// Map only reviewed literals in our adapter templates. Vendor code is matched exactly.
function adaptTemplates(kind, pairs) {
 return patches[profiles[0][kind]].map(row => row.map(text => {
  for (const [from, to] of pairs) text = text.replaceAll(from, to);
  return text;
 }));
}
patches[profiles[2].print]=adaptTemplates('print', [['?ee:y','?O:y'],['height-u,ee','height-u,O']]);
patches[profiles[2].gray]=adaptTemplates('gray', [
 ['(r,w,','(r,C,'],['own(w,','own(C,'],['(e,w)','(e,C)'],['erase(w,','erase(C,'],['O,w,T,E,D','O,C,w,E,D']
]);
patches[profiles[2].packet]=adaptTemplates('packet', [
 ['K(t.dataMaskUrl)','J(t.dataMaskUrl)'],['roll:T','roll:w'],['),T&&','),w&&'],['if(T&&','if(w&&'],
 ['C.print_file','S.print_file'],['n,i,T)','n,i,w)'],['w.append','C.append'],['C.dataUrl_fileSize','S.dataUrl_fileSize']
]);
const moduleCache=new Map();
function compile(name,source,url){
 let code=source;
 for(const[old,next]of patches[name]){if(code.split(old).length!==2)throw Error('原版工艺接口校验失败');code=code.replace(old,next);}
 if(name.startsWith('Print')){
  const probeCatch='catch(e){return p.errorPc(`====checkColorRender: error detecting pixel====`,e),';
  if(code.split(probeCatch).length!==2)throw Error('原版打印尺寸错误接口校验失败');
  code=code.replace(probeCatch,'catch(e){if(e?.photoHubPrintPipeline)throw e;return p.errorPc(`====checkColorRender: error detecting pixel====`,e),');

  const current=name===profiles[2].print;
  const records=current?/await P\.contourClipPathRenderCp\((\w+),(\w+),J\)/g:/await F\.contourClipPathRenderCp\((\w+),(\w+),K\)/g;
  const canvas=current?'J':'K';
  if([...code.matchAll(records)].length!==10)throw Error('原版墨路绘制顺序接口校验失败');
  code=code.replace(records,(call,obj,ctx)=>'(await window.EPCRollPacket.render('+obj+','+ctx+','+canvas+',()=>'+call.slice(6)+'),window.__EPC_LAYER_INK?.record('+canvas+','+obj+'))');
  const clone='t({canvas:_,workspace:n})';if(code.split(clone).length!==2)throw Error('原版墨路图层继承接口校验失败');code=code.replace(clone,'t({canvas:window.EPCRollPacket.prepareCanvas(window.__EPC_LAYER_INK?.inherit(_)||_),workspace:n})');
  // Capture the original flat-layer geometry before the native spot masks
  // are processed. Carry the expected media outside the serialized job config.
  const input=current?'q':'G', output=current?'Q':'$';
  const ordinary=current?'Z=q.toDataURL({format:`png`}),$.url_file_size=M(Z),q.dispose()':'se=G.toDataURL({format:`png`}),ce.url_file_size=j(se),G.dispose()';
  if(code.split(ordinary).length!==3)throw Error('原版普通打印墨路接口校验失败');
  const capture='epcInkPolicy=window.EPCRollContone.remember(r,await window.EPCLayerInk.policy('+input+'))';
  const [encode,stats,dispose]=ordinary.split(',');
  code=code.replace(ordinary,()=>[encode,capture,stats,dispose].join(','));
  code=code.replace(ordinary,()=>encode+';try{'+capture+'}catch(error){'+dispose+';t(error);return}'+stats+','+dispose);
  for(const anchor of ['{...r,dataUrl:g}','{...r,dataUrl:h}']){
   if(code.split(anchor).length!==2)throw Error('原版普通墨版传递接口校验失败');
   code=code.replace(anchor,anchor.slice(0,-1)+',photoHubTranslucentExpected:window.EPCRollContone.expected(r)}');
  }
  function replaceOnce(anchor,replacement){
   if(code.split(anchor).length!==2)throw Error('原版墨路输出接口校验失败');
   code=code.replace(anchor,()=>replacement);
  }
  const declaration=current?'var Z=``,Q=``,':'var se=``,$=``,';
  replaceOnce(declaration,'var epcInkPolicy,'+declaration.slice(4));
  const report='T.addStatisticalEvent(c.dev_print_generate,E),';
  replaceOnce(report+output+'}return p.infoPC',report+'epcInkPolicy?await window.EPCLayerInk.attach('+output+',epcInkPolicy):'+output+'}return p.infoPC');
  replaceOnce(report+'e('+output+')})}async sharpenImage',report+'Promise.resolve(epcInkPolicy?window.EPCLayerInk.attach('+output+',epcInkPolicy):'+output+').then(e,t)})}async sharpenImage');
  const color='E.originalHasContentColorRightList=w,p.infoPC(`getPrintImgRet =end====11111 =color`,g,v);';
  const flags=current?'let ee=this.canvasContentFlags(a,25);':'let N=';
  replaceOnce(color+flags,color+'let epcInkPolicy;try{epcInkPolicy=await window.EPCLayerInk.policy('+canvas+',Z,Q)}catch(error){t(error);return}'+flags);
  const mask=current?'H':'V';
  replaceOnce('e({dataMaskURL:'+mask+',dataColorURL:L})','Promise.resolve(window.EPCLayerInk.attach(L,epcInkPolicy)).then(dataColorURL=>e({dataMaskURL:'+mask+',dataColorURL,photoHubTranslucentExpected:!!epcInkPolicy?.translucent}),t)');
  const pair='dataUrl:h.dataColorURL,dataMaskUrl:h.dataMaskURL';if(code.split(pair).length!==2)throw Error('原版分区墨路遮罩接口校验失败');code=code.replace(pair,pair+',photoHubTranslucentExpected:h.photoHubTranslucentExpected');
 }
 code=code.replace(/((?:from\s*|import\s*(?:\(\s*)?)\s*)(['"`])(\.\/?[^'"`]+)\2/g,(_,prefix,q,relative)=>prefix+q+new URL(relative,url).href+q).replaceAll('import.meta.url',JSON.stringify(url));
 if(name.startsWith('printCanvasUtil'))code+='\nexport async function EPCRender(obj,ctx,render){const cache=obj.objectCaching;obj.objectCaching=false;try{return await Ce(obj,()=>render?render(ctx):Q.contourClipPathRenderCp(obj,ctx));}finally{obj.objectCaching=cache;}}';
 return code;
}
async function patched(name){
 if(moduleCache.has(name))return moduleCache.get(name);
 const resources=performance.getEntriesByType('resource').map(r=>r.name);const sameAsset=u=>{try{const p=new URL(u);return p.origin===location.origin&&profiles.some(profile=>p.pathname.endsWith('/'+profile.gray));}catch{return false;}};
 const url=resources.find(u=>{try{const p=new URL(u);return p.origin===location.origin&&p.pathname.endsWith('/'+name);}catch{return false;}})||(()=>{const base=resources.find(sameAsset);return base?new URL(name,base).href:null;})();
 if(!url||new URL(url).origin!==location.origin)throw Error('当前编辑器版本尚不支持工艺合成。');
 const response=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('原版工艺模块读取失败');const source=await response.text(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source)))].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==expected[name])throw Error('原版工艺模块版本已变化，已停止接入以免计算错误。');
 const code=compile(name,source,url);
 const blob=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{const original=await import(url),modified=await import(blob);const result={original,modified};moduleCache.set(name,result);return result;}finally{URL.revokeObjectURL(blob);}

}
async function prepare(){
 const urls=performance.getEntriesByType('resource').map(r=>r.name);
 const candidates=profiles.filter(profile=>urls.some(url=>{try{const p=new URL(url);return p.origin===location.origin&&p.pathname.endsWith('/'+profile.gray);}catch{return false;}}));
 if(candidates.length!==1)throw Error('当前工艺模块版本未验证或存在冲突。');
 const profile=candidates[0];
 const print=await patched(profile.print),preview=await patched(profile.gray),printPackage=await patched(profile.packet);
 window.EPCComposition.renderNative=preview.modified.EPCRender;
 return {print,preview,printPackage,install(controller){
  const restores=[];
  function copy(original,modified){if(!original?.prototype||!modified?.prototype)throw Error('原版工艺类接口不匹配');const proto=original.prototype;for(const name of Object.getOwnPropertyNames(modified.prototype)){if(name==='constructor')continue;const old=Object.getOwnPropertyDescriptor(proto,name);Object.defineProperty(proto,name,Object.getOwnPropertyDescriptor(modified.prototype,name));restores.push(()=>{if(old)Object.defineProperty(proto,name,old);else delete proto[name];});}}
  // All methods in each class share one lexical cancellation/cache state.
  // Project/account managers are imported from the original shared modules.
  const grayKey=profile===profiles[2]?'m':'p';
  const pairs=[
   [printPackage,'n',['uploadTarForPc']],
   [preview,grayKey,['getCanvasGrayImgOf3dRelief']],
   [print,'t',['getPrintImgRet','getPrintImgRetCus','fillGrayImgDataUrl']]
  ];
  for(const [module,key,methods] of pairs){
   for(const version of [module.original,module.modified]){
    if(!methods.every(name=>typeof version[key]?.prototype?.[name]==='function'))throw Error('原版工艺类接口校验失败');
   }
  }
  const restoreAll=()=>{for(const restore of restores.reverse())restore();};
  try{
  copy(printPackage.original.n,printPackage.modified.n);
  copy(preview.original[grayKey],preview.modified[grayKey]);
  copy(print.original.t,print.modified.t);
  const proto=print.original.t.prototype,grayProto=preview.original[grayKey].prototype;
  for(const method of ['getPrintImgRet','getPrintImgRetCus']){const next=proto[method];proto[method]=async function(...args){const pipeline=window.__EPC_PRINT_PIPELINE;pipeline?.begin();try{await window.__EPC_LAYER_INK?.beforeExport();return await next.apply(this,args);}finally{pipeline?.end();}};}
  const fill=proto.fillGrayImgDataUrl;proto.fillGrayImgDataUrl=async function(...args){controller.snapshot();if(controller.sync().mode==='top')controller.validate();return fill.apply(this,args);};
  const calc=grayProto.getCanvasGrayImgOf3dRelief;grayProto.getCanvasGrayImgOf3dRelief=async function(...args){controller.snapshot();if(controller.sync().mode==='top')controller.validate();try{const result=await calc.apply(this,args);window.dispatchEvent(new CustomEvent('epc-composition-calculated',{detail:{success:true,revision:controller.revision}}));return result;}catch(e){window.dispatchEvent(new CustomEvent('epc-composition-calculated',{detail:{success:false,error:e.message}}));throw e;}};
  return restoreAll;
  }catch(error){restoreAll();throw error;}
 }};
}

window.EPCComposition.prepare=prepare;
})();
