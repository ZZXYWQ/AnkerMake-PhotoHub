// E1 roll RGB carriers measured with the flat CMY calibration chart.
(() => {
  'use strict';
  const tables = [
    'ffffffffffffdfefffdfefffeaf4f6eaf4f6def1ffdef1ffedfbffd5f1f8e2faffceeeffd8f8ffc9eeffc9eeffc4edfec8f1ffc5f1ffbfedffbfedffc0eaf9bdebfcb9ecffb4ebfebbebfbaee9feb2ebfdb7e7f7ade9fcaeeeffa8eaffade5f6a3e9ffa8e9fd9ee8fea2ebff9ce8fe9deaffa1e4f898e5fb94e9ff94e9ff93e9ff93e8ff89e9ff89e9ff93e2fa83e9ff8ae3fb88e9ff8cddf57fe8ff80e7ff87ddf579e8ff74e7ff74e7ff7bdef86fe3fe7ed8f273e7ff6ee4ff6ae2ff6ae1ff6be0fe65e0ff5fdfff67ddfc63ddfd57dfff61ddfd58defe4edfff4edfff52dcfd4bdefe37e0ff43dbfc4cdafc26e0ff44d9fb36daff2edbfd14dfff37d5f908dbff22dbfe00d8fe19d5fa12d5fc12d5fc3bcbef38c8ec33caef0ecef624caf000cbf228c8ee0ac7ef00c7ef1ac8ef',
    'fffffffffcffeee7edfbebf8fde7f6ffe5f9fedcf1ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffb1dcffb1dcffb1dcffb1dcffb1dcffb1dcffb0dcffafdbffafdbffa4d9ffa4d9fea2d7ffa0d8f99ad1f797cffd97d3fb92cffe91cffe8fcffd8ecffb8bccff8acfff86ccfe83cafc81c8ff80c9f87cc4fb7ac4f578c0ff77c7f472bdff74c6f56ebcff6fbffc6cbdff69c3f668baff64c1f663b8fc63bdf660b7fc5dbaf45cb4f45bb3ff57bdff56bdfc57b8ff55bbff4fbbf54fb0ff4bb9ff4eb5f44cadfc49b3ff43b7f644adf643adff42afff3faef73dadff3dafff3baff737abf637aaff32aef734aaf633a9fd29adfe26b0f62ba7ff22b1ff25aaf624a4fd19abfe19a8f621a4fd18a7fe14a5f61ba2fb01a7ff0ca5fb11a2f50e9ff7039ef5009df6039ef5029d',
    'fffffff6f6f1fffffbefefe4efefe4efefe4efefe4efefe4fdffd4fdffd4fdffd4fdffd4f5f8ccfdffd2feffceedefbcffffc9efefb5ffffc3f7f7b9ffffbeededa9f7f7afededa4f7f7adededa3ffffb0eeed9cf8f8a4ffffa8edec94ffffa3ffffa0feff9eebee8bffff98e9ef87f6f185e9ee82f6f080ffff8ceaef7cf6fa86ebee79f7ee74f7f477ecee72ffff7effff7cf8f872feff7affff77ffff75ffff72edec62edec60edeb5effff69f9ee55ecec57ffff62ecea53f8f24bfeff5bf8f045ffff58ebea48f8e841f7fc4cffff4ffeff4debe841ffff47eaea3ef7f32effff40feff43eae938f7f123eae834f7f423f7f82affff2fe9e828e9e825f3fc26feff29f2e616f3e41fffff1ce9e71ae8e80aefe604f5ff07e9e600eae500ede404ece20dece204ede202ece200',
  ].map(hex => Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16)));

  function apply(data, rates, channels) {
    const maximum = channels === 6 ? 255 : 100;
    if (![4, 6].includes(channels) || data.length / 4 * channels !== rates.length)
      throw Error('卷轴彩图与墨量尺寸不一致');
    let changed = false;
    for (let i = 0, j = 0; i < data.length; i += 4, j += channels) {
      if (!data[i + 3]) continue;
      // A neutral process pixel with every plate off must carry zero process
      // colour even when the receiver ignores the optional PNG policy chunk.
      if (channels === 6 && data[i] === data[i + 1] && data[i] === data[i + 2] &&
          data[i] < 255 && !rates[j] && !rates[j + 1] && !rates[j + 2] &&
          !rates[j + 3] && !rates[j + 4] && !rates[j + 5]) {
        data.fill(255, i, i + 3);
        changed = true;
        continue;
      }
      if (rates[j + 3] || (channels === 6 && (rates[j + 4] || rates[j + 5]))) continue;
      let lane;
      if (data[i] < 255 && data[i + 1] === 255 && data[i + 2] === 255) lane = 0;
      else if (data[i] === 255 && data[i + 1] < 255 && data[i + 2] === 255) lane = 1;
      else if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] < 255) lane = 2;
      else continue;
      if (rates[j + (lane + 1) % 3] || rates[j + (lane + 2) % 3]) continue;
      const tone = Math.round(100 * (255 - data[i + lane]) / 255 * rates[j + lane] / maximum);
      const table = tables[lane];
      for (let c = 0; c < 3; c++) data[i + c] = table[3 * tone + c];
      // The delivered RGB carrier already includes density. Keep the local ink mask.
      if (rates[j + lane]) rates[j + lane] = maximum;
      changed = true;
    }
    return changed;
  }

  async function render(src, rates, width, height, channels) {
    const bitmap = await createImageBitmap(await (await fetch(src)).blob());
    const canvas = document.createElement('canvas');
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw Error('卷轴彩图尺寸已改变');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(bitmap, 0, 0);
      const raster = ctx.getImageData(0, 0, width, height);
      if (!apply(raster.data, rates, channels)) return src;
      ctx.putImageData(raster, 0, 0);
      return canvas.toDataURL('image/png');
    } finally {
      bitmap.close();
      canvas.width = canvas.height = 0;
    }
  }
  // The native recipe IDs live in an 8-bit grayscale mask. Allocate IDs only
  // after confirming that this segment has pixels requiring a black backing.
  function findRecipe(list, model) {
    return list.find(r => r.subPrintModel === model && r.colorLayerNum === 1 &&
      r.whiteLayerNum === (model === 4 || model === 0 ? 1 : -1) && r.varnishLayerNum === -1);
  }

  function makeRecipe(list, model) {
    const match = findRecipe(list, model);
    if (match) return match.maskId;
    const occupied = new Set(list.map(r => r.maskId));
    let id = 1;
    while (occupied.has(id)) id++;
    if (id > 255) throw Error('卷轴工艺编号已用完');
    list.push({maskId:id, subPrintModel:model, colorLayerNum:1,
      whiteLayerNum:model === 4 || model === 0 ? 1 : -1, varnishLayerNum:-1});
    return id;
  }

  async function rgba(src, w, h) {
    const bmp = await createImageBitmap(await (await fetch(src)).blob());
    try {
      if (bmp.width !== w || bmp.height !== h) throw Error('打印图与墨版尺寸不一致');
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(bmp,0,0);
      return {canvas,ctx,image:ctx.getImageData(0,0,w,h)};
    } finally { bmp.close(); }
  }

  // Six bytes for an intermediate pixel: owner, straight RGB, colour coverage,
  // white-under-colour coverage. Native RGBA already includes layer opacity.
  function layerPassTag(obj) {
    const color=Math.max(1,Number(obj?.colorLayerNum)||1),white=Math.max(1,Number(obj?.whiteLayerNum)||1);
    // 0 is outside, 1 is a hole, 2 is a legacy/transient colour sample with
    // no hint. Native 2D pass counts fit in the remaining byte in one field.
    // Larger imported values still resolve from their full native recipe.
    return Number.isInteger(color)&&color<=16&&Number.isInteger(white)&&white<=15?
      3+(color-1)*15+white-1:2;
  }
  function sampleTranslucent(field, at, rgba, offset, limits,passTag=2) {
    const r=rgba[offset],g=rgba[offset+1],b=rgba[offset+2];
    const k=255-Math.max(r,g,b),peak=255-Math.min(r,g,b);
    const black=k*limits[3]/255;
    const c=(255-r-k)*limits[0]/255+black;
    const m=(255-g-k)*limits[1]/255+black;
    const y=(255-b-k)*limits[2]/255+black;
    // Peak normalization preserves hue when all active colour limits move
    // together, including pure yellow where C and M contribute no ink.
    const gain=peak ? Math.max(c,m,y)/peak : Math.max(limits[0],limits[1],limits[2])/255;
    field[at]=passTag;
    field[at+1]=gain ? 255-Math.round(c/gain) : 255;
    field[at+2]=gain ? 255-Math.round(m/gain) : 255;
    field[at+3]=gain ? 255-Math.round(y/gain) : 255;
    const amount=rgba[offset+3]*gain;
    field[at+4]=Math.round(amount);
    field[at+5]=Math.round(amount*limits[4]/255);
  }

  // An isolated white drop stands out through transparent media. Keep the
  // faint tail process-only, and bring one underbase pass up smoothly into
  // the opaque strokes. The logo's solid source strokes have alpha 253/255.
  function standardWhite(field,at) {
    const coverage=field[at+4]/255;
    if(coverage<=0.22)return 0;
    const t=Math.min(1,(coverage-0.22)/(0.98-0.22));
    const eased=t*t*(3-2*t);
    const whiteLimit=Math.min(255,field[at+5]/coverage);
    return whiteLimit*eased*eased*eased;
  }

  // Read only chunk headers in normal base64 PNGs. A roll may have many
  // large images with no translucent layers; bypass decoding their pixels.
  function marker(src) {
    const prefix='data:image/png;base64,';
    if(!src.startsWith(prefix))return 'parse';
    const chars=src.length-prefix.length;
    for(let at=8;Math.ceil((at+8)/3)*4<=chars;){
      const start=prefix.length+Math.floor(at/3)*4;
      const end=prefix.length+Math.ceil((at+8)/3)*4;
      const header=atob(src.slice(start,end)).slice(at%3);
      const size=header.charCodeAt(0)*0x1000000+header.charCodeAt(1)*0x10000+header.charCodeAt(2)*256+header.charCodeAt(3);
      const name=header.slice(4,8);
      if(name==='phTr')return 'standard';
      if(name==='phDt')return 'dtf';
      if(name==='IEND')return null;
      at+=12+size;
    }
    return 'parse';
  }
  const expectedMedia=new WeakMap();
  function remember(layer,policy){
    if(policy?.translucent)expectedMedia.set(layer,policy.translucentMedia==='dtf'?'dtf':'standard');
    else expectedMedia.delete(layer);
    return policy;
  }
  async function translucent(segment, layer, {roll=true,is3dPrint=false,job,originX,originY}={}) {
    const ink=window.EPCLayerInk;
    const p=segment?.dataUrl&&marker(segment.dataUrl)?await ink.readPolicy(segment.dataUrl):null;
    if(!p?.translucent){
      if(segment?.photoHubTranslucentExpected)throw Error('原版导出过程中丢失半透明墨版，请重新生成打印数据');
      return;
    }
    if(p.translucentMedia==='dtf')throw Error('DTF 半透明需要平台的 UV DTF 转印贴纸工艺');
    if(is3dPrint||job?.is3dPrint||job?.selectedInkMode===111)throw Error('半透明需要平面、旋转或卷轴的普通彩印工艺；转印贴纸请选择 DTF 半透明');
    if(layer?.printType!==3||!Array.isArray(layer.maskList)||!segment.dataMaskUrl)
      throw Error('未找到原版彩图与工艺遮罩，无法生成半透明白底');
    const segmentIndex=roll?(job?.rollSegmentIndex??0):0;
    if(!Number.isInteger(segmentIndex)||segmentIndex<0||
        (segmentIndex>0&&(!Array.isArray(job.rollSegmentSizes)||segmentIndex>=job.rollSegmentSizes.length)))
      throw Error('卷轴半透明网点的分段位置无效');
    const preceding=roll?(job?.rollSegmentSizes?.slice(0,segmentIndex)||[]):[];
    if(preceding.some(s=>!Number.isInteger(s.heightPx)||s.heightPx<=0))throw Error('卷轴半透明网点的分段高度无效');
    const startX=originX??Math.round(layer.position?.[0]??0);
    const startY=originY??(Math.round(layer.position?.[1]??0)+preceding.reduce((sum,s)=>sum+s.heightPx,0));
    if(!Number.isInteger(startX)||!Number.isInteger(startY))throw Error('半透明网点的位置无效');
    const color=await rgba(segment.dataUrl,p.width,p.height);
    let mask;
    try{
      mask=await rgba(segment.dataMaskUrl,p.width,p.height);
      const recipes=layer.maskList.slice(), originalJob=job?.maskList;
      // Grab IDs from both copies of the vendor recipe list. The writer later
      // serializes the layer list as well as the job-level catalogue.
      for(const recipe of originalJob||[]){
        const same=recipes.find(r=>r.maskId===recipe.maskId);
        if(!same)recipes.push(recipe);
        else if(['subPrintModel','whiteLayerNum','colorLayerNum','varnishLayerNum'].some(k=>same[k]!==recipe[k]))
          throw Error('工艺编号存在冲突');
      }
      const original=new Map(recipes.map(r=>[r.maskId,r]));
      // The stock mask drops very light antialiased pixels. Recover the
      // colour pass count when there is only one possible value.
      // Never extend the native varnish outline beyond an actual mask pixel.
      const eligible=recipes.filter(r=>[0,1,6,7].includes(r.subPrintModel));
      const fallback=eligible.length&&eligible.every(r=>
        Math.max(1,r.colorLayerNum)===Math.max(1,eligible[0].colorLayerNum))?eligible[0]:null;
      const cache=new Map();
      function recipeId(sourceId,colorOn,whiteOn,owner) {
        const key=((sourceId*256+(sourceId?0:owner))*4)+(colorOn?2:0)+(whiteOn?1:0);
        if(cache.has(key))return cache.get(key);
        const src=original.get(sourceId);
        if(sourceId&&!src)throw Error('原版工艺遮罩含有未登记的编号');
        const inherited=src||fallback;
        if(src&&![0,1,2,6,7].includes(src.subPrintModel))
          throw Error('半透明像素叠加了不兼容的原版工艺');
        if(colorOn&&!inherited&&owner===2&&eligible.length>1)
          throw Error('半透明边缘缺少图层的原版墨层次数，请返回编辑器重新生成');
        const color=colorOn?(inherited?Math.max(1,inherited.colorLayerNum||1):
          owner>=3?1+Math.floor((owner-3)/15):1):-1;
        const white=whiteOn?1:-1;
        const gloss=src?.varnishLayerNum>0?src.varnishLayerNum:-1;
        let id=0;
        if(colorOn||gloss>0){
          const model=colorOn?(whiteOn?(gloss>0?7:0):(gloss>0?6:1)):2;
          let rec=recipes.find(r=>r.subPrintModel===model&&r.colorLayerNum===color&&r.whiteLayerNum===white&&r.varnishLayerNum===gloss);
          if(!rec){
            const used=new Set(recipes.map(r=>r.maskId));
            let next=1;while(used.has(next))next++;
            if(next>255)throw Error('半透明工艺遮罩的编号已用完');
            rec={maskId:next,subPrintModel:model,colorLayerNum:color,whiteLayerNum:white,varnishLayerNum:gloss};
            recipes.push(rec);
          }
          id=rec.maskId;
        }
        cache.set(key,id);
        return id;
      }
      const field=p.translucent,rgb=color.image.data,ids=mask.image.data;
      for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
        const index=y*p.width+x, at=index*6, i=index*4;
        if(!field[at])continue;
        const colorOn=field[at+4]>0;
        const white=colorOn&&window.EPCDeviceCoverage.coversWhite(standardWhite(field,at),startX+x,startY+y);
        const sourceId=ids[i+3]?ids[i]:0;
        const id=recipeId(sourceId,colorOn,white,field[at]);
        const gloss=original.get(sourceId)?.varnishLayerNum>0;
        if(!colorOn){
          rgb.fill(id?255:0,i,i+4);
          ids.fill(id,i,i+3);ids[i+3]=id?255:0;
          p.rates.fill(0,at,at+6);p.rates[at+5]=gloss?255:0;
          continue;
        }
        // Carry the original tone into the native colour RIP only once. Punching
        // holes in this PNG used to put a visible second screen over the ink.
        rgb[i]=field[at+1];rgb[i+1]=field[at+2];rgb[i+2]=field[at+3];rgb[i+3]=field[at+4];
        ids.fill(id,i,i+3);ids[i+3]=255;
        // Source hue, coverage and W were applied above; the RIP must not
        // scale them again. Still respect disabled lanes in the local dot gate.
        for(let c=0;c<4;c++)if(p.rates[at+c])p.rates[at+c]=255;
        p.rates[at+4]=white?255:0;p.rates[at+5]=gloss?255:0;
      }
      color.ctx.putImageData(color.image,0,0);mask.ctx.putImageData(mask.image,0,0);
      const newColor=await ink.attach(color.canvas.toDataURL(),window.EPCPlanarInk.pack(p.rates,p.width,p.height));
      const newMask=mask.canvas.toDataURL();
      segment.dataUrl=newColor;segment.dataMaskUrl=newMask;layer.maskList=recipes;
      if(Array.isArray(originalJob))job.maskList=recipes.slice();
    } finally {
      color.canvas.width=color.canvas.height=0;
      if(mask)mask.canvas.width=mask.canvas.height=0;
    }
  }

  async function prepareTranslucent(segments,job,roll) {
    const ink=window.EPCLayerInk;
    const tags=await Promise.all(segments.map(async(s,i)=>{
      const tag=s.dataUrl&&marker(s.dataUrl);
      return tag==='parse'?(await ink.readPolicy(s.dataUrl))?.translucentMedia:tag;
    }));
    const expect=job.printLayerData||[];
    const expected=segments.map((s,i)=>s.photoHubTranslucentExpected||expectedMedia.get(expect[i]));
    if(!tags.some(Boolean)&&!expected.some(Boolean))return;
    const dtf=tags.includes('dtf')||expected.includes('dtf');
    if(dtf){
      // Stock isStickerPrint uses three separate files and an eroded white base.
      if(roll||job.is3dPrint||job.printModel!==2||job.selectedInkMode!==111||
        segments.length!==3||expect.length!==3||
        !expect.every((r,i)=>r.printType===i&&r.layerNum===[3,1,2][i]))
        throw Error('DTF 半透明需要平台的原版 UV DTF 转印贴纸工艺（白 3 遍、彩 1 遍、光油 2 遍）');
      if(tags.some(t=>t!=='dtf'))throw Error('原版 UV DTF 三个墨版未全部保留半透明映射，请重新生成');
    }else{
      if(job.is3dPrint||job.selectedInkMode===111)throw Error('半透明需要普通二维彩印工艺');
      // The composite recipe mask is processed per segment after the native
      // roll exporter rotates it. Flatbed and rotary use device orientation.
      if(expect.every(r=>r.printType===3))return;
      if(roll||segments.length!==expect.length||tags.some(t=>!t)||!expect.length||
        !expect.every(r=>r.layerNum>0)||
        ![[0,[0,1]],[1,[0,1,2]],[2,[1]]].some(([model,passes])=>
          job.printModel===model&&passes.length===expect.length&&passes.every((type,i)=>expect[i].printType===type)))
        throw Error('原版二维彩印的墨版类型或半透明映射不完整，请重新生成');
    }
    const output=[];
    let reference,width,height;
    const pos=expect[0].position||[0,0];
    const startX=Math.round(pos[0]),startY=Math.round(pos[1]);
    if(!Number.isInteger(startX)||!Number.isInteger(startY))throw Error('半透明墨版的裁切位置无效');
    let extraWhite, singleUnderbase=false;
    for(let index=0;index<segments.length;index++){
      const plane=expect[index].printType,item=segments[index],p=await ink.readPolicy(item.dataUrl),field=p.translucent;
      const localPos=expect[index].position||[0,0];
      if(index===0){reference=field;width=p.width;height=p.height;}
      else if(p.width!==width||p.height!==height||localPos[0]!==pos[0]||localPos[1]!==pos[1]||
        !reference.every((v,i)=>v===field[i]))throw Error('白、彩、光油的裁切位置或图层映射不一致');
      const raster=plane===2?null:await rgba(item.dataUrl,width,height);
      // A global colour-only 2D job has no white file. Add the native white
      // pass only when the selected layer actually requests white dots.
      const addWhite=job.printModel===2&&!dtf&&plane===1;
      const syntheticWhite=addWhite?raster.ctx.createImageData(width,height):null;
      const repeatedWhite=!dtf&&plane===0&&expect[index].layerNum>1;
      try{
        let otherGloss=false,whiteUsed=false,otherWhiteUsed=false;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const index=y*width+x,at=index*6,i=index*4;
          if(!field[at]){
            if(plane===2&&p.rates[at+5]!==255)otherGloss=true;
            if(repeatedWhite&&raster.image.data[i]>0&&raster.image.data[i+3]>0)otherWhiteUsed=true;
            continue;
          }
          if(plane===2){p.rates[at+5]=255;continue;}
          const data=raster.image.data;
          const whiteRate=dtf?field[at+5]:standardWhite(field,at);
          const cover=dtf
            ? window.EPCDeviceCoverage.covers(plane===0?whiteRate:field[at+4],startX+x,startY+y)
            : plane===0 ? window.EPCDeviceCoverage.coversWhite(whiteRate,startX+x,startY+y) : field[at+4]>0;
          if(plane===0){
            // The ordinary stock white plane prints any nonzero alpha at full
            // strength, including opaque black. An off cell must be transparent.
            if(!cover||!dtf){data.fill(cover?255:0,i,i+3);data[i+3]=dtf||cover?255:0;}
            p.rates[at+4]=cover?255:0;
            if(cover)whiteUsed=true;
          }else{
            if(cover){data[i]=field[at+1];data[i+1]=field[at+2];data[i+2]=field[at+3];data[i+3]=dtf?255:field[at+4];}
            else data.fill(0,i,i+4);
            for(let c=0;c<4;c++)p.rates[at+c]=cover&&p.rates[at+c]?255:0;
            if(addWhite&&cover&&window.EPCDeviceCoverage.coversWhite(whiteRate,startX+x,startY+y)){
              syntheticWhite.data.fill(255,i,i+4);whiteUsed=true;
            }
          }
        }
        if(raster)raster.ctx.putImageData(raster.image,0,0);
        const src=raster?raster.canvas.toDataURL():item.dataUrl;
        // A stock gloss plane is kept byte-for-byte, including the native
        // outline expansion. Retain other layers' explicit local gloss policy.
        output.push(plane===2&&!otherGloss?await ink.attach(src,null,true):
          await ink.attach(src,window.EPCPlanarInk.pack(p.rates,width,height)));
        if(addWhite&&whiteUsed){
          raster.ctx.putImageData(syntheticWhite,0,0);
          extraWhite=raster.canvas.toDataURL();
        }
        if(repeatedWhite&&whiteUsed){
          // This legacy global format repeats the entire white image. The
          // receiver ignores a second white row, even with a distinct file.
          if(otherWhiteUsed)throw Error('当前工程共用多遍白墨。请切回逐图层工艺，或将半透明图层单独送印，以保留其他图层的白墨遍数。');
          singleUnderbase=true;
        }
      }finally{if(raster)raster.canvas.width=raster.canvas.height=0;}
    }
    segments.forEach((s,i)=>{s.dataUrl=output[i];s.photoHubTranslucentExpected=false;expectedMedia.delete(expect[i]);});
    if(singleUnderbase){
      expect[0].layerNum=1;
      segments[0].layerNum=1;
    }
    if(extraWhite){
      const original=expect[0];
      const base={printType:0,printTypeFileStr:'PicWhiteInk',layerNum:1,
        printLayerObjIds:[],position:original.position?.slice()};
      job.printModel=0;job.selectedInkMode=0;expect.unshift(base);
      segments.unshift({...base,dataUrl:extraWhite});
    }
  }

  async function backedWhite(segment, layer) {
    if (layer?.printType !== 3 || !Array.isArray(layer.maskList)) return;
    const whiteIds = new Set(layer.maskList.filter(r => r.subPrintModel === 3 &&
      r.whiteLayerNum === 1 && r.varnishLayerNum === -1).map(r => r.maskId));
    if (!whiteIds.size) return;
    const ink = window.EPCLayerInk;
    const p = await ink.readPolicy(segment.dataUrl);
    if (p?.channels !== 6) return;
    const mask = await rgba(segment.dataMaskUrl,p.width,p.height);
    let color;
    try {
      const recipes = layer.maskList.slice();
      const pixels = mask.image.data;
      let on,off,coverage;
      for (let i=0, j=0; i<pixels.length; i+=4,j+=6) {
        if (!pixels[i+3] || !whiteIds.has(pixels[i]) ||
            pixels[i] !== pixels[i+1] || pixels[i] !== pixels[i+2]) continue;
        if (p.rates[j] || p.rates[j+1] || p.rates[j+2] ||
            p.rates[j+3] !== 255 || p.rates[j+5]) continue;
        if (!color) {
          color = await rgba(segment.dataUrl,p.width,p.height);
          on = makeRecipe(recipes,4);
          off = makeRecipe(recipes,1);
          coverage = window.EPCDeviceCoverage.coverage(p.rates,p.width,p.height,'W',6,255);
        }
        const id = coverage[i/4] ? on : off;
        pixels.fill(id,i,i+3);
        color.image.data.fill(0,i,i+3);
        // Spot density is now encoded in the final recipe mask.
        p.rates[j+4] = coverage[i/4] ? 255 : 0;
      }
      if (!color) return;
      color.ctx.putImageData(color.image,0,0);
      mask.ctx.putImageData(mask.image,0,0);
      const output = await ink.attach(color.canvas.toDataURL(),window.EPCPlanarInk.pack(p.rates,p.width,p.height));
      const maskOutput = mask.canvas.toDataURL();
      segment.dataUrl = output;
      segment.dataMaskUrl = maskOutput;
      layer.maskList = recipes;
    } finally {
      mask.canvas.width = mask.canvas.height = 0;
      if (color) color.canvas.width = color.canvas.height = 0;
    }
  }
  window.EPCRollContone = {apply, render, calibrated:(lane,tone)=>tables[lane].subarray(tone*3,tone*3+3), backedWhite, translucent, layerPassTag, sampleTranslucent, prepareTranslucent, prepareDtf:prepareTranslucent, remember,
    expected:layer=>expectedMedia.get(layer)};
})();
