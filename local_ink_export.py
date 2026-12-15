"""Isolated synthetic CMYK RIP export. Never imports the host ink controller.

The fixed fixture verifies local PRN bytes only. It cannot enqueue a printer job,
render a private project, select a device, or prove device-side compatibility.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import threading
import time
import uuid

from PIL import Image

HOST_SHA = 'd37244fc3fb7fc6b69aaf4648a4dec93a99477f02b966eea1a575352c4a946f6'
RIP_SHA = 'fe02383d03fcecb18be2d57aadcb46ccc1f4a56347d91c947a598d442e2d4e5b'
# Independently tested in the local-only helper. Never authorize Studio ink
# control based on this allowlist or combine files across installations.
HOST_521_SHA = '0d2e58b8d68f3e030df281cfd7796a7fedeeffabd3208e5e7fc9260e08bcac03'
RIP_521_SHA = '2f870cd1b18f8d2a9e7edffd215d46e087c2687e81b345aa54df23bba23091d3'
KIND = 'cmyk-30-cells'
INPUT_SIZE = (605, 400)
INPUT_DPI = (300, 300)
OUTPUT_SIZE = (1452, 1920)
OUTPUT_DPI = (720, 1440)
PLANE_NAMES = ('K', 'C', 'M', 'Y', 'W1', 'W2')
CMYK_PLANES = (1, 2, 3, 0)
RATES = (0, 20, 40, 60, 80, 100)
MAX_OUTPUT_BYTES = 256 * 1024 * 1024
HELPER_TIMEOUT = 120


def _sha(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def _json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')


def _cells():
    cells = []
    for row in range(5):
        for col in range(6):
            rates = [RATES[(col + i) % 6] for i in range(4)] if row == 4 else [0] * 4
            if row < 4:
                rates[row] = RATES[col]
            cells.append({'id': f'{row}-{col}', 'row': row, 'col': col,
                          'box': [20 + col * 90, 20 + row * 70, 60, 35],
                          'ratesCMYK': rates})
    return cells


def make_fixture(folder):
    """CMYK values remain bytes in a contiguous, uncompressed CMYK TIFF."""
    folder = Path(folder)
    cells = _cells()
    with Image.new('CMYK', INPUT_SIZE, (0, 0, 0, 0)) as image:
        for cell in cells:
            x, y, w, h = cell['box']
            value = tuple(255 * rate // 100 for rate in cell['ratesCMYK'])
            image.paste(value, (x, y, x + w, y + h))
        image.save(folder / 'input-cmyk.tif', format='TIFF', compression='raw', dpi=INPUT_DPI)
        with image.convert('RGB') as preview:
            preview.save(folder / 'input-preview.png')
    _json(folder / 'cells.json', cells)
    physical = [INPUT_SIZE[i] / INPUT_DPI[i] * 25.4 for i in range(2)]
    options = {'srcImgPath': str((folder / 'input-cmyk.tif').resolve()),
               'printDpi': list(OUTPUT_DPI), 'printSize': physical,
               'maxOutputBytes': MAX_OUTPUT_BYTES}
    _json(folder / 'algorithm.json', options)
    return cells


def audit_prn(path, folder, cells=None, cancelled=lambda: False):
    """Decode the final 2-bit, MSB-first PRN independently of the helper."""
    path, folder = Path(path), Path(folder)
    cells = _cells() if cells is None else cells
    size = path.stat().st_size
    if size < 48 or size > MAX_OUTPUT_BYTES:
        raise ValueError('本机 PRN 文件长度无效')
    raw = path.read_bytes()
    head = struct.unpack_from('<12I', raw)
    magic, dx, dy, stride, height, width, _, planes, bits, *_ = head
    if (magic != 21845 or (dx, dy) != OUTPUT_DPI or (width, height) != OUTPUT_SIZE
            or planes != 6 or bits != 2 or stride != 368
            or len(raw) != 48 + stride * height * planes):
        raise ValueError('最终 PRN 的方向、尺寸、墨路、位深或完整性不符合固定样张')
    physical = [width / dx * 25.4, height / dy * 25.4]
    expected_mm = [INPUT_SIZE[i] / INPUT_DPI[i] * 25.4 for i in range(2)]
    if any(abs(a - b) > 0.001 for a, b in zip(physical, expected_mm)):
        raise ValueError('最终 PRN 的两轴物理尺寸不匹配')
    boxes = []
    for cell in cells:
        x, y, w, h = cell['box']
        boxes.append((round(x * width / INPUT_SIZE[0]), round(y * height / INPUT_SIZE[1]),
                      round((x + w) * width / INPUT_SIZE[0]),
                      round((y + h) * height / INPUT_SIZE[1])))
    sums = [[0] * 6 for _ in cells]
    nonzero = [[0] * 6 for _ in cells]
    means = [[0.0] * 6 for _ in cells]
    for plane, name in enumerate(PLANE_NAMES):
        if cancelled():
            raise InterruptedError('本机墨路测试已取消')
        packed = b''.join(raw[48 + (row * planes + plane) * stride:
                              48 + (row * planes + plane + 1) * stride]
                          for row in range(height))
        with Image.frombytes('L', (stride * 4, height), packed, 'raw', 'L;2') as padded:
            with padded.crop((width, 0, stride * 4, height)) as padding:
                if padding.getbbox() is not None:
                    raise ValueError('最终 PRN 行尾填充含非零喷点')
            with padded.crop((0, 0, width, height)) as visible:
                if plane >= 4 and visible.getbbox() is not None:
                    raise ValueError('固定 CMYK 样张出现非零白墨数据')
                for index, box in enumerate(boxes):
                    with visible.crop(box) as area:
                        histogram = area.histogram()
                    count = (box[2] - box[0]) * (box[3] - box[1])
                    sums[index][plane] = sum(histogram[v * 85] * v for v in range(4))
                    nonzero[index][plane] = count - histogram[0]
                    means[index][plane] = sums[index][plane] / count
                # Permit a small resampling halo, but reject stripes/repetition
                # in background outside every expected source rectangle.
                with visible.copy() as background:
                    for box in boxes:
                        background.paste(0, (max(0, box[0] - 10), max(0, box[1] - 10),
                                             min(width, box[2] + 10), min(height, box[3] + 10)))
                    if background.getbbox() is not None:
                        raise ValueError('最终 PRN 喷点覆盖超出固定样张区域')
                visible.save(folder / ('channel-' + name.lower() + '.png'))
    errors = []
    for index, cell in enumerate(cells):
        for channel, plane in enumerate(CMYK_PLANES):
            if cell['ratesCMYK'][channel] == 0 and nonzero[index][plane]:
                raise ValueError(f"色块 {cell['id']} 未选中的 {'CMYK'[channel]} 墨路不是零")
    for row, plane in enumerate(CMYK_PLANES):
        values = [sums[row * 6 + col][plane] for col in range(6)]
        if not all(a < b for a, b in zip(values, values[1:])):
            raise ValueError(f"{'CMYK'[row]} 六档比例未严格递增")
        for col, target in enumerate(RATES):
            error = abs(values[col] / values[-1] * 100 - target)
            errors.append(error)
            if error > 1.5:
                raise ValueError(f"{'CMYK'[row]} {target}% 最终喷点比例偏差超限")
    for index, cell in enumerate(cells[24:], 24):
        for channel, plane in enumerate(CMYK_PLANES):
            error = abs(means[index][plane] / 3 * 100 - cell['ratesCMYK'][channel])
            errors.append(error)
            if error > 1.5:
                raise ValueError(f"混合色块 {cell['id']} 的 {'CMYK'[channel]} 比例偏差超限")
    audit = {'verified': True, 'syntheticFixture': True, 'kind': KIND,
             'productionTransportVerified': False, 'printerCommandsSent': 0,
             'physicalPrintDispatched': False, 'header': list(head),
             'inputPx': list(INPUT_SIZE), 'inputDpi': list(INPUT_DPI),
             'outputPx': [width, height], 'outputDpi': [dx, dy], 'physicalMm': physical,
             'nativePlaneOrder': list(PLANE_NAMES), 'allOffChannelDotsZero': True,
             'whitePlanesZero': True, 'rowPaddingZero': True, 'coverageVerified': True,
             'sourceAndOutputAxesVerified': True, 'allFourRampsMonotonic': True,
             'mixedChannelRatiosVerified': True, 'maxErrorPercentagePoints': max(errors),
             'tolerancePercentagePoints': 1.5,
             'measurement': 'sum of final 2-bit dot codes; not physical ink volume or colorimetry',
             'cells': [{**cell, 'dotCodeSumsKCMYWW': sums[i], 'nonzeroDotsKCMYWW': nonzero[i],
                        'meanDotCodeKCMYWW': means[i]} for i, cell in enumerate(cells)]}
    _json(folder / 'audit.json', audit)
    return audit


class LocalInkExport:
    def __init__(self, base, config, data_root):
        self.base = Path(base).resolve()
        fallback = Path(os.environ.get('LOCALAPPDATA', str(Path.home()))) / 'eufyMake Studio/eufymake studio.exe'
        self.host = Path(config.get('hostExecutable') or fallback).resolve()
        self.host_dir = self.host.parent
        self.icc_dir = self.host_dir / 'resources' / 'estimate' / 'ICC'
        self.helper = self.base / 'native' / 'PhotoHubLocalInk.exe'
        self.root = Path(data_root).resolve() / 'local-ink-exports'
        self.lock = threading.Lock()
        self.jobs = {}
        self.active = None

    def capabilities(self):
        """Read files only: no native load, host lookup, shared mapping or injection."""
        problems, identities = [], {}
        if not self.helper.is_file():
            problems.append('缺少本机 CMYK 测试组件，请安装包含该功能的完整新版')
        for label, path in (('host', self.host), ('rip', self.host_dir / 'ColorEngineAPI.dll')):
            try:
                identities[label] = _sha(path)
            except OSError:
                problems.append('缺少原版 ' + label + ' 文件，暂不支持本机测试')
        if len(identities) == 2 and (identities['host'], identities['rip']) not in (
                (HOST_SHA, RIP_SHA), (HOST_521_SHA, RIP_521_SHA)):
            problems.append('原版主程序与分色引擎版本不匹配，暂不支持本机测试')
        for name in ('srgb.icc', '720x1440_SML_generic.icm'):
            try:
                if (self.icc_dir / name).stat().st_size == 0:
                    raise OSError('empty ICC')
            except OSError:
                problems.append('原版 ICC 目录不完整：' + name)
        return {'ready': not problems, 'supportedKinds': [KIND], 'maxConcurrentJobs': 1,
                'syntheticFixtureOnly': True, 'productionTransportVerified': False,
                'printerCommandsSent': 0, 'identity': identities,
                'message': '；'.join(problems) if problems else
                '可生成固定 30 格本机 CMYK 测试文件；不会发送打印，正式打印链路尚未验证'}

    def create(self, body):
        if type(body) is not dict or set(body) != {'kind'} or body['kind'] != KIND:
            raise ValueError('仅接受 kind=cmyk-30-cells 的固定本机样张，不接受图片、路径或其他参数')
        capabilities = self.capabilities()
        if not capabilities['ready']:
            raise ValueError(capabilities['message'])
        ident = uuid.uuid4().hex
        job = {'id': ident, 'kind': KIND, 'status': 'queued', 'progress': 0,
               'verified': False, 'productionTransportVerified': False, 'printerCommandsSent': 0,
               'cancelRequested': False, 'cancel': threading.Event(), 'process': None,
               'folder': self.root / ident, 'identity': capabilities['identity']}
        with self.lock:
            if self.active is not None:
                raise ValueError('已有本机墨路测试正在运行，请完成或取消后再试')
            self.active = ident
            self.jobs[ident] = job
        try:
            job['folder'].mkdir(parents=True, exist_ok=False)
            threading.Thread(target=self._work, args=(job,), name='PhotoHubLocalInkExport', daemon=True).start()
        except BaseException:
            with self.lock:
                self.active = None
                self.jobs.pop(ident, None)
            raise
        return self.status(ident)

    def _job(self, ident):
        if not isinstance(ident, str) or not re.fullmatch('[a-f0-9]{32}', ident):
            raise ValueError('本机墨路测试任务标识无效')
        with self.lock:
            job = self.jobs.get(ident)
        if job is None:
            raise ValueError('本机墨路测试任务已失效，请重新生成')
        return job

    def _update(self, job, **values):
        with self.lock:
            job.update(values)

    def status(self, ident):
        job = self._job(ident)
        with self.lock:
            return {key: job[key] for key in ('id', 'kind', 'status', 'progress', 'verified',
                    'productionTransportVerified', 'printerCommandsSent', 'cancelRequested',
                    'elapsedSeconds', 'error', 'auditSummary') if key in job}

    def cancel(self, ident):
        job = self._job(ident)
        with self.lock:
            if job['status'] not in ('queued', 'running'):
                process = None
            else:
                job['cancelRequested'] = True
                job['cancel'].set()
                process = job['process']
        # The Popen object is retained by this job only; no caller-supplied PID.
        if process is not None and process.poll() is None:
            try:
                process.kill()
            except OSError:
                pass
        return self.status(ident)

    def result(self, ident):
        job = self._job(ident)
        if job['status'] != 'done' or not job['verified'] or job['cancel'].is_set():
            raise ValueError('本机墨路数据尚未通过核验，或任务已取消')
        for entry in job['files']:
            path = job['folder'] / entry['name']
            if not path.is_file() or _sha(path) != entry['sha256']:
                raise ValueError('导出文件已改变，不能显示为已核验')
        return {**self.status(ident), 'outputFolder': str(job['folder']),
                'files': [dict(entry) for entry in job['files']],
                'message': '本机 PRN 数据已核验，未发送到打印机；不代表正式打印已修复'}

    def _run_helper(self, job):
        folder = job['folder']
        if job['cancel'].is_set():
            raise InterruptedError('本机墨路测试已取消')
        runtime = folder / 'runtime'
        runtime.mkdir()
        env = dict(os.environ, LOCALAPPDATA=str(runtime), TEMP=str(runtime), TMP=str(runtime))
        command = [str(self.helper), '--host-dir', str(self.host_dir), '--icc-dir', str(self.icc_dir),
                   '--config', str(folder / 'algorithm.json'), '--output', str(folder / 'local.prn')]
        with (folder / 'sdk.log').open('wb') as log:
            process = subprocess.Popen(command, cwd=folder, env=env, shell=False,
                                       stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=log,
                                       creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            self._update(job, process=process)
            started = time.monotonic()
            try:
                while True:
                    if job['cancel'].is_set():
                        raise InterruptedError('本机墨路测试已取消')
                    if time.monotonic() - started > HELPER_TIMEOUT:
                        raise TimeoutError('本机墨路测试组件计算超时')
                    try:
                        stdout, _ = process.communicate(timeout=.2)
                        break
                    except subprocess.TimeoutExpired:
                        continue
                if job['cancel'].is_set():
                    raise InterruptedError('本机墨路测试已取消')
                if process.returncode != 0:
                    raise ValueError(f'本机墨路组件失败（退出码 {process.returncode}），详见导出目录 sdk.log')
                if len(stdout) > 65536:
                    raise ValueError('本机墨路组件响应过大')
                value = json.loads(stdout.decode('utf-8-sig'))
                if not isinstance(value, dict) or value.get('ok') is not True:
                    raise ValueError('本机墨路组件没有确认成功')
                expected = {'protocol': 1, 'sdkCode': 0, 'width': OUTPUT_SIZE[0],
                            'height': OUTPUT_SIZE[1], 'rows': OUTPUT_SIZE[1],
                            'dpiX': OUTPUT_DPI[0], 'dpiY': OUTPUT_DPI[1],
                            'planes': 6, 'bits': 2, 'stride': 368,
                            'bytes': 48 + 368 * OUTPUT_SIZE[1] * 6,
                            'channelOrder': 'KCMYW1W2'}
                if any(value.get(key) != expected_value for key, expected_value in expected.items()):
                    raise ValueError('本机墨路组件响应的格式或尺寸不匹配')
                if Path(str(value.get('output', ''))).resolve() != (folder / 'local.prn').resolve():
                    raise ValueError('本机墨路组件返回了其他输出路径')
                _json(folder / 'helper-result.json', value)
                return value
            finally:
                if process.poll() is None:
                    process.kill()
                process.communicate()
                self._update(job, process=None)

    def _work(self, job):
        started = time.monotonic()
        try:
            self._update(job, status='running', progress=5)
            if job['cancel'].is_set():
                raise InterruptedError('本机墨路测试已取消')
            cells = make_fixture(job['folder'])
            self._update(job, progress=20)
            self._run_helper(job)
            self._update(job, progress=65)
            if job['cancel'].is_set():
                raise InterruptedError('本机墨路测试已取消')
            audit = audit_prn(job['folder'] / 'local.prn', job['folder'], cells, job['cancel'].is_set)
            summary = {key: audit[key] for key in ('verified', 'allOffChannelDotsZero',
                       'whitePlanesZero', 'rowPaddingZero', 'coverageVerified',
                       'sourceAndOutputAxesVerified', 'allFourRampsMonotonic',
                       'mixedChannelRatiosVerified', 'maxErrorPercentagePoints',
                       'inputPx', 'outputPx', 'physicalMm', 'nativePlaneOrder')}
            elapsed = round(time.monotonic() - started, 3)
            _json(job['folder'] / 'summary.json', {'id': job['id'], 'kind': KIND,
                  'status': 'done', 'verified': True, 'productionTransportVerified': False,
                  'printerCommandsSent': 0, 'physicalPrintDispatched': False,
                  'elapsedSeconds': elapsed, 'identity': job['identity'], 'auditSummary': summary,
                  'limitations': ['synthetic 30-cell CMYK fixture only',
                                  'not private project rendering or printer transport',
                                  'dot-code ratios are not measured physical ink volumes']})
            files = [{'name': file.name, 'bytes': file.stat().st_size, 'sha256': _sha(file)}
                     for file in sorted(job['folder'].iterdir()) if file.is_file()]
            _json(job['folder'] / 'manifest.json', {'files': files,
                  'productionTransportVerified': False, 'printerCommandsSent': 0})
            manifest = job['folder'] / 'manifest.json'
            files.append({'name': manifest.name, 'bytes': manifest.stat().st_size, 'sha256': _sha(manifest)})
            with self.lock:
                if job['cancel'].is_set():
                    raise InterruptedError('本机墨路测试已取消')
                job.update(status='done', progress=100, verified=True, files=files,
                           elapsedSeconds=elapsed, auditSummary=summary)
        except Exception as exc:
            cancelled = job['cancel'].is_set() or isinstance(exc, InterruptedError)
            self._update(job, status='cancelled' if cancelled else 'error', verified=False,
                         error=str(exc), elapsedSeconds=round(time.monotonic() - started, 3))
            try:
                _json(job['folder'] / 'summary.json', self.status(job['id']))
            except OSError:
                pass
        finally:
            with self.lock:
                if self.active == job['id']:
                    self.active = None
