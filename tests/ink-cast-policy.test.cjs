const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

(async () => {
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage();
  for(const file of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js']){
   await page.addScriptTag({path:path.resolve(file)});
  }
  const result=await page.evaluate(async()=>{
   const same=(got,want,label)=>{
    if(JSON.stringify(got)!==JSON.stringify(want))throw Error(label+' '+JSON.stringify({got,want}));
   };
   async function rejects(fn,pattern){
    try{await fn();}catch(e){if(pattern.test(e.message))return;throw e;}
    throw Error('Expected rejection '+pattern);
   }
   const history=[],apiCalls=[],samples=[0,64,128,192,255];
   class ImageLayer {
    constructor(id,left){
     Object.assign(this,{id,left,top:0,width:5,height:2,type:'image',visible:true,opacity:1,
      customInkModeConfig:{configs:[{nativeCraft:'flat'}]}});
     this.bitmap=document.createElement('canvas');this.bitmap.width=5;this.bitmap.height=2;
     const ctx=this.bitmap.getContext('2d'),data=ctx.createImageData(5,2);
     for(let i=0;i<10;i++){
      const gray=samples[i%5];data.data.set([gray,gray,gray,255],4*i);
     }
     ctx.putImageData(data,0,0);
    }
    toObject(){return {id:this.id,type:this.type,customInkModeConfig:this.customInkModeConfig};}
    getBoundingRect(){return {left:this.left,top:0,width:this.width,height:this.height};}
    calcTransformMatrix(){return [1,0,0,1,this.left+this.width/2,this.height/2];}
   }
   ImageLayer.prototype.toJSON=ImageLayer.prototype.toObject;
   const a=new ImageLayer('A',0),b=new ImageLayer('B',5);
   let active=a,gate,release,entered;
   const scene={width:10,height:2,getObjects:()=>[a,b],getActiveObject:()=>active,requestRenderAll(){}};
   const editor={canvas:scene,async executeCommand(name,args){
    if(name!=='propertyCommand')throw Error('Unexpected host action '+name);
    const [id]=args.ids,object=scene.getObjects().find(o=>o.id===id);
    const assign=values=>{for(const [i,k] of args.properties.entries())object[k]=values[id][i];};
    const command={undo:()=>assign(args.oldValues),redo:()=>assign(args.newValues)};
    assign(args.newValues);history.push(command);return command;
   }};
   async function maybeWait(stage){if(gate===stage){gate=null;entered();await new Promise(resolve=>{release=resolve;});}}
   const host={editor:()=>editor,project:()=>'cast-regression'};
   window.__EPC_APP={actions:{finish:{run:async()=>{await maybeWait('finish');return true;}}}};
   const ink=EPCLayerInk.install({host,status(){},api:async p=>{
    apiCalls.push(p);if(p!=='/ink/status')throw Error('Unexpected API '+p);
    await maybeWait('status');
    return {ready:true,busy:false,densityPolicySupported:true,planarGradientSupported:true};
   }});
   window.EPCComposition={async renderNative(o,ctx){ctx.drawImage(o.bitmap,o.left,o.top);}};
   const keys=EPCInkDensity.castKey,originalPixels=[a.bitmap.toDataURL(),b.bitmap.toDataURL()];
   same(a.customInkModeConfig,{configs:[{nativeCraft:'flat'}]},'reading does not add correction to old files');
   const roleKey=EPCPlanarInk.plateKey;
   same(ink.getPlateRole('A'),'auto','legacy layer has automatic plate routing');
   same(roleKey in a.customInkModeConfig,false,'reading an old project must not add a role');
   await ink.setPlateRole('A','k');
   const plateChange=history.at(-1);
   same(ink.getPlateRole('A'),'k','assigned ink plate');
   const savedPlate=JSON.parse(JSON.stringify(a.toJSON()));
   same(EPCPlanarInk.plateRole(Object.assign(new ImageLayer('R',0),savedPlate)),'k','plate survives project reopen');
   same(ink.hasPlanar(),true,'setting a plate alone activates six-channel policy');
   same(b.customInkModeConfig[roleKey],undefined,'sibling routing remains automatic');
   await plateChange.undo();same(roleKey in a.customInkModeConfig,false,'undo removes previously absent key');
   await plateChange.redo();same(ink.getPlateRole('A'),'k','redo restores plate');
   await rejects(()=>ink.setPlateRole('B','cmy'),/单个图层/);
   await rejects(()=>ink.setPlateRole('A','invalid'),/墨版/);
   for(const stage of ['finish','status']){
    active=a;gate=stage;const waiting=new Promise(r=>{entered=r;});
    const length=history.length,request=ink.setPlateRole('A','cmy');await waiting;
    active=b;release();await rejects(()=>request,/所选图层/);
    same(history.length,length,'stale plate edit cannot change either layer');
    same(ink.getPlateRole('B'),'auto','new selection unchanged');
    active=a;same(ink.getPlateRole('A'),'k','original selection unchanged');
   }
   await ink.setPlateRole('A','auto');
   same(roleKey in a.customInkModeConfig,false,'automatic routing removes explicit role');
   same(ink.hasCustom(),false,'switching back restores native policy');
   same(ink.getCast('A'),[0,0,0],'legacy neutral default');
   same(await ink.policy(scene),null,'legacy default leaves native PNG policy absent');
   const values=[50,-25,0];await ink.setCast('A',values);values[0]=99;
   const first=history.at(-1);
   same(ink.getCast('A'),[50,-25,0],'detached input axes');
   const saved=JSON.parse(JSON.stringify(a.toJSON())),reopened=Object.assign(new ImageLayer('reopened',0),saved);
   same(EPCInkDensity.cast(reopened),[50,-25,0],'project JSON roundtrip');
   same(saved.customInkModeConfig.configs,[{nativeCraft:'flat'}],'native craft survives');
   await first.undo();same(keys in a.customInkModeConfig,false,'undo removes absent key exactly');
   await first.redo();same(ink.getCast('A'),[50,-25,0],'redo first adjustment');
   await ink.setCast('A',[0,0,0]);const reset=history.at(-1);
   same(keys in a.customInkModeConfig,false,'reset removes metadata');
   await reset.undo();same(ink.getCast('A'),[50,-25,0],'undo reset');
   await reset.redo();same(keys in a.customInkModeConfig,false,'redo reset');
   for(const stage of ['finish','status']){
    active=a;gate=stage;const waiting=new Promise(r=>{entered=r;});
    const length=history.length;const request=ink.setCast('A',[1,2,3]);await waiting;
    active=b;release();await rejects(()=>request,/所选图层/);
    same(history.length,length,'stale command must not enter undo history');
    same(EPCInkDensity.cast(a),[0,0,0],'no write to old selection');
    same(ink.getCast('B'),[0,0,0],'no write to new selection');
   }
   await rejects(()=>ink.setCast('A',[4,5,6]),/单个图层/);
   active={id:'group',type:'group'};await rejects(()=>ink.setCast('group',[4,5,6]),/单个图层/);
   active={id:'multiple',type:'activeSelection'};await rejects(()=>ink.setCast('multiple',[4,5,6]),/单个图层/);
   active=a;
   for(const invalid of [[0,0,101],[-101,0,0],[0.25,0,0],[0,0]])await rejects(()=>ink.setCast('A',invalid),/整数|三个/);
   await ink.setDensity([80,60,40,82]);
   const baseImage=document.createElement('canvas');baseImage.width=scene.width;baseImage.height=scene.height;
   const ctx=baseImage.getContext('2d');ctx.drawImage(a.bitmap,0,0);ctx.drawImage(b.bitmap,5,0);
   const baseUrl=baseImage.toDataURL(),bytes=async url=>new Uint8Array(await(await fetch(url)).arrayBuffer());
   const originalPNG=await bytes(baseUrl);
   // Decode the document framing independently of the production density reader.
   async function readPacket(url,tag,channels,original){
    const png=await bytes(url),view=new DataView(png.buffer);let hits=0,decoded,packed;
    const base=Array.from(png.subarray(0,8));
    for(let loc=8;loc<png.length;){
     const n=view.getUint32(loc),end=loc+12+n;
     const type=String.fromCharCode(...png.subarray(loc+4,loc+8));
     if(type!=='phCm'){base.push(...png.subarray(loc,end));loc=end;continue;}
     hits++;packed=png.subarray(loc+8,loc+8+n);loc=end;
    }
    same(hits,1,'one PhotoHub chunk');same(base,Array.from(original),'source PNG outside ancillary policy unchanged');
    same(String.fromCharCode(...packed.slice(0,4)),tag,'fixed/gradient format');
    const v=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
    same([v.getUint32(4),v.getUint32(8)],[10,2],'asymmetric raster dimensions');
    const mode=v.getUint32(12);
    if(mode===1)decoded=Array.from(packed.subarray(16));
    else{
     same(mode,2,'RLE mode');decoded=[];
     for(let i=16;i<packed.length;i+=4+channels){
      const count=v.getUint32(i),sample=Array.from(packed.subarray(i+4,i+4+channels));
      for(let k=0;k<count;k++)decoded.push(...sample);
     }
    }
    same(decoded.length,20*channels,'all pixels present');
    const verified=(channels===4?EPCInkDensity:EPCPlanarInk).unpack(packed);
    same(Array.from(verified.rates),decoded,'production reader agrees with independent unpack');
    return Array.from({length:20},(_,i)=>decoded.slice(i*channels,(i+1)*channels));
   }
   async function capture(tag,channels,rotate=false){
    const src=await ink.attachCanvas(scene,baseUrl,true),data=await readPacket(src,tag,channels,originalPNG);
    if(rotate){
     const rotatedCanvas=document.createElement('canvas');rotatedCanvas.width=10;rotatedCanvas.height=2;
     const rc=rotatedCanvas.getContext('2d');rc.transform(-1,0,0,-1,10,2);rc.drawImage(baseImage,0,0);
     const rotated=rotatedCanvas.toDataURL();
     same(await readPacket(await EPCLayerInk.rotatePolicy(src,rotated),tag,channels,await bytes(rotated)),
      data.slice().reverse(),'native 180 degree roll orientation');
    }
    return data;
   }
   const directions=[
    [[100,0,0],[0,60,40,82]],[[-100,0,0],[80,0,0,82]],
    [[0,100,0],[80,0,40,82]],[[0,-100,0],[0,60,0,82]],
    [[0,0,100],[80,60,0,82]],[[0,0,-100],[0,0,40,82]],
    [[50,-25,0],[30,60,30,82]]
   ];
   for(const [axes,want] of directions){
    await ink.setCast('A',axes);
    const pixels=await capture('PHL2',4,true);
    pixels.forEach((p,i)=>same(p,i%10<5?want:[100,100,100,100],'PHL2 cast and independent neighbouring layer'));
   }
   for(let mask=0;mask<16;mask++){
    await ink.set(mask);
    const test=(await capture('PHL2',4))[0];
    same(test,[30,60,30,82].map((v,i)=>mask&(1<<i)?v:0),'all sixteen combinations of channel switches');
   }
   await ink.set(15);
   const fields={C:{mode:'luma',min:20,max:80,invert:false},M:{mode:'linear',min:10,max:90,invert:false,a:[0,.5],b:[1,.5]},
    K:{mode:'luma',min:90,max:25,invert:false},W:{mode:'luma',min:20,max:84,invert:false},
    V:{mode:'linear',min:86,max:24,invert:false,a:[0,.5],b:[1,.5]}};
   await ink.setPlanar({version:1,white:100,varnish:100,fields});
   await ink.setCast('A',[0,0,0]);const baseline=await capture('PHL3',6,true);
   await ink.setCast('A',[50,-25,0]);const gradient=await capture('PHL3',6,true);
   for(let i=0;i<gradient.length;i++){
    const x=i%10;
    if(x>=5){same(gradient[i],[255,255,255,255,255,255],'old adjacent layer stays neutral');continue;}
    const t=samples[x]/255,u=(x+.5)/5,byte=p=>Math.round(p*255/100);
    const raw=[20+60*t,10+80*u,40,90-65*t,20+64*t,86-62*u];
    same(baseline[i],raw.map(byte),'uncorrected native gradient');
    same(gradient[i],raw.map((n,c)=>byte(n*[.375,1,.75,1,1,1][c])),'one cast after sampling each native field');
    same(gradient[i].slice(3),baseline[i].slice(3),'K, W and G stay unmodified');
   }
   await ink.set(6);const gated=await capture('PHL3',6);
   for(let i=0;i<20;i++)if(i%10<5){same(gated[i],[0,gradient[i][1],gradient[i][2],0,gradient[i][4],gradient[i][5]],'disabled channels are never reintroduced');}
   let sixWayCases=0;
   for(let spots=0;spots<4;spots++){
    await ink.setPlanar({version:1,white:spots&1?100:0,varnish:spots&2?100:0,fields:{C:fields.C}});
    for(let mask=0;mask<16;mask++){
     await ink.set(mask);const sixWay=await capture('PHL3',6);
     for(let i=0;i<20;i++){
      if(i%10>=5)continue;
      const x=i%10,cyan=(20+60*samples[x]/255)*.375;
      const cmyk=[cyan,60,30,82].map((v,c)=>mask&(1<<c)?Math.round(v*255/100):0);
      same(sixWay[i],[...cmyk,spots&1?255:0,spots&2?255:0],'six-channel on/off combination');
     }
     sixWayCases++;
    }
   }
   same([a.bitmap.toDataURL(),b.bitmap.toDataURL()],originalPixels,'source bitmaps unchanged throughout');
   same(baseImage.toDataURL(),baseUrl,'original colour plane unchanged');
   same(EPCInkDensity.value(a),[80,60,40,82],'editing correction never rewrites source percentages');
   same(b.customInkModeConfig,{configs:[{nativeCraft:'flat'}]},'old neighbour has no saved correction');
   ink.dispose();
   return {axisCases:directions.length,masks:16,sixWayCases,printed:false,statusReads:apiCalls.length};
  });
  assert.equal(result.axisCases,7);assert.equal(result.masks,16);assert.equal(result.sixWayCases,64);
  assert.equal(result.printed,false);assert(result.statusReads>0);
  console.log('PASS native layer history, delayed selection, old projects, signed casts, 16 CMYK masks and 64 six-channel settings, PHL2/PHL3 PNG policies and roll rotation; K/W/G and source artwork preserved.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
