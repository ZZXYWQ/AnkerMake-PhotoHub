/* Offline regression for the actual PSD worker bundled in PhotoHub. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {inflateSync} = require('node:zlib');
const {chromium} = require('playwright');

// Synthetic 16x8 RGB PSD made with ag-psd 31.0.3. Bottom to top:
// solid red base, then a group with a half-opacity blue layer and hidden green.
// Inline to keep the playback test independent of the separate PSD build tools.
const psd = inflateSync(Buffer.from(
  'eJydkj1PwlAUhp8WMH7F0E6OpBODCY4MhIFJE0xM9Ad4sQWa1ELaMrD5l50dau65/QKMGM7b4fZ8Pefcdjh5fsHCWAs4B7qcy1lbfzh5fGrbcr6kMvHey7FjadPlS2i90amzim7tPAc88XhC89AdPd0lXiUfuSTSL8vaM5UGBSXaxCFwrd3MUKQE7JshmCltIdjyZteEWx17LQtuRoOp2gZJb5GsNutxk9TTYUYMmKLYEpDQY0HCig1rxpKbvmcykbk1q6B3ZGczjSsgV2KuRN1yms/9feeRyn7bd06EIiu6XxSEq4LgSLEjBEcynHpf+Vh3JeFsGfp+EDcJXe1mSYiPT0B88q0+VBQ/yFQYHVJ0/wxFSNS4PR2z9Ptapak0sITQ0Fe+q5My2NU/MkqrMr9zo4YHoz89dVVLy8pz81QO+XUsIR3LaNrBBse0v+Ex/QDksb4w',
  'base64'
));
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8').replace(/\r\n/g, '\n');
const runtime = read('payload/psd-runtime.inc');
const composition = read('psd-src/composition-core.js');
const adapter = read('payload/adapter.js');
assert(adapter.includes(runtime) && adapter.includes(composition), 'Rebuild the PSD runtime before testing');

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const context = await browser.newContext({offline:true});
    const page = await context.newPage();
    await page.addScriptTag({content:runtime});
    await page.addScriptTag({content:composition});
    const result = await page.evaluate(async bytes => {
      const file = new File([new Uint8Array(bytes)], 'layers.psd');
      const store = new Map();
      Object.defineProperty(window, 'localStorage', {value:{
        getItem:key=>store.get(key), setItem:(key,value)=>store.set(key,value)
      }});
      const workspace = {id:'workspace',getBoundingRect:()=>({width:100,height:52,left:1,top:3})};
      const objects = [workspace];
      let active=workspace, stored=0, commands=0, rejectSecond=false;
      // Studio appends images and paints its object list from first to last.
      const editor = {
        canvas:{
          getObjects:()=>objects, getActiveObject:()=>active, setActiveObject:o=>active=o,
          requestRenderAll(){}, remove:o=>objects.splice(objects.indexOf(o),1)
        },
        async addImageByDpi(url,props,done,resize) {
          if (resize || stored !== 3) throw Error('Unexpected resizing or incomplete preparation');
          const img = new Image();
          img.src=url;
          await img.decode();
          const layer={...props,id:String(objects.length),type:'image',_element:img,
            set(values){Object.assign(this,values)},setCoords(){}};
          objects.push(layer);
          done(layer);
        },
        async executeCommand(command,{object}) {
          if (command!=='addImageCommand') throw Error('Unexpected command');
          if (rejectSecond && ++commands===2) throw Error('synthetic rollback');
          return {id:object.id};
        }
      };
      const io = {editor:()=>editor,host:{project:()=>'test',dpi:()=>50},status(){},
        finish:async()=>{},save:async()=>stored++,widthMm:25.4};
      await EPCPSD.importFile(file, io);
      const layers=objects.slice(1);
      const surface=document.createElement('canvas');
      surface.width=100;
      surface.height=52;
      const ctx=surface.getContext('2d',{willReadFrequently:true});
      for (const o of layers) {
        if (!o.visible) continue;
        ctx.globalAlpha=o.opacity;
        ctx.drawImage(o._element,o.left,o.top,o.width,o.height);
      }
      const pixel=[...ctx.getImageData(40,24,1,1).data];
      const ctrl=EPCComposition.create({editor:io.editor,project:io.host.project});
      ctrl.snapshot();
      const flat=layers.find(o=>o.fileName==='detail / flat.png');
      async function remainingHeight(mode,ignoreSemi) {
        ctrl.set({mode,ignoreSemi});
        ctx.globalAlpha=1;
        ctx.fillRect(0,0,100,52);
        await ctrl.erase(ctx,flat,x=>{
          x.globalAlpha=flat.opacity;
          x.drawImage(flat._element,flat.left,flat.top,flat.width,flat.height);
        });
        return ctx.getImageData(40,24,1,1).data[3];
      }
      const heights=[await remainingHeight('overlap',false),await remainingHeight('top',false),
        await remainingHeight('top',true)];
      const selected=active;
      stored=0;
      rejectSecond=true;
      let rollback=false;
      try { await EPCPSD.importFile(file,io); }
      catch(error) {
        rollback=error.message.includes('synthetic rollback') && active===selected &&
          objects.length===4 && layers.every((o,i)=>objects[i+1]===o);
      }
      return {names:layers.map(o=>o.fileName),selected:selected.fileName,pixel,heights,rollback,
        visible:layers.map(o=>o.visible),flat:[flat.left,flat.top,flat.width,flat.height,flat.opacity]};
    }, [...psd]);
    assert.deepEqual(result.names,['base.png','detail / flat.png','detail / hidden.png']);
    assert.equal(result.selected,'detail / flat.png');
    assert.deepEqual(result.visible,[true,true,false]);
    assert.deepEqual(result.flat,[32.25,19.625,18.75,12.5,128/255]);
    assert.deepEqual(result.pixel,[127,0,128,255]);
    assert.deepEqual(result.heights,[255,0,255]);
    assert(result.rollback);
    console.log('PASS PSD grouped layer order, alpha, placement, composition modes and import rollback');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
