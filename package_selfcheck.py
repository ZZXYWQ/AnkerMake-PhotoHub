"""Offline installation checks. Never starts an app, server, or printer task."""
import hashlib
import importlib
from pathlib import Path


def check_package(root):
    root = Path(root)
    checks = []
    for name in ('adapter.js', 'raster-tools.js', 'ink-control.js', 'ink-layer.js',
                 'contours.js', 'canvas-contours.js', 'contour-host.js',
                 'context-menu.js', 'native-ui.js', 'local-ink-export.js',
                 'native/PhotoHubInk.dll', 'native/PhotoHubLocalInk.exe'):
        path = root / name
        checks.append({'item': name, 'ok': path.is_file() and path.stat().st_size > 0})
    for name in ('PIL.Image', 'numpy', 'onnxruntime'):
        try:
            importlib.import_module(name)
            checks.append({'item': name, 'ok': True})
        except Exception as exc:
            checks.append({'item': name, 'ok': False, 'error': type(exc).__name__})
    native = root / 'native' / 'PhotoHubInk.dll'
    checks.append({'item': 'native-ink-protocol-4',
                   'ok': native.is_file() and b'PHINKPROTOCOL:4' in native.read_bytes()})
    local_rip = root / 'native' / 'PhotoHubLocalInk.exe'
    checks.append({'item': 'local-ink-export-protocol-1',
                   'ok': local_rip.is_file() and b'PHLOCALINK:1' in local_rip.read_bytes()})
    bundle = root / 'raster-tools.js'
    for feature in ('EPCPlanarInk', 'EPCColorRegions'):
        checks.append({'item': feature, 'ok': bundle.is_file() and feature in bundle.read_text(encoding='utf-8')})
    from ai_depth import MODEL_FILE as depth_file, MODEL_SHA as depth_sha
    from ai_strokes import MODEL_FILE as stroke_file, MODEL_SHA as stroke_sha
    for folder, name, expected in (('depth', depth_file, depth_sha),
                                   ('strokes', stroke_file, stroke_sha)):
        path = root / 'models' / folder / name
        try:
            with path.open('rb') as stream:
                valid = hashlib.file_digest(stream, 'sha256').hexdigest() == expected
            valid = valid and (path.parent / 'LICENSE.txt').is_file()
            checks.append({'item': 'models/' + folder, 'ok': valid})
        except OSError:
            checks.append({'item': 'models/' + folder, 'ok': False})
    return {'version': '0.8.8', 'buildVersion': '0.8.8.15', 'pass': all(c['ok'] for c in checks), 'checks': checks,
            'networkUsed': False, 'printerCommandsSent': 0}
