const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.setContent('<section><div><span>墨水模式</span></div></section>');
  const payload=process.env.PH_TEST_PAYLOAD||path.resolve('payload');
  for(const file of ['raster-tools.js','ink-layer.js','ink-control.js'])await page.addScriptTag({path:path.join(payload,file)});
  await page.evaluate(()=>{
   document.body.classList.add('epc-native-layout');
   class Shape{
    constructor(id,fill){Object.assign(this,{id,type:'rect',fill,width:6,height:4,left:11,top:21,opacity:1});}
    toObject(){return {...this};}
    render(ctx){ctx.fillStyle=this.fill;ctx.fillRect(this.left,this.top,this.width,this.height);}
   }
   window.layers=[new Shape('background','#00ffff'),new Shape('letter','#000'),new Shape('white','#fff')];
   const frame={id:'workspace',width:9,height:7,scaleX:1,scaleY:1,getCenterPoint:()=>({x:14.5,y:23.5})};
   window.active=0;
   const canvas={viewportTransform:[20,0,0,20,500,800],getObjects:()=>[frame,...layers],getActiveObject:()=>layers[active],requestRenderAll(){}};
   const ed={canvas,executeCommand:async(name,args)=>{
    const o=layers.find(item=>item.id===args.ids[0]);
    args.properties.forEach((k,i)=>{o[k]=args.newValues[o.id][i];});return {ok:true};
   }};
   window.host={editor:()=>ed,project:()=>'roll-sheet',dpi:()=>300};
   window.__EPC_APP={actions:{finish:{run:async()=>true}}};
   window.EPCInkControl.install({host,status(){},api:async()=>({ready:true,busy:false,mask:15,layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true})});
   window.showSaveFilePicker=async()=>({createWritable:async()=>({
    write:async(blob)=>{window.bytes=Array.from(new Uint8Array(await blob.arrayBuffer()));},close:async()=>{}
   })});
   window.exportPlates=()=>EPCPlateExport.save({host,finish:async()=>true});
  });
  const select=page.getByRole('combobox',{name:'当前图层对应的墨版'});
  await page.waitForFunction(()=>!document.querySelector('select[aria-label="当前图层对应的墨版"]').disabled);
  for(const [index,role] of ['cmy','k','w'].entries()){
   await page.evaluate(i=>{active=i;},index);
   await page.waitForFunction(()=>document.querySelector('select[aria-label="当前图层对应的墨版"]').value==='auto');
   await select.selectOption(role);
   await page.waitForFunction(r=>EPCPlanarInk.plateRole(layers[active])===r,role);
  }
  await page.locator('input[data-density=W]').fill('50');await page.locator('input[data-density=W]').press('Tab');
  await page.waitForFunction(()=>EPCPlanarInk.settings(layers[2]).white===50);
  assert(await page.locator('input[data-density=C]').isDisabled());assert(await page.locator('input[data-density=K]').isDisabled());
  assert.deepEqual(await page.evaluate(()=>exportPlates()),{width:9,height:7,dpi:300,written:true});
  const bytes=Buffer.from(await page.evaluate(()=>window.bytes));assert.equal(bytes.readUInt32LE(4),8);
  let offset=8;const names=[];
  for(const value of [255,0,0,255,128]){
   const n=bytes.readUInt16LE(offset),entries={};
   for(let i=0;i<n;i++){const at=offset+2+12*i;entries[bytes.readUInt16LE(at)]=bytes.readUInt32LE(at+8);}
   assert.equal(entries[256],9);assert.equal(entries[257],7);assert.equal(bytes.readUInt32LE(entries[282]),300);
   names.push(String.fromCharCode(entries[285]));assert.equal(entries[279],63);
   const raster=bytes.subarray(entries[273],entries[273]+entries[279]);
   for(let y=0;y<7;y++)for(let x=0;x<9;x++)assert.equal(raster[y*9+x],x>=1&&x<7&&y>=1&&y<5?value:0);
   offset=bytes.readUInt32LE(offset+2+n*12);
  }
  assert.equal(offset,0);assert.equal(names.join(''),'CMYKW');
  if(process.env.PH_TEST_TIFF)await fs.writeFile(process.env.PH_TEST_TIFF,bytes);
  await select.selectOption('auto');
  await page.waitForFunction(()=>EPCPlanarInk.plateRole(layers[2])==='auto');
  await assert.rejects(()=>page.evaluate(()=>exportPlates()),/white/);
  assert.deepEqual(await page.evaluate(()=>layers.slice(0,2).map(o=>EPCPlanarInk.plateRole(o))),['cmy','k']);
  await page.evaluate(()=>{window.showSaveFilePicker=async()=>{throw new DOMException('cancel','AbortError');};});
  assert.equal(await page.evaluate(()=>exportPlates()),false);
  console.log('PASS plate selector, role-specific controls, independent overlapping CMY/K/W, TIFF tags and all pixels, physical origin, viewport independence, automatic layer and save cancellation.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
