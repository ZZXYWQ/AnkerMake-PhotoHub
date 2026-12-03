const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:360,height:850}});
  await page.setContent('<meta charset="utf-8"><section><div><span>墨水模式</span></div></section>');
  for(const file of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js','payload/ink-control.js']){
   await page.addScriptTag({path:path.resolve(file)});
  }
  await page.evaluate(()=>{
   document.body.classList.add('epc-native-layout');
   class NativeShape {
    constructor(id,left,top,width,height,mask,sub=1,extra={}){
     Object.assign(this,{id,layerId:id+'-layer',_layerName:id,_layerNameCus:id,type:'rect',version:'5.3.0',
      originX:'left',originY:'top',left,top,width,height,scaleX:1,scaleY:1,angle:0,fill:'rgb(0,0,0)',
      stroke:'transparent',strokeWidth:0,rx:0,ry:0,isSVG:true,isBaseShape:true,shapeType:'rectangle',shapeRadius:0,
      visible:true,opacity:1,globalCompositeOperation:'source-over',_skipPrint:false,subPrintModel:sub,colorLayerNum:1,
      whiteLayerNum:sub===4?1:-1,varnishLayerNum:-1,photoHubInkMask:mask,
      customInkModeConfig:{photoHubInkMask:mask,photoHubInkDensity:{version:1,cmyk:mask===8?[0,0,0,100]:[100,0,0,0]},
       photoHubPlanarInk:{version:1,white:sub===4?100:0,varnish:0,fields:{}},configs:[{native:'preserve'}]}},extra);
    }
    getBoundingRect(){return {left:this.left,top:this.top,width:this.width,height:this.height};}
    calcTransformMatrix(){return [1,0,0,1,this.left+this.width/2,this.top+this.height/2];}
    toObject(){return {id:this.id,fill:this.fill,type:this.type,subPrintModel:this.subPrintModel,_skipPrint:this._skipPrint,
     customInkModeConfig:this.customInkModeConfig};}
   }
   window.rects={};function add(o){rects[o.id]=o;return o;}
   add(new NativeShape('K',0,0,5,2,8));add(new NativeShape('base',0,5,15,3,8));
   [0,25,50,75,100].forEach((value,i)=>add(new NativeShape('w'+value,i*3,5,3,3,8,4)));
   add(new NativeShape('skip',6,5,3,3,1,1,{_skipPrint:true}));rects.skip.customInkModeConfig.photoHubPlanarInk.varnish=100;
   add(new NativeShape('photo',15,0,3,2,8,1,{type:'image',isSVG:false}));
   // Saved Studio swatch labels carry an explicit K-only recipe with white and gloss off.
   add(new NativeShape('caption',15,3,3,2,8,1,{type:'text',text:'K 50%',fontFamily:'Microsoft YaHei',
    fontSize:0.8070866141732284,isSVG:false,isBaseShape:false,shapeType:undefined,
    customInkModeConfig:{photoHubInkMask:8,photoHubInkDensity:{version:1,cmyk:[0,0,0,100]},
     photoHubPlanarInk:{version:1,white:0,varnish:0,fields:{}}}}));
   add(new NativeShape('raised',19,0,2,2,8,1,{isRaised:true,thickness:.3,textureType:'pattern'}));
   add(new NativeShape('tag',19,3,2,2,8,1,{_isOutlineTag:true}));
   add(new NativeShape('title',19,3,2,2,8,1,{_isOutlineTitle:true}));
   add(new NativeShape('textureGroup',19,3,2,2,8,1,{_isTextureGroup:true,_skipPrint:true}));
   // These unedited raised/annotation fixtures carry no custom planar policy.
   for(const n of ['raised','tag','title','textureGroup'])delete rects[n].customInkModeConfig.photoHubPlanarInk;
   window.active='K';window.hostWrites=[];window.nativeRenderIds=[];
   window.scene={width:22,height:8,getObjects:()=>Object.values(rects),getActiveObject:()=>rects[active],requestRenderAll(){}};
   const ed={canvas:scene,async executeCommand(name,args){
    if(name!=='propertyCommand'||args.ids.length!==1)throw Error('Unexpected host command');
    const id=args.ids[0],o=rects[id];
    const assign=values=>{args.properties.forEach((p,i)=>{o[p]=values[id][i];});};
    assign(args.newValues);hostWrites.push(id);
    return {undo:()=>assign(args.oldValues),redo:()=>assign(args.newValues)};
   }};
   window.__EPC_APP={actions:{finish:{run:async()=>{
    if(window.delayFinish){window.delayFinish=false;await new Promise(resolve=>{window.finishGate=resolve;});}
    return true;
   }}}};
   window.EPCComposition={async renderNative(o,ctx){
    nativeRenderIds.push(o.id);ctx.fillStyle=o.fill;ctx.fillRect(o.left,o.top,o.width,o.height);
   }};
   EPCInkControl.install({host:{editor:()=>ed,project:()=>'rect-colour-and-white'},status(){},
    api:async endpoint=>{
     if(!['/ink/status','/ink/policy/arm'].includes(endpoint))throw Error('Unexpected route '+endpoint);
     return {ready:true,busy:false,mask:15,layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true};
    }});
  });
  const control=ch=>page.locator('[data-density='+ch+']');
  const slider=ch=>page.locator('[data-density-slider='+ch+']');
  async function select(id){
   await page.evaluate(id=>{window.active=id;return __EPC_INK_UI.read();},id);
   assert.equal(await page.evaluate(()=>__EPC_INK_UI.getState().objectId),id);
  }
  async function write(id,ch,n){
   await select(id);await control(ch).fill(String(n));
   assert.equal(await slider(ch).inputValue(),String(n));await control(ch).press('Tab');
   await page.waitForFunction(({id,ch,n})=>!__EPC_LAYER_INK.working && (ch==='K'?EPCInkDensity.value(rects[id])[3]:EPCPlanarInk.settings(rects[id]).white)===n,{id,ch,n});
  }
  await write('K','K',50);
  for(const percent of [0,25,75])await write('w'+percent,'W',percent);
  await select('w50');
  const rail=await slider('W').boundingBox();
  await page.mouse.move(rail.x+rail.width-2,rail.y+rail.height/2);await page.mouse.down();
  await page.mouse.move(rail.x+rail.width/2,rail.y+rail.height/2,{steps:8});await page.mouse.up();
  await page.waitForFunction(()=>EPCPlanarInk.settings(rects.w50).white===50 && !__EPC_LAYER_INK.working);
  assert.equal(await control('W').inputValue(),'50');
  assert.deepEqual(await page.evaluate(()=>Array.from(new Set(hostWrites)).sort()),['K','w0','w25','w50','w75'].sort());

  for(const [oldLayer,newLayer,ch,requested] of [['w25','w75','W',34],['K','base','K',12]]){
   await select(oldLayer);
   const before=await page.evaluate(()=>Object.values(rects).map(o=>JSON.stringify(o.toObject())));
   await page.evaluate(()=>{window.finishGate=null;window.delayFinish=true;});
   await control(ch).fill(String(requested));await control(ch).press('Tab');
   await page.waitForFunction(()=>typeof window.finishGate==='function');
   await page.evaluate(id=>{window.active=id;window.finishGate();},newLayer);
   await page.waitForFunction(()=>!__EPC_LAYER_INK.working);
   assert.deepEqual(await page.evaluate(()=>Object.values(rects).map(o=>JSON.stringify(o.toObject()))),before);
  }
  await select('photo');assert(!(await control('W').isDisabled()));
  await select('caption');assert(!(await control('W').isDisabled()));
  const textGuard=await page.evaluate(async()=>{
   const o=rects.caption;
   await __EPC_LAYER_INK.beforeExport();
   const initial=JSON.stringify(o.customInkModeConfig);
   o.isRaised=true;
   try{
    try{await __EPC_LAYER_INK.beforeExport();return false;}
    catch(e){if(!/图层工艺|检查工艺/.test(e.message))throw e;}
   }finally{delete o.isRaised;}
   await __EPC_LAYER_INK.beforeExport();
   return __EPC_LAYER_INK.armed && JSON.stringify(o.customInkModeConfig)===initial;
  });
  assert(textGuard,'A raised text object with explicit spot rates must block export');
  for(const id of ['raised','tag','title','textureGroup']){
   await select(id);assert(await control('W').isDisabled(),id+' must not accept planar white');
  }

  const result=await page.evaluate(async()=>{
   const controller=__EPC_LAYER_INK;window.active='K';nativeRenderIds.length=0;
   const policy=await controller.policy(scene);
   if(String.fromCharCode(...policy.slice(0,4))!=='PHL3')throw Error('Missing six-channel policy');
   const blank=document.createElement('canvas');blank.width=scene.width;blank.height=scene.height;
   const url=blank.toDataURL(),encoded=await controller.attach(url,policy);
   const bytes=new Uint8Array(await(await fetch(encoded)).arrayBuffer()),v=new DataView(bytes.buffer);
   let payload=null;
   for(let pos=8;pos<bytes.length;){
    const n=v.getUint32(pos),kind=String.fromCharCode(...bytes.slice(pos+4,pos+8));
    if(kind==='phCm'){if(payload)throw Error('Duplicate layers');payload=bytes.slice(pos+8,pos+8+n);}
    pos+=12+n;
   }
   const {rates,width,height}=EPCPlanarInk.unpack(payload);
   function cell(x,y){return [...rates.slice((y*width+x)*6,(y*width+x+1)*6)];}
   if(String(cell(16,4))!=='0,0,0,255,0,0')throw Error('Flat K-only text gained non-target ink');
   for(let y=0;y<2;y++)for(let x=0;x<5;x++){
    if(String(cell(x,y))!=='0,0,0,128,0,0')throw Error('K-only rectangular swatch gained foreign ink');
   }
   const levels=[0,64,128,191,255];
   for(let y=5;y<8;y++)for(let x=0;x<15;x++){
    const desired=[0,0,0,255,levels[Math.floor(x/3)],0];
    if(String(cell(x,y))!==String(desired))throw Error('Flat W patch or full black base mismatch at '+[x,y]);
   }
   if(nativeRenderIds.some(id=>['skip','tag','title','textureGroup'].includes(id)))throw Error('Object marked for exclusion was rendered');
   const raised=rects.raised,x=raised.left,y=raised.top;
   raised.left=rects.w50.left;raised.top=rects.w50.top;
   let protectedOverlap=false;
   try{await controller.policy({...scene,getObjects:()=>[raised,rects.w50]});}
   catch(e){if(!/浮雕像素/.test(e.message))throw e;protectedOverlap=true;}
   finally{raised.left=x;raised.top=y;}
   const summary={width,height,reportedLevels:levels.map((_,i)=>cell(i*3+1,6)),protectedOverlap,
    skipPreserved:rects.skip._skipPrint===true,sourceColors:[...new Set(Object.values(rects).map(o=>o.fill))],
    nativeBlackCraft:rects.base.toObject().subPrintModel,nativeWhiteCraft:rects.w50.toObject().subPrintModel,
    existingCraft:rects.w50.toObject().customInkModeConfig.configs[0].native};
   __EPC_INK_UI.dispose();return summary;
  });
  assert.equal(result.width,22);assert.equal(result.height,8);assert(result.protectedOverlap);assert(result.skipPreserved);
  assert.deepEqual(result.sourceColors,['rgb(0,0,0)']);assert.equal(result.nativeBlackCraft,1);assert.equal(result.nativeWhiteCraft,4);
  assert.equal(result.existingCraft,'preserve');
  console.log('PASS rectangle fields, original flat text export and raised text rejection, native property history, right-panel edits, selection races, K-only and five W-on-K patches in PHL3.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
