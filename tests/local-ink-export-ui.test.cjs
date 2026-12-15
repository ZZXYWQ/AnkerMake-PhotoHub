const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const outputFolder = path.join(require('node:os').tmpdir(), 'local-ink-exports', 'test');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:360,height:720}});
 await page.setContent('<meta charset="utf-8"><main id="panel"></main>');
 await page.addScriptTag({path:path.resolve('payload/local-ink-export.js')});
 async function setup(mode='success'){
  await page.evaluate(({mode,outputFolder})=>{window.tool?.dispose();document.querySelector('#panel').replaceChildren();window.requests=[];window.messages=[];
   window.tool=EPCLocalInkExport.create({status:t=>messages.push(t),api:async(route,body)=>{requests.push({route,body});
    if(!route.startsWith('/ink/local-export/'))throw Error('Unexpected host/print route');
    if(route.endsWith('/capabilities'))return {ready:mode!=='unsupported',message:'SDK 版本不匹配'};
    if(route==='/ink/local-export/jobs')return {id:'a'.repeat(32),status:'queued'};
    if(route.endsWith('/cancel'))return {id:'a'.repeat(32),status:'cancelled'};
    if(route.endsWith('/result'))return {verified:mode!=='unverified',outputFolder,productionTransportVerified:false,printerCommandsSent:0};
    if(mode==='cancel')return {id:'a'.repeat(32),status:'running',progress:40};
    if(mode==='failed')throw Error('本机计算失败');
    return {id:'a'.repeat(32),status:'done'};
   }});tool.mount(document.querySelector('#panel'));
  },{mode,outputFolder});
 }
 await setup();await page.locator('[data-local-run]').click();await page.waitForFunction(()=>tool.getState().result?.verified===true);
 assert.match(await page.locator('[data-local-result]').innerText(),/未发送到打印机/);
 assert.equal(await page.locator('[data-local-result] input').inputValue(),outputFolder);
 assert.deepEqual(await page.evaluate(()=>requests.find(r=>r.route==='/ink/local-export/jobs').body),{kind:'cmyk-30-cells'});
 assert(await page.evaluate(()=>requests.every(r=>r.route.startsWith('/ink/local-export/'))));
 await setup('unsupported');await page.waitForFunction(()=>tool.getState().capabilities!==null);assert(await page.locator('[data-local-run]').isDisabled());assert.match(await page.locator('[data-local-state]').innerText(),/版本不匹配/);
 await setup('cancel');await page.locator('[data-local-run]').click();await page.locator('[data-local-cancel]').click();await page.waitForFunction(()=>tool.getState().job?.status==='cancelled');assert.equal(await page.locator('[data-local-result]').innerText(),'');
 for(const mode of ['failed','unverified']){await setup(mode);await page.locator('[data-local-run]').click();await page.waitForFunction(()=>tool.getState().job?.status==='error');assert.equal(await page.locator('[data-local-result]').innerText(),'');}
 await page.evaluate(()=>tool.dispose());
 const native=require('fs').readFileSync('payload/native-ui.js','utf8'),adapter=require('fs').readFileSync('payload/adapter.js','utf8');
 assert(native.includes("MENUS[0][1].push(['local-ink-form'"));assert(adapter.includes("['local-ink-form','本机 CMYK 测试与导出（实验）…']"));
 console.log('PASS local export UI: only isolated routes, real success required, unsupported/failed/unverified/cancel states, file and native context entry');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
