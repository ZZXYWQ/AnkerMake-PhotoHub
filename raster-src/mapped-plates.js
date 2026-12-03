/* Independent flat ink plates for the local, file-only exporter. */
(() => {
  'use strict';

  const activeObjects = new WeakSet();

  async function drawForExport(object, ctx, draw) {
    if (activeObjects.has(object)) throw Error('图层正在导出，请稍后重试');
    activeObjects.add(object);
    // The host still points to the editor canvas. Its viewport may omit a layer
    // that falls inside our paper crop. Override only this object's culling test.
    const cull = object.canvas?.skipOffscreen && typeof object.isOnScreen === 'function';
    const saved = new Map();
    for (const name of [...(cull ? ['isOnScreen'] : []), ...(object.contour_clip_path ? ['clipPath', 'contour_clip_path_set'] : [])]) {
      saved.set(name, Object.getOwnPropertyDescriptor(object, name));
    }
    try {
      if (cull) object.isOnScreen = () => true;
      await draw(object, ctx);
    } finally {
      try {
        for (const [name, descriptor] of saved) {
          if (descriptor) Object.defineProperty(object, name, descriptor);
          else delete object[name];
        }
      } finally { activeObjects.delete(object); }
    }
  }

  function printable(object) {
    return object.visible !== false && object.opacity !== 0 && !object._skipPrint &&
      !object._isOutlineTag && !object._isOutlineTitle &&
      !String(object.id || '').toLowerCase().includes('workspace');
  }

  function plateLayers(canvas) {
    if (canvas.clipPath || [canvas.backgroundImage, canvas.overlayImage].some(o => o && printable(o))) {
      throw Error('画布含全局裁剪或背景图，请先将要输出的内容转换为独立平面图层');
    }
    const layers = canvas.getObjects().filter(printable).map(object => {
      const label = object._layerNameCus || object.id || object.type;
      if (object.type === 'group' || object.type === 'activeSelection' || object.getObjects?.().length) {
        throw Error('请先解组，再逐层指定墨版：' + label);
      }
      const role = window.EPCPlanarInk.plateRole(object);
      if (role === 'auto') throw Error('请为每个可打印图层指定 CMY、K 或 W 墨版：' + label);
      if (!window.EPCPlanarInk.flat(object)) throw Error('分版需要平面图片、矩形或文字：' + label);
      if (object.globalCompositeOperation && object.globalCompositeOperation !== 'source-over') {
        throw Error('墨版导出需要普通混合模式：' + label);
      }
      const mask = window.EPCLayerInk.value(object);
      return { object, role, sample: window.EPCPlanarInk.sampler(object, mask) };
    });
    if (!layers.length) throw Error('画布中没有可导出的已分版图层');
    return layers;
  }

  // Fabric supplies scene-space corners. Leave a rasterization margin, and use
  // the entire surface for effects that can draw outside the object's bounds.
  function rasterBounds(object, m, width, height) {
    const corners = !object.shadow && !object.filters?.length && object.getCoords?.(true, true);
    if (!corners?.length) return [0, 0, width, height];
    const xs = corners.map(p => m[0] * p.x + m[2] * p.y + m[4]);
    const ys = corners.map(p => m[1] * p.x + m[3] * p.y + m[5]);
    if (![...xs, ...ys].every(Number.isFinite)) throw Error('图层边界坐标无效');
    return [
      Math.max(0, Math.floor(Math.min(...xs)) - 2), Math.max(0, Math.floor(Math.min(...ys)) - 2),
      Math.min(width, Math.ceil(Math.max(...xs)) + 2), Math.min(height, Math.ceil(Math.max(...ys)) + 2)
    ];
  }

  async function render(canvas, options = {}) {
    const { width = canvas.width, height = canvas.height, render: draw = (o, ctx) => o.render(ctx) } = options;
    const pixels = width * height;
    if (![width, height].every(n => Number.isSafeInteger(n) && n > 0) || pixels > 16 * 1024 * 1024) {
      throw Error('单次平面分版支持 1 至 1600 万像素，请调整导出范围');
    }
    const layers = plateLayers(canvas);
    const [a, b, c, d, e, f] = canvas.viewportTransform || [1, 0, 0, 1, 0, 0];
    const sx = width / canvas.width, sy = height / canvas.height;
    const m = [sx * a, sy * b, sx * c, sy * d, sx * e, sy * f];
    const det = m[0] * m[3] - m[1] * m[2];
    if (!m.every(Number.isFinite) || !Number.isFinite(det) || det === 0) throw Error('画布变换无效');
    const planes = Object.fromEntries(['C', 'M', 'Y', 'K', 'W'].map(name => [name, new Uint8Array(pixels)]));
    const scratch = document.createElement('canvas');
    const scaled = new Uint8Array(6);
    const output = [planes.C, planes.M, planes.Y, planes.K, planes.W];
    try {
      for (const { object, role, sample } of layers) {
        const [left, top, right, bottom] = rasterBounds(object, m, width, height);
        if (right <= left || bottom <= top) continue;
        // A fresh backing store clears both pixels and Canvas2D state.
        scratch.width = right - left;
        scratch.height = bottom - top;
        const ctx = scratch.getContext('2d', { willReadFrequently: true });
        ctx.setTransform(m[0], m[1], m[2], m[3], m[4] - left, m[5] - top);
        await drawForExport(object, ctx, draw);
        const rgba = ctx.getImageData(0, 0, scratch.width, scratch.height).data;
        const first = role === 'cmy' ? 0 : role === 'k' ? 3 : 4;
        const last = role === 'cmy' ? 2 : first;
        for (let row = top, offset = 0; row < bottom; row++) {
          const y = row + 0.5 - m[5];
          for (let col = left, index = row * width + col; col < right; col++, index++, offset += 4) {
            const alpha = rgba[offset + 3];
            if (!alpha) continue;
            const x = col + 0.5 - m[4];
            // Gradient anchors are relative to the Fabric object in scene space.
            sample(rgba, (m[3] * x - m[2] * y) / det, (m[0] * y - m[1] * x) / det, offset, scaled);
            for (let channel = first; channel <= last; channel++) {
              let source = 255;
              if (channel < 3) source = 255 - rgba[offset + channel];
              if (channel === 3) source = 255 - (0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2]);
              const ink = source * scaled[channel] / 255;
              const plane = output[channel];
              plane[index] = Math.round((ink * alpha + plane[index] * (255 - alpha)) / 255);
            }
          }
        }
      }
      return { width, height, planes };
    } finally {
      scratch.width = scratch.height = 0;
    }
  }

  window.EPCMappedPlates = { render };
})();
