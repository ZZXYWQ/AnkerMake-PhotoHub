const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    for(const file of ['raster-src/ink-density.js','raster-src/planar-ink.js','raster-src/device-coverage.js',
      'raster-src/roll-contone.js','payload/ink-layer.js'])await page.addScriptTag({path:file});
    const result=await page.evaluate(async()=>{
      const w=64,h=16,make=()=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const src=make(),sc=src.getContext('2d');
      for(let x=16;x<w;x++){
        sc.globalAlpha=(Math.floor(x/16))/3;
        sc.fillStyle=x<32?'yellow':'cyan';sc.fillRect(x,0,1,h);
      }
      const obj={type:'image',left:0,top:0,width:w,height:h,opacity:1,
        subPrintModel:111,customInkModeConfig:{photoHubPlanarInk:{
          version:1,white:50,varnish:0,fields:{},translucent:true,translucentMedia:'dtf'}},
        getBoundingRect:()=>({left:0,top:0,width:w,height:h})};
      window.__EPC_LAYER_INK={hasCustom:()=>true,hasPlanar:()=>true};
      window.EPCComposition={renderNative:(o,ctx)=>ctx.drawImage(src,0,0)};
      const policy=await EPCLayerInk.policy({width:w,height:h,getObjects:()=>[obj]});
      const spot=make(),sx=spot.getContext('2d');
      sx.fillStyle='black';sx.fillRect(0,0,w,h);
      sx.fillStyle='white';sx.fillRect(1,1,w-2,h-2);
      const gloss=make(),gx=gloss.getContext('2d');gx.drawImage(spot,0,0);
      gx.fillStyle='rgb(63,63,63)';gx.fillRect(3,0,12,1);
      const original=[spot,src,gloss].map(c=>c.toDataURL());
      const inputs=async()=>Promise.all(original.map(async uri=>({dataUrl:await EPCLayerInk.attach(uri,policy),photoHubTranslucentExpected:'dtf'})));
      const job={printModel:2,selectedInkMode:111,is3dPrint:false,
        printLayerData:[3,1,2].map((n,i)=>({printType:i,layerNum:n,position:[7,23,w,h]}))};
      const segments=await inputs();
      const before=JSON.stringify(job);
      await EPCRollContone.prepareDtf(segments,job,false);
      for(let i=0;i<3;i++)await EPCRollContone.translucent(segments[i],job.printLayerData[i],{job,roll:false});
      if(JSON.stringify(job)!==before)throw Error('Original sticker pass order or job geometry changed');
      const pixels=async src=>{const b=await createImageBitmap(await(await fetch(src)).blob());
        const c=make(),ctx=c.getContext('2d');ctx.drawImage(b,0,0);b.close();return ctx.getImageData(0,0,w,h).data;};
      const [white,color]=await Promise.all(segments.slice(0,2).map(o=>pixels(o.dataUrl)));
      if(segments[2].dataUrl!==original[2])throw Error('Native glossy protection data changed');
      const cs=[0,0,0,0],ws=[0,0,0,0];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const at=(y*w+x)*4,g=Math.floor(x/16);
        if(white[at+3]!==255||white[at]!==white[at+1]||white[at]!==white[at+2])throw Error('Wrong native white mask encoding');
        const on=!!color[at+3],under=!!white[at];
        if(under&&!on)throw Error('White present in an empty colour pixel');
        if(under&&(x===0||y===0||x===w-1||y===h-1))throw Error('White escaped the native eroded edge');
        if(on){cs[g]++;if((g===1&&color[at+2]!==0)||(g>1&&color[at]!==0))throw Error('Sticker orientation changed');}
        if(under)ws[g]++;
      }
      async function rejects(fn){try{await fn();return false;}catch{return true;}}
      const missing=await inputs();missing[0].dataUrl=original[0];
      const failMissing=await rejects(()=>EPCRollContone.prepareDtf(missing,job,false));
      const failRoll=await rejects(async()=>EPCRollContone.prepareDtf(await inputs(),job,true));
      const failMode=await rejects(async()=>EPCRollContone.prepareDtf(await inputs(),{...job,selectedInkMode:200},false));
      const shifted=JSON.parse(before);shifted.printLayerData[0].position[0]++;
      const failShift=await rejects(async()=>EPCRollContone.prepareDtf(await inputs(),shifted,false));
      return {cs,ws,failMissing,failRoll,failMode,failShift};
    });
    assert.deepEqual(result.cs,[0,85,171,256]);
    assert.ok(result.ws[0]===0&&result.ws[1]>0&&result.ws[1]<result.ws[2]&&result.ws[2]<result.ws[3]&&result.ws[3]<129);
    assert.ok(result.failMissing&&result.failRoll&&result.failMode&&result.failShift);
    console.log('PASS native sticker planes 3/1/2, cropped white, pixel-exact original gloss, consistent registration:',result);
  } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
