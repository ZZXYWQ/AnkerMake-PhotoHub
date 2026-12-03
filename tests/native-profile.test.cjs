const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict'),{spawnSync}=require('child_process');
const folder=process.env.PH_NATIVE_ASSET_FIXTURE;if(!folder){console.log('SKIP pinned native module syntax/hash checks: set PH_NATIVE_ASSET_FIXTURE');process.exit(0);}
let source=fs.readFileSync(path.join(__dirname,'../psd-src/composition-native.js'),'utf8');const stop=source.indexOf('\nasync function patched(name)');assert(stop>0);source=source.slice(0,stop)+'\nwindow.testCompile=compile;window.expected=expected;})();';const window={};vm.runInNewContext(source,{window,URL});
let checked=0;
for(const [name,sha]of Object.entries(window.expected)){if(!fs.existsSync(path.join(folder,name)))continue;checked++;const original=fs.readFileSync(path.join(folder,name),'utf8');assert.equal(crypto.createHash('sha256').update(original).digest('hex'),sha);const compiled=window.testCompile(name,original,'https://fixture.invalid/assets/'+name),check=spawnSync(process.execPath,['--check','--input-type=module'],{input:compiled,encoding:'utf8',windowsHide:true});assert.equal(check.status,0,check.stderr);assert.throws(()=>window.testCompile(name,original.replace(name.startsWith('Print')?'let t=Math.ceil(v),n=Math.ceil(y),r=a.getCanvas(t,n)':name.startsWith('printCanvas')?'if(t!==g.GLOSS&&t!==g.GILD&&!e.textureType)continue;':'o.reverse(),t.rollSegmentSizes&&t.rollSegmentSizes.reverse();','/* missing required anchor */'),'https://fixture.invalid/assets/'+name),/校验失败/);}
assert.equal(checked,3,'fixture must contain one complete supported module set');
console.log('PASS exact 1.25.04 native modules: SHA256, every patch count, modified ES module syntax including single-ink policy attachments');

(async()=>{
 for(const names of [['unknown-native-gray.js'],['printCanvasUtil-BGHFT_Zz.js','printCanvasUtil-BJGZdxl9.js']]){
  let fetches=0;const runtimeWindow={EPCComposition:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../psd-src/composition-native.js'),'utf8'),{window:runtimeWindow,URL,location:{origin:'https://fixture.invalid'},performance:{getEntriesByType:()=>names.map(name=>({name:'https://fixture.invalid/assets/'+name}))},fetch(){fetches++;throw Error('Unexpected fetch')}});
  await assert.rejects(()=>runtimeWindow.EPCComposition.prepare(),/未验证|冲突/);
  assert.equal(fetches,0,'unknown or mixed profiles must fail before loading modules');
 }
 console.log('PASS unknown/mixed composition profiles fail closed before fetch');
})().catch(error=>{console.error(error);process.exitCode=1;});
