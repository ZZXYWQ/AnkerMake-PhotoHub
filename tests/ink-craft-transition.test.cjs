const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
(async()=>{
 const window={__EPC_APP:{actions:{finish:{run:async()=>true}}}};
 const ctx={window,TextEncoder,Uint8Array,Uint32Array,DataView,Blob};
 for(const f of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js'])vm.runInNewContext(fs.readFileSync(f,'utf8'),ctx);
 class Image{toObject(){return {customInkModeConfig:this.customInkModeConfig};}}
 const a=new Image(),b=new Image();Object.assign(a,{id:'A',type:'image'});Object.assign(b,{id:'B',type:'image',customInkModeConfig:{configs:[{native:'B'}]}});
 let stored={configs:[{native:'flat'}],photoHubColorRegion:{sourceId:'original',id:1}},delegated=0;
 Object.defineProperty(a,'customInkModeConfig',{enumerable:true,configurable:true,get(){return stored;},set(v){delegated++;stored=v;}});
 let command;const ed={canvas:{getObjects:()=>[a,b],getActiveObject:()=>a,requestRenderAll(){}},async executeCommand(name,args){const apply=v=>args.properties.forEach((p,i)=>a[p]=v[i]);apply(args.newValues.A);command={undo:async()=>{apply(args.oldValues.A);return true;},redo:async()=>{apply(args.newValues.A);return true;}};return command;}};
 const ink=window.EPCLayerInk.install({host:{editor:()=>ed,project:()=>'test'},status(){},api:async()=>({ready:true,busy:false,densityPolicySupported:true,planarGradientSupported:true})});
 await ink.setDensity([25,50,75,100]);a.customInkModeConfig={configs:[{native:'raised'}]};
 assert.equal(a.customInkModeConfig.configs[0].native,'raised');assert.equal(ink.density(a)[0],25);assert.equal(a.customInkModeConfig.photoHubColorRegion.sourceId,'original');assert.equal(b.customInkModeConfig.configs[0].native,'B');assert(delegated>0,'original observable setter must still run');
 await command.undo();assert.equal(a.customInkModeConfig.photoHubInkDensity,undefined,'undo must remove a setting absent in original state');assert.equal(ink.density(a)[0],100);assert.equal(a.customInkModeConfig.photoHubColorRegion.sourceId,'original');
 await command.redo();assert.equal(ink.density(a)[0],25);assert.equal(a.toObject().customInkModeConfig.photoHubColorRegion.id,1);
 console.log('PASS native craft replacement keeps per-layer rates/region metadata and original observable setter; explicit ink undo/redo remains exact');
})().catch(e=>{console.error(e);process.exitCode=1});
