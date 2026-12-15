/* PhotoHub interface translations. The build embeds the catalog in raster-tools.js.
   Only plugin-owned views are eligible. No account, project or image data is read. */
(() => {
  'use strict';
  const languages = [
    ['zh-CN','简体中文'], ['en','English'], ['de','Deutsch'], ['ja','日本語'],
    ['ko','한국어'], ['fr','Français'], ['it','Italiano'], ['es','Español'],
    ['ar','العربية'], ['ru','Русский'], ['th','ไทย'], ['pt-BR','Português (Brasil)'],
    ['zh-TW','繁體中文']
  ];
  const keys = languages.map(([code])=>code);
  const storageKey = 'photohub.ui.language.v1';
  const catalog = new Map(__PHRASES__.map(row=>[row[0],row]));
  const patterns = [];
  for (const [source,row] of catalog) {
    if (!source.includes('{0}')) continue;
    const parts = source.split(/\{\d+\}/g);
    patterns.push({parts, row, slots:[...source.matchAll(/\{(\d+)\}/g)].map(m=>+m[1])});
  }
  patterns.sort((a,b)=>b.parts[0].length-a.parts[0].length);
  const isChoice = v=>v==='auto'||keys.includes(v);
  // Reuse the already loaded Studio translation service. Never change its language.
  // Known editor builds expose the same read-only i18next namespace binding.
  const studioModules = {
    'i18n-BgXVc2ch.js':'8503adb090b715995530c0e8a4bcf015a39e6b5275a513c53dfae7d7d02b004d',
    'i18n-CCHftJFY.js':'424ab6fabd80dbf2d3000b1de09216617697f5becfb41513335645318c1df290',
    'i18n-CD-6Q60q.js':'56fa5527e433c388755865bb38727ee3bc9663deee0784441731125d6ae1eb6b',
    'i18n-DRyMlxIt.js':'afbdffa1d1a427ab70497e1657646904a0d9ce95e77346b483e74ef29cef47bf'
  };
  function asLanguage(tag){
    if(typeof tag!=='string')return '';
    const name=tag.trim().replace(/_/g,'-').toLowerCase();
    if(name==='zh-tw'||name==='zh-hk'||name==='zh-mo'||name==='cht'||name==='zh-cht'||name.startsWith('zh-hant'))return 'zh-TW';
    if(name==='chs'||name==='cn'||name==='zh'||name.startsWith('zh-'))return 'zh-CN';
    if(name==='pt'||name.startsWith('pt-'))return 'pt-BR';
    const base=name.split('-')[0];
    if(keys.includes(base))return base;
    return '';
  }
  function systemLanguage(list){
    for(const tag of list||[]){const id=asLanguage(tag);if(id)return id;}
    return 'en';
  }
  const studioTag=service=>service?.language||service?.resolvedLanguage;
  async function cachedStudioService(){
    if(typeof window==='undefined'||location.protocol!=='https:'||!globalThis.crypto?.subtle)return null;
    const entries=performance.getEntriesByType('resource').slice().reverse();
    for(const entry of entries){
      if(!entry.name.includes('/i18n-'))continue;
      try {
        const url=new URL(entry.name),name=url.pathname.split('/').pop();
        if(url.origin!==location.origin||!Object.hasOwn(studioModules,name))continue;
        const r=await fetch(url.href,{mode:'same-origin',cache:'only-if-cached',redirect:'error'});
        if(!r.ok)continue;
        const bytes=await r.arrayBuffer();
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
        if(sha!==studioModules[name])continue;
        const exported=await import(url.href);
        if(studioTag(exported.a))return exported.a;
      } catch { /* Offline editors also expose localized native labels. */ }
    }
    return null;
  }
  function preference(){
    try {const v=localStorage.getItem(storageKey);if(isChoice(v))return v;}catch{}
    return 'auto';
  }
  let chosen=preference(),currentStudio='';
  // Stable native Layers labels are available even if a cached module cannot be read.
  const layerHints = new Map(Object.entries({
    '图层':'zh-CN','圖層':'zh-TW','Layers':'en','Layer':'en','Ebenen':'de','Ebene':'de',
    'レイヤー':'ja','レイヤ':'ja','레이어':'ko','Calques':'fr','Livelli':'it','Capas':'es',
    'الطبقات':'ar','طبقات':'ar','Слои':'ru','เลเยอร์':'th','Camadas':'pt-BR'
  }));
  function fromHost(){
    if(currentStudio)return currentStudio;
    if(typeof document!=='undefined'){
      const root=document.getElementById('root');
      const lang=asLanguage(root?.lang);
      if(lang)return lang;
      const visible=root?.querySelectorAll('.menu-list .menu-item:not(#epc-native-entry):not(#epc-image-limit) .menu-item-text')||[];
      for(const el of visible){const id=layerHints.get(el.textContent.trim());if(id)return id;}
      try{const v=asLanguage(localStorage.getItem('i18nextLng'));if(v)return v;}catch{}
      const doc=asLanguage(document.documentElement.lang);if(doc)return doc;
    }
    return systemLanguage(globalThis.navigator?.languages?.length?navigator.languages:[globalThis.navigator?.language]);
  }
  const resolve=()=>chosen==='auto'?fromHost():chosen;
  let locale=resolve(), column=keys.indexOf(locale);
  function lookup(phrase){
    if (!column || !phrase) return phrase;
    const exact=catalog.get(phrase);
    if (exact) return exact[column] || exact[1] || phrase;
    if (phrase.length>4096 || !/[\u3400-\u9fff]/.test(phrase)) return phrase;
    // A parameter is copied verbatim. Never translate typed text, paths or layer names.
    for (const {parts,slots,row} of patterns){
      if(!phrase.startsWith(parts[0])||!phrase.endsWith(parts.at(-1)))continue;
      const values=[];let p=parts[0].length, ok=true;
      for(let i=1;i<parts.length;i++){
        const next=i===parts.length-1?phrase.length-parts[i].length:phrase.indexOf(parts[i],p);
        if(next<p){ok=false;break;}
        values[slots[i-1]]=phrase.slice(p,next);p=next+parts[i].length;
      }
      if(ok)return (row[column]||row[1]).replace(/\{(\d+)\}/g,(_,i)=>values[i]);
    }
    return phrase;
  }
  // The editor's own language may be different from the plugin preference.
  const hostLabels={
    ink:['墨水模式','油墨模式','墨水模式設定','Ink Mode','Ink Modes','Ink Type','Tintenmodus','Tinten-Modus','インクモード','잉크 모드','Mode encre','Mode d’encre',"Mode d'encre",'Modalità inchiostro','Modo de tinta','وضع الحبر','Режим чернил','โหมดหมึก'],
    layers:['图层','圖層','Layers','Layer','Ebenen','Ebene','レイヤー','レイヤ','레이어','Calques','Livelli','Capas','الطبقات','طبقات','Слои','เลเยอร์','Camadas'],
    text:['文字','文本','Text','テキスト','텍스트','Texte','Testo','Texto','نص','النص','Текст','ข้อความ'],
    print:['打印','开始打印','列印','開始列印','Print','Start Printing','Start Print','Drucken','Druck starten','印刷','印刷開始','プリント','인쇄','인쇄 시작','Imprimer',"Démarrer l’impression","Démarrer l'impression",'Stampa','Avvia stampa','Imprimir','Iniciar impresión','طباعة','بدء الطباعة','Печать','Начать печать','พิมพ์','เริ่มพิมพ์','Iniciar impressão']
  };
  const normalize=s=>String(s||'').trim().replace(/[\s:：]+$/,'').replace(/\s+/g,' ').toLowerCase();
  const matches=(kind,label)=>hostLabels[kind]?.some(x=>normalize(x)===normalize(label))||false;
  const ROOTS='.epc-native,#epc-local-relief-mode,#epc-native-entry,#epc-print-algorithm,[data-epc-context-panel],[data-epc-context-branch],[data-ph-contour-dialog]';
  const attrs=['aria-label','aria-valuetext','title','placeholder','label'];
  const state=new WeakMap();
  const skip='script,style,textarea,[contenteditable]:not([contenteditable="false"]),[data-ph-language],[data-ph-no-translate]';
  function apply(node,name,value,set){
    if(!value)return;
    let data=state.get(node);
    const old=data?.get(name);
    if(old?.last===value && old.locale===locale)return;
    const original=old?.last===value?old.source:value;
    const key=original.trim(), target=lookup(key);
    const result=target===key?original:original.replace(key,()=>target);
    if(!old&&result===original)return;
    if(!data){data=new Map();state.set(node,data);}
    data.set(name,{source:original,last:result,locale});
    if(result!==value)set(result);
  }
  function paint(node){
    if(node.nodeType===3){
      if(!node.parentElement||node.parentElement.closest(skip))return;
      apply(node,'text',node.data,v=>{
        const parent=node.parentElement;
        if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value;
        node.data=v;
      });
      return;
    }
    if(node.nodeType!==1||node.matches(skip))return;
    for(const name of attrs){
      if(name==='label'&&!node.matches('optgroup,option'))continue;
      if(!node.hasAttribute(name))continue;
      apply(node,name,node.getAttribute(name),v=>node.setAttribute(name,v));
    }
    for(const child of node.childNodes)paint(child);
  }
  function refresh(root){
    if(!root||!root.matches(ROOTS))return;
    root.lang=locale; root.dir=locale==='ar'?'rtl':'ltr';root.dataset.phLocale=locale;
    paint(root);
  }
  const css=__LANGUAGE_CSS__;
  let current=null;
  function mount(bar,closeDropdown){
    current?.dispose();
    const style=document.createElement('style');style.id='ph-language-layout';style.textContent=css;
    document.head.append(style);
    const wrap=document.createElement('label');wrap.dataset.phLanguage='';wrap.dir='ltr';
    wrap.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.1" ry="9.5"/><path d="M2.5 12h19"/></svg>';
    const select=document.createElement('select');select.id='ph-language';
    for(const [value,text] of [['auto','Auto'],...languages]){
      const o=new Option(text,value);if(value!=='auto')o.lang=value;o.dir=value==='ar'?'rtl':'ltr';select.append(o);
    }
    wrap.append(select);bar.append(wrap);
    const active=new Map();
    function watch(root){
      if(active.has(root))return;
      const observer=new MutationObserver(records=>{
        if(!root.isConnected || !column)return;
        for(const rec of records){
          if(rec.type==='childList'){
            for(const node of rec.addedNodes)if(root.contains(node))paint(node);
          }else if(rec.type==='attributes'){
            if(!rec.target.closest(skip))apply(rec.target,rec.attributeName,rec.target.getAttribute(rec.attributeName),v=>rec.target.setAttribute(rec.attributeName,v));
          }else if(root.contains(rec.target))paint(rec.target);
        }
      });
      active.set(root,observer);
      refresh(root);
      observer.observe(root,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:attrs});
    }
    function clean(){
      for(const [root,o]of active)if(!root.isConnected){o.disconnect();active.delete(root);}
    }
    const finder=new MutationObserver(records=>{
      for(const rec of records)for(const el of rec.addedNodes){
        if(el.nodeType!==1||!el.isConnected)continue;
        if(el.matches(ROOTS))watch(el);
      }
      clean();
    });
    finder.observe(document.body,{childList:true,subtree:true});
    const sync=()=>{
      locale=resolve();column=keys.indexOf(locale);select.value=chosen;
      const auto=languages[column][1];
      select.options[0].text=lookup('跟随 Studio')+' · '+languages[keys.indexOf(fromHost())][1];
      select.title=lookup('插件语言')+' · '+auto;select.setAttribute('aria-label',lookup('插件语言'));
      clean();document.querySelectorAll(ROOTS).forEach(root=>active.has(root)?refresh(root):watch(root));
    };
    function choose(value,persist=true){
      if(!isChoice(value))return false;
      closeDropdown?.();chosen=value;
      if(persist)try{localStorage.setItem(storageKey,value);}catch{}
      sync();return true;
    }
    const change=()=>choose(select.value);
    let connected=null, stopped=false;
    const onHostLanguage=tag=>{
      if(stopped)return;
      currentStudio=asLanguage(tag)||'en';
      if(chosen==='auto'&&locale!==currentStudio){closeDropdown?.();sync();}
    };
    function bind(service){
      if(stopped||!studioTag(service)||typeof service.on!=='function'||typeof service.off!=='function')return false;
      if(service===connected)return true;
      connected?.off('languageChanged',onHostLanguage);
      connected=service;
      connected.on('languageChanged',onHostLanguage);
      onHostLanguage(studioTag(connected));return true;
    }
    currentStudio='';
    const followHost=()=>{
      if(stopped)return;
      if(!connected&&bind(window.i18next))return;
      if(chosen==='auto'&&locale!==resolve()){closeDropdown?.();sync();}
    };
    const markerObserver=new MutationObserver(followHost);
    markerObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    const root=document.getElementById('root');
    if(root)markerObserver.observe(root,{attributes:true,attributeFilter:['lang']});
    // Same-tab storage updates have no storage event. Only poll without a live service.
    const fallback=setInterval(()=>{if(!connected&&chosen==='auto'&&!document.hidden)followHost();},750);
    const language=followHost;
    const storage=e=>{if(e.key===storageKey)choose(isChoice(e.newValue)?e.newValue:'auto',false);else if(e.key==='i18nextLng')followHost();};
    select.addEventListener('change',change);
    select.addEventListener('pointerdown',closeDropdown);
    window.addEventListener('languagechange',language);
    window.addEventListener('storage',storage);
    sync();
    if(!bind(window.i18next))cachedStudioService().then(bind).catch(()=>{});
    current={choose,dispose(){
      stopped=true;clearInterval(fallback);markerObserver.disconnect();connected?.off('languageChanged',onHostLanguage);currentStudio='';
      finder.disconnect();for(const o of active.values())o.disconnect();active.clear();
      window.removeEventListener('languagechange',language);window.removeEventListener('storage',storage);
      wrap.remove();style.remove();if(current===this)current=null;
    }};
    return current;
  }
  function sourceText(el){
    const rec=state.get(el?.firstChild)?.get('text'), text=el?.textContent;
    return rec?.last===text ? rec?.source : text;
  }
  window.EPCi18n={mount,refresh,sourceText,lookup,systemLanguage,matches,get locale(){return locale;},get preference(){return chosen;},get count(){return catalog.size;}};
})();
