const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const file of ['payload/raster-tools.js', 'payload/ink-layer.js']) await page.addScriptTag({path:file});
    const results = await page.evaluate(async () => {
      const results = [];
      for (const channels of [4,6]) {
        const tones = [100,73,50,20,0];
        const max = channels === 6 ? 255 : 100;
        const width = tones.length * 3 + 2;
        const raw = document.createElement('canvas');
        raw.width = width; raw.height = 1;
        const ctx = raw.getContext('2d');
        const img = ctx.createImageData(width,1);
        const rates = new Uint8Array(width*channels);
        for(let i=0;i<width;i++){
          const lane=Math.floor(i/tones.length), rgba=[255,255,255,255];
          if(lane<3){rgba[lane]=0; rates[i*channels+lane]=Math.round(max*tones[i%tones.length]/100);}
          else {const white=i===width-1;rgba.fill(white?255:0,0,3);rates[i*channels+3]=max;if(white&&channels===6)rates[i*channels+4]=128;}
          img.data.set(rgba,i*4);
        }
        ctx.putImageData(img,0,0);
        const policy=(channels===6?window.EPCPlanarInk:window.EPCInkDensity).pack(rates,width,1);
        const source=await window.EPCLayerInk.attach(raw.toDataURL(),policy);
        ctx.translate(width,1);ctx.rotate(Math.PI);ctx.drawImage(await createImageBitmap(img),0,0);
        const output=await window.EPCLayerInk.rotatePolicy(source,raw.toDataURL(),true);
        ctx.resetTransform();ctx.drawImage(await createImageBitmap(await(await fetch(output)).blob()),0,0);
        const pixels=ctx.getImageData(0,0,width,1).data;
        results.push(Array.from({length:width},(_,i)=>Array.from(pixels.slice((width-1-i)*4,(width-i)*4))));
      }
      return results;
    });
    for(const rows of results){
      for(let c=0;c<3;c++){
        const samples=rows.slice(c*5,c*5+5);
        assert.equal(new Set(samples.map(x=>x.join(','))).size,5);
        assert.deepEqual(samples[4],[255,255,255,255]);
      }
      assert.deepEqual(rows.slice(-2),[[0,0,0,255],[255,255,255,255]]);
    }
    assert.deepEqual(results[0],results[1]);
    const neutral = await page.evaluate(() => {
      const data = Uint8Array.from([0,0,0,255, 0,0,0,127, 0,0,0,255, 0,0,0,255, 0,0,0,255]);
      const rates = new Uint8Array(30);
      rates[12+3]=255; rates[18+4]=127; rates[24+5]=255;
      EPCRollContone.apply(data,rates,6);
      return [...data];
    });
    assert.deepEqual(neutral,[255,255,255,255, 255,255,255,127, 0,0,0,255, 0,0,0,255, 0,0,0,255]);
    const white = await page.evaluate(async () => {
      const width=16*11,height=16,n=width*height;
      const rates=new Uint8Array(n*6),canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
      for(let i=0;i<n;i++) {
        rates[i*6+3]=255;
        rates[i*6+4]=Math.round(255*Math.floor(i%width/16)/10);
      }
      const source=await EPCLayerInk.attach(canvas.toDataURL(),EPCPlanarInk.pack(rates,width,height));
      ctx.fillStyle='rgb(17,17,17)';ctx.fillRect(0,0,width,height);
      const segment={dataUrl:source,dataMaskUrl:canvas.toDataURL()};
      const layer={printType:3,maskList:[{maskId:17,subPrintModel:3,whiteLayerNum:1,varnishLayerNum:-1}]};
      await EPCRollContone.backedWhite(segment,layer);
      const read=async uri=>{
        const b=await createImageBitmap(await(await fetch(uri)).blob());
        ctx.drawImage(b,0,0);b.close();return ctx.getImageData(0,0,width,height).data;
      };
      const mask=await read(segment.dataMaskUrl),rgb=await read(segment.dataUrl);
      const on=layer.maskList.find(r=>r.subPrintModel===4).maskId;
      const off=layer.maskList.find(r=>r.subPrintModel===1).maskId;
      const counts=Array(11).fill(0);
      for(let i=0;i<n;i++){
        if(rgb[i*4]||rgb[i*4+1]||rgb[i*4+2]||rgb[i*4+3]!==255)throw Error('Black backing changed');
        if(mask[i*4]===on)counts[Math.floor(i%width/16)]++;
        else if(mask[i*4]!==off)throw Error('Unexpected mask');
      }
      return counts;
    });
    white.forEach((count,i)=>assert.ok(Math.abs(count-256*i/10)<1.1));
    console.log('PASS uniform black RGB backing, independently changing white recipe coverage:',white.join(','));
    console.log('PASS real PNG, PHL2/3 rotation, arbitrary 17 pixels, 73%, 50%, independent CMY endpoints, neutral K/W preservation');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
