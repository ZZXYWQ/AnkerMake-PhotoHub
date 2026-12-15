"""Fixed local-export lifecycle and final bytes, with no host or device calls."""
import hashlib
import json
import os
from pathlib import Path
import struct
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import local_ink_export as ink


def encoded_fixture():
    """Independent deterministic 2-bit raster with an exact five-dot duty cycle."""
    width, height, stride = 1452, 1920, 368
    data = bytearray(48 + height * 6 * stride)
    struct.pack_into('<12I', data, 0, 21845, 720, 1440, stride, height, width, 0, 6, 2, 8, 0, 0)
    for cell in ink._cells():
        x, y, w, h = cell['box']
        x0, x1 = round(x * 2.4), round((x + w) * 2.4)
        y0, y1 = round(y * 4.8), round((y + h) * 4.8)
        for channel, plane in enumerate((1, 2, 3, 0)):
            rate = cell['ratesCMYK'][channel]
            for xx in range(x0, x1):
                # Sum of 2-bit codes equals target*3 over each five pixels.
                k = (xx - x0) % 5
                dot = ((k + 1) * rate * 3 // 100) - (k * rate * 3 // 100)
                if dot:
                    shift = 6 - (xx % 4) * 2
                    for yy in range(y0, y1):
                        at = 48 + (yy * 6 + plane) * stride + xx // 4
                        data[at] |= dot << shift
    return bytes(data)


def await_job(controller, ident):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        value = controller.status(ident)
        if value['status'] not in ('queued', 'running'):
            return value
        time.sleep(.01)
    raise AssertionError('owned fixture worker did not finish')


class LocalInkExportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.prn = encoded_fixture()

    def setUp(self):
        parent = os.environ.get('PH_TEST_ROOT')
        if parent:
            Path(parent).mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(prefix='local-ink-test-', dir=parent)
        self.root = Path(self.temp.name)
        self.base = self.root / 'plugin'
        self.host = self.root / 'host' / 'eufymake studio.exe'
        self.host.parent.mkdir()
        self.host.write_bytes(b'fixed-host-fixture')
        self.rip = self.host.parent / 'ColorEngineAPI.dll'
        self.rip.write_bytes(b'fixed-rip-fixture')
        self.icc = self.host.parent / 'resources' / 'estimate' / 'ICC'
        self.icc.mkdir(parents=True)
        for name in ('srgb.icc', '720x1440_SML_generic.icm'):
            (self.icc / name).write_bytes(b'ICC fixture only; not loaded')
        helper = self.base / 'native' / 'PhotoHubLocalInk.exe'
        helper.parent.mkdir(parents=True)
        helper.write_bytes(b'fixture marker only; never execute')
        self.patch = mock.patch.multiple(ink, HOST_SHA=hashlib.sha256(self.host.read_bytes()).hexdigest(),
                                         RIP_SHA=hashlib.sha256(self.rip.read_bytes()).hexdigest())
        self.patch.start()
        self.controller = ink.LocalInkExport(self.base, {'hostExecutable': str(self.host)}, self.root / 'data')

    def tearDown(self):
        self.patch.stop()
        self.temp.cleanup()

    def test_capabilities_are_pure_read_and_bound_to_original_files(self):
        with mock.patch.object(ink.subprocess, 'Popen', side_effect=AssertionError('must not execute')):
            self.assertTrue(self.controller.capabilities()['ready'])
            self.assertFalse(self.controller.root.exists())
            self.rip.write_bytes(b'other build')
            cap = self.controller.capabilities()
            self.assertFalse(cap['ready'])
            self.assertIn('版本不匹配', cap['message'])
            self.assertFalse(cap['productionTransportVerified'])
            self.assertEqual(cap['printerCommandsSent'], 0)
        self.assertFalse(self.controller.root.exists())

    def test_local_521_requires_host_and_engine_from_same_release(self):
        host_old, rip_old = self.host.read_bytes(), self.rip.read_bytes()
        host_new, rip_new = b'fixture-host-521', b'fixture-rip-521'
        with mock.patch.multiple(ink, HOST_521_SHA=hashlib.sha256(host_new).hexdigest(),
                                 RIP_521_SHA=hashlib.sha256(rip_new).hexdigest()), \
                mock.patch.object(ink.subprocess, 'Popen', side_effect=AssertionError('unexpected engine call')):
            for host, rip, supported in ((host_old, rip_old, True), (host_new, rip_new, True),
                                         (host_old, rip_new, False), (host_new, rip_old, False),
                                         (host_new, b'other-engine', False)):
                with self.subTest(host=host, rip=rip):
                    self.host.write_bytes(host)
                    self.rip.write_bytes(rip)
                    cap = self.controller.capabilities()
                    self.assertIs(cap['ready'], supported)
                    self.assertTrue(cap['syntheticFixtureOnly'])
                    self.assertFalse(cap['productionTransportVerified'])
                    if not supported:
                        with self.assertRaisesRegex(ValueError, '版本不匹配'):
                            self.controller.create({'kind': ink.KIND})
        self.assertFalse(self.controller.root.exists())

    def test_missing_components_are_explicitly_unsupported(self):
        self.controller.helper.unlink()
        (self.icc / 'srgb.icc').unlink()
        cap = self.controller.capabilities()
        self.assertFalse(cap['ready'])
        self.assertIn('完整新版', cap['message'])
        self.assertIn('ICC', cap['message'])
        with self.assertRaises(ValueError):
            self.controller.create({'kind': ink.KIND})

    def test_only_exact_fixed_kind_is_accepted_and_ids_are_not_paths(self):
        for body in (None, [], {}, {'kind': 'image'}, {'kind': ink.KIND, 'output': '../x'},
                     {'kind': ink.KIND, 'dataUrl': 'anything'}, {'kind': ink.KIND, 'recipe': {}}):
            with self.assertRaises(ValueError):
                self.controller.create(body)
        for ident in ('../escape', 'A' * 32, '0' * 32, None):
            with self.assertRaises(ValueError):
                self.controller.status(ident)
        self.assertFalse(self.controller.root.exists())

    def test_fixture_retains_raw_cmyk_values_and_non_square_axes(self):
        folder = self.root / 'fixture'
        folder.mkdir()
        cells = ink.make_fixture(folder)
        self.assertEqual(len(cells), 30)
        with Image.open(folder / 'input-cmyk.tif') as image:
            self.assertEqual(image.mode, 'CMYK')
            self.assertEqual(image.size, (605, 400))
            self.assertEqual(image.tag_v2[259], 1)  # TIFF compression: none
            self.assertEqual(image.tag_v2[284], 1)  # contiguous samples
            for cell in cells:
                x, y, _, _ = cell['box']
                self.assertEqual(image.getpixel((x + 3, y + 3)),
                                 tuple(255 * rate // 100 for rate in cell['ratesCMYK']))
        options = json.loads((folder / 'algorithm.json').read_text())
        self.assertEqual(set(options), {'srcImgPath', 'printDpi', 'printSize', 'maxOutputBytes'})
        self.assertGreater(options['printSize'][0], options['printSize'][1])

    def test_independent_final_prn_audit_detects_disabled_dots_padding_and_axis_errors(self):
        folder = self.root / 'audit'
        folder.mkdir()
        prn = folder / 'local.prn'
        prn.write_bytes(self.prn)
        audit = ink.audit_prn(prn, folder)
        self.assertTrue(audit['verified'])
        self.assertTrue(audit['allOffChannelDotsZero'])
        self.assertTrue(audit['allFourRampsMonotonic'])
        self.assertTrue(audit['mixedChannelRatiosVerified'])
        self.assertEqual(len(list(folder.glob('channel-*.png'))), 6)
        for corruption in ('disabled', 'padding', 'axes', 'identical-rates'):
            raw = bytearray(self.prn)
            if corruption == 'disabled':
                # 0% cell on C row; C is native plane 1.
                raw[48 + (100 * 6 + 1) * 368 + 15] |= 3
            elif corruption == 'padding':
                raw[48 + 367] = 1
            elif corruption == 'axes':
                struct.pack_into('<I', raw, 4, 1440)
                struct.pack_into('<I', raw, 8, 720)
            else:
                # Remove the C 100% cell: positive but nonmonotonic ramp.
                for yy in range(96, 264):
                    at = 48 + (yy * 6 + 1) * 368
                    raw[at + 282:at + 318] = bytes(36)
            prn.write_bytes(raw)
            with self.assertRaises(ValueError, msg=corruption):
                ink.audit_prn(prn, folder)

    def test_done_requires_audit_and_result_detects_changed_files(self):
        def local_fixture(job):
            (job['folder'] / 'local.prn').write_bytes(self.prn)
        with mock.patch.object(self.controller, '_run_helper', side_effect=local_fixture):
            job = self.controller.create({'kind': ink.KIND})
            state = await_job(self.controller, job['id'])
        self.assertEqual(state['status'], 'done', state)
        result = self.controller.result(job['id'])
        self.assertTrue(result['verified'])
        self.assertFalse(result['productionTransportVerified'])
        self.assertEqual(result['printerCommandsSent'], 0)
        self.assertTrue(result['auditSummary']['rowPaddingZero'])
        folder = Path(result['outputFolder'])
        self.assertEqual(folder.parent, self.controller.root)
        self.assertTrue({'cells.json', 'algorithm.json', 'local.prn', 'summary.json', 'audit.json',
                         'manifest.json'} <= {entry['name'] for entry in result['files']})
        (folder / 'local.prn').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.controller.result(job['id'])

    def test_error_is_never_reported_as_verified(self):
        def broken_fixture(job):
            (job['folder'] / 'local.prn').write_bytes(b'not a PRN')
        with mock.patch.object(self.controller, '_run_helper', side_effect=broken_fixture):
            job = self.controller.create({'kind': ink.KIND})
            state = await_job(self.controller, job['id'])
        self.assertEqual(state['status'], 'error')
        self.assertFalse(state['verified'])
        self.assertEqual(state['printerCommandsSent'], 0)
        with self.assertRaises(ValueError):
            self.controller.result(job['id'])

    def test_single_job_and_cancellation_do_not_target_host(self):
        entered = threading.Event()
        def owned_fixture(job):
            entered.set()
            job['cancel'].wait(5)
            raise InterruptedError('fixture cancelled')
        with mock.patch.object(self.controller, '_run_helper', side_effect=owned_fixture):
            job = self.controller.create({'kind': ink.KIND})
            self.assertTrue(entered.wait(5))
            with self.assertRaises(ValueError):
                self.controller.create({'kind': ink.KIND})
            self.controller.cancel(job['id'])
            state = await_job(self.controller, job['id'])
        self.assertEqual(state['status'], 'cancelled')
        self.assertFalse(state['verified'])
        self.assertIsNone(self.controller.active)
        with self.assertRaises(ValueError):
            self.controller.result(job['id'])

    def test_runner_uses_only_owned_hidden_helper_and_checks_protocol(self):
        folder = self.root / 'runner'
        folder.mkdir()
        ink.make_fixture(folder)
        job = {'folder': folder, 'cancel': threading.Event(), 'process': None}
        process = mock.Mock()
        process.returncode = 0
        process.poll.return_value = 0
        reply = {'ok': True, 'protocol': 1, 'sdkCode': 0, 'width': 1452, 'height': 1920,
                 'rows': 1920, 'dpiX': 720, 'dpiY': 1440, 'planes': 6, 'bits': 2,
                 'stride': 368, 'bytes': 4239408, 'channelOrder': 'KCMYW1W2',
                 'output': str(folder / 'local.prn')}
        process.communicate.return_value = (json.dumps(reply).encode(), None)
        with mock.patch.object(ink.subprocess, 'Popen', return_value=process) as launch:
            self.assertTrue(self.controller._run_helper(job)['ok'])
            args, options = launch.call_args
        self.assertEqual(args[0], [str(self.controller.helper), '--host-dir', str(self.host.parent),
                                  '--icc-dir', str(self.icc), '--config', str(folder / 'algorithm.json'),
                                  '--output', str(folder / 'local.prn')])
        self.assertFalse(options['shell'])
        self.assertEqual(options['cwd'], folder)
        self.assertEqual(options['env']['LOCALAPPDATA'], str(folder / 'runtime'))
        self.assertEqual(options['creationflags'], getattr(ink.subprocess, 'CREATE_NO_WINDOW', 0))
        self.assertIsNone(job['process'])
        self.assertFalse(process.kill.called)

    def test_cancel_only_kills_owned_popen_object(self):
        process = mock.Mock()
        process.poll.return_value = None
        ident = 'a' * 32
        self.controller.jobs[ident] = {'id': ident, 'kind': ink.KIND, 'status': 'running',
              'progress': 20, 'verified': False, 'cancelRequested': False,
              'cancel': threading.Event(), 'process': process,
              'productionTransportVerified': False, 'printerCommandsSent': 0}
        result = self.controller.cancel(ident)
        process.kill.assert_called_once_with()
        self.assertTrue(result['cancelRequested'])
        self.assertFalse(result['verified'])

    def test_runner_rejects_success_ack_for_other_geometry(self):
        folder = self.root / 'bad-runner'
        folder.mkdir()
        ink.make_fixture(folder)
        job = {'folder': folder, 'cancel': threading.Event(), 'process': None}
        process = mock.Mock()
        process.returncode = 0
        process.poll.return_value = 0
        process.communicate.return_value = (b'{"ok":true,"width":1920,"height":1452}', None)
        with mock.patch.object(ink.subprocess, 'Popen', return_value=process):
            with self.assertRaises(ValueError):
                self.controller._run_helper(job)
        self.assertIsNone(job['process'])


if __name__ == '__main__':
    unittest.main()
