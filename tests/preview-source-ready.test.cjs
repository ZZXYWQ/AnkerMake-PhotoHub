const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
(async()=>{
 let draws=0,drawable=true;
 const image={complete:true,naturalWidth:51160,naturalHeight:1924,decode:async()=>{throw Error('decode rejected');}};
 const o={type:'image',width:51160,height:1924,_element:image};
 const ed={canvas:{getObjects:()=>[o]}},host={editor:()=>ed,project:()=>'test'};
 const window={EPCFullResolution:{enabled:true,install:async()=>true,ensure:async()=>true}};
 const document={createElement:()=>({getContext:()=>({drawImage(source,x,y){assert.equal(source,image);assert.equal(x,51159);assert.equal(y,1923);if(!drawable)throw Error('image broken');draws++;}})})};
 vm.runInNewContext(fs.readFileSync('raster-src/flat-preview.js','utf8'),{window,document,WeakMap,WeakSet,Promise,structuredClone,Math,JSON,Number,Error});
 assert.equal(await window.EPCFlatPreview.readySources(host),true);assert.equal(draws,1);
 image.complete=false;await assert.rejects(window.EPCFlatPreview.readySources(host),/decode rejected/);
 image.complete=true;drawable=false;await assert.rejects(window.EPCFlatPreview.readySources(host),/image broken/);
 console.log('PASS giant-source readiness: drawable complete image survives Chromium decode rejection; incomplete or broken source still rejects');
})().catch(e=>{console.error(e);process.exitCode=1});
