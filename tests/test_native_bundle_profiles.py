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
        roots = [Path(value) for value in (os.environ.get('PH_NATIVE_ASSET_FIXTURE'), os.environ.get('PH_NATIVE_ASSET_FIXTURE_NEW')) if value]
        if not roots:
            self.skipTest('Set PH_NATIVE_ASSET_FIXTURE / PH_NATIVE_ASSET_FIXTURE_NEW to public JS fixture folders')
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
                with self.assertRaises(ValueError):
                    native_raster.patch_expression(raw + b'\n// altered')
                # Prove anchor verification is additional to identity verification.
                changed = raw.decode('utf-8').replace(profile['patches'][0][0], '/* removed */', 1).encode('utf-8')
                adjusted = copy.deepcopy(profile)
                adjusted['sha256'] = hashlib.sha256(changed).hexdigest()
                with patch.object(native_raster, 'PROFILES', [adjusted]):
                    with self.assertRaisesRegex(ValueError, 'anchor mismatch'):
                        native_raster.patch_expression(changed)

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
                self.assertEqual(method.count('_=Math.min(_,4096*25.4/Math.max(S.format_size_w,m));'), 1)
                self.assertIn('var T=' + profile['scale'] + '.scaleToWidth(', method)
                with self.assertRaises(ValueError):
                    native_preview.bounded_raster_method(source + '// altered', profile)
                other = next(item for item in native_preview.PROFILES if item is not profile)
                with self.assertRaises(ValueError):
                    native_preview.bounded_raster_method(source, other)
                changed = source.replace('var T=' + profile['scale'] + '.scaleToWidth(S.format_size_w,m,_);', '/* removed */', 1)
                adjusted = dict(profile, raster_sha=hashlib.sha256(changed.encode('utf-8')).hexdigest())
                with self.assertRaisesRegex(ValueError, 'anchor mismatch'):
                    native_preview.bounded_raster_method(changed, adjusted)


if __name__ == '__main__':
    unittest.main()
