const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    for (const file of ['raster-src/ink-density.js', 'raster-src/planar-ink.js', 'payload/ink-layer.js', 'raster-src/mapped-plates.js']) {
      await page.addScriptTag({ path: path.resolve(__dirname, '..', file) });
    }
    const result = await page.evaluate(async () => {
      function rect(role, fill, x = 0, width = 4, opacity = 1) {
        return {
          type: 'rect', id: role, width, height: 1, opacity,
          customInkModeConfig: { photoHubPlateRole: role },
          calcTransformMatrix() { return [1, 0, 0, 1, x + width / 2, 0.5]; },
          getCoords() { return [{ x, y: 0 }, { x: x + width, y: 0 }, { x: x + width, y: 1 }, { x, y: 1 }]; },
          render(ctx) { ctx.globalAlpha = opacity; ctx.fillStyle = fill; ctx.fillRect(x, 0, width, 1); }
        };
      }
      const canvas = objects => ({ width: 4, height: 1, getObjects: () => objects });
      const colors = rect('cmy', '#0080ff');
      const black = rect('k', '#000', 0, 4, 0.5);
      black.customInkModeConfig = EPCInkDensity.config(black, [100, 100, 100, 50]);
      const white = rect('w', '#000');
      white.customInkModeConfig.photoHubPlanarInk = { version: 1, white: 50, varnish: 100, fields: {} };
      const holes = rect('w', '#f00', 1, 2);
      holes.customInkModeConfig.photoHubPlanarInk = { version: 1, white: 0, varnish: 100, fields: {} };
      const hidden = { type: 'group', visible: false };
      const data = await EPCMappedPlates.render(canvas([colors, black, white, holes, hidden]));
      const flattened = Object.fromEntries(Object.entries(data.planes).map(([k, v]) => [k, [...v]]));

      const rotated = rect('w', '#777', 0, 4);
      rotated.customInkModeConfig.photoHubPlanarInk = { version: 1, white: 100, varnish: 100, fields: {
        W: { mode: 'linear', min: 0, max: 100, invert: false, a: [0, 0.5], b: [1, 0.5] }
      } };
      const portrait = { width: 1, height: 4, viewportTransform: [0, 1, -1, 0, 1, 0], getObjects: () => [rotated] };
      const ramp = await EPCMappedPlates.render(portrait, { width: 2, height: 8 });

      const tinted = rect('cmy', '#000');
      tinted.customInkModeConfig = EPCInkDensity.config(tinted, [50, 100, 100, 100]);
      tinted.customInkModeConfig.photoHubInkMask = 5;
      const isolated = (await EPCMappedPlates.render(canvas([tinted]))).planes;
      const offscreen = rect('k', '#000');
      const realVisibility = () => false;
      Object.setPrototypeOf(offscreen, { isOnScreen: realVisibility });
      offscreen.canvas = { skipOffscreen: true };
      offscreen.contour_clip_path = {};
      const savedClip = { original: true };
      offscreen.clipPath = savedClip;
      const hostDraw = (o, ctx) => {
        if (o.canvas.skipOffscreen && !o.isOnScreen()) return;
        o.clipPath = o.contour_clip_path;
        o.contour_clip_path_set = true;
        o.render(ctx);
      };
      const fullPaper = await EPCMappedPlates.render(canvas([offscreen]), { render: hostDraw });
      try {
        await EPCMappedPlates.render(canvas([offscreen]), { render(o, ctx) { hostDraw(o, ctx); throw Error('test'); } });
      } catch (error) { if (error.message !== 'test') throw error; }
      const restored = offscreen.clipPath === savedClip && !Object.hasOwn(offscreen, 'contour_clip_path_set') &&
        !Object.hasOwn(offscreen, 'isOnScreen') && offscreen.isOnScreen === realVisibility && offscreen.canvas.skipOffscreen;
      const invalid = [];
      for (const object of [{ type: 'group' }, rect('auto', '#fff'), { ...rect('cmy', '#fff'), isRaised: true },
        { ...rect('k', '#fff'), globalCompositeOperation: 'multiply' }]) {
        try { await EPCMappedPlates.render(canvas([object])); }
        catch (error) { invalid.push(error.message); }
      }
      return { flattened, ramp: [...ramp.planes.W], isolated: Object.values(isolated).map(v => v[0]),
        fullPaper: [...fullPaper.planes.K], restored, invalid };
    });
    assert.deepEqual(result.flattened, { C: [255,255,255,255], M: [127,127,127,127], Y: [0,0,0,0],
      K: [64,64,64,64], W: [128,0,0,128] });
    assert.deepEqual(result.ramp, [16,16,48,48,80,80,112,112,143,143,175,175,207,207,239,239]);
    assert.deepEqual(result.isolated, [128,0,255,0,0]);
    assert.deepEqual(result.fullPaper, [255,255,255,255]);
    assert.equal(result.restored, true);
    assert.deepEqual(result.invalid.map(m => m.split('：')[0]), [
      '请先解组，再逐层指定墨版', '请为每个可打印图层指定 CMY、K 或 W 墨版',
      '分版需要平面图片、矩形或文字', '墨版导出需要普通混合模式'
    ]);
    console.log('PASS five independent plate arrays, additive overprint across roles, W knockout within role, opacity, gating, crop and rotation');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
