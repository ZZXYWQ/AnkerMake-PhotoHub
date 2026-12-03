const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({headless: true});
 try {
  const page = await browser.newPage({viewport: {width: 320, height: 850}});
  await page.setContent('<meta charset="utf-8"><style>body{font:12px Arial}section{max-width:260px}</style><section><div><span>墨水模式</span></div></section>');
  await page.addScriptTag({path: path.resolve('payload/ink-control.js')});
  await page.evaluate(() => {
   document.body.classList.add('epc-native-layout');
   window.objects = [
    {id:'A',type:'image',axes:[0,0,0]}, {id:'B',type:'rect',axes:[5,15,25]},
    {id:'G',type:'group'}, {id:'S',type:'activeSelection'}
   ];
   window.active = 0;
   window.busy = false;
   window.failSave = false;
   window.saved = [];
   window.EPCLayerInk = {install: () => ({
    selected: () => objects[active] || null,
    value: () => 15,
    getCast: id => objects.find(o => o.id===id).axes.slice(),
    async setCast(id,axes) {
     assertActive(id);
     if(failSave)throw Error('存档失败');
     objects.find(o=>o.id===id).axes=axes.slice();
     saved.push([id,axes.slice()]);
    },
    dispose() {}
   })};
   function assertActive(id) {if(objects[active]?.id!==id)throw Error('跨图层写入');}
   EPCInkControl.install({status(){},host:{},api:async()=>{
    if(window.holdNextStatus){
     window.holdNextStatus=false;await new Promise(resolve=>{window.releaseStatus=resolve;});
    }
    return {ready:true,layerPolicySupported:true,densityPolicySupported:!window.oldBuild,mask:15,busy};
   }});
  });
  const panel=page.locator('.epc-color-cast');
  const field=name=>panel.getByRole('spinbutton',{name:name+'数值'}),rail=name=>panel.getByRole('slider',{name:name+'滑条'});
  await panel.locator('summary').click();
  const red=field('减红或减青'), green=field('减绿或减品红'), blue=field('减蓝或减黄'), redRail=rail('减红或减青');
  await page.waitForFunction(()=>!document.querySelector('.epc-color-cast input[type=number]').disabled);
  assert.equal(await panel.getByRole('slider').count(),3);
  assert.equal(await red.inputValue(),'0');

  await red.fill('-32');
  assert.equal(await redRail.inputValue(),'-32');
  await page.evaluate(()=>{window.holdNextStatus=true;void __EPC_INK_UI.read();});
  assert(!(await red.isDisabled()),'A routine status poll must not interrupt numeric input');
  await red.press('Enter');
  assert.equal(await page.evaluate(()=>objects[0].axes[0]),0);
  await page.evaluate(()=>releaseStatus());
  await page.waitForFunction(()=>objects[0].axes[0]===-32);
  await green.fill('67');await green.press('Tab');
  await page.waitForFunction(()=>objects[0].axes[1]===67);
  await blue.fill('101');await blue.press('Enter');
  await panel.getByText('请输入 −100 到 100 之间的整数。').waitFor();
  assert.equal(await blue.inputValue(),'0');
  await blue.fill('');await blue.press('Tab');
  assert.deepEqual(await page.evaluate(()=>objects[0].axes),[-32,67,0]);

  const track=await redRail.boundingBox();
  await page.mouse.move(track.x+track.width/2,track.y+track.height/2);
  await page.mouse.down();await page.mouse.move(track.x+track.width-1,track.y+track.height/2,{steps:6});await page.mouse.up();
  await page.waitForFunction(()=>objects[0].axes[0]===100);
  // A cross-layer blur or mouseup must not transmit the old gesture to the new object.
  await red.fill('-77');
  await page.evaluate(()=>{active=1;});
  await red.press('Tab');
  await page.waitForFunction(()=>document.querySelector('.epc-color-cast input[type=number]').value==='5');
  assert.deepEqual(await page.evaluate(()=>objects.slice(0,2).map(o=>o.axes)),[[100,67,0],[5,15,25]]);
  await page.mouse.move(track.x+track.width/2,track.y+track.height/2);
  await page.mouse.down();await page.mouse.move(track.x+4,track.y+track.height/2,{steps:4});
  await page.evaluate(()=>{active=0;});await page.mouse.up();
  assert.deepEqual(await page.evaluate(()=>objects.slice(0,2).map(o=>o.axes)),[[100,67,0],[5,15,25]]);

  await panel.getByRole('button',{name:'复位当前图层的三项去色偏设置'}).click();
  await page.waitForFunction(()=>objects[0].axes.every(n=>n===0));
  assert.deepEqual(await page.evaluate(()=>objects[1].axes),[5,15,25]);
  await page.evaluate(()=>{failSave=true;});
  await green.fill('58');await green.press('Tab');
  await panel.getByText('存档失败').waitFor();
  assert.equal(await green.inputValue(),'0');
  await page.evaluate(()=>{busy=true;});
  await page.locator('[data-note]').click();
  await page.waitForFunction(()=>document.querySelector('.epc-color-cast button').disabled);
  assert(await redRail.isDisabled());

  for(const i of [2,3,-1]){
   await page.evaluate(i=>{active=i;},i);
   await page.waitForFunction(()=>document.querySelector('.epc-color-cast').hidden);
  }
  await page.evaluate(()=>{active=1;busy=false;});
  await page.locator('[data-note]').click();
  await green.waitFor();
  assert.equal(await green.inputValue(),'15');
  const fits=await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1);
  assert(fits,'Controls should fit the original narrow panel');
  await page.evaluate(()=>{window.oldBuild=true;});await page.locator('[data-note]').click();
  await panel.getByText('当前墨路组件不支持去色偏。').waitFor();assert(await red.isDisabled());
  await page.evaluate(()=>__EPC_INK_UI.dispose());
  assert.equal(await panel.count(),0);
  // Exercise the production controller as well as the focus/race cases above.
  for(const file of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js']){
   await page.addScriptTag({path:path.resolve(file)});
  }
  await page.evaluate(()=>{
   class Shape {toObject(){return {id:this.id,type:this.type,customInkModeConfig:this.customInkModeConfig};}}
   const a=Object.assign(new Shape(),{id:'A',type:'image',customInkModeConfig:{configs:[{printType:2,layerNum:1}]}});
   const ed={canvas:{getActiveObject:()=>a,getObjects:()=>[a],requestRenderAll(){}},
    async executeCommand(name,args){
     if(name!=='propertyCommand')throw Error('Unexpected editor command');
     for(const [i,k] of args.properties.entries())a[k]=args.newValues[a.id][i];
     return {ok:true};
    }};
   window.__EPC_APP={actions:{finish:{run:async()=>true}}};
   window.proofShape=a;
   EPCInkControl.install({host:{editor:()=>ed,project:()=>'test'},status(){},
    api:async()=>({ready:true,busy:false,mask:15,layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true})});
  });
  await panel.locator('summary').click();
  await blue.fill('-42');await blue.press('Enter');
  await page.waitForFunction(()=>EPCInkDensity.cast(proofShape.toObject())[2]===-42);
  assert.equal(await page.evaluate(()=>proofShape.customInkModeConfig.configs[0].layerNum),1);
  await panel.getByRole('button',{name:'复位当前图层的三项去色偏设置'}).click();
  await page.waitForFunction(()=>!(EPCInkDensity.castKey in proofShape.customInkModeConfig));
  await page.evaluate(()=>__EPC_INK_UI.dispose());
  console.log('PASS per-layer colour cast: signed axes, keyboard, drag, validation, reset, selection changes, save failure, busy and narrow panel.');
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
