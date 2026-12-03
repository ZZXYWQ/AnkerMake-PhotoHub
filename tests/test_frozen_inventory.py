"""Build-time check: redistributable runtime DLLs must travel inside the EXE."""
import os
from pathlib import Path
from PyInstaller.archive.readers import CArchiveReader

binary = Path(os.environ['PH_BRIDGE_EXE'])
entries = {name.replace('\\', '/').lower() for name in CArchiveReader(binary).toc}
required = {'python312.dll', 'vcruntime140.dll', 'vcruntime140_1.dll',
            'msvcp140.dll', 'msvcp140_1.dll',
            'onnxruntime/capi/onnxruntime.dll',
            'onnxruntime/capi/onnxruntime_providers_shared.dll'}
missing = sorted(required - entries)
assert not missing, 'Runtime DLLs missing from the standalone EXE: ' + ', '.join(missing)
print('PASS standalone EXE includes Python, VC runtime, and ONNX CPU DLLs; no developer tool install required')
