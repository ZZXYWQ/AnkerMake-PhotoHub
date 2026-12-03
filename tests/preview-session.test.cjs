const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let onClick,onMutation,editing=true;
const window={},document={addEventListener:(name,fn)=>{if(name==='click')onClick=fn;},body:{classList:{contains:()=>editing}}};
class MutationObserver{constructor(fn){onMutation=fn;}observe(){}}
vm.runInNewContext(fs.readFileSync('raster-src/native-relief-preview.js','utf8'),{window,document,MutationObserver});
onClick({target:{closest:s=>s.includes('ButtonPreview')?{}:null}});assert.equal(window.__PH_PREVIEW_SESSION_ACTIVE,true);
onMutation();onMutation();assert.equal(window.__PH_PREVIEW_SESSION_ACTIVE,true,'class changes during async preparation must not cancel preview');
editing=false;onMutation();assert.equal(window.__PH_PREVIEW_SESSION_ACTIVE,true);
editing=true;onMutation();assert.equal(window.__PH_PREVIEW_SESSION_ACTIVE,false,'return to editing cancels pending scene work');
onClick({target:{closest:s=>s.includes('ButtonPreview')?{}:null}});window.EPCPreviewSession.reset();assert.equal(window.__PH_PREVIEW_SESSION_ACTIVE,false);
console.log('PASS preview session: async preparation survives unrelated editing class mutations; actual exit cancels');
