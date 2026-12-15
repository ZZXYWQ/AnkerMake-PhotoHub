"""Exact public bundle fixtures: no runtime, device, account or network access."""
import copy
import hashlib
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

import native_raster
import native_preview


class NativeBundleProfileTests(unittest.TestCase):
    def fixtures(self):
        keys = ('PH_NATIVE_ASSET_FIXTURE', 'PH_NATIVE_ASSET_FIXTURE_NEW', 'PH_NATIVE_ASSET_FIXTURE_126')
        roots = [Path(os.environ[key]) for key in keys if os.environ.get(key)]
        if not roots:
            self.skipTest('Set ' + ' / '.join(keys) + ' to public JS fixture folders')
        return roots

    def syntax(self, expression):
        checked = subprocess.run(['node', '--check', '--input-type=module'], input=expression, text=True, capture_output=True)
        self.assertEqual(checked.returncode, 0, checked.stderr)

    def test_raster_hash_symbols_anchors_and_syntax(self):
        roots = self.fixtures()
        for profile in native_raster.PROFILES:
            with self.subTest(profile=profile['name']):
                file = next((root / profile['name'] for root in roots if (root / profile['name']).exists()), None)
                self.assertIsNotNone(file, 'Missing supported bundle fixture')
                raw = file.read_bytes()
                expression = native_raster.patch_expression(raw)
                self.syntax(expression)
                names = profile['symbols']
                self.assertIn(names['initializers'], expression)
                self.assertIn(names['checker'] + '=PHNativeCheck;', expression)
                self.assertIn('file=>' + names['importer'] + '(', expression)
                reader = names.get('read_size', 'D4')
                self.assertIn('const size=await ' + reader + '(e);', expression)
                self.assertIn(names['plan'] + ' as ' + names.get('plan_export', 'v') + ',', raw.decode('utf-8'))
                with self.assertRaises(ValueError):
                    native_raster.patch_expression(raw + b'\n// altered')
                # Prove anchor verification is additional to identity verification.
                changed = raw.decode('utf-8').replace(profile['patches'][0][0], '/* removed */', 1).encode('utf-8')
                adjusted = copy.deepcopy(profile)
                adjusted['sha256'] = hashlib.sha256(changed).hexdigest()
                with patch.object(native_raster, 'PROFILES', [adjusted]):
                    with self.assertRaisesRegex(ValueError, 'anchor mismatch'):
                        native_raster.patch_expression(changed)

    def test_raster_126_original_dimensions_and_restore(self):
        """Run only the pinned image-size checker and DPI placement routine."""
        profile = next(p for p in native_raster.PROFILES if p['name'] == 'i18n-CCHftJFY.js')
        fixture = next((root / profile['name'] for root in self.fixtures() if (root / profile['name']).is_file()), None)
        self.assertIsNotNone(fixture)
        raw = fixture.read_bytes()
        expression = native_raster.patch_expression(raw)  # exact SHA and anchors before extracting code
        source = raw.decode('utf-8')
        start = source.index('A9=async(e,t=!1,n=')
        placement = source[start:source.index(',GWe=async(e,t=!0,', start)]
        js = """
const assert=require('node:assert/strict');
const window={__EUFY_PHOTOCRAFT_LARGE_IMAGES:true};
const noop=()=>{},C4=noop,MC=noop,LWe=noop,KWe=noop;
const j={infoPC:noop},xM=async f=>f, jWe=async f=>({ok:!f.corrupt}), qx=()=>true;
const PWe=31457280,D9=async f=>f.dims, S4=async f=>({...f.dims}),WWe=opts=>opts.selectFile;
let IWe,SC=async()=>'resize',bWe=()=>true,bPe=async()=>({width:12800});
const Q3=f=>f,$3=async()=>({xDPI:150,yDPI:300}),Fe={pixelToMm:(n,d)=>n*25.4/d,mmToPixel:(n,d)=>n*d/25.4};
const calls=[],canvasEditor={canvas:{getObjects:()=>[],width:50,height:50},addImageByDpi:(src,dims,cb,resize)=>calls.push({src,dims,resize})};
const m1={get:async()=>({canvasEditor,getInstance:()=>({getCanvasDpi:()=>50})})};
""" + expression + ";\nconst " + placement + ";\n" + """
(async()=>{
 for(const dims of [{width:51160,height:1924},{width:1924,height:51160}]){
  const file={dims,size:12000000,slice:noop};
  assert.equal(await IWe(file,null,false,'png'),true);
  assert.equal(await IWe({...file,corrupt:true},null,false,'png'),false);
  assert.equal(bWe(file.size,dims.width,dims.height),false);
  assert.deepEqual(await bPe(file),{...dims,url:file});
  assert.deepEqual(window.__EPC_NATIVE_IMPORT_FILE(file),[file]);
  await A9(file,false,'png','sample.png');
  assert.equal(calls.length,1);
  const out=calls.pop();assert.equal(out.src,file);assert.equal(out.resize,false);
  assert(Math.abs(out.dims.width-dims.width*50/150)<1e-6);
  assert(Math.abs(out.dims.height-dims.height*50/300)<1e-6);
  window.__EUFY_PHOTOCRAFT_LARGE_IMAGES=false;
  assert.equal(await IWe(file,null,false,'png'),false);
  assert.equal(bWe(file.size,dims.width,dims.height),true);
  assert.equal((await bPe(file)).width,12800);
  await A9(file,false,'png','sample.png');assert.equal(calls.pop().resize,true);
  window.__EUFY_PHOTOCRAFT_LARGE_IMAGES=true;
 }
})().catch(e=>{console.error(e);process.exitCode=1});
"""
        result = subprocess.run(['node', '-'], input=js, encoding='utf-8', capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_preview_matching_pairs_bounds_and_syntax(self):
        roots = self.fixtures()
        for profile in native_preview.PROFILES:
            with self.subTest(profile=profile['editor']):
                raster = next((root / profile['raster'] for root in roots if (root / profile['raster']).exists()), None)
                editor = next((root / profile['editor'] for root in roots if (root / profile['editor']).exists()), None)
                self.assertIsNotNone(raster)
                self.assertIsNotNone(editor)
                self.assertEqual(hashlib.sha256(editor.read_bytes()).hexdigest(), profile['editor_sha'])
                editor_source = editor.read_text(encoding='utf-8')
                self.assertIn('var ' + profile['scene'] + '=class{constructor(e,t,n,r=`preview-panel`)', editor_source)
                self.assertIn('a as ' + profile['engine'] + ',', editor_source)
                source = raster.read_text(encoding='utf-8')
                self.assertIn(profile['manager'] + '=class e{', source)
                method = native_preview.bounded_raster_method(source, profile)
                self.syntax('const bounded=' + method + ';')
                if profile['editor'] == '2d-editor-J1QUnOzQ.js':
                    bound = 'v=Math.min(v,4096*25.4/Math.max(C.format_size_w,h));'
                    anchor = 'var ee=Y.scaleToWidth(C.format_size_w,h,v);'
                    self.assertIn('new co(r)', editor_source)
                    self.assertIn('L as Lo,', editor_source)
                    self.assertIn('new Lo(i,t,n,Io,Zo)', editor_source)
                    self.assertIn('createTextureByKeepCrop(e,r.colorBase64)', editor_source)
                    self.assertIn('await n.setGrayscale(e)', editor_source)
                    self.assertIn('from"./eventbus-BgGQtRdq.js"', editor_source)
                else:
                    bound = '_=Math.min(_,4096*25.4/Math.max(S.format_size_w,m));'
                    anchor = 'var T=' + profile['scale'] + '.scaleToWidth(S.format_size_w,m,_);'
                self.assertEqual(method.count(bound + anchor), 1)
                with self.assertRaises(ValueError):
                    native_preview.bounded_raster_method(source + '// altered', profile)
                other = next(item for item in native_preview.PROFILES if item is not profile)
                with self.assertRaises(ValueError):
                    native_preview.bounded_raster_method(source, other)
                changed = source.replace(anchor, '/* removed */', 1)
                adjusted = dict(profile, raster_sha=hashlib.sha256(changed.encode('utf-8')).hexdigest())
                with self.assertRaisesRegex(ValueError, 'anchor mismatch'):
                    native_preview.bounded_raster_method(changed, adjusted)


if __name__ == '__main__':
    unittest.main()
