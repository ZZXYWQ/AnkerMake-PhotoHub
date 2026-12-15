'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function start(backend){
 const window={__EPC_CONFIG:{inkBackend:backend}};
 const layers=[],calls=[];
 const ctx={window,TextEncoder,Uint8Array,Uint32Array,DataView,console};
 for(const name of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js'])
  vm.runInNewContext(fs.readFileSync(__dirname+'/../'+name,'utf8'),ctx);
 const host={project:()=>'fixture',editor:()=>({canvas:{getObjects:()=>layers}})};
 const controller=window.EPCLayerInk.install({host,api:async(path,body)=>{
  calls.push([path,body?.enabled]);return {densityPolicySupported:true,planarGradientSupported:true};
 }});
 return {controller,layers,calls};
}
const rect=(mask,fill,role='auto',values=[100,100,100,100])=>({
 type:'rect',fill,photoHubInkMask:mask,calcTransformMatrix:()=>[1,0,0,1,0,0],width:7,height:13,
 customInkModeConfig:{photoHubPlateRole:role,photoHubInkDensity:{version:1,cmyk:values}}
});
(async()=>{
 const {controller:c,layers,calls}=start('editor');
 assert.equal((await c.readSettings()).nativeReady,false);
 await c.beforeExport();
 assert.equal(c.armed,false);
 for(const [i,color] of ['#00ffff','#f0f','rgb(255, 255, 0)'].entries()){
  layers.splice(0,layers.length,rect(1<<i,color,'cmy',[30,50,70,0]));
  await c.beforeExport();
  assert.equal(c.editorPlan().color,true);
 }
 const black=rect(8,'#000','k',[0,0,0,30]);
 layers.splice(0,layers.length,black);
 await assert.rejects(c.beforeExport(),/再分色/);
 c.allowComposite(true);
 await c.beforeExport();
 await assert.rejects(c.checkPacket([],{},true),/组件未就绪/);
 c.allowComposite(false);
 await assert.rejects(c.beforeExport(),/再分色/);
 layers.splice(0,2,{type:'image',customInkModeConfig:{photoHubPlanarInk:{version:1,white:40,varnish:0,fields:{},translucent:true}}});
 await c.beforeExport();
 assert.equal(c.editorPlan().alpha,true);
 assert.deepEqual(calls,[]);
 const old=start();
 old.layers.push(rect(8,'#000','k'));
 await old.controller.beforeExport();
 assert.equal(old.controller.armed,true);
 assert.deepEqual(old.calls.at(-1),['/ink/policy/arm',true]);
 console.log('PASS editor-only metadata, CMY, white mask, unsupported K, translucent, no native calls, legacy path unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
