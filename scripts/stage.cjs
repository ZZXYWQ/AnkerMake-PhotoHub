/* AnkerMake PhotoHub 0.8.8 Public Beta; production payload only. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),stage=process.env.PH_STAGE_ROOT?path.resolve(process.env.PH_STAGE_ROOT):path.join(root,'dist/release-payload-0.8.8');
function validateReleaseProfile(manifest) {
  if (manifest.version !== '0.8.8' || manifest.releaseChannel !== 'public-beta') {
    throw Error('Unsupported release version or channel');
  }
  const validHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const main = manifest.files?.find(file => file.path === 'assets/main.editor.js');
  const editors = main?.compatibleEditors || {};
  const editorHashes = [main?.sha256, ...Object.values(editors)];
  if (manifest.hostEditorVersion !== '1.26.02' || !editors['1.25.04'] ||
      !editorHashes.every(validHash) || new Set(editorHashes).size !== editorHashes.length) {
    throw Error('Missing or ambiguous editor fingerprints');
  }

  // Only the original 5.1.3 pair has a verified native ABI. Cross-check its
  // pins against the shipped controller without importing Windows-only code.
  const controller = fs.readFileSync(path.join(root, 'ink_control.py'), 'utf8');
  const nativeHost = controller.match(/^HOST_SHA\s*=\s*['"]([a-f0-9]{64})['"]/m)?.[1];
  const nativeRip = controller.match(/^RIP_SHA\s*=\s*['"]([a-f0-9]{64})['"]/m)?.[1];
  const legacy = manifest.compatibleHosts?.['5.1.3'];
  if (!nativeHost || !nativeRip || legacy?.nativeInkAbiVerified !== true ||
      legacy.supportedHostSha256 !== nativeHost || legacy.nativeInkSha256 !== nativeRip) {
    throw Error('The 5.1.3 host and RIP must match the verified native controller');
  }
  const hashes = [nativeHost, nativeRip, manifest.supportedHostSha256, manifest.nativeInkSha256];
  if (manifest.supportedHostVersion !== '5.2.1' || manifest.nativeInkAbiVerified !== false || manifest.inkBackend !== 'editor' ||
      Object.keys(manifest.compatibleHosts).length !== 1 ||
      !hashes.every(validHash) || new Set(hashes).size !== hashes.length) {
    throw Error('Expected the separate editor-only 5.2.1 host and RIP profile');
  }
}

module.exports = {validateReleaseProfile};
if (require.main !== module) return;
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
validateReleaseProfile(manifest);
if(process.argv.includes('--dry-run')){
 console.log(JSON.stringify({dryRun:true,stage,stageAlreadyExists:fs.existsSync(stage),buildVersion:manifest.buildVersion,scriptCount:fs.readdirSync(path.join(root,'payload')).filter(f=>f.endsWith('.js')).length,bridge:process.env.PH_BRIDGE_EXE,nativeInk:process.env.PH_NATIVE_DLL,localExport:process.env.PH_LOCAL_RIP_EXE,depthModels:process.env.PH_DEPTH_MODEL_ROOT,strokeModels:process.env.PH_STROKE_MODEL_ROOT,includesLicensesAndDocumentation:true},null,2));
 process.exit(0);
}
fs.mkdirSync(stage,{recursive:true});
for(const file of fs.readdirSync(path.join(root,'payload'))){if(file.endsWith('.js'))fs.copyFileSync(path.join(root,'payload',file),path.join(stage,file));}
fs.copyFileSync(process.env.PH_BRIDGE_EXE?path.resolve(process.env.PH_BRIDGE_EXE):path.join(root,'dist/EufyPhotoCraftBridge.exe'),path.join(stage,'bridge.exe'));
fs.mkdirSync(path.join(stage,'native'),{recursive:true});
fs.copyFileSync(process.env.PH_LOCAL_RIP_EXE?path.resolve(process.env.PH_LOCAL_RIP_EXE):path.join(root,'native/bin/PhotoHubLocalInk.exe'),path.join(stage,'native/PhotoHubLocalInk.exe'));
for(const [source,dest]of [['native/bin/PhotoHubInk.dll','native/PhotoHubInk.dll'],['native/vendor/minhook-1.3.4/LICENSE.txt','native/MinHook-LICENSE.txt'],['native/PROVENANCE.txt','native/PROVENANCE.txt'],['native/使用说明.txt','使用说明.txt'],['THIRD-PARTY-NOTICES.txt','THIRD-PARTY-NOTICES.txt'],['LICENSE','LICENSE']])fs.copyFileSync(source==='native/bin/PhotoHubInk.dll'&&process.env.PH_NATIVE_DLL?path.resolve(process.env.PH_NATIVE_DLL):path.join(root,source),path.join(stage,dest));
fs.cpSync(path.join(root,'licenses'),path.join(stage,'licenses'),{recursive:true});
fs.copyFileSync(path.join(root,'NOTICE'),path.join(stage,'NOTICE'));
fs.mkdirSync(path.join(stage,'docs'),{recursive:true});
for(const name of ['ATTRIBUTION.md','OVERSIZED-ALGORITHM-NOTICE.md','COMPLIANCE.md','RELEASE-0.8.8.12.md','RELEASE-0.8.8.14.md','RELEASE-0.8.8.15.md','RELEASE-0.8.8.16.md'])fs.copyFileSync(path.join(root,'docs',name),path.join(stage,'docs',name));
const crypto=require('node:crypto'),modelRoot=process.env.PH_DEPTH_MODEL_ROOT;
if(!modelRoot)throw Error('Set PH_DEPTH_MODEL_ROOT to the verified exported model directory; AI is bundled, never downloaded at runtime');
const model=path.join(modelRoot,'depth-anything-v2-small.onnx');
if(crypto.createHash('sha256').update(fs.readFileSync(model)).digest('hex')!==manifest.bundledAiDepth?.modelSha256)throw Error('Bundled AI model checksum mismatch');
fs.mkdirSync(path.join(stage,'models/depth'),{recursive:true});
for(const file of ['depth-anything-v2-small.onnx','depth-anything-v2-small.json','LICENSE.txt','README.md'])fs.copyFileSync(path.join(modelRoot,file),path.join(stage,'models/depth',file));
const strokeRoot=process.env.PH_STROKE_MODEL_ROOT;if(!strokeRoot)throw Error('Set PH_STROKE_MODEL_ROOT to the verified TEED export directory');
const strokeModel=path.join(strokeRoot,'teed.onnx');if(crypto.createHash('sha256').update(fs.readFileSync(strokeModel)).digest('hex')!==manifest.bundledAiStrokes?.modelSha256)throw Error('Bundled AI stroke model checksum mismatch');
fs.mkdirSync(path.join(stage,'models/strokes'),{recursive:true});for(const file of ['teed.onnx','teed.json','LICENSE.txt','README.md'])fs.copyFileSync(path.join(strokeRoot,file),path.join(stage,'models/strokes',file));
// The installer translates the filenames. Resolve links relative to that layout.
for(const [src,dest] of [
 ['docs/新手安装与升级教程.md','安装与升级教程.md'],
 ['docs/FEATURES.md','功能与适用版本.md'],
 ['CHANGELOG.md','更新记录.md'],
 ['docs/LOCAL-INK-EXPORT.md','本机分色实验说明.md']
]){
 const md=fs.readFileSync(path.join(root,src),'utf8')
  .replaceAll('](FEATURES.md)','](功能与适用版本.md)')
  .replaceAll('](LOCAL-INK-EXPORT.md)','](本机分色实验说明.md)')
  .replaceAll('](RELEASE-0.8.8.','](docs/RELEASE-0.8.8.');
 fs.writeFileSync(path.join(stage,dest),md);
}
console.log('Staged AnkerMake PhotoHub '+manifest.buildVersion+' '+manifest.buildLabel);
