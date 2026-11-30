"""Run deterministic Python tests; exclude packaged/host/real-model integrations."""
from pathlib import Path
import sys
import unittest

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
suite = unittest.TestSuite()
for name in [
    'test_cdp_loader.py', 'test_native_raster.py', 'test_raster_import.py',
    'test_whole_image.py', 'test_local_relief.py', 'test_ink_texture.py',
    'test_ai_depth.py', 'test_ai_strokes.py',
]:
    suite.addTests(unittest.defaultTestLoader.discover(str(root / 'tests'), pattern=name))
sys.exit(not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful())
