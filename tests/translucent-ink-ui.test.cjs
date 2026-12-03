const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 750 } });
    await page.setContent('<meta charset="utf-8"><body class="epc-native-layout"><section><div><span>墨水模式</span></div></section>');
    for (const file of ['raster-src/ink-density.js', 'raster-src/planar-ink.js', 'payload/ink-layer.js', 'payload/ink-control.js'])
      await page.addScriptTag({ path: path.resolve(__dirname, '..', file) });
    await page.evaluate(() => {
      class Layer {
        toObject() {
          return { id: this.id, type: this.type, subPrintModel: this.subPrintModel, customInkModeConfig: this.customInkModeConfig };
        }
      }
      window.makeLayer = options => Object.assign(new Layer(), options);
      window.layers = ['logo', 'background'].map(id => makeLayer({ id, type: 'image', subPrintModel: 0 }));
      layers[0].customInkModeConfig = {
        configs: [{ printType: 2, layerNum: 1 }],
        photoHubInkDensity: { version: 1, cmyk: [70, 80, 90, 100] },
        photoHubPlanarInk: { version: 1, white: 80, varnish: 35, fields: { W: { mode: 'alpha', min: 10, max: 80, invert: false } } }
      };
      window.active = 0;
      const editor = {
        canvas: { getActiveObject: () => layers[active], getObjects: () => layers, requestRenderAll() {} },
        async executeCommand(name, args) {
          if (name !== 'propertyCommand') throw Error('Unexpected editor command');
          const target = layers.find(o => o.id === args.ids[0]);
          const apply = values => args.properties.forEach((key, i) => { target[key] = values[target.id][i]; });
          window.lastCommand = { undo: () => apply(args.oldValues), redo: () => apply(args.newValues) };
          lastCommand.redo();
          return lastCommand;
        }
      };
      window.__EPC_APP = { actions: { finish: { run: async () => true } } };
      window.paper = { category: 103, sub_category: 1, print_param: '{}' };
      const manager = { getProjectData: () => ({ canvasesIndex: 0, canvases: [paper] }) };
      EPCInkControl.install({ host: { editor: () => editor, project: () => 'project', manager: () => manager }, status() {},
        api: async () => ({ ready: true, mask: 15, layerPolicySupported: true, planarGradientSupported: true, densityPolicySupported: true })
      });
    });
    const mode = page.getByRole('combobox', { name: '当前图层墨量模式' });
    const gloss = page.locator('[data-density=G]');
    await page.waitForFunction(() => !document.querySelector('select[aria-label="当前图层墨量模式"]').disabled);
    assert.equal(await mode.inputValue(), 'normal');
    assert.deepEqual(await mode.locator('option').allTextContents(), ['普通', '半透明', 'DTF 半透明']);
    await mode.selectOption('translucent');
    await page.waitForFunction(() => layers[0].toObject().customInkModeConfig.photoHubPlanarInk.translucent === true);
    assert.deepEqual(await page.evaluate(() => {
      const visible = __EPC_LAYER_INK.hasTranslucent();
      layers[0]._skipPrint = true;
      const skipped = __EPC_LAYER_INK.hasTranslucent();
      delete layers[0]._skipPrint;
      return [visible, skipped];
    }), [true, false]);
    assert(await gloss.isDisabled());
    assert(await page.getByLabel('当前图层对应的墨版').isDisabled());
    assert(!(await page.locator('[data-density=W]').isDisabled()));
    await page.getByText('半透明用法', { exact: true }).click();
    assert(await page.getByText(/完全透明处露出材料本色/).isVisible());
    assert(await page.getByText(/彩墨覆盖低于 22%/).isVisible());
    assert.match(await page.locator('[data-density=W]').getAttribute('title'), /W 100%/);
    await page.evaluate(() => lastCommand.undo());
    await page.waitForFunction(() => document.querySelector('select[aria-label="当前图层墨量模式"]').value === 'normal');
    await page.evaluate(() => lastCommand.redo());
    await page.waitForFunction(() => document.querySelector('[data-density=G]').disabled);
    await page.evaluate(() => { window.active = 1; });
    await page.waitForFunction(() => !document.querySelector('[data-density=G]').disabled);
    assert.equal(await mode.inputValue(), 'normal');
    assert.equal(await page.evaluate(() => layers[1].customInkModeConfig), undefined);
    await page.evaluate(() => {
      layers[0] = makeLayer(JSON.parse(JSON.stringify(layers[0].toObject())));
      window.active = 0;
    });
    await page.waitForFunction(() => document.querySelector('select[aria-label="当前图层墨量模式"]').value === 'translucent');
    await page.evaluate(() => {
      const saved = layers[0].toObject();
      saved.customInkModeConfig.photoHubPlanarInk.translucentMedia = 'roll';
      layers[0] = makeLayer(JSON.parse(JSON.stringify(saved)));
      window.active = 1;
    });
    await page.waitForFunction(() => document.querySelector('select[aria-label="当前图层墨量模式"]').value === 'normal');
    await page.evaluate(() => {window.active = 0;});
    await page.waitForFunction(() => document.querySelector('select[aria-label="当前图层墨量模式"]').value === 'translucent');
    // Version 0.8.8.9 saved phTr projects without a media key. Moving the
    // same layer between roll, flatbed and cup keeps one ordinary setting.
    for (const canvas of [
      { category: 101, sub_category: 101, model: 0 },
      { category: 4, sub_category: 14, model: 1 },
      { category: 4, sub_category: 5, model: 6 },
      { category: 101, sub_category: 102, model: 7 },
      { category: 103, sub_category: 103, model: 0 }
    ]) {
      await page.evaluate(({category, sub_category, model}) => {
        Object.assign(paper, {category, sub_category});
        layers[0].subPrintModel = model;
      }, canvas);
      // Reading before export also verifies native craft eligibility.
      await page.evaluate(() => __EPC_LAYER_INK.beforeExport());
      await mode.selectOption('normal');
      await page.waitForFunction(() => !layers[0].customInkModeConfig.photoHubPlanarInk.translucent);
      await mode.selectOption({label:'半透明'});
      await page.waitForFunction(() => layers[0].customInkModeConfig.photoHubPlanarInk.translucent);
      assert.equal(await page.evaluate(() => layers[0].customInkModeConfig.photoHubPlanarInk.translucentMedia), undefined);
      assert.equal(await mode.inputValue(), 'translucent');
      assert(await page.getByText(/平面、旋转和卷轴共用此模式/).isVisible());
      if ([6,7].includes(canvas.model))assert(await page.getByText('沿用原版工艺光油', {exact:true}).isVisible());
    }
    await page.evaluate(async () => {
      await __EPC_LAYER_INK.setTranslucent('logo', false);
      await __EPC_LAYER_INK.setTranslucent('logo', true, 'roll');
    });
    assert.equal(await page.evaluate(() => layers[0].customInkModeConfig.photoHubPlanarInk.translucent), true);
    await page.locator('.epc-planar-ink>summary').click();
    await page.getByText('C 渐变', { exact: true }).click();
    await page.locator('[name=CMode]').selectOption('luma');
    await page.locator('[name=CMax]').fill('62');
    await page.getByRole('button', { name: '应用当前图层墨量与渐变' }).click();
    await page.waitForFunction(() => layers[0].toObject().customInkModeConfig.photoHubPlanarInk.fields.C?.max === 62);
    assert.equal(await mode.inputValue(), 'translucent');
    await page.evaluate(() => { layers[0].subPrintModel = 4; });
    const incompatibility = await page.evaluate(async () => {
      try { await __EPC_LAYER_INK.beforeExport(); return null; }
      catch (error) { return error.message; }
    });
    assert(incompatibility?.includes('logo'), 'The incompatible layer is identified before export');
    await mode.selectOption('normal');
    await page.waitForFunction(() => !layers[0].toObject().customInkModeConfig.photoHubPlanarInk.translucent);
    const config = await page.evaluate(() => layers[0].toObject().customInkModeConfig);
    assert.equal(config.photoHubPlanarInk.white, 80);
    assert.equal(config.photoHubPlanarInk.varnish, 35);
    assert.equal(config.photoHubPlanarInk.fields.W.max, 80);
    assert.equal(config.photoHubPlanarInk.fields.C.max, 62);
    assert.deepEqual(config.photoHubInkDensity.cmyk, [70, 80, 90, 100]);
    assert.deepEqual(config.configs, [{ printType: 2, layerNum: 1 }]);
    await page.evaluate(() => { layers[0].subPrintModel = 0; });
    await page.waitForFunction(() => !document.querySelector('[value=dtf]').disabled);
    await mode.selectOption('dtf');
    await page.waitForFunction(() => layers[0].toObject().customInkModeConfig.photoHubPlanarInk.translucentMedia === 'dtf');
    assert(await page.getByText(/当前画布是卷轴/).isVisible());
    assert(await page.getByText(/白底目标覆盖 40%/).isVisible());
    assert.equal(await page.locator('[data-density=W]').evaluate(el=>el.title), '');
    const readout = page.getByText('按原版保护层 · 2 遍');
    assert(await readout.isVisible());
    assert(await gloss.isHidden());
    await page.evaluate(() => {
      layers[0] = makeLayer(JSON.parse(JSON.stringify(layers[0].toObject())));
      layers[0].subPrintModel = 111;
      Object.assign(paper, { category: 101, sub_category: 12, print_param: '{"selectedInkMode":111}' });
    });
    await page.waitForFunction(() => document.querySelector('[value=translucent]').disabled);
    assert.equal(await mode.inputValue(), 'dtf');
    assert(!(await page.getByText(/当前画布是卷轴/).isVisible()));
    await page.evaluate(() => __EPC_LAYER_INK.beforeExport());
    await mode.selectOption('normal');
    await page.waitForFunction(() => !layers[0].toObject().customInkModeConfig.photoHubPlanarInk.translucent);
    assert.deepEqual(await page.evaluate(() => [
      layers[0].subPrintModel, layers[0].customInkModeConfig.photoHubPlanarInk.translucentMedia ?? null,
      layers[0].customInkModeConfig.photoHubPlanarInk.varnish, paper.print_param
    ]), [111, null, 35, '{"selectedInkMode":111}']);
    assert(await page.getByText(/当前使用贴纸工艺，可选/).isVisible());
    await page.evaluate(() => __EPC_INK_UI.dispose());
    console.log('PASS flatbed/rotary/roll share one translucent setting; legacy roll save/API, DTF, undo/redo, gradients, native varnish, switching layers and crafts');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
