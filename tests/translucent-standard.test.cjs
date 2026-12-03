const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const file of ['payload/raster-tools.js', 'payload/ink-layer.js']) await page.addScriptTag({path:file});
    const result = await page.evaluate(async () => {
      const w=80,h=16;
      const canvas=()=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const make=(fill)=>{
        const c=canvas(),ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)image.data.set(fill(x,y),4*(y*w+x));
        ctx.putImageData(image,0,0);return c.toDataURL();
      };
      const read=async u=>{
        const img=await createImageBitmap(await(await fetch(u)).blob());
        const ctx=canvas().getContext('2d');ctx.drawImage(img,0,0);img.close();
        return ctx.getImageData(0,0,w,h).data;
      };
      const alpha=x=>x<16?0:x<48?128:255;
      const whiteCoverage=(x,W)=>{
        const a=alpha(x);
        if(!a)return 0;
        const t=Math.max(0,Math.min(1,(a/255-.22)/.76));
        const smoothstep=t*t*(3-2*t);
        // The policy stores the user limit as an eight-bit premultiplied amount.
        const limit=Math.round(a*W)/a;
        return 255*limit*smoothstep**3;
      };
      const art=make(x=>x<48?[255,255,0,alpha(x)]:[0,255,255,alpha(x)]);
      const nativeWhite=make(x=>x<16?[0,0,0,255]:[255,255,255,255]);
      // A distinctive original protective varnish edge checks registration.
      const nativeGloss=make((x,y)=>[x+2*y,x+2*y,x+2*y,255]);
      const annotate=async(src,W)=>{
        const field=new Uint8Array(w*h*6),rates=new Uint8Array(field.length).fill(255);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=6*(y*w+x),a=alpha(x);
          if(x>=64)continue; // neighbouring ordinary, opaque cyan artwork
          field.set([a?2:1,x<48?255:0,255,x<48?0:255,a,Math.round(a*W)],i);
        }
        const policy=EPCPlanarInk.pack(rates,w,h);
        policy.translucent=EPCPlanarInk.pack(field,w,h);policy.translucentMedia='standard';
        return EPCLayerInk.attach(src,policy);
      };
      const position=[5,11,w,h];
      async function combined(gloss,W){
        const orig=gloss?{maskId:19,subPrintModel:7,colorLayerNum:2,whiteLayerNum:3,varnishLayerNum:2}:
          {maskId:19,subPrintModel:1,colorLayerNum:1,whiteLayerNum:-1,varnishLayerNum:-1};
        const layer={printType:3,position:position.slice(),maskList:[orig]};
        const segment={dataUrl:await annotate(art,W),dataMaskUrl:make(x=>x<16?[0,0,0,0]:[19,19,19,255])};
        const job={printModel:200,selectedInkMode:200,maskList:[orig],printLayerData:[layer]};
        await EPCRollContone.prepareTranslucent([segment],job,false);
        await EPCRollContone.translucent(segment,layer,{job,roll:false});
        const pix=await read(segment.dataUrl),mask=await read(segment.dataMaskUrl),policy=await EPCLayerInk.readPolicy(segment.dataUrl);
        const rec=new Map(job.maskList.map(r=>[r.maskId,r]));
        let colors=0,whites=0,glosses=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x),j=6*(y*w+x),id=mask[i+3]?mask[i]:0;
          if(x>=64){
            if(id!==19||rec.get(id).whiteLayerNum!==orig.whiteLayerNum||pix[i]!==0||pix[i+1]!==255||pix[i+2]!==255||pix[i+3]!==255)throw Error('Neighbouring object changed');
            continue;
          }
          const r=rec.get(id),c=r?.colorLayerNum>0,white=r?.whiteLayerNum>0,g=r?.varnishLayerNum>0;
          const marked=alpha(x)>0;
          const under=EPCDeviceCoverage.coversWhite(whiteCoverage(x,W),position[0]+x,position[1]+y);
          if(c!==marked||white!==under||g!==Boolean(gloss&&x>=16))throw Error('Coverage or optional gloss misplaced at '+[x,y,id]);
          if(pix[i+3]!==alpha(x))throw Error('Colour alpha changed at '+[x,y]);
          if(c&&(r.colorLayerNum!==orig.colorLayerNum||pix[i]!==((x<48)?255:0)||pix[i+1]!==255||pix[i+2]!==((x<48)?0:255)))throw Error('Native pass count or hue changed');
          if(white&&r.whiteLayerNum!==1)throw Error('Translucent white repeated at the same dot');
          if(g&&(r.varnishLayerNum!==2||policy.rates[j+5]!==255))throw Error('Varnish pass or local gate lost');
          colors+=+c;whites+=+white;glosses+=+g;
        }
        return [colors,whites,glosses];
      }
      async function separated(types,W,whitePasses=1,ordinaryWhite=true){
        const whiteInput=ordinaryWhite?nativeWhite:make(x=>{const v=x>=16&&x<64?255:0;return [v,v,v,255]});
        const native=[whiteInput,art,nativeGloss],model=types.length===3?1:types.length===2?0:2;
        const rows=types.map(t=>({printType:t,layerNum:t===0?whitePasses:1,position:position.slice()}));
        const job={printModel:model,selectedInkMode:model===2?1:0,printLayerData:rows};
        const segments=await Promise.all(types.map(async t=>({dataUrl:await annotate(native[t],W)})));
        if(whitePasses>1&&ordinaryWhite&&W>0){
          const original=JSON.stringify([job,segments]);
          try{await EPCRollContone.prepareTranslucent(segments,job,false);}
          catch(e){
            if(!e.message.includes('逐图层工艺')||JSON.stringify([job,segments])!==original)throw e;
            return 'native shared pass kept intact';
          }
          throw Error('Overlapping native white pass counts must be preserved');
        }
        await EPCRollContone.prepareTranslucent(segments,job,false);
        const afterTypes=rows.map(r=>r.printType),wc=afterTypes.indexOf(0),cc=afterTypes.indexOf(1);
        const white=wc>=0?await read(segments[wc].dataUrl):null,color=await read(segments[cc].dataUrl);
        let cs=0,ws=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x),on=!!color[i+3];
          if(x>=64){
            if(color[i]!==0||color[i+1]!==255||color[i+2]!==255||color[i+3]!==255)throw Error('Neighbouring colour plane changed');
            const existing=types.includes(0);
            if(white&&(white[i]!==Number(existing&&ordinaryWhite)*255||white[i+3]!==Number(existing)*255))throw Error('Neighbouring white plane changed');
            continue;
          }
          if(color[i+3]!==alpha(x)||on&&(color[i]!==Number(x<48)*255||color[i+1]!==255||color[i+2]!==Number(x>=48)*255))throw Error('Independent colour plane changed at '+[x,y]);
          const under=EPCDeviceCoverage.coversWhite(whiteCoverage(x,W),position[0]+x,position[1]+y);
          // The native white RIP uses the alpha channel, including for black pixels.
          for(let c=0;c<4;c++)if((white?.[i+c]??0)!==Number(under)*255)throw Error('Independent white plane mismatch at '+[x,y,c]);
          cs+=+on;ws+=+under;
        }
        if(afterTypes.includes(2)&&segments[afterTypes.indexOf(2)].dataUrl!==nativeGloss)throw Error('Native varnish file changed');
        if(afterTypes.some((t,i)=>rows[i].position.some((n,j)=>n!==position[j])))throw Error('Changed native geometry');
        if(whitePasses>1&&rows[0].layerNum!==(W?1:whitePasses))throw Error('Incorrect number of native white passes');
        return {types:afterTypes,cs,ws,model:job.printModel};
      }
      async function missingAntialiasIds(){
        // Native q() writes no ID for source alpha at or below 25. The two
        // strokes have different pass counts and the same pale visible edge.
        const field=new Uint8Array(w*h*6),rates=new Uint8Array(field.length).fill(255);
        const a=16,recipes=[
          {maskId:1,subPrintModel:0,colorLayerNum:2,whiteLayerNum:3,varnishLayerNum:-1},
          {maskId:2,subPrintModel:0,colorLayerNum:1,whiteLayerNum:4,varnishLayerNum:-1}
        ];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const src=recipes[x<32?0:1],i=(y*w+x)*6;
          EPCRollContone.sampleTranslucent(field,i,[0,255,255,a],0,[255,255,255,255,255,0],EPCRollContone.layerPassTag(src));
        }
        const policy=EPCPlanarInk.pack(rates,w,h);
        policy.translucent=EPCPlanarInk.pack(field,w,h);
        const input={dataUrl:await EPCLayerInk.attach(art,policy),dataMaskUrl:make(()=>[0,0,0,0])};
        const layer={printType:3,position,maskList:recipes};
        await EPCRollContone.translucent(input,layer,{roll:false});
        const ids=await read(input.dataMaskUrl),color=await read(input.dataUrl);
        const totals=[0,0];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=(y*w+x)*4,id=ids[i+3]?ids[i]:0;
          if(!id||color[i+3]!==a||color[i]!==0||color[i+1]!==255||color[i+2]!==255)throw Error('Antialiased fringe lost its colour or alpha');
          const group=x<32?0:1;
          const outputRecipe=layer.maskList.find(r=>r.maskId===id);
          if(outputRecipe.colorLayerNum!==recipes[group].colorLayerNum||outputRecipe.whiteLayerNum>0)throw Error('Wrong native pass count in antialiased fringe');
          totals[group]++;
        }
        return totals;
      }
      return {
        flat:await combined(true,.5),rotary:await combined(false,.5),zero:await combined(true,0),quarter:await combined(true,.25),
        flatPasses:await separated([0,1,2],.5),paired:await separated([0,1],.5),
        colorToWhite:await separated([1],.5),colorOnly:await separated([1],0),
        mixedRepeat:await separated([0,1,2],.5,3),soloRepeat:await separated([0,1],.5,3,false),
        mixedRepeatNoWhite:await separated([0,1],0,3),
        fringes:await missingAntialiasIds()
      };
    });
    // Registered counts for this crop of the ordinary 64 × 64 white screen.
    const color=3*16*16,white=141;
    assert.deepEqual(result.quarter,[color,72,768]);
    assert.deepEqual(result.flat,[color,white,768]);
    assert.deepEqual(result.rotary,[color,white,0]);
    assert.deepEqual(result.zero,[color,0,768]);
    assert.deepEqual(result.flatPasses,{types:[0,1,2],cs:color,ws:white,model:1});
    assert.deepEqual(result.paired,{types:[0,1],cs:color,ws:white,model:0});
    assert.deepEqual(result.colorToWhite,result.paired);
    assert.deepEqual(result.soloRepeat,result.paired);
    assert.equal(result.mixedRepeat,'native shared pass kept intact');
    assert.deepEqual(result.mixedRepeatNoWhite,{types:[0,1],cs:color,ws:0,model:0});
    assert.deepEqual(result.colorOnly,{types:[1],cs:color,ws:0,model:2});
    assert.deepEqual(result.fringes,[32*16,48*16]);
    console.log('PASS standard translucent native recipe counts, registration, white=0 and optional varnish:', result);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
