const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const file of ['raster-src/ink-density.js','raster-src/planar-ink.js',
      'raster-src/device-coverage.js','raster-src/roll-contone.js','payload/ink-layer.js'])
      await page.addScriptTag({path:file});
    const result = await page.evaluate(async () => {
      const width=112,height=16;
      const makeCanvas=()=>Object.assign(document.createElement('canvas'),{width,height});
      const image=makeCanvas(),mask=makeCanvas();
      const ctx=image.getContext('2d'),mctx=mask.getContext('2d');
      function block(x,alpha,options={}) {
        return {type:'image',opacity:1,left:x,width:16,height,alpha,...options,
          customInkModeConfig:{photoHubPlanarInk:{version:1,white:50,varnish:100,fields:{},translucent:true},
            ...options.customInkModeConfig},
          getBoundingRect(){return {left:this.left,top:0,width:this.width,height};}};
      }
      const layers=Array.from({length:5},(_,i)=>block(16*i,i/4));
      const half=block(80,1,{opacity:.5,customInkModeConfig:{
        photoHubInkDensity:{version:1,cmyk:[0,0,50,0]},
        photoHubPlanarInk:{version:1,white:50,varnish:100,fields:{Y:{mode:'alpha',min:0,max:100,invert:false}},translucent:true}
      }});
      const normal=block(96,1,{customInkModeConfig:{photoHubPlanarInk:{version:1,white:100,varnish:100,fields:{}}}});
      layers.push(half,normal);
      const render=(o,context)=>{context.save();context.globalAlpha=o.alpha*o.opacity;context.fillStyle='yellow';context.fillRect(o.left,0,16,height);context.restore();};
      window.__EPC_LAYER_INK={hasCustom:()=>true,hasPlanar:()=>true};
      window.EPCComposition={renderNative:render};
      const scene=()=>({width,height,getObjects:()=>layers});
      const policy=await EPCLayerInk.policy(scene());
      layers.forEach(o=>render(o,ctx));
      const input=ctx.getImageData(0,0,width,height).data;
      mctx.fillStyle='rgb(7,7,7)';mctx.fillRect(0,0,width,height);
      const rotate=async c=>{const tmp=makeCanvas(),ct=tmp.getContext('2d');ct.translate(width,height);ct.rotate(Math.PI);ct.drawImage(c,0,0);return tmp.toDataURL();};
      const mkSegment=async()=>({
        dataUrl:await EPCLayerInk.rotatePolicy(await EPCLayerInk.attach(image.toDataURL(),policy),await rotate(image),true),
        dataMaskUrl:await rotate(mask)
      });
      const segment=await mkSegment();
      const layer={printType:3,position:[9,7,width,height],maskList:[{maskId:7,subPrintModel:1,colorLayerNum:1,whiteLayerNum:-1,varnishLayerNum:-1}]};
      const job={rollSegmentIndex:1,rollSegmentSizes:[{heightPx:13},{heightPx:16}],maskList:layer.maskList.slice()};
      await EPCRollContone.translucent(segment,layer,{job});
      const final=async uri=>{
        const c=makeCanvas(),ct=c.getContext('2d'),b=await createImageBitmap(await(await fetch(uri)).blob());
        ct.drawImage(b,0,0);b.close();return ct.getImageData(0,0,width,height).data;
      };
      const rgb=await final(segment.dataUrl),ids=await final(segment.dataMaskUrl);
      const stamp=await EPCLayerInk.readPolicy(segment.dataUrl);
      if(stamp.translucent)throw Error('Intermediate map leaked to the printer');
      const lookup=new Map(job.maskList.map(r=>[r.maskId,r]));
      const counts=layers.map(()=>({color:0,white:0}));
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const at=(y*width+x)*4,group=Math.floor((width-1-x)/16);
        const originalAt=((height-1-y)*width+width-1-x)*4;
        const amount=input[originalAt+3]*(group===5?128/255:1),a=Math.round(amount);
        if(rgb[at+3]!==a||ids[at+3]!==Number(a>0)*255)throw Error('Colour alpha or recipe mask changed at '+[x,y]);
        if(!a)continue;
        for(let c=0;c<3;c++)if(rgb[at+c]!==input[originalAt+c])throw Error('Rotated straight RGB changed');
        counts[group].color++;
        const r=lookup.get(ids[at]);
        if(group===6){
          if(ids[at]!==7||r.whiteLayerNum!==-1||r.subPrintModel!==1)throw Error('Neighbouring layer changed');
          continue;
        }
        const t=Math.max(0,Math.min(1,(a/255-.22)/.76));
        const whiteRate=255*(Math.round(amount*128/255)/a)*(t*t*(3-2*t))**3;
        const under=EPCDeviceCoverage.coversWhite(whiteRate,9+x,7+13+y);
        if(!r||r.colorLayerNum!==1||r.whiteLayerNum!==(under?1:-1)||r.subPrintModel!==(under?0:1))throw Error('Rotated white recipe misplaced at '+[x,y]);
        counts[group].white+=Number(under);
      }
      const rejects=async fn=>{try{await fn();return false;}catch{return true;}};
      const badContext=await rejects(async()=>EPCRollContone.translucent(await mkSegment(),layer,{roll:false,is3dPrint:true}));
      const absentMask=await rejects(async()=>EPCRollContone.translucent({...await mkSegment(),dataMaskUrl:''},layer));
      half.left=64;
      const overlap=await rejects(()=>EPCLayerInk.policy(scene()));
      return {counts,badContext,absentMask,overlap};
    });
    assert.deepEqual(result.counts.map(c=>c.color),[0,256,256,256,256,256,256]);
    const whites=result.counts.map(c=>c.white);
    assert.deepEqual([whites[0],whites[1],whites[5],whites[6]],[0,0,0,0]);
    assert.ok(whites[2]>0&&whites[2]<whites[3]&&whites[3]<whites[4]);
    assert.ok(result.badContext && result.absentMask && result.overlap);
    console.log('PASS final rotated RGBA + native recipe IDs: '+JSON.stringify(result.counts));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
