const {chromium}=require('playwright'),path=require('path'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:300,height:850}});
 await page.setContent('<meta charset="utf-8"><style>body{font:12px Arial;margin:0;padding:12px}section{width:260px}</style><section><div><span>墨水模式</span></div></section>');
 for(const file of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-control.js'])await page.addScriptTag({path:path.resolve(file)});
 await page.evaluate(()=>{document.body.classList.add('epc-native-layout');window.layers=[{id:'A',type:'image',rates:[100,100,100,100],customInkModeConfig:{}},{id:'B',type:'image',rates:[100,100,100,100],customInkModeConfig:{}}];window.active=0;window.EPCLayerInk={install:()=>({selected:()=>layers[active],value:()=>15,density:o=>o.rates.slice(),planar:o=>EPCPlanarInk.settings(o),setDensity:async v=>layers[active].rates=v.slice(),setPlanar:async v=>layers[active].customInkModeConfig=EPCPlanarInk.config(layers[active],v),dispose(){}})};EPCInkControl.install({host:{},status(){},api:async()=>({ready:true,mask:15,layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true,busy:false})});});
 await page.waitForFunction(()=>!document.querySelector('[data-density=G]').disabled);
 for(const [i,c]of ['C','M','Y','K','W','G'].entries()){
  const value=i*17;await page.locator('[data-density='+c+']').fill(String(value));
  assert.equal(await page.locator('[data-density-slider='+c+']').inputValue(),String(value));
  await page.locator('[data-density='+c+']').press('Tab');
  await page.waitForFunction(({i,value})=>i<4?layers[0].rates[i]===value:EPCPlanarInk.settings(layers[0])[i===4?'white':'varnish']===value,{i,value});
 }
 const slider=page.locator('[data-density-slider=G]'),r=await slider.boundingBox();
 await page.mouse.move(r.x+r.width*.85,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width*.30,r.y+r.height/2,{steps:6});await page.mouse.up();
 await page.waitForFunction(()=>EPCPlanarInk.settings(layers[0]).varnish<40);
 const g=Number(await slider.inputValue());assert.equal(Number(await page.locator('[data-density=G]').inputValue()),g);
 assert.equal(await page.evaluate(()=>EPCPlanarInk.settings(layers[0]).varnish),g);
 const rows=await page.locator('[data-ink-row]').evaluateAll(rs=>rs.map(r=>{const b=r.getBoundingClientRect();return {y:b.y,bottom:b.bottom,width:b.width,scroll:r.scrollWidth};}));assert.equal(rows.length,6);for(let i=0;i<6;i++){assert(rows[i].scroll<=rows[i].width+1);if(i)assert(rows[i].y>=rows[i-1].bottom);}
 assert.deepEqual(await page.evaluate(()=>layers[1].rates),[100,100,100,100]);assert.equal(await page.evaluate(()=>layers[1].customInkModeConfig.photoHubPlanarInk),undefined);
 await page.evaluate(()=>active=1);await page.waitForFunction(()=>document.querySelector('[data-density=G]').value==='100');
 await page.evaluate(()=>__EPC_INK_UI.dispose());console.log('PASS six rows CMYKWG: numeric and draggable sliders synchronize, save per layer, no narrow-panel overflow');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
