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
for key, source in [('featureVersion', 'version'), ('hostVersion', 'supportedHostVersion'), ('editorVersion', 'hostEditorVersion')]:
    if release[key] != manifest[source]:
        errors.append(f'{key} differs from manifest')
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
