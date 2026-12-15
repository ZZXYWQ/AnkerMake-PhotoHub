const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const target=process.env.PH_LANGUAGE_PAYLOAD || 'payload';
const bundle=fs.readFileSync(path.join(target,'raster-tools.js'),'utf8');
assert(bundle.includes(require('../locales/compile.cjs').compile().trim()),'Run node raster-src/build.cjs before testing');
const languages=['zh-CN','en','de','ja','ko','fr','it','es','ar','ru','th','pt-BR','zh-TW'];
const fileNames=['文件','File','Datei','ファイル','파일','Fichier','File','Archivo','ملف','Файл','ไฟล์','Arquivo','檔案'];
const probe=process.env.PH_LOCALE_REPORT;
const fixture=process.env.PH_NATIVE_ASSET_FIXTURE;
if(fixture&&fs.existsSync(fixture)){
 const files=fs.readdirSync(fixture).filter(f=>/^i18n-.*\.js$/.test(f));
 for(const file of files){
   const bytes=fs.readFileSync(path.join(fixture,file));
   const digest=require('crypto').createHash('sha256').update(bytes).digest('hex');
   assert(bundle.includes("'"+file+"':'"+digest+"'"),'Verify Studio translation module '+file);
   assert(bytes.toString('utf8').includes('Y9 as a,'),'Different Studio language export');
 }
 console.log('Verified cached Studio language module fingerprints',files.length);
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:850},locale:'en-GB',offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setContent('<!doctype html><meta charset=utf-8><style>body{margin:0;font:12px Arial}#root{position:absolute;inset:0}.menu-list{width:70px}.menu-item{height:57px}.work{position:absolute;inset:0 320px 0 70px}.upper-canvas{width:100%;height:100%}.right{position:absolute;right:0;top:0;width:280px;padding:16px}.right #relief{width:258px}.right section{width:258px} ._menu_div_demo{position:absolute;left:490px;top:150px;background:#fff}</style><div id=root><div class=menu-list><div class="menu-item active"><div class=menu-item-text>Layers</div></div></div><div class=work><canvas class=upper-canvas></canvas></div><aside class=right><section id=hostInk><div><span>Ink Mode</span></div></section><section class=epc-native id=relief></section></aside><div class=_menu_div_demo><ul><li>Copy</li></ul></div><div class="_printContourPill_demo" style="position:absolute;bottom:0;right:0"><button>Studio</button></div><div class="_layer_container_demo" style="width:270px"></div></div><div id=outside title="文件">文件</div>');
 await p.evaluate(()=>{
  const cache=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)}});
  window.calls=[];window.__EPC_APP={raster:{isActive:()=>false},contours:{isEditing:()=>false},layer:{info:async()=>({blendMode:'source-over',adjustments:[],effects:{}})}};
 });
 for(const file of ['raster-tools.js','native-ui.js','context-menu.js','ink-control.js','local-ink-export.js'])await p.addScriptTag({path:path.resolve(target,file)});
 await p.evaluate(()=>{
  const actions=new Proxy({},{get:(_,id)=>({run:async v=>calls.push({id,v}),disabled:false})});
  window.__EPC_CONFIG={inkBackend:"editor"};window.__EPC_APP.localInkExport=EPCLocalInkExport.create({api:async()=>({ready:true})});
  window.createUI=()=>EPCNativeUI.install({actions});
  window.ui=createUI();window.menu=EPCContextMenu.install({actions,items:[['new','新建图片…'],['wand','魔术棒']]});
  window.relief=EPCLocalRelief.create({host:{editor:()=>({canvas:{getActiveObject:()=>({type:'image',textureType:'pattern',_cacheGrayHash:'height'})}}),project:()=> 'p'},api:async()=>({aiDepth:{ready:true,message:'内置模型已就绪，离线计算，不消耗积分'},aiStrokes:{ready:true,message:'内置 AI 线条模型 · 离线运行'}}),finish:async()=>{},status(){}});
  relief.mount(document.querySelector('#relief'));
  const host={editor:()=>({canvas:{getObjects:()=>[]}}),project:()=> 'test'};
  window.pipeline=EPCPrintAlgorithm.create({host,relief,status:ui.status});pipeline.install();
  window.inkLayer={id:'文件',type:'image',rates:[77,50,45,33],customInkModeConfig:{}};
  window.EPCLayerInk={install:()=>({editorPlan:()=>({black:true,allowed:false}),selected:()=>inkLayer,value:()=>15,density:o=>o.rates.slice(),planar:o=>EPCPlanarInk.settings(o),setDensity:async v=>inkLayer.rates=v.slice(),setPlanar:async v=>inkLayer.customInkModeConfig=EPCPlanarInk.config(inkLayer,v),dispose(){}})};
  window.ink=EPCInkControl.install({host:{},status(){},api:async()=>({ready:true,backend:'editor',mask:15,layerPolicySupported:true,densityPolicySupported:true,planarGradientSupported:true,busy:false})});
 });
 for(const file of ['psd-src/composition-core.js','psd-src/composition-ui.js'])await p.addScriptTag({path:path.resolve(file)});
 await p.evaluate(()=>{EPCComposition.prepare=async()=>({install(){}}); window.comp=EPCComposition.installUI({host:{project:()=>'p',editor:()=>({canvas:{getObjects:()=>[]}})},status:ui.status});});
 await p.waitForSelector('#ph-language',{state:'attached',timeout:3000});
 await p.waitForFunction(()=>document.querySelector('[data-density=C]')?.disabled===false,null,{timeout:3500});
 assert.equal(await p.locator('#ph-language option').count(),14);
 assert.equal(await p.evaluate(()=>EPCi18n.locale),'en');
 assert.deepEqual(await p.evaluate(()=>['zh-Hant-HK','pt-PT','fr-CA','ar-SA','zh-Hans','ko-KR','nl-NL'].map(x=>EPCi18n.systemLanguage([x]))),['zh-TW','pt-BR','fr','ar','zh-CN','ko','en']);
 await p.waitForFunction(()=>window.comp.ready&&!!document.querySelector('[data-ph-algorithm]'),null,{timeout:3000});
 await p.evaluate(()=>{
   const label=document.querySelector('.menu-list .menu-item-text');
   label.textContent='图层';window.dispatchEvent(new Event('languagechange'));
 });
 assert.equal(await p.evaluate(()=>EPCi18n.locale),'zh-CN','host label wins over Windows locale');
 await p.evaluate(()=>{document.querySelector('.menu-list .menu-item-text').textContent='Layers';window.dispatchEvent(new Event('languagechange'))});
 await p.evaluate(()=>{
   const subs=new Set();window.hostEvents=subs;window.i18next={language:'ja-JP',on:(event,f)=>{if(event==='languageChanged')subs.add(f)},off:(event,f)=>subs.delete(f)};
   window.setHost=tag=>{i18next.language=tag;for(const f of subs)f(tag)};
   window.dispatchEvent(new Event('languagechange'));
 });
 assert.equal(await p.locator('#epc-native-bar>button').first().textContent(),'ファイル');
 await p.evaluate(()=>{ui.showSide('new-form');const box=document.querySelector('#epc-native-side input');box.value=482;box.id='edited-field';box.focus()});
 for(const [i,tag]of ['zh_CN','en-US','de-DE','ja-JP','ko','fr_CA','it-IT','es-ES','ar-SA','ru','th','pt_BR','zh-Hant'].entries()){
   const result=await p.evaluate(tag=>{setHost(tag);return [EPCi18n.locale,document.querySelector('#epc-native-bar button').textContent,document.querySelector('#edited-field').value,document.activeElement.id]},tag);
   assert.deepEqual(result,[languages[i],fileNames[i],'482','edited-field']);
 }
 await p.locator('#ph-language').selectOption('fr');
 await p.evaluate(()=>setHost('en-GB'));assert.equal(await p.evaluate(()=>EPCi18n.locale),'fr');
 await p.locator('#ph-language').selectOption('auto');assert.equal(await p.evaluate(()=>EPCi18n.locale),'en');
 const all=await p.evaluate(async ({languages})=>{
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const tick=async()=>{await Promise.resolve();await Promise.resolve();};
  const languagesRun=[],missing=new Set(),overflows=new Set(),latin=new Set();
  function audit(root,code,name){
   if(!root)throw Error('Missing '+name);
   if(!['zh-CN','zh-TW','ja'].includes(code)){
    const it=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    for(let n=it.nextNode();n;n=it.nextNode()){
      if(n.parentElement.closest('[data-ph-language],style,script'))continue;
      const s=n.data.trim();if(/[\u3400-\u9fff]/.test(s))missing.add(s);
    }
    for(const el of [root,...root.querySelectorAll('*')])for(const attr of ['title','placeholder','aria-label','aria-valuetext','label']){
     const s=el.getAttribute(attr);if(s&&/[\u3400-\u9fff]/.test(s))missing.add(s);
    }
   }
   if(root.clientWidth && root.scrollWidth>root.clientWidth+2 && name!=='options')overflows.add(code+':'+name+' '+root.scrollWidth+'/'+root.clientWidth);
  }
  for(const [i,code] of languages.entries()){
    const select=$('#ph-language');select.value=code;select.dispatchEvent(new Event('change',{bubbles:true}));await tick();
    const bar=$('#epc-native-bar'),top=$$('#epc-native-bar>button');
    if(bar.dir!==(code==='ar'?'rtl':'ltr')||bar.lang!==code||document.documentElement.dir)throw Error('Direction '+code);
    if($('#outside').textContent!=='文件'||$('#outside').title!=='文件'||$('#hostInk span').textContent!=='Ink Mode')throw Error('Host changed');
    for(const button of top){
      button.click();await tick();const menu=$('.epc-native[role=menu]');audit(menu,code,'menu');
      if(menu.getBoundingClientRect().right>innerWidth+1)throw Error('Menu outside viewport '+code);
      button.click();
    }
    for(const kind of ['tools','new-form','adjust-form','levels-form','curves-form','blur-form','psd-form','contour-form','layer-form','color-split-form','feather-form','calibrate-form','local-ink-form','help']){
      ui.showSide(kind);await tick();audit($('#epc-native-side'),code,kind);
    }
    ui.showSide('tools');await tick();
    for(const [id,name] of [['#epc-native-bar','bar'],['#epc-image-limit','limits'],['#epc-native-options','options'],['#epc-ink-control','ink'],['#relief','relief']])audit($(id),code,name);
    for(const name of ['native','optimized']){const el=$('[data-ph-algorithm='+name+']');el.click();await tick();if(pipeline.modeValue!==name)throw Error('Route '+code);audit($('#epc-print-algorithm'),code,'print');}
    for(const mode of ['top','overlap']){await comp.change({mode});await tick();audit(comp.box,code,'composition'); if(comp.controller.sync().mode!==mode)throw Error('Composite mode');}
    const methods=$('#relief select[name=mode]'),prior=methods.value;
    for(const opt of methods.options){methods.value=opt.value;methods.dispatchEvent(new Event('change'));await tick();audit($('#relief'),code,'relief');}
    methods.value=prior;methods.dispatchEvent(new Event('change'));
    const a=$('#epc-native-side .epc-tool-grid button');if(!a)throw Error('no tools');a.click();await tick();
    document.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));const branch=$('[data-epc-context-branch]');branch.dispatchEvent(new MouseEvent('mouseenter'));await tick();
    const popup=$('[data-epc-context-panel]');audit(popup,code,'context');popup.querySelector('[data-epc-action=wand]').click();await tick();
    menu.close();
    const rates=$$('[data-density]').map(input=>Number(input.value));
    languagesRun.push([top[0].textContent,code,top.length,rates.join(','),$('#relief select[name=mode]').value]);
  }
  return {languagesRun,missing:[...missing],overflows:[...overflows],catalog:EPCi18n.count,actions:calls.filter(c=>c.id==='wand').length};
 },{languages});
 console.log('Catalog',all.catalog,'Tools invoked',all.actions,'Untranslated',all.missing.length,'Overflows',all.overflows.length);
 if(probe)fs.writeFileSync(probe,JSON.stringify(all,null,2));
 console.log(JSON.stringify(all.missing).slice(0,480),all.overflows.slice(0,10));
 assert.deepEqual(all.missing,[]);assert.deepEqual(all.overflows,[]);
 assert.deepEqual(all.languagesRun.map(x=>x[0]),fileNames);
 assert(all.languagesRun.every(x=>x[2]>=7&&x[3]==='77,50,45,33,100,100'&&x[4]===all.languagesRun[0][4]));
 assert(all.actions>=languages.length);
 if(probe){
   for(const lang of ['en','ar','de']){await p.locator('#ph-language').selectOption(lang);await p.evaluate(()=>ui.showSide('tools'));await p.screenshot({path:probe+'.'+lang+'.png'});}
   await p.locator('#ph-language').selectOption('zh-TW');
 }
 await p.evaluate(()=>{pipeline.dispose();comp.dispose();ui.dispose();window.ui=createUI()});
 assert.equal(await p.locator('#ph-language').inputValue(),'zh-TW');
 assert.equal(await p.locator('#epc-native-bar>button').first().textContent(),'檔案');
 await p.locator('#ph-language').selectOption('auto');
 assert.equal(await p.locator('#epc-native-bar>button').first().textContent(),'File');
 await p.evaluate(()=>{menu.dispose();ink.dispose();ui.dispose()});
 assert.equal(await p.evaluate(()=>hostEvents.size),0);
 assert.equal(await p.locator('#ph-language,#ph-language-layout').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS language switch, persistence, host isolation, menus, forms, ink values, relief and RTL');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
