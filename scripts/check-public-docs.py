"""Check current release guidance and local Markdown links without host access."""
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
release = json.loads((ROOT / 'docs/public-release.json').read_text(encoding='utf-8'))
manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
errors = []
for key, source in [('featureVersion', 'version'), ('editorVersion', 'hostEditorVersion')]:
    if release[key] != manifest[source]:
        errors.append(f'{key} differs from manifest')
# A local build can add a new default host before the public release changes.
# Only accept a previous host if its exact binary pair is still supported.
if release['hostVersion'] != manifest['supportedHostVersion']:
    profile = manifest.get('compatibleHosts', {}).get(release['hostVersion'])
    if (tuple(map(int, release['installerVersion'].split('.'))) >= tuple(map(int, manifest['buildVersion'].split('.')))
            or not isinstance(profile, dict)
            or not all(re.fullmatch('[a-fA-F0-9]{64}', str(profile.get(field, '')))
                       for field in ('supportedHostSha256', 'nativeInkSha256'))):
        errors.append('hostVersion differs from manifest')
if release['installerVersion'] == manifest['buildVersion']:
    if not re.fullmatch('[a-f0-9]{64}', release.get('sha256', '')):
        errors.append('Invalid public installer SHA256')
    if release.get('physicalPrintTested') is False:
        for filename, expected in [('README.md', '未实机打印验证'), ('README.en.md', 'No physical print tests'),
                                   ('installer/PhotoHub.iss', '未实机打印验证'), ('installer/release-note-local-ink.txt', '未实机打印验证')]:
            if expected not in (ROOT / filename).read_text(encoding='utf-8'):
                errors.append(f'{filename}: missing physical-print disclaimer')
    for lang in ('README.md', 'README.en.md'):
        if f"/releases/download/{release['tag']}/{release['installer']}" not in (ROOT / lang).read_text(encoding='utf-8'):
            errors.append(f'{lang}: wrong public download link')
for filename in ['README.md', 'README.en.md', 'SECURITY.md', '.github/ISSUE_TEMPLATE/bug_report.yml', 'native/使用说明.txt']:
    content = (ROOT / filename).read_text(encoding='utf-8')
    for key in ['installerVersion', 'hostVersion', 'editorVersion']:
        if release[key] not in content:
            errors.append(f'{filename}: missing current {key}')
    if re.search(r'当前推荐[^\n]*(?:0\.7\.0|1\.23\.02)', content):
        errors.append(f'{filename}: stale current recommendation')
paths = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT).decode().split('\0')
checked = 0
for filename in sorted(set(paths)):
    if not filename.endswith('.md') or filename.startswith(('native/vendor/', 'licenses/')):
        continue
    path = ROOT / filename
    content = path.read_text(encoding='utf-8')
    for target in re.findall(r'\]\(([^)\n]+)\)', content):
        target = target.split(' "')[0].strip('<>')
        parsed = urlsplit(target)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        dest = (ROOT / unquote(parsed.path.lstrip('/'))) if target.startswith('/') else path.parent / unquote(parsed.path)
        if not dest.exists():
            errors.append(f'{filename}: missing local link {target}')
    checked += 1
workflow = (ROOT / '.github/workflows/test.yml').read_text(encoding='utf-8')
if workflow.index('playwright install') > workflow.index('run: npm test'):
    errors.append('Browser installation must precede npm test')
if errors:
    raise SystemExit('\n'.join(errors))
print(f'PASS public release metadata, current guidance, {checked} Markdown files and CI prerequisite order')
