const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// An optional original PNG exercises the same path as the repeatable alpha ramp.
const input = process.argv[2];
const output = process.argv[3];
const repo = path.resolve(__dirname, '..');

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage();
    for (const file of ['payload/raster-tools.js', 'payload/ink-layer.js']) {
      await page.addScriptTag({path: path.join(repo, file)});
    }
    const png = input ? 'data:image/png;base64,' + fs.readFileSync(input).toString('base64') : null;
    const result = await page.evaluate(async ({png, save}) => {
      function surface(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      }
      const bitmap = async url => createImageBitmap(await (await fetch(url)).blob());
      let source;
      if (png) {
        const image = await bitmap(png);
        source = surface(image.width, image.height);
        source.getContext('2d').drawImage(image, 0, 0);
        image.close();
      } else {
        const steps = [0, 1, 26, 56, 57, 64, 96, 128, 160, 191, 230, 249, 250, 253, 255];
        source = surface(64 * steps.length, 64);
        const ctx = source.getContext('2d');
        const frame = ctx.createImageData(source.width, source.height);
        for (let y=0; y<source.height; y++) {
          for (let x=0; x<source.width; x++) {
            const i = (y * source.width + x) * 4;
            frame.data.set([32, 211, 148, steps[Math.floor(x / 64)]], i);
          }
        }
        ctx.putImageData(frame, 0, 0);
      }
      const {width, height} = source;
      const art = {id: 'logo', type: 'image', left: 0, top: 0, width, height, opacity: 1,
        getBoundingRect: () => ({left: 0, top: 0, width, height}),
        calcTransformMatrix: () => [1, 0, 0, 1, width/2, height/2],
        customInkModeConfig: {photoHubPlanarInk: {version: 1, translucent: true, white: 100, varnish: 0, fields: {}}}};
      window.__EPC_LAYER_INK = {hasCustom: () => true, hasPlanar: () => true};
      window.EPCComposition = {renderNative: async (o, ctx) => {
        ctx.save();
        ctx.globalAlpha = o.opacity;
        ctx.drawImage(source, 0, 0);
        ctx.restore();
      }};
      const policy = await EPCLayerInk.policy({width, height, getObjects: () => [art]});
      const annotated = await EPCLayerInk.attach(source.toDataURL(), policy);
      const turn = surface(width, height);
      const ctx = turn.getContext('2d', {willReadFrequently: true});
      ctx.translate(width, height);
      ctx.scale(-1, -1);
      ctx.drawImage(source, 0, 0);
      ctx.resetTransform();
      const rotated = await EPCLayerInk.rotatePolicy(annotated, turn.toDataURL(), true);
      const original = ctx.getImageData(0, 0, width, height);
      const mask = ctx.createImageData(width, height);
      const alphas = ctx.createImageData(width, height);
      for (let at=0; at<mask.data.length; at+=4) {
        const a = original.data[at+3];
        if (a) mask.data.set([17, 17, 17, 255], at);
        alphas.data.set([a, a, a, 255], at);
      }
      ctx.putImageData(mask, 0, 0);
      let initialMask;
      if (save) {
        const beforeTurn = surface(width, height);
        const beforeCtx = beforeTurn.getContext('2d');
        beforeCtx.translate(width, height);
        beforeCtx.scale(-1, -1);
        beforeCtx.drawImage(turn, 0, 0);
        initialMask = beforeTurn.toDataURL();
      }
      const segment = {dataUrl: rotated, dataMaskUrl: turn.toDataURL()};
      const layer = {printType: 3, maskList: [{maskId: 17, subPrintModel: 0, colorLayerNum: 1, whiteLayerNum: 1, varnishLayerNum: -1}]};
      await EPCRollContone.translucent(segment, layer, {roll: true, originX: 0, originY: 0, is3dPrint: false});
      const read = async url => {
        const img = await bitmap(url);
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0);
        img.close();
        return ctx.getImageData(0, 0, width, height).data;
      };
      const printedMask = await read(segment.dataMaskUrl);
      const color = await read(segment.dataUrl);
      const recipe = new Map(layer.maskList.map(r => [r.maskId, r]));
      const bins = Array.from({length: 11}, () => ({pixels: 0, target: 0, colorAlpha: 0, whiteTarget: 0, withColor: 0, withWhite: 0}));
      let outsideMarks = 0, unknownRecipe = 0;
      for (let i=0; i<color.length; i+=4) {
        const a = original.data[i+3];
        const bin = bins[Math.round(a*10/255)];
        const id = printedMask[i+3] ? printedMask[i] : 0;
        const r = recipe.get(id);
        const hasColor = Boolean(id && r && r.colorLayerNum > 0);
        const white = Boolean(id && r && r.whiteLayerNum > 0);
        const x=(i/4)%width, y=Math.floor(i/4/width);
        if (color[i+3] !== a || hasColor !== (a > 0)) throw Error('Colour alpha or recipe mismatch at '+[x,y]);
        for (let c=0; a && c<3; c++) {
          if (color[i+c] !== original.data[i+c]) throw Error('Straight colour changed at '+[x,y,c]);
        }
        const t = Math.max(0, Math.min(1, (a/255-.22)/.76));
        const whiteFraction = (t*t*(3-2*t))**3;
        const expectedWhite = EPCDeviceCoverage.coversWhite(255*whiteFraction, x, y);
        if (white !== expectedWhite || (white && r.whiteLayerNum !== 1)) throw Error('Misregistered white at '+[x,y,a]);
        if (id && !r) unknownRecipe++;
        if (!a && (id || color[i+3])) outsideMarks++;
        bin.pixels++;
        bin.target += a/255;
        bin.whiteTarget += whiteFraction;
        bin.colorAlpha += color[i+3]/255;
        bin.withColor += Number(hasColor);
        bin.withWhite += Number(white);
      }
      ctx.putImageData(alphas, 0, 0);
      return {width, height, bins, outsideMarks, unknownRecipe, recipes: layer.maskList,
        files: save ? {color:segment.dataUrl, mask:segment.dataMaskUrl, 'input-alpha':turn.toDataURL(),
          'before-rotation-color':annotated, 'before-rotation-mask':initialMask} : null};
    }, {png, save: Boolean(output)});
    if (output) {
      fs.mkdirSync(output, {recursive:true});
      for (const [name, url] of Object.entries(result.files))
        fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
      fs.writeFileSync(path.join(output, 'recipes.json'), JSON.stringify(result.recipes, null, 2));
      const {files, ...report} = result;
      fs.writeFileSync(path.join(output, 'raster-audit.json'), JSON.stringify(report, null, 2));
    }
    assert.equal(result.outsideMarks, 0, 'transparent background must print no colour or white');
    assert.equal(result.unknownRecipe, 0, 'every printing pixel must resolve to a native recipe');
    assert.ok(result.recipes.every(r => !(r.varnishLayerNum > 0)), 'gloss must stay off');
    for (const bin of result.bins) {
      assert.equal(bin.colorAlpha, bin.target, 'printed colour alpha differs from source');
      // Each synthetic stripe spans a complete 64 × 64 screen. Arbitrary input
      // shapes can occupy any subset of the screen and are checked per pixel.
      if (!input && bin.pixels) assert.ok(Math.abs(bin.withWhite-bin.whiteTarget)/bin.pixels <= 1/255,
        'white coverage diverges from the underbase curve: '+JSON.stringify(bin));
    }
    console.log('PASS translucent rotated print PNG and white recipe mask', result.width, result.height);
  } finally {
    await browser.close();
  }
}

main().catch(e => { console.error(e); process.exitCode=1; });
