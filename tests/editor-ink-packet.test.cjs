'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  for(const path of ['payload/raster-tools.js','payload/ink-layer.js'])await page.addScriptTag({path});
  const r=await page.evaluate(async()=>{
   window.__EPC_CONFIG={inkBackend:'editor'};
   const w=11*16,h=5*16;
   function canvas(width=w,height=h){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
   const objects=[],mask=canvas(),color=canvas();
   const m=mask.getContext('2d'),ctx=color.getContext('2d');
   function block(x,y,role,lane,level){
    const fill=['#00ffff','#ff00ff','#ffff00','#000000','#ffffff'][lane];
    const rates=[0,0,0,0];if(lane<4)rates[lane]=level;
    const left=x*16,top=y*16;
    const o={type:'rect',fill,width:16,height:16,opacity:1,
     calcTransformMatrix:()=>[1,0,0,1,left+8,top+8],
     getBoundingRect:()=>({left,top,width:16,height:16}),
     render(c){c.fillStyle=fill;c.fillRect(left,top,16,16);},
     customInkModeConfig:{photoHubInkMask:lane<4?1<<lane:0,photoHubPlateRole:role,
      photoHubInkDensity:{version:1,cmyk:rates},photoHubPlanarInk:{version:1,white:lane===4?level:0,varnish:0,fields:{}}}};
    objects.push(o);o.render(ctx);m.fillStyle=lane===4?'#020202':'#010101';m.fillRect(left,top,16,16);
   }
   for(let y=0;y<5;y++)for(let x=0;x<11;x++){
    if(y===4)block(x,y,'k',3,100);
    block(x,y,y===4?'w':y===3?'k':'cmy',y,100-10*x);
   }
   const scene={width:w,height:h,getObjects:()=>objects};
   window.EPCComposition={renderNative:(o,c)=>o.render(c)};
   let id='sample';
   const ctrl=EPCLayerInk.install({host:{editor:()=>({canvas:scene}),project:()=>id},api(){throw Error('unexpected legacy request');}});
   ctrl.allowComposite(true);
   await ctrl.beforeExport();
   const source=await EPCLayerInk.attach(color.toDataURL(),await ctrl.policy(scene));
   const layer={printType:3,maskList:[
    {maskId:1,subPrintModel:1,colorLayerNum:1,whiteLayerNum:-1,varnishLayerNum:-1},
    {maskId:2,subPrintModel:3,colorLayerNum:-1,whiteLayerNum:1,varnishLayerNum:-1}]};
   const part={dataUrl:source,dataMaskUrl:mask.toDataURL()};
   const job={printLayerData:[layer],maskList:layer.maskList.slice()};
   let refused=false;
   try{await ctrl.checkPacket([{...part,dataUrl:color.toDataURL()}],job,true);}catch{refused=true;}
   await ctrl.checkPacket([part],job,true);
   async function read(src){
    const ctx=canvas().getContext('2d');ctx.drawImage(await createImageBitmap(await(await fetch(src)).blob()),0,0);return ctx.getImageData(0,0,w,h).data;
   }
   const rgb=await read(part.dataUrl),ids=await read(part.dataMaskUrl);
   const grids=[];
   for(let y=0;y<5;y++){
    const cells=[];grids.push(cells);
    for(let x=0;x<11;x++){
     const colors=new Set();let white=0;
     for(let v=y*16;v<y*16+16;v++)for(let u=x*16;u<x*16+16;u++){
      const i=(v*w+u)*4;
      colors.add(rgb.slice(i,i+3).join(','));
      const rec=layer.maskList.find(r=>r.maskId===ids[i]);
      if(!rec||rec.varnishLayerNum>0||rec.colorLayerNum!==1)throw Error('bad mask');
      white+=Number(rec.whiteLayerNum===1);
     }
     if(colors.size!==1)throw Error('nonuniform colour');
     cells.push([[...colors][0],white]);
    }
   }
   const simple=canvas(16,16),sc=simple.getContext('2d');
   sc.fillStyle='#808080';sc.fillRect(0,0,16,16);
   const p=EPCPlanarInk.pack(Uint8Array.from({length:256*6},(_,i)=>[0,0,0,128,128,64][i%6]),16,16);
   p.editorRoles=EPCLayerInk.pack(new Uint8Array(256).fill(1),16,16);
   const all=await EPCLayerInk.attach(simple.toDataURL(),p);
   const pieces=[0,1,2].map(()=>({dataUrl:all}));
   await ctrl.checkPacket(pieces,{printLayerData:[0,1,2].map(printType=>({printType}))},false);
   const split=[];
   for(const piece of pieces){const data=await read(piece.dataUrl);split.push([data.filter((v,i)=>i%4===3&&v).length,data[0]]);}
   const combined={printType:3,maskList:[{maskId:1,subPrintModel:7,colorLayerNum:1,whiteLayerNum:1,varnishLayerNum:1}]};
   const multi={maskList:combined.maskList.slice(),printLayerData:[structuredClone(combined),structuredClone(combined)]};
   const mask1=canvas(16,16),g=mask1.getContext('2d');g.fillStyle='#010101';g.fillRect(0,0,16,16);
   const variants=[];
   for(const [w,g] of [[255,0],[0,255]]){
    const q=EPCPlanarInk.pack(Uint8Array.from({length:256*6},(_,i)=>[255,255,255,255,w,g][i%6]),16,16);
    q.editorRoles=p.editorRoles;
    variants.push({dataUrl:await EPCLayerInk.attach(simple.toDataURL(),q),dataMaskUrl:mask1.toDataURL()});
   }
   await ctrl.checkPacket(variants,multi,false);
   for(const [i,part] of variants.entries()){
    const id=(await read(part.dataMaskUrl))[0];
    if(multi.maskList.find(r=>r.maskId===id)?.subPrintModel!==[0,6][i])throw Error('colliding recipe IDs');
   }
   const old=objects[44].customInkModeConfig.photoHubPlateRole;
   objects[44].customInkModeConfig.photoHubPlateRole='auto';
   let blocked=false;try{await ctrl.policy(scene);}catch(e){blocked=e.message.includes('底色');}
   if(!blocked)throw Error('unmapped backing must not disappear silently');
   objects[44].customInkModeConfig.photoHubPlateRole=old;
   const prev=objects.slice();
   const child={type:'rect',customInkModeConfig:{photoHubInkDensity:{version:1,cmyk:[50,100,100,100]}}};
   objects.splice(0,objects.length,{type:'group',getObjects:()=>[child]});
   let guarded=false;try{await ctrl.policy(scene);}catch(e){guarded=e.message.includes('解组');}
   if(!guarded)throw Error('Group lost child ink density without warning');
   objects.splice(0,1,...prev);
   id='other';
   return {grids,refused,split,protected:!!ctrl.editorPlan().issue};
  });
  for(let i=0;i<4;i++){
   const shades=r.grids[i].map(c=>c[0]);
   assert.equal(new Set(shades).size,11);
   assert.equal(shades[10],'255,255,255');
   assert.ok(r.grids[i].every(c=>!c[1]));
  }
  for(const [x,[color,white]] of r.grids[4].entries()){
   assert.equal(color,'0,0,0');
   assert.ok(Math.abs(white-256*(10-x)/10)<=6,'W coverage '+x+' '+white);
  }
  assert.equal(r.grids[3][0][0],'0,0,0');
  assert.ok(r.grids[3].every(([s])=>new Set(s.split(',')).size===1));
  assert.ok(r.refused&&r.protected);
  assert.ok(Math.abs(r.split[0][0]-128)<=6);
  assert.equal(r.split[1][1],191);
  assert.equal(r.split[2][0],64);
  console.log('PASS 55 cells, distinct CMYK carrier levels, fixed RGB black backing, W counts',r.grids[4].map(c=>c[1]).join(','),'separate flat W/CMYK/G, rejection and project isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
