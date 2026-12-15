/* Shared visual language for controls added to the native editor. */
(()=>{'use strict';
const css=`
.epc-native{--ph-accent:#33bf5a;--ph-accent-soft:#effaf2;--ph-text:#25282a;--ph-muted:#85898c;--ph-line:#eceeef;--ph-fill:#f5f6f7;font:400 12px/1.5 "Mont For Anker","Microsoft YaHei UI",sans-serif!important;color:var(--ph-text)!important;box-sizing:border-box}
.epc-native *{box-sizing:border-box}.epc-native [hidden]{display:none!important}
.epc-native button,.epc-native input,.epc-native select{font:inherit!important;outline:none;transition:background-color .12s,border-color .12s}
.epc-native button{min-height:30px;border:1px solid var(--ph-line);border-radius:7px;background:#fff;color:var(--ph-text);padding:6px 12px}
.epc-native button:hover:not(:disabled){background:#f5f6f7}.epc-native button:focus-visible,.epc-native input:focus-visible,.epc-native select:focus-visible{outline:2px solid #33bf5a55;outline-offset:2px}
.epc-native button[role=switch]{min-height:0}.epc-native input[type=file]{width:100%;font:inherit;color:#85898c}.epc-native input[type=file]::file-selector-button{font:inherit;background:#f5f6f7;color:#333;border:0;border-radius:6px;padding:7px 10px;margin-right:10px}.epc-native button:disabled{opacity:.42;cursor:default}.epc-native input:not([type=checkbox]):not([type=color]):not([type=range]):not([type=file]),.epc-native select{height:30px;border:1px solid transparent!important;border-radius:7px!important;background:var(--ph-fill)!important;padding:5px 9px!important;min-width:0;color:var(--ph-text)}
.epc-native input[type=number]{width:84px;text-align:right;appearance:textfield}.epc-native input[type=number]::-webkit-inner-spin-button{appearance:none}
.epc-native input[type=color]{width:30px;height:26px;border:1px solid var(--ph-line);border-radius:6px;padding:3px;background:white}
.epc-native select{max-width:190px;cursor:pointer}.epc-native input[type=checkbox]{width:14px;height:14px;accent-color:var(--ph-accent);margin:0}
.epc-native input[role=switch]{appearance:none!important;position:relative;width:32px!important;height:18px!important;border:0!important;border-radius:18px!important;background:#d6d9db!important;flex:0 0 auto;cursor:pointer;transition:background .15s}
.epc-native input[role=switch]:before{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0002;transition:transform .15s}
.epc-native input[role=switch]:checked{background:var(--ph-accent)!important}.epc-native input[role=switch]:checked:before{transform:translateX(14px)}
.epc-native label{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:30px;font:inherit!important;color:#555b5e}
.epc-native .epc-field{display:grid;gap:12px;margin:0}.epc-native .epc-section-title{font-weight:600;font-size:12px;color:#25282a;margin:0 0 12px}
.epc-native .epc-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px;font-weight:600;color:#25282a}
.epc-native .epc-panel-head label{min-height:18px}.epc-native .epc-panel-head small{font-size:11px;font-weight:400;color:#8b9093}
.epc-native .epc-helper{font-size:11px;line-height:1.65;color:#8b9093;margin:0}
.epc-native .epc-inline-row{display:flex;align-items:center;gap:8px;margin-bottom:12px}.epc-native .epc-inline-row label{flex:1}.epc-native .epc-mask-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.epc-native .epc-mask-action{font-size:11px!important;padding:6px 8px;text-align:left}.epc-native button[type=submit]{background:#181b1d;color:white;border-color:#181b1d;font-weight:600}.epc-native .epc-divider{height:1px;background:var(--ph-line);margin:4px 0}
.epc-native details{border:0!important;border-top:1px solid var(--ph-line)!important;padding:12px 0 0!important;margin-top:2px}
.epc-native summary{padding:0!important;cursor:pointer;font-size:11px;color:#85898c;list-style:none;display:flex;justify-content:space-between;align-items:center}
.epc-native summary:after{content:"⌄";font-size:14px}.epc-native details[open]>summary{margin-bottom:14px}.epc-native details[open]>summary:after{transform:rotate(180deg)}
.epc-native .epc-primary{background:#181b1d!important;color:white!important;border-color:#181b1d!important;font-weight:600!important}
.epc-native .epc-primary:hover:not(:disabled){background:#303538!important}.epc-native .epc-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
.epc-native progress{appearance:none;width:100%;height:3px;border:0;border-radius:3px;overflow:hidden}.epc-native progress::-webkit-progress-bar{background:#edf0ee}.epc-native progress::-webkit-progress-value{background:var(--ph-accent)}
.epc-native .epc-info{width:16px;height:16px;min-height:16px;padding:0;border:1px solid #c5c9cb;border-radius:50%;color:#8b9093;background:transparent;font-size:10px!important;line-height:14px}
#epc-native-bar{height:32px;padding:0 16px;gap:2px;border-color:#eff0f1;box-shadow:none}#epc-native-bar>button{border:0;min-height:26px;padding:4px 10px;border-radius:5px}
body.epc-native-layout #root{top:32px!important;height:calc(100% - 32px)!important}body.epc-native-layout.epc-tool-editing #root{top:68px!important;height:calc(100% - 68px)!important}
#epc-native-options{display:none!important;height:36px;top:32px;gap:14px;background:#fafbfc;padding:0 16px;border-color:var(--ph-line)}body.epc-native-layout.epc-tool-editing #epc-native-options{display:flex!important}
#epc-native-options input,#epc-native-options select{height:26px!important}#epc-native-options label{gap:7px;min-height:26px;font-size:11px!important}
#epc-native-options [data-role=mode]{display:none}#epc-native-options>span:first-child{font-weight:600;padding-right:12px;border-right:1px solid var(--ph-line)}
#epc-native-side{top:32px;width:288px;padding:18px 16px;background:#fff;border-color:var(--ph-line);box-shadow:5px 0 16px #16201908}body.epc-tool-editing #epc-native-side{top:68px}
#epc-native-side>[data-ph-panel-header]{position:sticky;top:-18px;z-index:1;background:#fff;padding:0 0 14px;margin:0 0 16px;border-bottom:1px solid var(--ph-line)}
#epc-native-side>[data-ph-panel-header]>span{font-size:13px;font-weight:600}#epc-native-side [data-close]{width:24px;height:24px;min-height:24px;border:0;padding:0;color:#8b9093;font-size:18px!important}
#epc-native-side .epc-tool-group{margin-bottom:22px}#epc-native-side .epc-tool-group>h3{font:600 11px/1.5 "Mont For Anker","Microsoft YaHei UI",sans-serif;color:#92979a;margin:0 0 10px}
#epc-native-side .epc-tool-grid{grid-template-columns:1fr 1fr;gap:4px}#epc-native-side .epc-tool-grid button{display:flex;align-items:center;gap:9px;min-height:36px;border-color:transparent;padding:8px;text-align:left;background:transparent;font-size:11px}
.epc-tool-icon{display:inline-flex;width:18px;height:18px;flex:0 0 18px;align-items:center;justify-content:center}.epc-tool-icon svg{width:18px;height:18px;stroke:#656c70;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
#epc-native-entry>span{font:inherit!important;display:flex!important;align-items:center;justify-content:center;height:30px}#epc-native-entry svg{width:23px;height:23px;stroke:#73797c;stroke-width:1.5;fill:none}
#epc-local-relief-mode{outline:0}#epc-local-relief-mode:focus-visible{outline:2px solid #33bf5a55;outline-offset:2px}#epc-local-relief-panel{border:0!important;border-top:1px solid var(--ph-line)!important;border-radius:0!important;padding:18px 0 0!important;margin:16px 0 0!important;background:transparent}
#epc-local-relief-panel select{max-width:176px;width:176px}#epc-local-relief-panel [data-progress]{font-size:11px;line-height:1.6;color:#85898c;overflow-wrap:anywhere}
#epc-image-limit{position:relative!important;left:auto!important;bottom:auto!important;width:100%!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:14px 0!important;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:default}#epc-image-limit[hidden]{display:none!important}#epc-image-limit .epc-limit-icon{display:flex;justify-content:center}#epc-image-limit svg{width:23px;height:23px;stroke:#73797c;stroke-width:1.5;fill:none;stroke-linecap:round;stroke-linejoin:round}#epc-image-limit .menu-item-text{font-size:11px;margin:0;color:#6f767a}#epc-image-limit button[role=switch]{position:relative;width:28px;height:16px;min-height:0;padding:0;border:0;border-radius:10px;background:#33bf5a}#epc-image-limit button[role=switch]>span{position:absolute;top:2px;right:2px;width:12px;height:12px;background:white;border-radius:50%}#epc-image-limit button[role=switch][aria-checked=false]{background:#d6d9db!important}#epc-image-limit button[role=switch][aria-checked=false]>span{right:14px!important}
#epc-composition-panel{padding:16px!important;border-color:var(--ph-line)!important}#epc-composition-panel [role=group]{gap:0!important;padding:3px;background:var(--ph-fill);border-radius:8px}
#epc-composition-panel [data-mode]{border:0!important;background:transparent!important;border-radius:6px;font-size:11px!important}#epc-composition-panel [data-mode][aria-pressed=true]{background:#fff!important;color:#2ca651;box-shadow:0 1px 4px #1620190a}
#epc-ink-control{margin-top:16px!important;padding-top:16px!important;border-color:var(--ph-line)!important}#epc-ink-control [data-channels]{display:grid!important;grid-template-columns:repeat(4,1fr);gap:6px!important}#epc-ink-control [data-channels] label{justify-content:center;gap:7px!important;min-height:30px;border:1px solid var(--ph-line);background:var(--ph-fill);border-radius:7px;font-weight:500!important}#epc-ink-control [data-channels] label:has(input:checked){border-color:#b8eac5;background:#f5fbf6}#epc-ink-control [data-all]{font-size:11px!important;color:#85898c!important;padding:0;min-height:20px}#epc-ink-control [data-note]{font-size:11px!important}#epc-ink-control [data-channels] label{position:relative;gap:6px!important;cursor:pointer}#epc-ink-control [data-channels] label input{position:absolute;width:1px;height:1px;opacity:0}#epc-ink-control [data-channels] label:after{content:"";width:10px;font-size:10px;color:#33bf5a}#epc-ink-control [data-channels] label:has(input:checked):after{content:"✓"}#epc-ink-control [data-channels] label:has(input:disabled){opacity:.45;cursor:default}#epc-ink-control [data-channels] label:focus-within{outline:2px solid #33bf5a55;outline-offset:2px}#epc-ink-control .epc-channel-mark{font-size:12px;font-weight:600}#epc-ink-control [data-ink=C]{color:#219bc2}#epc-ink-control [data-ink=M]{color:#ce4386}#epc-ink-control [data-ink=Y]{color:#b59c1e}#epc-ink-control [data-ink=K]{color:#30363a}
#epc-print-algorithm{font:400 12px/1.5 "Mont For Anker","Microsoft YaHei UI",sans-serif!important}#epc-print-algorithm button{min-height:36px!important;border:0!important;padding:8px 12px!important;color:#333!important}#epc-print-algorithm [data-check]{color:#33bf5a}
.epc-native[role=menu]{border:1px solid var(--ph-line)!important;border-radius:9px!important;padding:5px!important;box-shadow:0 5px 22px #16201912!important}.epc-native [role=menuitem]{border-radius:5px;padding:7px 10px;min-height:30px}
#epc-native-status{font-size:12px!important;border-color:#eceeef;box-shadow:0 4px 20px #1620190d;border-radius:8px;padding:9px 14px;max-width:500px}
`;
const paths={wand:'m5 19 10-10m-2-2 4 4M5 3v4M3 5h4m11 9v4m-2-2h4M10 2v2',
 'select-rect':'M4 4h16v16H4z','select-ellipse':'M20 12a8 6 0 1 1-16 0 8 6 0 1 1 16 0',
 lasso:'M9 18c-5-1-7-5-4-9 3-5 14-4 15 2 1 4-7 9-11 5-2-2 0-4 2-3 4 1 3 7-1 8',
 brush:'m14 5 5 5m-9 5L20 5l-2-2L8 13m2 2c-1 5-5 5-7 5 2-2 0-5 5-7z',
 eraser:'m5 17-2-2 11-11 6 6-11 11H5l-2-2m7-10 6 6M9 21h12',
 eyedropper:'m14 4 6 6m-3-7 4 4-3 3-2-2-10 10-3 1 1-3L14 6l-1-1z',
 fill:'m4 11 8-8 8 8-8 8zm0 0h16m-12-9 5 5m6 7c0 0-3 4-3 5a3 3 0 0 0 6 0c0-1-3-5-3-5',
 clone:'M5 19h14v3H5zM8 16v-4h2V8a3 3 0 1 1 4 0v4h2v4z',
 heal:'m5 10 5-5a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6-6zm3-3 9 9m-6-6h.1m2 2h.1',
 gradient:'M4 4h16v16H4zm4 0v16m4-16v16m4-16v16',
 'adjust-form':'M4 7h16M4 17h16M8 4v6m8 4v6',
 'contour-new':'M4 18 9 5l11 7-7 8zM7 3h4v4H7zm11 7h4v4h-4zM2 16h4v4H2z',
 'contour-edit':'M4 19 8 6l12 9-7 5m-7-2 3-10 9 7M6 4h4v4H6zm12 9h4v4h-4z',
 'contour-form':'M5 5h4M5 5v4m14-4h-4m4 0v4M5 19h4m-4 0v-4m14 4h-4m4 0v-4M8 12l3-4 5 3-2 5-5-1z',
 rect:'M4 5h16v14H4z',ellipse:'M20 12a8 7 0 1 1-16 0 8 7 0 1 1 16 0',
 simplify:'M3 18 9 7l6 8 6-12M7 5h4v4H7zm6 8h4v4h-4z',smooth:'M3 18c4-1 4-12 9-12s4 11 9 12',
 'delete-node':'M4 12h16',entry:'M5 17 16 6l3 3L8 20H4zm9-13 3-3 5 5-3 3M4 4h5m-5 0v5'};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[id]||paths.entry)+'"/></svg>';}
function install(){let style=document.querySelector('#epc-theme');if(!style){style=document.createElement('style');style.id='epc-theme';document.head.append(style);}style.textContent=css;return style;}
window.EPCTheme={install,icon};
})();

/* Pixel selections operate at source resolution; all lengthy scans yield. */
(() => {
 'use strict';
 const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0));
 async function flood(data,w,h,x,y,tolerance=24,contiguous=true,valid=()=>true){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||data.length!==w*h*4)throw Error('像素数据无效');
  const n=w*h,start=Math.floor(y)*w+Math.floor(x),mask=new Uint8ClampedArray(n);
  if(x<0||y<0||x>=w||y>=h)return mask;
  const sample=data.slice(start*4,start*4+4),matches=i=>{
   const k=i*4;
   // Invisible RGB values must not split a transparent region.
   if(!sample[3]&&!data[k+3])return true;
   return Math.abs(sample[0]-data[k])<=tolerance&&Math.abs(sample[1]-data[k+1])<=tolerance&&Math.abs(sample[2]-data[k+2])<=tolerance&&Math.abs(sample[3]-data[k+3])<=tolerance;
  };
  const checkpoint=async()=>{await yieldUI();if(!valid())throw Error('编辑已取消或项目已变化');};
  if(!contiguous){for(let i=0;i<n;i++){if(matches(i))mask[i]=255;if(i&&i%65536===0)await checkpoint();}return mask;}
  const seen=new Uint8Array(n),queue=new Uint32Array(n);let read=0,write=1;queue[0]=start;seen[start]=1;
  const push=i=>{if(!seen[i]){seen[i]=1;queue[write++]=i;}};
  while(read<write){const i=queue[read++];if(matches(i)){mask[i]=255;const col=i%w;if(col)push(i-1);if(col<w-1)push(i+1);if(i>=w)push(i-w);if(i<n-w)push(i+w);}if(read%65536===0)await checkpoint();}
  return mask;
 }
 function combine(previous,next,mode){
  if(!previous||mode==='replace')return next;
  for(let i=0;i<next.length;i++)next[i]=mode==='add'?Math.max(previous[i],next[i]):mode==='subtract'?Math.max(0,previous[i]-next[i]):Math.min(previous[i],next[i]);
  return next;
 }
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;if(!c.getContext('2d'))throw Error('无法分配编辑内存');return c;}
 function maskCanvas(mask,w,h,tinted=false){const c=canvas(w,h),ctx=c.getContext('2d'),d=ctx.createImageData(w,h);for(let i=0;i<mask.length;i++){const j=i*4;d.data[j]=tinted?30:255;d.data[j+1]=tinted?150:255;d.data[j+2]=255;d.data[j+3]=tinted?Math.round(mask[i]*.25):mask[i];}ctx.putImageData(d,0,0);return c;}
 function maskFromCanvas(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,m=new Uint8ClampedArray(c.width*c.height);for(let i=0;i<m.length;i++)m[i]=d[i*4+3];return m;}
 async function filter(image,operation,p={},valid=()=>true){
  const d=image.data,w=image.width,h=image.height;
  const b=Number(p.brightness||0),contrast=Number(p.contrast||0),amount=Number(p.amount??1);
  const low=Number(p.black??0),high=Number(p.white??255),gamma=Number(p.gamma??1);
  if(![b,contrast,amount,low,high,gamma].every(Number.isFinite)||Math.abs(b)>1||Math.abs(contrast)>1||amount<0||amount>3||low<0||high>255||low>=high||gamma<.1||gamma>10)throw Error('图像调整参数无效');
  const points=[0,Number(p.q1??64),Number(p.q2??128),Number(p.q3??192),255];
  if(points.some(v=>!Number.isFinite(v)||v<0||v>255))throw Error('曲线输出须为 0–255');
  const lut=Array.from({length:256},(_,v)=>{const seg=Math.min(3,Math.floor(v/64)),xs=[0,64,128,192,255],t=(v-xs[seg])/(xs[seg+1]-xs[seg]);return points[seg]*(1-t)+points[seg+1]*t;});
  if(!['grayscale','invert','brightnessContrast','saturation','levels','curves','sharpen'].includes(operation))throw Error('未知图像调整');
  const src=operation==='sharpen'?new Uint8ClampedArray(d):null,factor=(1+contrast)/(1-contrast+1e-6);
  for(let i=0;i<d.length;i+=4){const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];for(let k=0;k<3;k++){
   const v=d[i+k];
   if(src){const x=(i/4)%w,y=Math.floor(i/4/w);let neighbors=0;for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const j=(Math.max(0,Math.min(h-1,y+dy))*w+Math.max(0,Math.min(w-1,x+dx)))*4;neighbors+=src[j+3]?src[j+k]:src[i+k];}d[i+k]=v+amount*(4*v-neighbors);}
   else d[i+k]=operation==='grayscale'?lum:operation==='invert'?255-v:operation==='saturation'?lum+(v-lum)*amount:operation==='levels'?255*Math.pow(Math.max(0,Math.min(1,(v-low)/(high-low))),1/gamma):operation==='curves'?lut[v]:((v/255-.5)*factor+.5+b)*255;
  }if(i&&i%262144===0){await yieldUI();if(!valid())throw Error('编辑已取消或项目已变化');}}
  return image;
 }
 window.EPCRasterOps={flood,combine,canvas,maskCanvas,maskFromCanvas,filter};
})();

/* Percentages are native ink-output multipliers, never RGB recoloring. */
(()=>{'use strict';
const key='photoHubInkDensity';
function value(o){const v=o?.customInkModeConfig?.[key];if(v===undefined)return [100,100,100,100];if(v?.version!==1||!Array.isArray(v.cmyk)||v.cmyk.length!==4||v.cmyk.some(x=>!Number.isInteger(x)||x<0||x>100))throw Error('图层墨路比例损坏，请重新设置后再生成打印数据');return v.cmyk.slice();}
const castKey='photoHubCastCorrection';
function validateCast(axes){
 if(!Array.isArray(axes)||axes.length!==3)throw Error('去色偏需要三个色轴值');
 for(const n of axes)if(!Number.isInteger(n)||n< -100||n>100)throw Error('去色偏数值必须是 -100 至 100 的整数');
 return axes.slice();
}
function cast(o){
 const setting=o?.customInkModeConfig?.[castKey];
 if(setting===undefined)return [0,0,0];
 if(setting?.version!==1)throw Error('无法读取此图层的去色偏设置');
 return validateCast(setting.axes);
}
function castGain(o){
 const axes=cast(o);
 // On the red, green and blue axes, negative reduces the two forming inks.
 // Positive reduces only the opposing process ink (cyan, magenta or yellow).
 return axes.map((_,channel)=>axes.reduce((gain,axis,i)=>
  gain*(1-(i===channel?Math.max(axis,0):Math.max(-axis,0))/100),1));
}
function corrected(o){
 const gains=castGain(o);
 return value(o).map((n,c)=>c<3?Math.round(n*gains[c]):n);
}
function custom(o){return value(o).some(v=>v!==100)||cast(o).some(n=>n!==0);}
function config(o,rates){value({customInkModeConfig:{[key]:{version:1,cmyk:rates}}});return {...(o.customInkModeConfig||{}),[key]:{version:1,cmyk:rates.slice()}};}
function combine(rates,index,source,sa,da,op='source-over',channels=4){
 if(!sa||op==='destination-out')return;
 const src=sa/255,dst=da/255,at=index*channels;
 let sw=src,dw=dst*(1-src);
 if(op==='destination-over'){sw=src*(1-dst);dw=dst;}
 if(op==='source-atop'){if(!da)return;sw=src;dw=1-src;}
 const total=sw+dw;
 for(let c=0;c<channels;c++)rates[at+c]=Math.round((source[c]*sw+rates[at+c]*dw)/total);
}
function pack(rates,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>32*1024*1024||rates.length!==width*height*4||rates.some(v=>v>100))throw Error('墨路比例区域超过 3200 万像素预算或参数无效，未降低打印分辨率');
 const n=width*height;let runs=0;
 const equal=(a,b)=>rates[a*4]===rates[b*4]&&rates[a*4+1]===rates[b*4+1]&&rates[a*4+2]===rates[b*4+2]&&rates[a*4+3]===rates[b*4+3];
 for(let i=0;i<n;){let j=i+1;while(j<n&&equal(i,j))j++;runs++;i=j;}
 const mode=runs*8<n*4?2:1,out=new Uint8Array(16+(mode===2?runs*8:n*4)),v=new DataView(out.buffer);out.set([80,72,76,50]);v.setUint32(4,width);v.setUint32(8,height);v.setUint32(12,mode);
 if(mode===1)out.set(rates,16);else{let at=16;for(let i=0;i<n;){let j=i+1;while(j<n&&equal(i,j))j++;v.setUint32(at,j-i);out.set(rates.subarray(i*4,i*4+4),at+4);at+=8;i=j;}}
 return out;
}
function unpack(p){if(p.length<16||String.fromCharCode(...p.subarray(0,4))!=='PHL2')throw Error('墨路比例策略格式错误');const v=new DataView(p.buffer,p.byteOffset,p.byteLength),width=v.getUint32(4),height=v.getUint32(8),mode=v.getUint32(12),n=width*height;if(!width||!height||n>32*1024*1024)throw Error('墨路比例尺寸错误');const rates=new Uint8Array(n*4);
 if(mode===1){if(p.length!==16+n*4)throw Error('墨路比例长度错误');rates.set(p.subarray(16));}
 else if(mode===2){let at=0;if((p.length-16)%8)throw Error('墨路比例行程错误');for(let i=16;i<p.length;i+=8){const run=v.getUint32(i);if(!run||run>n-at)throw Error('墨路比例行程越界');for(let j=0;j<run;j++)rates.set(p.subarray(i+4,i+8),(at+j)*4);at+=run;}if(at!==n)throw Error('墨路比例像素缺失');}else throw Error('墨路比例编码错误');if(rates.some(x=>x>100))throw Error('墨路比例超出范围');return {width,height,rates};
}
function gradientAt({a,b,start,end},x,y){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==2||b.length!==2||![...a,...b,start,end,x,y].every(Number.isFinite)||start<0||start>100||end<0||end>100)throw Error('渐变参数无效');const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;if(length<1e-12)throw Error('渐变 A、B 点不能重合');const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length));return start+(end-start)*t;}
window.EPCInkDensity={key,value,custom,config,combine,pack,unpack,gradientAt,castKey,cast,validateCast,castGain,corrected};
})();

/* Image-driven flat ink fields. This never changes relief height data. */
(()=>{'use strict';
const key='photoHubPlanarInk',names=['C','M','Y','K','W','V'];
const plateKey='photoHubPlateRole';
const plateGroups={auto:[0,1,2,3],cmy:[0],k:[1],w:[2]};
const groupChannels=[[0,1,2],[3],[4],[5]];
const plateBlendModes=new Set(['source-over','destination-over','source-atop','destination-out']);
function validatePlateRole(role){
 if(!Object.prototype.hasOwnProperty.call(plateGroups,role)||typeof role!=='string')throw Error('图层墨版设置无效');
 return role;
}
function plateRole(o){
 const role=o?.customInkModeConfig?.[plateKey];
 return role===undefined?'auto':validatePlateRole(role);
}
// Mapped pixels store ink coverage with layer alpha applied. Each plate has its own
// destination alpha so an opaque black plate never knocks out underlying white.
function plateCompositor(rates,pixels){
 const mapped=new Uint8Array(pixels),alphas=new Uint8Array(pixels*4);
 function blend(index,source,sa,sceneAlpha,role,op){
  if(!sa||(!mapped[index]&&role==='auto'))return false;
  if(!plateBlendModes.has(op))throw Error('此混合模式尚不支持逐墨版叠印：'+op);
  const at=index*6,groupAt=index*4;
  if(!mapped[index]){
   mapped[index]=1;
   alphas.fill(sceneAlpha,groupAt,groupAt+4);
   for(let c=0;c<6;c++)rates[at+c]=Math.round(rates[at+c]*sceneAlpha/255);
  }
  for(const group of plateGroups[role]){
   const da=alphas[groupAt+group];
   let s=sa,d=255-sa;
   if(op==='destination-over'){s=sa*(255-da)/255;d=255;}
   else if(op==='source-atop')s=sa*da/255;
   else if(op==='destination-out')s=0;
   for(const c of groupChannels[group])rates[at+c]=Math.round((source[c]*s+rates[at+c]*d)/255);
   alphas[groupAt+group]=Math.round(s+da*d/255);
  }
  return true;
 }
 return {blend};
}
function validate(v={version:1,white:100,varnish:100,fields:{}}){
 if(v.version!==1||![v.white,v.varnish].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||!v.fields||typeof v.fields!=='object'||Array.isArray(v.fields))throw Error('平面墨路设置无效');
 const fields={};for(const [name,f]of Object.entries(v.fields)){
  if(!names.includes(name)||!f||!['luma','alpha','linear'].includes(f.mode)||![f.min,f.max].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||typeof f.invert!=='boolean')throw Error('墨路渐变参数无效');
  const out={mode:f.mode,min:f.min,max:f.max,invert:f.invert};
  if(f.mode==='linear'){if(!Array.isArray(f.a)||!Array.isArray(f.b)||f.a.length!==2||f.b.length!==2||![...f.a,...f.b].every(n=>Number.isFinite(n)&&Math.abs(n)<=1000000)||(f.a[0]-f.b[0])**2+(f.a[1]-f.b[1])**2<1e-12)throw Error('渐变 A、B 点须不同且坐标有效');out.a=f.a.slice();out.b=f.b.slice();}fields[name]=out;
 }
 if (v.translucent !== undefined && typeof v.translucent !== 'boolean') throw Error('半透明墨水模式设置无效');
 if(v.translucentMedia!==undefined&&(!v.translucent||!['roll','standard','dtf'].includes(v.translucentMedia)))throw Error('半透明打印介质设置无效');
 return {version:1,white:v.white,varnish:v.varnish,fields,...(v.translucent?{translucent:true}:{}),...(v.translucentMedia==='dtf'?{translucentMedia:'dtf'}:{})};
}
function settings(o){return validate(o?.customInkModeConfig?.[key]);}
function custom(o){const s=settings(o);return !!s.translucent||plateRole(o)!=='auto'||s.white!==100||s.varnish!==100||Object.keys(s.fields).length>0;}
function config(o,v){return {...(o.customInkModeConfig||{}),[key]:validate(v)};}
const planarTypes=new Set(['image','rect','text','i-text','textbox']);
function flat(o){
 if(!o||o._isOutlineTag||o._isOutlineTitle||o._isTextureGroup)return false;
 return planarTypes.has(o.type)&&!o.textureType&&!o.isRaised&&!(Number(o.thickness)>0);
}
function translucentIssue(o,media=o?.customInkModeConfig?.photoHubPlanarInk?.translucentMedia||'standard') {
 if(!flat(o))return '半透明模式需要平面图片、矩形或文字图层';
 if(plateRole(o)!=='auto')return '请先将图层分版切换为按原图层设置';
 const model=Number(o.subPrintModel??0);
 if(!(media==='dtf'?[0,1,111]:[0,1,6,7]).includes(model))return media==='dtf'?'DTF 半透明需要 UV DTF 贴纸工艺':'半透明需要可印彩色的平面工艺，UV DTF 贴纸请选择「DTF 半透明」';
 if((o.globalCompositeOperation||'source-over')!=='source-over')return '半透明模式需要正常图层混合方式';
 return '';
}
function sampler(o,mask=15){
 const density=window.EPCInkDensity,s=settings(o),fixed=[...density.value(o),s.white,s.varnish],gains=density.castGain(o),role=plateRole(o);
 const active=role==='auto'?null:new Set(plateGroups[role].flatMap(group=>groupChannels[group]));
 let inverse;
 if(Object.values(s.fields).some(f=>f.mode==='linear')){
  if(!Number.isFinite(o.width)||!Number.isFinite(o.height)||o.width<=0||o.height<=0)throw Error('图片尺寸无效');
  const m=o.calcTransformMatrix(),det=m[0]*m[3]-m[1]*m[2];if(!Number.isFinite(det)||Math.abs(det)<1e-12)throw Error('图片变换不可逆');inverse=[m[3]/det,-m[1]/det,-m[2]/det,m[0]/det,m[4],m[5]];
 }
 return (rgba,x,y,offset=0,target=new Uint8Array(6))=>{for(let c=0;c<6;c++){const name=names[c];
  if((active&&!active.has(c))||(c<4&&!(mask&1<<c))){target[c]=0;continue;}
  if(s.translucent&&c===5){target[c]=0;continue;}
  const field=s.fields[name],f=s.translucent&&field?.mode==='alpha'?null:field;let percent=fixed[c];
  if(f){let t;if(f.mode==='luma')t=(.2126*rgba[offset]+.7152*rgba[offset+1]+.0722*rgba[offset+2])/255;else if(f.mode==='alpha')t=rgba[offset+3]/255;else{const xx=x-inverse[4],yy=y-inverse[5],u=(inverse[0]*xx+inverse[2]*yy)/o.width+.5,v=(inverse[1]*xx+inverse[3]*yy)/o.height+.5,dx=f.b[0]-f.a[0],dy=f.b[1]-f.a[1];t=Math.max(0,Math.min(1,((u-f.a[0])*dx+(v-f.a[1])*dy)/(dx*dx+dy*dy)));}if(f.invert)t=1-t;percent=f.min+(f.max-f.min)*t;}
  // For an explicitly assigned plate the layer percentage scales its gradient.
  // Automatic layers retain the historical absolute-gradient interpretation.
  if((active||s.translucent)&&f)percent*=fixed[c]/100;
  if(c<3)percent*=gains[c];
  target[c]=Math.round(percent*255/100);
 }return target;};
}
function pack(rates,width,height){
 const n=width*height;if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>16*1024*1024||rates.length!==n*6)throw Error('平面渐变超过 1600 万像素单段预算，未缩小图片');
 const equal=(a,b)=>{for(let c=0;c<6;c++)if(rates[a*6+c]!==rates[b*6+c])return false;return true;};
 let runs=0;for(let i=0;i<n;){let j=i+1;while(j<n&&equal(i,j))j++;runs++;i=j;}
 const mode=runs*10<n*6?2:1,out=new Uint8Array(16+(mode===2?runs*10:n*6)),view=new DataView(out.buffer);out.set([80,72,76,51]);view.setUint32(4,width);view.setUint32(8,height);view.setUint32(12,mode);
 if(mode===1)out.set(rates,16);else{let at=16;for(let i=0;i<n;){let j=i+1;while(j<n&&equal(i,j))j++;view.setUint32(at,j-i);out.set(rates.subarray(i*6,i*6+6),at+4);at+=10;i=j;}}return out;
}
function unpack(p){
 if(p.length<16||String.fromCharCode(...p.subarray(0,4))!=='PHL3')throw Error('平面渐变策略格式错误');const v=new DataView(p.buffer,p.byteOffset,p.byteLength),width=v.getUint32(4),height=v.getUint32(8),mode=v.getUint32(12),n=width*height;if(!width||!height||n>16*1024*1024)throw Error('平面渐变策略尺寸错误');const rates=new Uint8Array(n*6);
 if(mode===1){if(p.length!==16+n*6)throw Error('平面渐变策略长度错误');rates.set(p.subarray(16));}else if(mode===2){let at=0;for(let i=16;i<p.length;i+=10){if(p.length-i<10)throw Error('平面渐变策略行程错误');const run=v.getUint32(i);if(!run||run>n-at)throw Error('平面渐变策略行程越界');for(let j=0;j<run;j++)rates.set(p.subarray(i+4,i+10),(at+j)*6);at+=run;}if(at!==n)throw Error('平面渐变策略像素缺失');}else throw Error('平面渐变策略编码错误');return {width,height,rates,channels:6};
}
window.EPCPlanarInk={key,names,validate,settings,custom,config,flat,translucentIssue,sampler,pack,unpack,plateKey,plateRole,validatePlateRole,plateCompositor};
})();

/* Independent flat ink plates for the local, file-only exporter. */
(() => {
  'use strict';

  const activeObjects = new WeakSet();

  async function drawForExport(object, ctx, draw) {
    if (activeObjects.has(object)) throw Error('图层正在导出，请稍后重试');
    activeObjects.add(object);
    // The host still points to the editor canvas. Its viewport may omit a layer
    // that falls inside our paper crop. Override only this object's culling test.
    const cull = object.canvas?.skipOffscreen && typeof object.isOnScreen === 'function';
    const saved = new Map();
    for (const name of [...(cull ? ['isOnScreen'] : []), ...(object.contour_clip_path ? ['clipPath', 'contour_clip_path_set'] : [])]) {
      saved.set(name, Object.getOwnPropertyDescriptor(object, name));
    }
    try {
      if (cull) object.isOnScreen = () => true;
      await draw(object, ctx);
    } finally {
      try {
        for (const [name, descriptor] of saved) {
          if (descriptor) Object.defineProperty(object, name, descriptor);
          else delete object[name];
        }
      } finally { activeObjects.delete(object); }
    }
  }

  function printable(object) {
    return object.visible !== false && object.opacity !== 0 && !object._skipPrint &&
      !object._isOutlineTag && !object._isOutlineTitle &&
      !String(object.id || '').toLowerCase().includes('workspace');
  }

  function plateLayers(canvas) {
    if (canvas.clipPath || [canvas.backgroundImage, canvas.overlayImage].some(o => o && printable(o))) {
      throw Error('画布含全局裁剪或背景图，请先将要输出的内容转换为独立平面图层');
    }
    const layers = canvas.getObjects().filter(printable).map(object => {
      const label = object._layerNameCus || object.id || object.type;
      if (object.type === 'group' || object.type === 'activeSelection' || object.getObjects?.().length) {
        throw Error('请先解组，再逐层指定墨版：' + label);
      }
      const role = window.EPCPlanarInk.plateRole(object);
      if (role === 'auto') throw Error('请为每个可打印图层指定 CMY、K 或 W 墨版：' + label);
      if (!window.EPCPlanarInk.flat(object)) throw Error('分版需要平面图片、矩形或文字：' + label);
      if (object.globalCompositeOperation && object.globalCompositeOperation !== 'source-over') {
        throw Error('墨版导出需要普通混合模式：' + label);
      }
      const mask = window.EPCLayerInk.value(object);
      return { object, role, sample: window.EPCPlanarInk.sampler(object, mask) };
    });
    if (!layers.length) throw Error('画布中没有可导出的已分版图层');
    return layers;
  }

  // Fabric supplies scene-space corners. Leave a rasterization margin, and use
  // the entire surface for effects that can draw outside the object's bounds.
  function rasterBounds(object, m, width, height) {
    const corners = !object.shadow && !object.filters?.length && object.getCoords?.(true, true);
    if (!corners?.length) return [0, 0, width, height];
    const xs = corners.map(p => m[0] * p.x + m[2] * p.y + m[4]);
    const ys = corners.map(p => m[1] * p.x + m[3] * p.y + m[5]);
    if (![...xs, ...ys].every(Number.isFinite)) throw Error('图层边界坐标无效');
    return [
      Math.max(0, Math.floor(Math.min(...xs)) - 2), Math.max(0, Math.floor(Math.min(...ys)) - 2),
      Math.min(width, Math.ceil(Math.max(...xs)) + 2), Math.min(height, Math.ceil(Math.max(...ys)) + 2)
    ];
  }

  async function render(canvas, options = {}) {
    const { width = canvas.width, height = canvas.height, render: draw = (o, ctx) => o.render(ctx) } = options;
    const pixels = width * height;
    if (![width, height].every(n => Number.isSafeInteger(n) && n > 0) || pixels > 16 * 1024 * 1024) {
      throw Error('单次平面分版支持 1 至 1600 万像素，请调整导出范围');
    }
    const layers = plateLayers(canvas);
    const [a, b, c, d, e, f] = canvas.viewportTransform || [1, 0, 0, 1, 0, 0];
    const sx = width / canvas.width, sy = height / canvas.height;
    const m = [sx * a, sy * b, sx * c, sy * d, sx * e, sy * f];
    const det = m[0] * m[3] - m[1] * m[2];
    if (!m.every(Number.isFinite) || !Number.isFinite(det) || det === 0) throw Error('画布变换无效');
    const planes = Object.fromEntries(['C', 'M', 'Y', 'K', 'W'].map(name => [name, new Uint8Array(pixels)]));
    const scratch = document.createElement('canvas');
    const scaled = new Uint8Array(6);
    const output = [planes.C, planes.M, planes.Y, planes.K, planes.W];
    try {
      for (const { object, role, sample } of layers) {
        const [left, top, right, bottom] = rasterBounds(object, m, width, height);
        if (right <= left || bottom <= top) continue;
        // A fresh backing store clears both pixels and Canvas2D state.
        scratch.width = right - left;
        scratch.height = bottom - top;
        const ctx = scratch.getContext('2d', { willReadFrequently: true });
        ctx.setTransform(m[0], m[1], m[2], m[3], m[4] - left, m[5] - top);
        await drawForExport(object, ctx, draw);
        const rgba = ctx.getImageData(0, 0, scratch.width, scratch.height).data;
        const first = role === 'cmy' ? 0 : role === 'k' ? 3 : 4;
        const last = role === 'cmy' ? 2 : first;
        for (let row = top, offset = 0; row < bottom; row++) {
          const y = row + 0.5 - m[5];
          for (let col = left, index = row * width + col; col < right; col++, index++, offset += 4) {
            const alpha = rgba[offset + 3];
            if (!alpha) continue;
            const x = col + 0.5 - m[4];
            // Gradient anchors are relative to the Fabric object in scene space.
            sample(rgba, (m[3] * x - m[2] * y) / det, (m[0] * y - m[1] * x) / det, offset, scaled);
            for (let channel = first; channel <= last; channel++) {
              let source = 255;
              if (channel < 3) source = 255 - rgba[offset + channel];
              if (channel === 3) source = 255 - (0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2]);
              const ink = source * scaled[channel] / 255;
              const plane = output[channel];
              plane[index] = Math.round((ink * alpha + plane[index] * (255 - alpha)) / 255);
            }
          }
        }
      }
      return { width, height, planes };
    } finally {
      scratch.width = scratch.height = 0;
    }
  }

  window.EPCMappedPlates = { render };
})();

/* Registered grayscale TIFF pages in C, M, Y, K, W order. Ink values are 0..255. */
(() => {
 'use strict';
 const names=['C','M','Y','K','W'];
 function tiff({width,height,planes},dpi){
  const count=width*height;
  if(!Number.isSafeInteger(count)||count<1||!Number.isInteger(dpi)||dpi<1)throw Error('墨版尺寸或分辨率无效');
  const entries=15,dirSize=2+12*entries+4,rational=8+dirSize*names.length;
  const payload=rational+8,stride=count+(count%2);
  if(payload+stride*names.length>0xffffffff)throw Error('分版文件超出 TIFF 尺寸范围');
  const header=new ArrayBuffer(payload),v=new DataView(header);
  const short=(p,n)=>v.setUint16(p,n,true),long=(p,n)=>v.setUint32(p,n,true);
  short(0,0x4949);short(2,42);long(4,8);long(rational,dpi);long(rational+4,1);
  const parts=[header];
  for(const [i,name] of names.entries()){
   const data=planes[name];if(!(data instanceof Uint8Array)||data.length!==count)throw Error('墨版数据不完整：'+name);
   const dir=8+i*dirSize;short(dir,entries);let at=dir+2;
   function entry(tag,type,n,value){
    short(at,tag);short(at+2,type);long(at+4,n);long(at+8,value);at+=12;
   }
   entry(256,4,1,width);entry(257,4,1,height);entry(258,3,1,8);
   entry(259,3,1,1);entry(262,3,1,0); // WhiteIsZero: dense ink appears dark in a plate viewer.
   entry(273,4,1,payload+i*stride);entry(277,3,1,1);entry(278,4,1,height);
   entry(279,4,1,count);entry(282,5,1,rational);entry(283,5,1,rational);
   entry(284,3,1,1);entry(285,2,2,name.charCodeAt(0));entry(296,3,1,2);
   entry(297,3,2,i+(names.length<<16));
   long(at,i===names.length-1?0:dir+dirSize);parts.push(data);
   if(stride>count)parts.push(new Uint8Array(1));
  }
  return new Blob(parts,{type:'image/tiff'});
 }
 async function save({host,finish}){
  const editor=host.editor(),project=host.project(),original=editor?.canvas;
  if(!original||!project)throw Error('请先打开画布');
  const workspace=original.getObjects().find(o=>/workspace/i.test(String(o.id||'')));
  if(!workspace||workspace.angle||workspace.skewX||workspace.skewY)throw Error('无法确定当前画布的纸面边界');
  const w=workspace.width*workspace.scaleX,h=workspace.height*workspace.scaleY;
  const center=workspace.getCenterPoint(),sourceDpi=Number(host.dpi()),dpi=300;
  if(![w,h,sourceDpi].every(n=>Number.isFinite(n)&&n>0)||![center.x,center.y].every(Number.isFinite))throw Error('无法确定当前画布的物理尺寸');
  const width=Math.round(w*dpi/sourceDpi),height=Math.round(h*dpi/sourceDpi);
  if(width<1||height<1||width*height>16*1024*1024)throw Error('当前五版导出支持单页 1600 万像素，请缩小纸面范围');
  const scene={width:w,height:h,viewportTransform:[1,0,0,1,w/2-center.x,h/2-center.y],
   clipPath:original.clipPath,backgroundImage:original.backgroundImage,overlayImage:original.overlayImage,
   getWidth:()=>w,getHeight:()=>h,getObjects:()=>original.getObjects().filter(o=>o!==workspace)};
  const name='PhotoHub-CMYKW.tif';
  let file;
  if(typeof window.showSaveFilePicker==='function'){
   try{file=await window.showSaveFilePicker({suggestedName:name,types:[{description:'五页分色 TIFF',accept:{'image/tiff':['.tif']}}]});}
   catch(error){if(error.name==='AbortError')return false;if(error.name!=='SecurityError'&&error.name!=='NotAllowedError')throw error;}
  }
  if(await finish()===false||host.editor()!==editor||host.project()!==project)throw Error('项目已变化，请重新导出');
  if(original.getActiveObject?.()?.type==='activeSelection')throw Error('请退出多选，以便按各图层的纸面位置导出');
  const nativeRender=window.EPCComposition?.renderNative;
  const result=await window.EPCMappedPlates.render(scene,{width,height,render:nativeRender});
  if(host.editor()!==editor||host.project()!==project)throw Error('项目已变化，请重新导出');
  const blob=tiff(result,dpi);
  if(file){
   const stream=await file.createWritable();
   try{await stream.write(blob);await stream.close();}catch(error){try{await stream.abort();}catch{}throw error;}
  }else{
   const link=document.createElement('a'),url=URL.createObjectURL(blob);
   link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  return {width,height,dpi,written:!!file};
 }
 window.EPCPlateExport={tiff,save};
})();

/* Editable source and settings travel inside the ordinary PNG cache payload. */
(() => {
'use strict';
const signature=[137,80,78,71,13,10,26,10],type='phUb',encoder=new TextEncoder(),decoder=new TextDecoder(),limit=256*1024*1024;
const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(bytes){let n=0xffffffff;for(const b of bytes)n=table[(n^b)&255]^(n>>>8);return(n^0xffffffff)>>>0;}
function uint(n){return new Uint8Array([n>>>24,n>>>16&255,n>>>8&255,n&255]);}
function join(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length;}return a;}
function chunks(bytes){if(!signature.every((v,i)=>bytes[i]===v))return null;const out=[];for(let i=8;i<bytes.length;){if(i+12>bytes.length)throw Error('PNG 数据不完整');const n=new DataView(bytes.buffer,bytes.byteOffset+i,4).getUint32(0);if(n>limit||i+12+n>bytes.length)throw Error('PNG 区块过大或损坏');const name=String.fromCharCode(...bytes.slice(i+4,i+8));out.push({name,start:i,end:i+12+n,data:bytes.subarray(i+8,i+8+n),checksum:new DataView(bytes.buffer,bytes.byteOffset+i+8+n,4).getUint32(0)});i+=12+n;if(name==='IEND')break;}return out;}
async function read(src){let bytes;try{bytes=new Uint8Array(await(await fetch(typeof src==='string'?src:src.src)).arrayBuffer());}catch{return null;}const list=chunks(bytes);if(!list)return null;const item=list.find(c=>c.name===type);if(!item)return null;if(crc(join([encoder.encode(type),item.data]))!==item.checksum)throw Error('PhotoHub 可编辑数据校验失败，请保留原文件');if(item.data.length>limit)throw Error('可编辑数据过大');const doc=JSON.parse(decoder.decode(item.data));validate(doc);return doc;}
function validate(d){if(d?.version!==1||!/^data:image\/png;base64,/.test(d.base||'')||d.mask&&!/^data:image\/png;base64,/.test(d.mask)||!Array.isArray(d.adjustments)||d.adjustments.length>32)throw Error('PhotoHub 可编辑数据格式不受支持');for(const a of d.adjustments)if(!['brightnessContrast','saturation','levels','curves','grayscale','invert','blur','sharpen'].includes(a.operation))throw Error('未知调整类型');}
function image(src){
 return new Promise((resolve,reject)=>{
  const im=new Image();
  im.onload=()=>im.naturalWidth&&im.naturalHeight?resolve(im):reject(Error('图层原图尺寸无效'));
  im.onerror=()=>reject(Error('图层原图无法读取'));
  im.src=src;
 });
}
function defaults(base){return{version:1,base,mask:null,maskEnabled:true,adjustments:[],effects:{stroke:0,strokeColor:'#000000',shadow:0,shadowX:0,shadowY:0,shadowColor:'#000000',shadowOpacity:.5}};}
async function render(doc){validate(doc);const base=await image(doc.base),w=base.naturalWidth,h=base.naturalHeight,ops=EPCRasterOps,c=ops.canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(base,0,0);
 for(const a of doc.adjustments){if(a.operation==='blur'){const r=Number(a.params?.radius??2);if(!Number.isFinite(r)||r<0||r>40)throw Error('模糊半径无效');const tmp=ops.canvas(w,h),x=tmp.getContext('2d');x.filter=`blur(${r}px)`;x.drawImage(c,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(tmp,0,0);tmp.width=tmp.height=0;}else{const pixels=ctx.getImageData(0,0,w,h);await ops.filter(pixels,a.operation,a.params);ctx.putImageData(pixels,0,0);}}
 if(doc.mask&&doc.maskEnabled!==false){const mask=await image(doc.mask);if(mask.naturalWidth!==w||mask.naturalHeight!==h)throw Error('蒙版尺寸与原图不一致');ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';}
 const e={...defaults('').effects,...doc.effects};if(![e.stroke,e.shadow,e.shadowX,e.shadowY,e.shadowOpacity].every(Number.isFinite)||e.stroke<0||e.stroke>20||e.shadow<0||e.shadow>40||Math.abs(e.shadowX)>200||Math.abs(e.shadowY)>200||e.shadowOpacity<0||e.shadowOpacity>1||![e.strokeColor,e.shadowColor].every(v=>/^#[\da-f]{6}$/i.test(v)))throw Error('图层效果参数无效');
 if(e.stroke||e.shadow||e.shadowX||e.shadowY){const result=ops.canvas(w,h),r=result.getContext('2d');if(e.shadow||e.shadowX||e.shadowY){const sh=ops.canvas(w,h),s=sh.getContext('2d');s.filter=`blur(${e.shadow}px)`;s.drawImage(c,e.shadowX,e.shadowY);s.filter='none';s.globalCompositeOperation='source-in';s.fillStyle=e.shadowColor;s.fillRect(0,0,w,h);r.globalAlpha=e.shadowOpacity;r.drawImage(sh,0,0);r.globalAlpha=1;sh.width=sh.height=0;}if(e.stroke){const d=ctx.getImageData(0,0,w,h),radius=Math.ceil(e.stroke),a=new Uint8Array(w*h),tmp=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d.data[i*4+3];const q=new Int32Array(Math.max(w,h));for(let y=0;y<h;y++){let head=0,tail=0,next=0;for(let x=0;x<w;x++){const right=Math.min(w-1,x+radius);while(next<=right){while(tail>head&&a[y*w+q[tail-1]]<=a[y*w+next])tail--;q[tail++]=next++;}while(tail>head&&q[head]<x-radius)head++;tmp[y*w+x]=a[y*w+q[head]];}if(y%128===0)await new Promise(resolve=>setTimeout(resolve,0));}for(let x=0;x<w;x++){let head=0,tail=0,next=0;for(let y=0;y<h;y++){const bottom=Math.min(h-1,y+radius);while(next<=bottom){while(tail>head&&tmp[q[tail-1]*w+x]<=tmp[next*w+x])tail--;q[tail++]=next++;}while(tail>head&&q[head]<y-radius)head++;a[y*w+x]=tmp[q[head]*w+x];}if(x%128===0)await new Promise(resolve=>setTimeout(resolve,0));}const stroke=ops.maskCanvas(a,w,h),s=stroke.getContext('2d');s.globalCompositeOperation='source-in';s.fillStyle=e.strokeColor;s.fillRect(0,0,w,h);r.drawImage(stroke,0,0);stroke.width=stroke.height=0;}r.drawImage(c,0,0);c.width=c.height=0;return result;}return c;
}
async function encode(canvas,doc){validate(doc);const bytes=new Uint8Array(await(await fetch(canvas.toDataURL('image/png'))).arrayBuffer()),data=encoder.encode(JSON.stringify(doc));if(data.length>limit)throw Error('可编辑图像数据超过 256MB，请分层处理');const list=chunks(bytes),iend=list.find(c=>c.name==='IEND'),payload=join([encoder.encode(type),data]),chunk=join([uint(data.length),payload,uint(crc(payload))]),blob=new Blob([bytes.subarray(0,iend.start),chunk,bytes.subarray(iend.start)],{type:'image/png'});return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});}
async function fromElement(el){const found=await read(el);if(found)return found;const c=EPCRasterOps.canvas(el.naturalWidth||el.width,el.naturalHeight||el.height);c.getContext('2d').drawImage(el,0,0);const result=defaults(c.toDataURL('image/png'));c.width=c.height=0;return result;}
window.EPCLayerDocument={read,defaults,render,encode,fromElement,image};
})();

/* The host replacement tool enters/exits crop mode but leaves save suspended. */
(()=>{'use strict';
let cached=null;
async function managerFor(ed,host){let m=host.manager?.();if(!m&&window.__EPC_RUNTIME?.manager)m=window.__EPC_RUNTIME.manager;if(!m&&cached?.canvasEditor===ed)m=cached;
 if(!m&&window.__EPC_RUNTIME)throw Error('当前版本尚未确认原版保存接口，请等待 PhotoHub 完成版本校验；未修改图片');
 if(m){if(m.canvasEditor!==ed||typeof m.changeEditorSaveState!=='function')throw Error('原版保存接口不匹配，未修改图片');cached=m;}return m;
}
async function replace({ed,host,o,src}){const m=await managerFor(ed,host),project=host.project?.();if(m?.getIsLoadingProject?.()||o._isCropping)throw Error('原版仍在加载或裁剪，请完成当前操作后重试');try{return await ed.executeCommand('replaceImageCommand',{objectId:o.id,src});}finally{if(m&&host.editor()===ed&&host.project?.()===project&&!m._isLoadFirstInProgress&&!m.localProjectLoadFailed&&!m.projectLoadFailed&&!ed.canvas.getObjects().some(item=>item._isCropping))m.changeEditorSaveState(true,false);}}
window.EPCLayerDocument.replace=replace;
})();

/* Keep the complete native source on long-image canvases. No geometry changes. */
(()=>{'use strict';
const pending=new WeakMap(),bound=new WeakSet(),previous=new WeakMap();
const imageProfiles=new Map([
 ['Image-DPZAKoo6.js','869b7fbdd7aec644ca98543048cfb2e7b44704b1c83f2ac5341c8bf68a6a8bee'],
 ['Image-B4s742Qa.js','3dda4d55e3cd27c6dafb49fc548f3a52eb9cad91120ba317789ca38cc3519d38'],
]);
let verified=false,checking=null,enabled=true,generation=0;
try{enabled=localStorage.getItem('photohub.fullResolution')!=='false';}catch{}
async function verify(){
 if(verified)return true;
 if(checking)return checking;
 checking=(async()=>{
  const matches=new Map();
  for(const {name}of performance.getEntriesByType('resource')){
   try{
    const p=new URL(name),file=p.pathname.split('/').pop();
    if(p.origin===location.origin&&imageProfiles.has(file))matches.set(file,name);
   }catch{}
  }
  if(matches.size!==1)return false;
  const [[file,url]]=matches;
  const r=await fetch(url,{cache:'force-cache'});if(!r.ok)return false;
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
  verified=hash===imageProfiles.get(file);
  return verified;
 })();try{return await checking;}catch(error){window.EPCFullResolution.lastError=error.message;return false;}finally{checking=null;}
}
function eligible(o){return o?.type==='image'&&Math.max(o.pixelWidth||o.width||0,o.pixelHeight||o.height||0)>30000;}
function clearLod(o){o._skipDownsample=true;o._dsToken=(o._dsToken||0)+1;delete o._dsBaseElement;delete o._dsTier;o.objectCaching=false;}
function restore(o){const old=previous.get(o);if(!old)return;previous.delete(o);o._dsToken=(o._dsToken||0)+1;if(o.__epcOriginalLodCheck){o._lodCheck=o.__epcOriginalLodCheck;delete o.__epcOriginalLodCheck;}if(o._cacheHash===old.hash&&o._hash===old.source&&!o.filters?.length&&!o._isCropping){const values=old.values,el=values._element,w=el?.naturalWidth||el?.width,h=el?.naturalHeight||el?.height;if(Math.max(w||0,h||0)>4096){const preview=document.createElement('canvas'),scale=4096/Math.max(w,h);preview.width=Math.max(1,Math.round(w*scale));preview.height=Math.max(1,Math.round(h*scale));const ctx=preview.getContext('2d');if(ctx){ctx.drawImage(el,0,0,preview.width,preview.height);Object.assign(values,{_element:preview,_originalElement:preview,_dsBaseElement:preview,_dsTier:4096,_skipDownsample:false});}}for(const[k,v]of Object.entries(values))o[k]=v;o.dirty=true;o.canvas?.requestRenderAll();}}
function remember(o){if(!previous.has(o))previous.set(o,{hash:o._cacheHash,source:o._hash,values:Object.fromEntries(['_element','_originalElement','_skipDownsample','_dsBaseElement','_dsTier','objectCaching'].map(k=>[k,o[k]]))});}
function setEnabled(value,host){enabled=!!value;generation++;try{localStorage.setItem('photohub.fullResolution',String(enabled));}catch{}if(host?.editor()?.canvas){const visit=o=>{if(!enabled)restore(o);for(const c of o?._objects||[])visit(c);};host.editor().canvas.getObjects().forEach(visit);if(enabled)install(host);}return enabled;}
function ensure(o,host){
 if(!verified||!enabled||!eligible(o)||o._isCropping||o.filters?.length)return Promise.resolve(false);
 if(pending.has(o))return pending.get(o);
 remember(o);const epoch=generation;
 clearLod(o);
 if(!o.__epcOriginalLodCheck&&typeof o._lodCheck==='function'){
  const original=o._lodCheck;o.__epcOriginalLodCheck=original;
  o._lodCheck=function(...args){if(enabled&&eligible(this)){ensure(this,host);return;}return original.apply(this,args);};
 }
 const width=o.pixelWidth||o.width,height=o.pixelHeight||o.height,el=o._element,cacheHash=o._cacheHash,hash=o._hash;
 if(el&&(el.naturalWidth||el.width)>=width&&(el.naturalHeight||el.height)>=height){o._originalElement=el;return Promise.resolve(true);}
 const job=(async()=>{
  const original=await host.original(o);
  if(!original||(original.naturalWidth||original.width)<width||(original.naturalHeight||original.height)<height)throw Error('完整原图读取失败，未用缩略图替代原图');
  if(!enabled||epoch!==generation||!o.canvas||o.canvas.disposed||o._cacheHash!==cacheHash||o._hash!==hash||o._isCropping||o.filters?.length)return false;
  clearLod(o);o._element=original;o._originalElement=original;o.dirty=true;
  for(let p=o.group;p;p=p.group)p.dirty=true;
  o.canvas.requestRenderAll();return true;
 })().catch(error=>{window.EPCFullResolution.lastError=error.message;return false;}).finally(()=>pending.delete(o));
 pending.set(o,job);return job;
}
async function install(host){
 if(!host?.editor()||!await verify())return false;
 const canvas=host.editor()?.canvas;if(!canvas||canvas.disposed)return false;
 const visit=o=>{if(eligible(o))ensure(o,host);for(const child of o?._objects||[])visit(child);};
 if(!bound.has(canvas)){
  bound.add(canvas);canvas.on('object:added',e=>visit(e.target));
  canvas.on('selection:created',e=>(e.selected||[]).forEach(visit));
  canvas.on('selection:updated',e=>(e.selected||[]).forEach(visit));
  canvas.on('mouse:wheel',()=>{const o=canvas.getActiveObject();if(o)visit(o);});
 }
 canvas.getObjects().forEach(visit);return true;
}
window.EPCFullResolution={install,ensure,setEnabled,get enabled(){return enabled;},get verified(){return verified;},lastError:null};
})();

/* Preview-only tiles. Never replace design objects, source caches or printer data. */
(()=>{'use strict';
let Engine=null;
const stats={built:0,tiles:0,error:null};
function plan(w,h,maxWidth=1024,maxHeight=2048){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)throw Error('高清预览尺寸无效');
 const width=Math.min(w,maxWidth,Math.floor(Math.sqrt(32*1024*1024*w/h))),scale=width/w,height=Math.round(h*scale),parts=[];
 for(let y=0;y<height;y+=maxHeight){const end=Math.min(height,y+maxHeight);parts.push({width,height:end-y,from:y/height,to:end/height});}
 return parts;
}
function load(src){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('高清预览高度图读取失败'));image.src=src;});}
function adjustments(p){return {contrast:p.contrastNew??0,gamma:p.gamma??7,grayPercent:p.grayPercent??0,invert:p.invert??false};}
async function withEngine(task){
 const canvas=document.createElement('canvas');let engine;
 try{engine=new Engine(canvas);return await task(engine);}
 finally{engine?.dispose();canvas.width=canvas.height=0;canvas.remove();}
}
async function buffer(engine,src,p,width,height){
 if(!await engine.init(src,width,height,undefined,undefined,true))throw Error('高清预览高度缓冲初始化失败');
 engine.setGlobalAdjustments(adjustments(p));const b=engine.readGrayBuffer();if(!b?.gray)throw Error('高清预览高度缓冲不可用');return b;
}
async function expand(data){
 const host=window.__EPC_HOST,ed=host?.editor(),objects=ed?.canvas?.getObjects()||[];
 stats.last={count:data.grayData?.length,ids:data.grayData?.map(x=>({id:x.id,active:x.activeObject?.id,size:x.sizeWidth})),mode:window.__EPC_COMPOSITION?.sync?.().mode,engine:!!Engine};
 // Overlapping craft composition needs its own full-resolution compositor. Do not
 // silently substitute per-object heights for the composed result.
 if(!Engine||data.grayData?.length!==1||window.__EPC_COMPOSITION?.sync?.().mode==='top')return null;
 const entry=data.grayData[0],o=objects.find(o=>o.id===entry.id||o.id===entry.activeObject?.id);
 if(entry.grayPercent>0)return null;
 if(!o||o.cropPath||o.angle||o.flipX||o.flipY||!o._cacheGrayHash)return null;
 const color=o._element||await host.original(o),w=color.naturalWidth||color.width,h=color.naturalHeight||color.height;
 if(h/w<8||Math.max(w,h)<=4096)return null;
 const signature=[host.project(),o._cacheHash,o._cacheGrayHash,o.width,o.height,o.scaleX,o.scaleY].join('|');
 let gray=null;const canvas=document.createElement('canvas'),layers=[],buffers={},records=[];
 try{
  gray=await load(await ed.getImageResource(o._cacheGrayHash));
  if(Math.abs(gray.naturalWidth/gray.naturalHeight-w/h)>w/h*.01)throw Error('高度图比例与原图不一致');
  const totalHeight=entry.sizeWidth*h/w;
  await withEngine(async engine=>{for(const [index,t] of plan(w,h).entries()){
   if(!window.__PH_PREVIEW_SESSION_ACTIVE||host.editor()!==ed)throw Error('已退出高清预览');
   canvas.width=t.width;canvas.height=t.height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('高清预览内存不足');
   ctx.drawImage(color,0,t.from*h,w,(t.to-t.from)*h,0,0,t.width,t.height);const colorUrl=canvas.toDataURL('image/png');
   ctx.clearRect(0,0,t.width,t.height);ctx.drawImage(gray,0,t.from*gray.naturalHeight,gray.naturalWidth,(t.to-t.from)*gray.naturalHeight,0,0,t.width,t.height);const grayUrl=canvas.toDataURL('image/png');
   const id=entry.id+'__phPreviewTile'+index;
   const tile={...entry,id,posY:entry.posY+((t.from+t.to)/2-.5)*totalHeight,grayImg:grayUrl,grayColorImg:colorUrl,normal:null};
   buffers[id]=await buffer(engine,grayUrl,tile,t.width,t.height);layers.push(tile);records.push({id,src:grayUrl,width:t.width,height:t.height,buffer:buffers[id]});
   await new Promise(resolve=>setTimeout(resolve,0));
  }});
  if(signature!==[host.project(),o._cacheHash,o._cacheGrayHash,o.width,o.height,o.scaleX,o.scaleY].join('|')||host.editor()!==ed||!ed.canvas.getObjects().includes(o))throw Error('设计已变化，取消高清预览');
  stats.built++;stats.tiles=layers.length;stats.error=null;
  return {data:{...data,grayData:layers,bufferData:buffers,__phPreviewTiles:true},originalId:entry.id,records};
 }finally{if(gray)gray.src='';canvas.width=canvas.height=0;canvas.remove();}
}
function install(prototype,engine){
 if(engine)Engine=engine;if(!prototype?.create||prototype.__phPreviewTiles===2)return;
 const create=prototype.create,update=prototype.updateFromBuffer;
 prototype.create=function(data,done,options){
  stats.called={session:this.sessionId,active:window.__PH_PREVIEW_SESSION_ACTIVE};
  if(this.sessionId!=='texture-preview'||!window.__PH_PREVIEW_SESSION_ACTIVE||data?.__phPreviewTiles)return create.call(this,data,done,options);
  const request=this.__phTileRequest=(this.__phTileRequest||0)+1;
  this.__phTileState=null;
  expand(data).then(result=>{if(request!==this.__phTileRequest||!window.__PH_PREVIEW_SESSION_ACTIVE)return;this.__phTileState=result;create.call(this,result?.data||data,done,options);}).catch(error=>{stats.error=error.message;if(request===this.__phTileRequest&&window.__PH_PREVIEW_SESSION_ACTIVE)create.call(this,data,done,options);});
 };
 prototype.updateFromBuffer=function(b,p,n){
  const state=this.__phTileState;if(!state||p.id!==state.originalId)return update.call(this,b,p,n);
  const revision=this.__phTileRevision=(this.__phTileRevision||0)+1;
  withEngine(async engine=>{for(const t of state.records){const next=await buffer(engine,t.src,p,t.width,t.height);if(revision!==this.__phTileRevision||state!==this.__phTileState)return;t.buffer=next;update.call(this,next,{...p,id:t.id});}}).catch(error=>{stats.error=error.message;});
 };
 if(!prototype.__phPreviewTiles)Object.defineProperty(prototype,'__phPreviewTiles',{value:2,configurable:true});
}
window.EPCReliefTiles={install,plan,stats};
})();

/* Preview-only color tiles. Design objects and printer exports stay unchanged. */
(()=>{'use strict';
const bindings=new WeakMap(),states=new WeakMap();
const stats={built:0,last:null,error:null};
let status=()=>{};
function plan(width,height,limit=2048,padding=2){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>34*1024*1024)throw Error('平面预览像素预算无效');
 const step=limit-padding*2,parts=[];
 if(step<1)throw Error('平面预览分块尺寸无效');
 for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
  const w=Math.min(step,width-x),h=Math.min(step,height-y),sx=Math.max(0,x-padding),sy=Math.max(0,y-padding),ex=Math.min(width,x+w+padding),ey=Math.min(height,y+h+padding);
  parts.push({x,y,width:w,height:h,sx,sy,sw:ex-sx,sh:ey-sy,fullWidth:width,fullHeight:height});
 }
 return parts;
}
function placement(tile,baseHeight,angle=0,scaleY=1){
 const x=10*((tile.x+tile.width/2)/tile.fullWidth-.5),y=baseHeight*(.5-(tile.y+tile.height/2)/tile.fullHeight)*scaleY;
 return {x:Math.cos(angle)*x-Math.sin(angle)*y,y:Math.sin(angle)*x+Math.cos(angle)*y,width:10*tile.width/tile.fullWidth,height:baseHeight*tile.height/tile.fullHeight};
}
function signature(host){return host.project()+'|'+JSON.stringify(host.editor().getJson());}
function eligible(host){
 const objects=host?.editor()?.canvas?.getObjects?.()||[];let long=false,craft=false;
 const visit=o=>{if(String(o.id||'').startsWith('workspace')||o.visible===false||o._skipPrint)return;
  if(o.textureType||o.isRaised||Number(o.thickness)>0)craft=true;
  if(o.type==='image'&&Math.max(o.pixelWidth||o.width||0,o.pixelHeight||o.height||0)>30000)long=true;
  for(const c of o._objects||[])visit(c);
 };objects.forEach(visit);return long&&!craft&&window.EPCFullResolution?.enabled!==false;
}
function bind(host){
 const ed=host?.editor();if(!ed||bindings.has(ed))return bindings.get(ed);
 const state={host,native:ed.preview1,args:null,project:null};
 ed.preview1=function(...args){
  if(window.__PH_PREVIEW_SESSION_ACTIVE&&args[4]!==true&&!state.building){state.args=args;state.project=host.project();}
  return state.native.apply(this,args);
 };bindings.set(ed,state);return state;
}
function load(src){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('平面预览图片读取失败'));image.src=src;});}
async function readySources(host){
 const ed=host.editor(),project=host.project(),full=window.EPCFullResolution;
 if(!full?.enabled||!await full.install(host))throw Error('原图高清接口尚未就绪');
 const images=[];const visit=o=>{if(o.visible===false||o._skipPrint)return;if(o.type==='image'&&Math.max(o.pixelWidth||o.width||0,o.pixelHeight||o.height||0)>30000)images.push(o);for(const c of o._objects||[])visit(c);};ed.canvas.getObjects().forEach(visit);
 for(const o of images){
  if(!await full.ensure(o,host))throw Error('完整原图尚未就绪，未使用缩略图生成高清预览');
  const image=o._element;
  if(typeof image?.decode==='function')try{await image.decode();}catch(error){
   // Chromium may reject decode() for an already drawable very large image.
   // Confirm the loaded full source actually draws, rather than accepting a
   // broken image or silently falling back to a thumbnail.
   if(!image.complete||!image.naturalWidth||!image.naturalHeight)throw error;
   const probe=document.createElement('canvas');probe.width=probe.height=1;
   try{const ctx=probe.getContext('2d');if(!ctx)throw error;ctx.drawImage(image,image.naturalWidth-1,image.naturalHeight-1,1,1,0,0,1,1);}finally{probe.width=probe.height=0;}
  }
 }
 if(host.editor()!==ed||host.project()!==project)throw Error('项目已切换');return true;
}
function release(tiles){for(const t of tiles||[]){t.image.width=0;t.image.height=0;}}
function textureFor(base,tile){
 if(!base.source?.constructor)throw Error('原版预览纹理来源接口不匹配');
 const texture=base.clone();
 // Three Texture.clone shares Source. Each tile needs its own Source so the
 // loader finishing the thumbnail cannot replace all high-resolution tiles.
 texture.source=new base.source.constructor(tile.image);
 texture.repeat.set(tile.width/tile.sw,tile.height/tile.sh);
 texture.offset.set((tile.x-tile.sx)/tile.sw,1-(tile.y-tile.sy+tile.height)/tile.sh);
 texture.needsUpdate=true;return texture;
}
async function expand(data,valid){
 const host=window.__EPC_HOST;if(data?.grayData?.length!==0||!data.hasBaseMap||!data.colorBase64||!eligible(host))return null;
 const ed=host.editor(),bound=bind(host);if(!bound?.args||bound.project!==host.project())return null;
 const key=signature(host),project=structuredClone(bound.args[0]),model=JSON.parse(project.canvases[project.canvasesIndex].print_param),w=model.format_size_w,h=model.format_size_h;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
 // Keep the original flat-ink compositor's 16384-side / 16 MP budget.
 // It must still apply native per-layer ink densities at the higher DPI.
 const bounds=ed.canvas.getObjects().filter(o=>!String(o.id||'').startsWith('workspace')&&o.visible!==false&&!o._skipPrint).map(o=>o.getBoundingRect?.(true,true)).filter(Boolean);
 const worldDpi=host.dpi(),mm=25.4/worldDpi;
 const bw=bounds.length?(Math.max(...bounds.map(b=>b.left+b.width))-Math.min(...bounds.map(b=>b.left)))*mm:w;
 const bh=bounds.length?(Math.max(...bounds.map(b=>b.top+b.height))-Math.min(...bounds.map(b=>b.top)))*mm:h;
 const dpi=Math.min(1024*25.4/Math.min(w,h),16000*25.4/Math.max(w,h,bw,bh),Math.sqrt(15*1024*1024/Math.max(w*h,bw*bh))*25.4);
 if(dpi<=Number(bound.args[2])*1.1)return null;
 let full,low;const tiles=[];bound.building=true;
 try{
  const args=bound.args.slice();args[0]=project;args[2]=dpi;
  const result=await bound.native.apply(ed,args);
  if(!valid()||host.editor()!==ed||signature(host)!==key)throw Error('已退出预览或设计已变化');
  if(!result?.dataUrl)throw Error('原版未生成高清平面预览');
  [full,low]=await Promise.all([load(result.dataUrl),load(data.colorBase64)]);
  const width=full.naturalWidth,height=full.naturalHeight;
  if(Math.abs(width/height/(low.naturalWidth/low.naturalHeight)-1)>.01)throw Error('高清预览与原版预览比例不一致');
  for(const p of plan(width,height)){
   if(!valid()||host.editor()!==ed||signature(host)!==key)throw Error('已退出预览或设计已变化');
   const image=document.createElement('canvas');image.width=p.sw;image.height=p.sh;
   const ctx=image.getContext('2d');if(!ctx)throw Error('平面预览分块内存不足');
   ctx.drawImage(full,p.sx,p.sy,p.sw,p.sh,0,0,p.sw,p.sh);tiles.push({...p,image});
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  stats.built++;stats.last={from:[low.naturalWidth,low.naturalHeight],to:[width,height],tiles:tiles.length,pixels:width*height,dpi};stats.error=null;
  return {...data,__phFlatColorTiles:tiles};
 }catch(e){release(tiles);throw e;}finally{bound.building=false;if(full)full.src='';if(low)low.src='';}
}
function attach(scene,data,width,height){
 const tiles=data.__phFlatColorTiles;if(!tiles?.length)return;
 const original=scene._gameObjectMap.get('colorPlane'),base=original?.getComponent('MeshComponent')?.mesh,engine=scene._runtime?.engine;
 if(!base?.material?.map||!engine)throw Error('原版平面预览材质不可用');
 let w=width,h=height;if(data.canvasAngle===90||data.canvasAngle===270)[w,h]=[h,w];
 const totalHeight=Math.max(10*h/w,1),angle=data.angle?-data.angle*Math.PI/180:0,scale=data.scale||1,created=[],textures=[];
 try{for(const [index,t] of tiles.entries()){
  const p=placement(t,totalHeight,angle,scale),id='__phFlatColorTile'+index;
  const go=engine.createGameObject({name:'PhotoHub_FlatPreview_'+index});
  go.addComponent('MeshComponent',{geometryInline:{type:'plane',params:{width:p.width,height:p.height}},materialInline:{type:'physical',params:{transparent:true,roughness:1,metalness:0}}});
  go.group.position.set(p.x,p.y,.12000000000000001);go.group.rotation.set(0,0,angle);go.group.scale.set(1,scale,1);
  scene.scene.add(go);scene._gameObjectMap.set(id,go);created.push([id,go]);
  const mesh=go.getComponent('MeshComponent')?.mesh;if(!mesh)throw Error('平面预览分块网格创建失败');
  mesh.material.copy(base.material);const texture=textureFor(base.material.map,t);
  mesh.material.map=texture;mesh.material.needsUpdate=true;textures.push(texture);
 }
 original.group.visible=false;scene.textureCache.push(...textures);states.set(scene,{tiles,textures});
 }catch(e){for(const [id,go]of created){scene.scene.delete(go);scene._gameObjectMap.delete(id);}for(const texture of textures)texture.dispose();release(tiles);throw e;}
}
function clear(scene){const state=states.get(scene);if(!state)return;states.delete(scene);for(const texture of state.textures){texture.dispose();const i=scene.textureCache.indexOf(texture);if(i>=0)scene.textureCache.splice(i,1);}release(state.tiles);}
function install(prototype,force=false){
 bind(window.__EPC_HOST);if(!prototype||prototype.__phFlatColorPreviewRevision===1&&!force)return;
 const create=prototype.create,base=prototype._createBasePlane,remove=prototype.removeObject;
 if(typeof create!=='function'||typeof base!=='function'||typeof remove!=='function')throw Error('平面预览场景接口不匹配');
 prototype._createBasePlane=function(data,w,h){base.call(this,data,w,h);try{attach(this,data,w,h);}catch(e){stats.error=e.message;status('高清平面预览未完成：'+e.message);}};
 prototype.create=function(data,done,options){
  const request=this.__phFlatColorRequest=(this.__phFlatColorRequest||0)+1;
  if(this.sessionId!=='texture-preview'||!window.__PH_PREVIEW_SESSION_ACTIVE||data?.grayData?.length!==0){clear(this);return create.call(this,data,done,options);}
  const valid=()=>this.__phFlatColorRequest===request&&window.__PH_PREVIEW_SESSION_ACTIVE;
  expand(data,valid).then(next=>{if(!valid()){release(next?.__phFlatColorTiles);return;}clear(this);create.call(this,next||data,done,options);}).catch(e=>{stats.error=e.message;if(valid()){status('高清平面预览未生成，已保留原版预览：'+e.message);clear(this);create.call(this,data,done,options);}});
 };
 prototype.removeObject=function(...args){this.__phFlatColorRequest=(this.__phFlatColorRequest||0)+1;clear(this);return remove.apply(this,args);};
 Object.defineProperty(prototype,'__phFlatColorPreviewRevision',{value:1});
}
function start({api,host,status:say}){
 window.__PH_FLAT_PREVIEW_BOOT?.dispose();status=say||(()=>{});bind(host);let preparing=false;const bypass=new WeakSet();
 const guard=async event=>{const button=event.target.closest?.('button[class*="_ButtonPreview_"]');if(!button||button.disabled)return;if(bypass.has(button)){bypass.delete(button);return;}
  if(!eligible(host)||window.__EPC_APP?.printAlgorithm?.busy)return;
  event.preventDefault();event.stopImmediatePropagation();if(preparing)return;preparing=true;const project=host.project();
  try{status('正在准备高清平面预览…');await readySources(host);const ready=await api('/relief/preview/prepare',{pageUrl:location.href});if(!ready?.ready)throw Error('预览接口尚未就绪');
   if(host.project()!==project)throw Error('项目已切换');
   const checkpoint=await api('/relief/preview/checkpoint',{reason:'flat-color-preview',project,projectData:host.manager().getProjectData(),canvas:host.editor().getJson(),viewport:host.editor().canvas.viewportTransform});
   if(!checkpoint?.saved||host.project()!==project)throw Error('预览恢复点未确认');
   bypass.add(button);button.click();
  }catch(e){window.EPCPreviewSession?.reset();status('未打开预览：'+e.message);}finally{preparing=false;}
 };
 document.addEventListener('click',guard,true);const result={dispose(){document.removeEventListener('click',guard,true);}};window.__PH_FLAT_PREVIEW_BOOT=result;return result;
}
window.EPCFlatPreview={plan,placement,textureFor,eligible,bind,install,start,stats,readySources};
})();

/* GPU-only preview sizing. Original raster and printer height fields are untouched. */
(()=>{'use strict';
let installed=false,checking=null;
const stats={resized:0,last:null,legacyResized:0,legacyLast:null};
// The 1.26 engine moved DataTexture to L. Its I export is a different class.
const engines=[
 {name:'3d-engine-core-CWixaQtn.js',hash:'398f5c409fde21947bc048add6850d69f5c63a7f03562a742e6b9de46a000b18',texture:'I'},
 {name:'3d-engine-core-DrGvb1w7.js',hash:'ea84c3195f14e5617a07e5bcab3f84034fcdc588853ea1cff98d30e92a803971',texture:'L'}
];
// Preparing the native preview is asynchronous. Editing layout remains present
// during preparation; incidental class changes must not cancel that request.
let enteredPreview=false;
function resetSession(){enteredPreview=false;window.__PH_PREVIEW_SESSION_ACTIVE=false;}
document.addEventListener?.('click',e=>{
 if(e.target.closest?.('[class*="_callBackBtn_"]'))resetSession();
 else if(e.target.closest?.('button[class*="_ButtonPreview_"]')){enteredPreview=false;window.__PH_PREVIEW_SESSION_ACTIVE=true;}
},true);
function observeSession(){if(!window.__PH_PREVIEW_SESSION_ACTIVE)return;if(!document.body.classList.contains('epc-native-layout'))enteredPreview=true;else if(enteredPreview)resetSession();}
if(typeof MutationObserver==='function')new MutationObserver(observeSession).observe(document.body,{attributes:true,attributeFilter:['class']});
window.EPCPreviewSession={reset:resetSession,observe:observeSession};
function installScene(prototype,engine){
 if(!prototype||typeof prototype.getTextureGeometry!=='function')throw Error('原版浮雕预览场景接口不匹配');
 window.EPCReliefTiles?.install(prototype,engine);
 window.EPCFlatPreview?.install(prototype);
 if(prototype.__photoHubBoundedScene)return true;
 const original=prototype.getTextureGeometry;
 prototype.getTextureGeometry=function(image,options){
  const w=image?.naturalWidth||image?.width,h=image?.naturalHeight||image?.height,ratio=(options.sizeWidth||this.widthMM)/this.widthMM;
  const multiplier=ratio*(ratio<.8?1:this.quality)*Math.max(1,10/(w*ratio));
  if(!Number.isFinite(multiplier)||multiplier<=0)throw Error('浮雕预览尺寸无效；设计保持不变');
  const maxSide=2048,maxPixels=2048*2048;
  if(Math.max(w,h)*multiplier<=maxSide&&w*h*multiplier*multiplier<=maxPixels)return original.call(this,image,options);
  const boundedMultiplier=ratio*Math.max(1,10/(w*ratio));
  const scale=Math.min(1,maxSide/(Math.max(w,h)*boundedMultiplier),Math.sqrt(maxPixels/(w*h*boundedMultiplier*boundedMultiplier)));
  const proxy=document.createElement('canvas');
  try{
   proxy.width=Math.max(1,Math.floor(w*scale));proxy.height=Math.max(1,Math.floor(h*scale));
   const next=ratio*Math.max(1,10/(proxy.width*ratio));
   if(Math.max(proxy.width,proxy.height)*next>maxSide+1||proxy.width*proxy.height*next*next>maxPixels+1)throw Error('图片比例超出三维预览能力；原图与高度图未修改');
   const context=proxy.getContext('2d');if(!context)throw Error('无法分配浮雕预览画布；设计保持不变');
   context.drawImage(image,0,0,proxy.width,proxy.height);
   stats.legacyResized++;stats.legacyLast={from:[w,h],to:[proxy.width,proxy.height],maxSide};
   const quality=this.quality;
   try{this.quality=1;return original.call(this,proxy,options);}finally{this.quality=quality;}
  }finally{proxy.width=0;proxy.height=0;proxy.remove();}
 };
 Object.defineProperty(prototype,'__photoHubBoundedScene',{value:true});return true;
}
function fit(image,limit){
 if(!image||!ArrayBuffer.isView(image.data)||image.depth>1)return image;
 const {width:w,height:h,data}=image,channels=data.length/(w*h);
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||!Number.isInteger(limit)||limit<1||!Number.isInteger(channels)||channels<1||channels>4||Math.max(w,h)<=limit)return image;
 const ratio=limit/Math.max(w,h),width=Math.max(1,Math.floor(w*ratio)),height=Math.max(1,Math.floor(h*ratio)),output=new data.constructor(width*height*channels);
 for(let y=0;y<height;y++){const sy=Math.min(h-1,Math.floor((y+.5)*h/height));for(let x=0;x<width;x++){const sx=Math.min(w-1,Math.floor((x+.5)*w/width)),from=(sy*w+sx)*channels,to=(y*width+x)*channels;for(let c=0;c<channels;c++)output[to+c]=data[from+c];}}
 stats.resized++;stats.last={from:[w,h],to:[width,height],channels,limit};return {...image,data:output,width,height};
}
function limit(){
 let max=4096;
 for(const canvas of document.querySelectorAll('canvas:not(.upper-canvas):not(.lower-canvas)')){const gl=canvas.getContext('webgl2');if(gl&&!gl.isContextLost()){max=Math.min(8192,gl.getParameter(gl.MAX_TEXTURE_SIZE));break;}}
 return max;
}
async function install(){
 if(installed)return true;if(checking)return checking;
 checking=(async()=>{
  const matches=new Map();
  for(const entry of performance.getEntriesByType('resource')){
   let url;try{url=new URL(entry.name);}catch{continue;}
   if(url.origin!==location.origin)continue;
   const profile=engines.find(item=>url.pathname.endsWith('/'+item.name));
   if(profile)matches.set(url.href,profile);
  }
  if(!matches.size)throw Error('原版三维预览模块尚未加载或版本未验证');
  if(matches.size!==1)throw Error('三维预览模块版本冲突，请重新打开编辑器');
  const [[url,profile]]=matches;
  const response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('三维预览模块读取失败');
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==profile.hash)throw Error('三维预览模块版本未验证');
  const module=await import(url);if(typeof module.c!=='function')throw Error('三维预览初始化接口不匹配');
  module.c();const prototype=module[profile.texture]?.prototype;if(!prototype)throw Error('三维高度纹理接口不匹配');
  if(prototype.__photoHubBoundedPreview){installed=true;return true;}
  let parent=Object.getPrototypeOf(prototype),descriptor;while(parent&&!descriptor){descriptor=Object.getOwnPropertyDescriptor(parent,'image');parent=Object.getPrototypeOf(parent);}
  if(!descriptor?.get||!descriptor?.set)throw Error('三维纹理属性接口不匹配');
  Object.defineProperty(prototype,'image',{configurable:true,get(){return descriptor.get.call(this);},set(image){descriptor.set.call(this,fit(image,limit()));}});
  Object.defineProperty(prototype,'__photoHubBoundedPreview',{value:true});installed=true;return true;
 })();try{return await checking;}finally{checking=null;}
}
window.EPCReliefPreview={install,installScene,fit,stats,get installed(){return installed;}};
})();

/* Manual offline relief. The preference never starts a background calculation. */
(()=>{'use strict';
function create({api,host,finish,status,craftNotifier}){
 const source=o=>({hash:o._hash,cacheHash:o._cacheHash,width:o.pixelWidth||o.width,height:o.pixelHeight||o.height});
 let enabled=false,active=null,view=null,modeButton=null,panel=null,observer=null,timer=null,frame=0,disposed=false,opened=false,bus=null,previewing=false;
 let aiInfo=null,aiChecking=false;
 try{enabled=localStorage.getItem('photohub.localReliefEnabled')==='true';}catch{}
 const notify=message=>{if(!view?.isConnected||!active)status(message);if(view?.isConnected){view.querySelector('[data-progress]').textContent=message;const match=message.match(/(\d+)%/);if(match)view.querySelector('[data-progress-bar]').value=Number(match[1]);}};
 async function nativeBus(){
  if(craftNotifier)return {emit:craftNotifier};
  if(bus)return bus;
  const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>{try{return new URL(u).origin===location.origin&&new URL(u).pathname.endsWith('/eventbus-BgGQtRdq.js');}catch{return false;}});
  if(!url)throw Error('原版工艺通知模块尚未就绪');
  const response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('原版工艺通知模块读取失败');
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!=='6d1f911541007daa85f7449ae43d32c2f351f3f7d8718c6f8668e02a2ee6959d')throw Error('原版工艺通知模块版本未验证');
  const module=await import(url);module.r();if(typeof module.t?.emit!=='function')throw Error('原版工艺通知接口不匹配');return bus=module.t;
 }
 async function syncCraft(o){const events=await nativeBus();events.emit('CraftPanelRefresh',{objectIds:[o.id],craftMode:isLocal(o)?'customize':undefined});events.emit('EventTexturePreviewUpdate',{objectId:o.id,grayscaleUpdated:true});}
 function selected(){return host.editor()?.canvas.getActiveObject();}
 function isLocal(o){const meta=o?.customInkModeConfig?.photoHubLocalRelief;return !!meta&&o._isCustomizeTexture===true&&(meta.grayHash===o._cacheOriginalGrayHash||meta.grayHash===o._cacheGrayHash)&&(!meta.source||Object.entries(source(o)).every(([k,v])=>meta.source[k]===v));}
 async function preview(){
  if(active||previewing)throw Error('请等待当前浮雕计算或预览准备完成');
  previewing=true;
  try{
   await finish();const ed=host.editor(),project=host.project(),o=selected();
   if(!o?._cacheGrayHash||!o.textureType)throw Error('请先生成浮雕，再预览');
   notify('正在保存预览恢复点并检查长图预览…');
   await window.EPCReliefPreview.install();
   const prepared=await api('/relief/preview/prepare',{pageUrl:location.href});
   if(prepared?.ready!==true)throw Error('长图预览保护未就绪；已保留当前设计');
   if(host.editor()!==ed||host.project()!==project||!ed.canvas.getObjects().includes(o))throw Error('项目已切换，未打开预览');
   const checkpoint=await api('/relief/preview/checkpoint',{project,projectData:host.manager?.()?.getProjectData?.(),canvas:ed.canvas.toObject(),viewport:ed.canvas.viewportTransform});
   if(checkpoint?.saved!==true)throw Error('预览恢复点保存失败；未打开预览');
   if(host.editor()!==ed||host.project()!==project||!ed.canvas.getObjects().includes(o))throw Error('项目已切换，未打开预览');
   const button=document.querySelector('button[class*="_ButtonPreview_"]');
   if(!button||button.disabled||button.getBoundingClientRect().width===0)throw Error('当前页面的原版预览尚不可用');
   button.click();
  }finally{previewing=false;}
 }
 const remember=()=>{try{localStorage.setItem('photohub.localReliefEnabled',String(enabled));}catch{}};
 async function cancel(){const job=active;if(!job)return;job.cancelled=true;if(job.id)await api('/relief/jobs/'+job.id+'/cancel',{});notify('已取消本机计算；已应用的浮雕保持不变。');}
 async function setEnabled(value){enabled=!!value;remember();if(!enabled)await cancel();refresh();}
 function refresh(){
  if(!view?.isConnected)return;
  view.querySelector('[name=enabled]').checked=enabled;
  for(const input of view.querySelectorAll('[data-setting]'))input.disabled=!enabled||!!active;
  const mode=view.querySelector('[name=mode]').value,ai=mode==='ai-depth'||mode==='ai-strokes',stroke=mode==='ai-strokes',info=aiInfo?.[stroke?'aiStrokes':'aiDepth'];
  view.querySelector('[name=background]').closest('label').hidden=mode!=='ink'&&!stroke;
  view.querySelector('[name=detail]').closest('label').hidden=ai;
  view.querySelector('[data-ai-rotation]').hidden=!ai;
  view.querySelector('[data-strength-name]').textContent=stroke?'纹路强度':'起伏强度';
  for(const [mode,key]of [['ai-depth','aiDepth'],['ai-strokes','aiStrokes']])view.querySelector('option[value="'+mode+'"]').disabled=aiInfo?.[key]?.ready!==true;
  view.querySelector('[data-ai-info]').hidden=!ai;
  view.querySelector('[data-ai-info]').textContent=ai?(info?.message||'正在检查内置 AI 模型…'):'传统本机计算，无需 AI 模型';
  view.querySelector('[data-ai-hint]').textContent=ai?(stroke?'识别线条与细纹，不混入主体深度':'识别主体层次，不叠加笔触纹理'):({surface:'以平缓连续面生成高度，保留整体明暗层次',ink:'增强墨线与局部笔画，纸面抑制可减少背景起伏',tone:'按图片灰度映射高度，可用反向高度调整高低',detail:'增强局部细节与纹理起伏'}[mode]||'');
  view.querySelector('[data-cancel]').hidden=!active;view.querySelector('[data-progress-bar]').hidden=!active;
  const o=selected();view.querySelector('[data-generate]').disabled=!enabled||!!active||o?.type!=='image'||(ai&&info?.ready!==true);
  view.querySelector('[data-cancel]').disabled=!active;view.querySelector('[data-preview]').disabled=!!active||!o?.textureType||!o?._cacheGrayHash;
 }
 async function checkAI(){if(aiChecking)return;aiChecking=true;try{aiInfo=await api('/relief/capabilities',{});}catch{const unavailable={ready:false,message:'AI 模块尚未就绪'};aiInfo={aiDepth:unavailable,aiStrokes:unavailable};}finally{aiChecking=false;refresh();}}
 function valid(job){return enabled&&!job.cancelled&&host.editor()===job.editor&&host.project()===job.project&&job.editor.canvas.getObjects().includes(job.object)&&job.object._cacheHash===job.sourceHash&&job.object._hash===job.hash;}
 async function generate(options={},target){
  if(!enabled)throw Error('请先开启“本机浮雕计算”');if(active)throw Error('已有本机浮雕计算任务');
  await finish();const ed=host.editor(),o=target||ed?.canvas.getActiveObject();
  if(!o||o.type!=='image'||o.group)throw Error('请先选中一张独立图片');
  if(!ed.canvas.getObjects().includes(o))throw Error('图片已不在当前画布中');
  if(o._isCropping||o.cropX||o.cropY||o.cropPath||o.clipPath)throw Error('请先完成裁剪并导出为完整图片，再进行本机浮雕计算');
  if(typeof o.getOriginalSrc!=='function'||typeof ed.executeCommand!=='function'||(typeof o.setGrayscale!=='function'&&typeof ed.createTextureByKeepCrop!=='function'))throw Error('当前编辑器没有通过本机高度图接口检查');
  await nativeBus();if(window.EPCReliefPreview)await window.EPCReliefPreview.install();
  const job={editor:ed,project:host.project(),object:o,sourceHash:o._cacheHash,hash:o._hash,cancelled:false,id:null};active=job;refresh();
  try{
   notify('正在读取完整原图，本机计算不消耗积分…');
   const dataUrl=await o.getOriginalSrc();if(!valid(job))throw Error('操作已取消或原图已改变，未修改设计');
   if(typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/'))throw Error('无法取得原始图片数据，未使用缩略图代替');
   const initial=await api('/relief/jobs',{...options,dataUrl});job.id=initial.id;
   if(!valid(job)){await api('/relief/jobs/'+job.id+'/cancel',{});throw Error('已取消本机浮雕计算，原设计未改变');}
   for(;;){
    if(!valid(job)){await api('/relief/jobs/'+job.id+'/cancel',{});throw Error('操作已取消或项目已改变，原设计未改变');}
    const state=await api('/relief/jobs/'+job.id);notify('本机浮雕计算 '+state.progress+'%');
    if(state.status==='failed')throw Error(state.error||'本机计算失败');if(state.status==='cancelled')throw Error('本机浮雕计算已取消');if(state.status==='complete')break;
    await new Promise(resolve=>setTimeout(resolve,600));
   }
   const result=await api('/relief/jobs/'+job.id+'/result');
   if(!valid(job))throw Error('结果已保存，项目或原图已改变，未应用');
   if(result.width!==(o.pixelWidth||o.width)||result.height!==(o.pixelHeight||o.height))throw Error('高度图与原图像素不一致，未应用');
   if(typeof o.setGrayscale!=='function'){
    // Ordinary native images acquire the texture subclass through CraftCommand.
    // Keeping this inside its callback also makes native undo/redo convert classes.
    let applied=null;
    const command=await ed.executeCommand('craftCommand',{objectId:o.id,textureType:'customize',base64:result.grayDataUrl,colorBase64:dataUrl,isSingle:true,executeCb:async(current,data)=>{
     if(host.editor()!==ed||host.project()!==job.project||!ed.canvas.getObjects().includes(current))throw Error('项目或图层已改变，未应用浮雕');
     if(!data.isRedo&&!valid(job))throw Error('操作已取消，未应用本机高度图');
     const texture=await ed.createTextureByKeepCrop(current,data.colorBase64||dataUrl,true);
     if(!texture||typeof texture.setGrayscale!=='function')throw Error('原版纹理图片转换失败，原图未修改');
     if(texture.width!==result.width||texture.height!==result.height)throw Error('纹理图片方向与高度图不一致，原图未修改');
     await texture.setGrayscale(data.base64||result.grayDataUrl);
     const keep=['id','left','top','width','height','pixelWidth','pixelHeight','scaleX','scaleY','angle','originX','originY','flipX','flipY','skewX','skewY','opacity','visible','selectable','evented','globalCompositeOperation','inkMode','_cacheHash','_hash','_layerNameCus','_skipPrint','_bindContourId'];
     const values=Object.fromEntries(keep.filter(k=>current[k]!==undefined).map(k=>[k,current[k]]));
     texture.set({...values,textureType:'pattern',_isCustomizeTexture:true,isCanvasTexture:true,_cacheOriginalGrayHash:texture._cacheGrayHash,_cacheGrayHash_crop:'',grayscale_crop:'',maxGrayValue:result.maxGrayValue,thickness:Number(current.thickness)>0?current.thickness:.3,isRaised:false,subPrintModel:'',customInkModeConfig:{...(current.customInkModeConfig||{}),photoHubLocalRelief:{version:2,source:source(current),grayHash:texture._cacheGrayHash,outputSha256:result.outputSha256,aiDepth:result.aiDepth||null,aiStrokes:result.aiStrokes||null,options:{...options,mode:options.mode||'surface'}}}});
     if(host.editor()!==ed||host.project()!==job.project||!ed.canvas.getObjects().includes(current)||(!data.isRedo&&!valid(job)))throw Error('项目或原图已改变，未应用浮雕');
     const index=ed.canvas.getObjects().indexOf(current);
     ed.canvas.discardActiveObject();ed.canvas.remove(current);
     try{ed.canvas.insertAt(texture,index,false);texture.setCoords();ed.canvas.setActiveObject(texture);}catch(error){if(ed.canvas.getObjects().includes(texture))ed.canvas.remove(texture);ed.canvas.insertAt(current,index,false);ed.canvas.setActiveObject(current);throw error;}
     texture.dirty=true;ed.canvas.requestRenderAll();applied=texture;return texture;
    }});
    if(!command||!applied||!ed.canvas.getObjects().includes(applied))throw Error('原版未确认浮雕工艺应用');
    try{await syncCraft(applied);}catch(error){status('浮雕已应用，但原版预览刷新失败：'+error.message);}
    notify('浮雕已生成，点击“预览浮雕”查看；可用原版撤销。');
    return {id:result.id,width:result.width,height:result.height,outputSha256:result.outputSha256,maxGrayValue:result.maxGrayValue};
   }
   const properties=['_cacheGrayHash','grayscale','_cacheOriginalGrayHash','_cacheGrayHash_crop','grayscale_crop','textureType','_isCustomizeTexture','isCanvasTexture','maxGrayValue','thickness','isRaised','subPrintModel','customInkModeConfig'];
   const oldValues=properties.map(k=>o[k]);
   try{
    await o.setGrayscale(result.grayDataUrl);
    const config={...(o.customInkModeConfig||{}),photoHubLocalRelief:{version:2,source:source(o),grayHash:o._cacheGrayHash,outputSha256:result.outputSha256,aiDepth:result.aiDepth||null,aiStrokes:result.aiStrokes||null,options:{...options,mode:options.mode||'surface'}}};
    const newValues=[o._cacheGrayHash,o.grayscale||'',o._cacheGrayHash,'','','pattern',true,true,result.maxGrayValue,Number(o.thickness)>0?o.thickness:.3,false,'',config];
    properties.forEach((k,i)=>{o[k]=oldValues[i];});
    if(!valid(job))throw Error('操作已取消，未应用本机高度图');
    await ed.executeCommand('propertyCommand',{ids:[o.id],properties,oldValues:{[o.id]:oldValues},newValues:{[o.id]:newValues}});
    o.dirty=true;ed.canvas.requestRenderAll();
    try{await syncCraft(o);}catch(error){status('浮雕已应用，但原版预览刷新失败：'+error.message);}
    notify('浮雕已生成，点击“预览浮雕”查看；可用原版撤销。');
    return {id:result.id,width:result.width,height:result.height,outputSha256:result.outputSha256,maxGrayValue:result.maxGrayValue};
   }catch(error){properties.forEach((k,i)=>{o[k]=oldValues[i];});throw error;}
  }finally{active=null;refresh();}
 }
 function mount(content){
  view=content;content.innerHTML='<div class="epc-field"><div class="epc-panel-head"><span>浮雕生成</span><label title="仅在点击生成时计算，关闭不会移除已生成的浮雕"><small>启用</small><input name="enabled" type="checkbox" role="switch"></label></div><label>生成方式<select name="mode" data-setting><optgroup label="本机生成"><option value="surface">连续面浮雕</option><option value="ink">墨线增强</option><option value="tone">灰度映射</option><option value="detail">细节增强</option></optgroup><optgroup label="AI 生成（二选一）"><option value="ai-depth" disabled>AI 深度图</option><option value="ai-strokes" disabled>AI 笔触纹路</option></optgroup></select></label><div class="epc-divider"></div><label><span data-strength-name>起伏强度</span><input name="strength" data-setting type="number" min="0" max="100" value="55"></label><details><summary>更多参数</summary><div class="epc-field"><label data-ai-rotation>画面朝向<select name="aiRotation" data-setting><option value="auto">自动识别长卷方向</option><option value="0">保持当前方向</option><option value="270">向左旋转 90°</option><option value="90">向右旋转 90°</option><option value="180">旋转 180°</option></select></label><label>细节程度<input name="detail" data-setting type="number" min="0" max="100" value="35"></label><label>平滑程度<input name="smooth" data-setting type="number" min="0" max="8" step="0.5" value="1"></label><label>纸面抑制<input name="background" data-setting type="number" min="0" max="100" value="65"></label><label>反向高度<input name="invert" data-setting type="checkbox" role="switch"></label></div></details><div class="epc-actions"><button class="epc-primary" data-generate>生成浮雕</button></div><button data-cancel hidden>取消生成</button><progress data-progress-bar max="100" value="0" hidden></progress><div role="status" data-progress></div></div>';
  const select=content.querySelector('[name=mode]');select.value='ai-depth';select.onchange=refresh;
  const aiInfoRow=document.createElement('p');aiInfoRow.dataset.aiInfo='';aiInfoRow.className='epc-helper';aiInfoRow.style.cssText='font-size:11px;line-height:1.6';aiInfoRow.textContent='正在检查内置 AI 模型…';select.parentElement.after(aiInfoRow);
  const aiHint=document.createElement('p');aiHint.dataset.aiHint='';aiHint.style.cssText=aiInfoRow.style.cssText;aiHint.className='epc-helper';aiHint.textContent='离线识别，生成后请预览确认';aiHint.title='白色较近、黑色较远。长图自动重叠校准。古画识别可能有误；AI 深度图与 AI 笔触纹路二选一，传统本机生成方式独立保留。';aiHint.hidden=false;aiInfoRow.after(aiHint);
  content.querySelector('[name=enabled]').onchange=e=>setEnabled(e.target.checked).catch(e=>notify(e.message));
  content.querySelector('[data-cancel]').onclick=()=>cancel().catch(e=>notify(e.message));
  content.querySelector('[data-generate]').textContent='生成浮雕';
  const previewButton=document.createElement('button');previewButton.type='button';previewButton.dataset.preview='';previewButton.textContent='预览浮雕';previewButton.onclick=()=>preview().catch(e=>notify(e.message));content.querySelector('[data-generate]').after(previewButton);
  content.querySelector('[data-generate]').onclick=()=>{const options={};for(const e of content.querySelectorAll('[data-setting]'))options[e.name]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value;generate(options).catch(e=>notify(e.message));};refresh();checkAI();
 }
 function attach(){
  frame=0;if(disposed)return;
  const grid=document.querySelector('div[class*="_craftMode_"]'),o=selected(),show=!!grid&&o?.type==='image'&&!o.group&&document.body.classList.contains('epc-native-layout');
  if(!show){modeButton?.remove();panel?.remove();return;}
  if(!modeButton){modeButton=document.createElement('div');modeButton.id='epc-local-relief-mode';modeButton.textContent='本机浮雕';modeButton.setAttribute('role','button');modeButton.tabIndex=0;modeButton.onclick=()=>{opened=!opened;attach();};modeButton.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();modeButton.click();}};}
  const sample=grid.querySelector('[class*="_craftModeItem_"]');if(!sample)return;
  const className=sample.className.replace(/\b_craftActive_\S+/g,'').trim();const activeClass=[...grid.querySelectorAll('[class*="_craftModeItem_"]')].flatMap(n=>[...n.classList]).find(n=>n.startsWith('_craftActive_'));
  const wanted=className+(isLocal(o)?' '+(activeClass||''):'');if(modeButton.className!==wanted)modeButton.className=wanted;
  modeButton.setAttribute('aria-pressed',String(isLocal(o)));if(modeButton.parentElement!==grid)grid.append(modeButton);
  if(!panel){panel=document.createElement('section');panel.id='epc-local-relief-panel';panel.className='epc-native';panel.style.cssText='font:inherit;color:inherit;margin:12px 0;padding:12px;border:1px solid #e8e8e8;border-radius:8px';mount(panel);}
  if(panel.parentElement!==grid.parentElement||panel.previousElementSibling!==grid)grid.after(panel);
  panel.hidden=!opened;refresh();
 }
 function schedule(){if(!disposed&&!frame)frame=requestAnimationFrame(attach);}
 function installRightPanel(){observer?.disconnect();clearInterval(timer);disposed=false;observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});timer=setInterval(schedule,500);attach();}
 function open(){opened=true;attach();if(!modeButton?.isConnected)throw Error('请先选中图片，打开右侧工艺模式');panel.scrollIntoView({block:'nearest'});}
 function dispose(){disposed=true;observer?.disconnect();clearInterval(timer);cancelAnimationFrame(frame);modeButton?.remove();panel?.remove();if(active)cancel().catch(()=>{});}
 return {mount,generate,generateFor:(o,options)=>generate(options,o),isLocal,cancel,setEnabled,installRightPanel,open,preview,dispose,get enabled(){return enabled;},get running(){return !!active;}};
}
window.EPCLocalRelief={create};
})();

/* Flat single-ink transport prototype. Apply coverage after native mask binarization. */
(()=>{'use strict';
const names=['C','M','Y','K','W','G'];
// A dispersed-dot threshold table. At half coverage every 2×2 cell has
// two diagonally opposite marks. Adjacent blank pixels cannot form streaks.
function dispersedThresholds() {
 let ranks = [0];
 for (let width = 1; width < 16; width *= 2) {
  const side = 2 * width;
  const next = new Uint8Array(side * side);
  for (let y = 0; y < side; y++) {
   for (let x = 0; x < side; x++) {
    const quadrant = (y >= width ? 2 : 0) + (x >= width ? 1 : 0);
    next[y * side + x] = 4 * ranks[(y % width) * width + (x % width)] + [0, 2, 3, 1][quadrant];
   }
  }
  ranks = next;
 }
 return ranks;
}
const thresholds = dispersedThresholds();
function covers(rate,x,y) {
 if(rate===0)return false;
 if(rate===255)return true;
 return (thresholds[(y&15)*16+(x&15)]+0.5)*255 < rate*256;
}
// A toroidal 64 × 64 void-and-cluster screen for the ordinary white plate.
// Each of the 256 ranks occurs 16 times. Sparse white is distributed without
// aligning its rows and columns with the colour screen in the device RIP.
const whiteRankBase64 =
  'SzAO2lHJHpTOAqYcdJbvTMv8MH8Sj+bSmHP2XZx8TL5a3mv6p1vpGXwGvyqDrM6bboNOzzHCQGi9pEjJ9FBy0LDzi2+zCEbqMn9f/kcGYq0e' +
  'WKC98ih5PQC9QRfVKP0IpzQSQ4zYbq5D1Gj2D045Jb4Z/JEU8JoYhQjfbDSGvxh6VaYh+oWnWbXeJa/Uw4U413YFPs9Ptf1W4IKuZ8eUbueD' +
  '1bgXMsgm5Yk1ldl68l/joztntHpO0PtXmSO2BO873BHNPWAu1HIUkU18M5wT5JK27GCLDp1qJJEw81APPLUjS5lX8H5Pml65G1i+Hq+TBXfF' +
  'J+YDpSlxOMPtTZFinyuQarrilw73QcLsCW3xUmomSRqmce0fy6jZCnef44Fd9M0EcqXBB/8TdemjQmXSM0rYWopHymPktIwYd6flFsP5RukA' +
  'gErIoypkoNezIM6o+X/A2zG5Sn44W7tD0Cq9E6F9OeMiP4zXqTvNAPt8Fof4tQ/zrCCVPQ3yYNEtQYJYCqR3Mq4bV3XkiRo3XI1AAcdePAmT' +
  'WtYE94nnH2yP7UFqJ8azZPJwUyCETY4s3MOpayaYN2/XgFTInkgIuG7XsYnHWtT9i966BEjvfsH2dJ4ukOl1+yOZr20VoU2wA1fXrPmOUg2g' +
  'L7LH9Wm6n1o7EFTQe+BOCPyvHXneif6aIzzdKRaaQmckOZTMq1MoEthJ4RisTMFm4kDGLNKA/8kviAtKGtuCyugLlTUX6Ap145buQacZwJ4t' +
  'beU4vidaE+pmTPZwvAvJqPNccQ/UkKddt4Rt0A6CNhGLVepkORubYrlz5pptKERed95ZftFJtSF/uAJk8YNb0kmXAWSrQsh9uI2qPYbuTnkW' +
  'tiz7P2fsNQf/JUSb37X1dqsGlMB15T/zJco4v/yMryJAv6UnjvVe1S+NyyQ9tg3udc72gtqiMwbSHOVeK9mdQOCBmLwXfc+VVcDvYipRkyDY' +
  'SPcUVK0MkFOoYRelB83umgP9ZDiiDURw/02Y6GuOJq09HVEPb/FfNnacArONEGjGVQLcT7EibqY5irIDz2fCNW+0gsws3XrTAIHhUmoyf09v' +
  'zBW8dOrHqRS8dhLZN8JdiMWb5SmSr/pT3cVyNP6kH+w5cJ/4RuUS2xly66FBDOegJeBCbaMZRPayPpjzuxnmsDyJ3VAphVg51SywT6H0GONo' +
  'NLZWzRa+iydF6FrQSH+yjssZL4u5WH7JTzOA/baJTWIDkfxbu5RvLNYfekjYjA9e8R2VtATenYth+YcDe0epC/x4A4JDnw1mqReGCrkvYxDv' +
  'W3rQBJ34I5TiE1h0G9Pzp8QVNeshy2CHtwqpZCjIo3lH0WX3cyHqDkHLZd8q0I9L16fsay/w2XvA7ptx99ZKqb9A8WowQ7NmwqgqyZo6cClL' +
  'ediFTaUO/lPnN5f2UTDYCagsQspTu32nI7ibWH+8JWQ4HdKzSZU2IlM8xx2SKoMJlyKv1XnmDjuI3kjoDruK77BmBbXiPJ0pw3PSAX+6Yf1+' +
  'wZEQoTHcUO84Dfc/Eu6ayYZZdgTFX7HbaQOsWOht38hfik0ZoVzRcQBhrX9U0Qs9n88wemjNXIkfRa7rFZA/G1jmevRoBZZwh81rstl0U64V' +
  '/yrjhfcRjfB/0zW6GFE06Q37w47xJ7T0kDD6F5xg5CBY95Yb5gaz+WKSNm/iorbYNyKtRdG0F+FLnSaQNQboQ5OqTRxvQKUrS51z/qKItnWl' +
  'Lm0/ClSeQxzBa9sow49xuRBPv4A+ns8Q31W/Jk8MbZxdxYoe/l4uxABb+syAvG3aYdCZt9Raww7jIkUG2CBE21q74ITI53nYUKg5fEv/NIPa' +
  'pCzzblEudKsY1InyxIH4B+cxeUmQrn7mqkFiH6EzC4M76y4G+4hlsZBbymf1ggGYG6oraRQ2mgeI8LAboQHoZUON1hm8hu09mnY1Yx5CsU5w' +
  'qN7ECe08bhTAi9xP+MSzFXlSlHIe2jrzf5w4qFLI63hF/Za9YPjKXBPgZ9VVsiTKCF2q5QPHZf8LreaY2i3MkRFgKp1mIcqZLvANaZIlXPar' +
  'yuI3pVHFEyzkDb0mjzdfxAdO34Ampj52L72BOpRz9bl7KkaWVx6zSM1UAWqHGu88t/RR04j7VXtJttA94JdDCmchvfEBdaC3VHrcZfgRs9qD' +
  'MakOSOyLxptODO3RElM3nPps3DCB144tfKf7v1yi126EErpDBLHZFqOBAnIZ2YahSYJdjtZGavwgmUfPdJ8dWvRwutNmA+Qc+atjLKSC3hrG' +
  'EKW+9WkV6sQiRzN7BU0hrDXnb6EyX+woWfTCVbUn584OsSjrFs2GPbEGiytC5Y/IIVaTM7RScTeKwkfnuGhIild6QQZPozphktyt7MOY/c1b' +
  'liTxxo9wzpM0pXz3YjV3/kGcZjaiDMXvWOHEaLACPKLhEf1+odrKIHgFkBcu0O6uJuySznaw9RtrEFYpiEAKetxIggtCG7lK1iBABZC/VR7I' +
  '4nu8811yJKd8Fv9QeO6GRnTCJD8JXpfuzlb9fZ4AONtnuSTiCUnRh57LdORio8AUsGbWq/17CGnro8rgFqmTYQZMHIxD2ZFLN7qZL9IZuyil' +
  'X92I9rpLL2mvPL5accGZEVaHM5devCz6PQesJPIyVfghlFAqnOGyiittS4HyOrWG1anlLbcBze1eDIerV2nV8gtOq28TpdcdmgzgIvJKftI/' +
  '/rVy7RR8T7fdVMdzip7JOep1y1w6E1f6ELcuZM4j+TJbDnn8aZ8hdcn0PuYSjTmZzRroO4XydMiDQ6mNCucinmgezTqj42cgfpsWReQAaoQL' +
  'vRfogNS/duaZ2wB4UZttx5OuTjaF3rNOJnCgxExxuDFnlcBdAzZT92PSMmuyW8ThCKtWhAHPkjbsYdUot0repkBvrSaVRao7WYir7b8M30Em' +
  '1BbqWQkzkNsHgy38AOp/3lEnz6DduSaZFrz7QpIxekuN+S3AQ/exCcCgd/+WHWH3jk3wZhuFCs0gSDSOHqR881+KtMqj+GeqwVzTqZNWIq4M' +
  '/3hIjA996k93nx3UErboItN0rF8cc1CFPBFdNLvSDzHGArrZ7mm8/nLUXudNtwSfL29GHn4/F/MjQGgX2sJCnWO1GvBsrj3HAtxkhfZZnWpB' +
  'FZngidgr9c6yjetzTJzid6FaM7ErTZAPsoEtyms54L4T15fhulSWe+S7hTdz7oMy4z/AWy3ijFkvrUfGNQSxw+pSDDrFo2UaTtoFKIO0ZCP7' +
  'RJIcfaLkPyTwmxH7j1V/9FMrYwLRMaQITvemWgXGH6WPB9agEbX4eecNco/efV4rgfu0WwTimn03pMr4FTrMhgvdX/UDxmLQUXVBqiPHCqR3' +
  'sPyOc+9gyY8pFNOUaNxRcfqCTm8jQpcdzKIgQPAR0qBvJI9DcSe46GxDW5i7UuhsxEe0NneMpAi91YRj60gfzjwawkkQsjzZd700+0a0FMgo' +
  'OsvqhdO5Ykz/u1Wpkzi+R9bvqcb8Vw+SvQvZdBuqMJmE01cY4S/5YBvlMrWUae2HXaYu1YIZaOZMrn0kh+5dmrYcq1kzB+WGKG7PH2n1B2Qd' +
  'fDEUh0DWHvCIMfWNRNcRJZ/tvkqzfDiSVgF21ie7Bt946ZNZ9KIJlWEO4DqnAnjzZQyV9nasOZsFgONJhKzhmsFP02ObsnplSq1fAL5x/T1k' +
  'CJRpH57ruc6o/jpYm0bJE08hwjBIxyfyy55s0U3bP4fkRcEhVt2+7zOwFckuVQ1s56YB9TYlxeAi0Z3pVKzG43st9MUFTW0XRokPsfVtMZ+1' +
  '/XGqh+t5P4tTK7kdlhDELKZq1JEVSWONVtlulP2vO40pf8FW66EIgD5pLQ9/HU+w0kN42own3Z9h4nsajOZehj4A3xZcrwa/GOSB+XKuUdh+' +
  'AD37eKXHGvigA0J90hjySd4bc0GPXb/6i7HhmPA0jQ2gXzOt+Xo2vCbLPtMMvh/PnGPANNpx/mKmO1ol62MV8aFgtzAK5z17KsPkI07Bc7Fg' +
  'lKvVEuUpUhbKR2K4zFz/JOPBElfLC/FRl2eqSe9vUOWARZcepEeRzAS10p05jrxMHdGI2myXslFoqpBinREx0Qj/MGiyeqPcNngDhBVzqEqI' +
  'bJtEqGWNsAL6KYOiMrgQKPXJVewwFHjzSoQYxnQv2XCWQVQjvw7V8DgK+deF7kF9UsGKR/EGbpP5pVLfPNe8AfEi6IQa4Dt1ulXhCH34ka1s' +
  'FYt2xOJemCxm20f7Dq3zBcXsgPpGiBx3tkUqVrmiyyafFs46ul0dwirtmR5+LlrMfTLVvk4k0YcXxGDTQFvXNuO7CUCsI8DqrwuRp1eBOmGj' +
  'E2cypWDLn+lsxgJkGHD0XeGAJZnm0ERrB8Bl9pWoP7deB234nmDqRJUqtB94A5hJYKDZUooQPnniJ2zoHL3jLbaP2QHlK1IQiafhl+oykAWt' +
  'TPt2UBKrjdSvQhLQcg38mK43jrcPNKr8aozspMX8ghzuLWv9zGCgVMU30JZMinVFyFaue5TCONQeP4FMtdU7bMYNtC2G9DUgWIPkUCncSx/r' +
  'ehhG227MBErbFldCK7DMdZYBqH4w8gWKsRFl/AncF+ofPv8XZPB2WvQmzA946IscnlzgvWF3pP0wkrLEfpBm0VLC6YSiJ3y/M3TPkmsKVDy6' +
  '1UYUs9JLce9EpijBnF+DnnPPS7SaBqu9bpxepiRU79M+lQBG3BFwyQRnGvQuuwKbLmYJVPOUWa32Dbfs1o/3Glnpjm4imN0sg9Z0UTav9Su+' +
  'CIwv3kWGNN8c/kTOszN8a/ofxJI9UKfxRKFZrELihfew1jbHEuAjhT5cIHwxqmqBNLz4O8MVXLsA7ZPOC0hs2lvpaxnF+RBSjrgEapMLwSWu' +
  'VX/nttiGLHbbCstyG10hRI+paEWkbMqa36ZKxRHkyZwcU2arePaWO2Ia53m4HKQ1lrh8WJ1qzXY12oT2St+bOdBlKQdhHea5lTWH/KTYvXAT' +
  '7iWK/glPKnAC9WOTK00E2IjkB81FIa3Ihi1c3YT5Ug/wKdY6sSfxoFglr2ITgu4MofhyncdXE0ntYRBQOYHOU953wTLTrOu+itQ+unv/pnMo' +
  'oDSMWd9x/kvAlzoDw27PRawAiesMS7wU4Teiy1Bwt0eLL+k7gqhtvymRt+kHnjC2AVeVY34TOVclnwzWWTfG8Uy76RmcMhSjDPGwTJMgo4Fk' +
  '41B3xZdjgMNy6R6WLeIY01O4GP/PBeOi23klZvmIRKLyGeVHl/qzgO9qILSRGV8PfWav0YRh3HQiZel42jH+GMidHz7XLPpGAYlA/sJcfa8C' +
  'knlfJ4k4VBVFyaxWFNhrwz6yIcxvCcdK34dG7G6qz/Y+CkztuDvIjDHMEkK4WY4utmjyiw6ulVvUs2UJpzz3aeHAP57wdbpn8ow437krgA2R' +
  'ad1TqjVjGqkuwgXdM4khmMN7KQKYUPqmVpnmawbsRN0IqFh13SPtL3sbkdsknA==';
let whiteRanks;
function coversWhite(rate,x,y) {
 if(rate<=0)return false;
 if(rate>=255)return true;
 if(!whiteRanks)whiteRanks=Uint8Array.from(atob(whiteRankBase64),c=>c.charCodeAt(0));
 return (whiteRanks[(y&63)*64+(x&63)]+0.5)*255 < rate*256;
}
function coverage(rates,width,height,channel,channels=4,maximum=100,originX=0,originY=0){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16*1024*1024||![4,6].includes(channels)||![100,255].includes(maximum)||rates.length!==width*height*channels)throw Error('单路覆盖尺寸无效');
 const index=names.indexOf(channel);if(index<0||index>=channels)throw Error('策略没有所选墨路');
 if(!Number.isInteger(originX)||!Number.isInteger(originY))throw Error('缺少全图覆盖坐标');
 const result=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=y*width+x,rate=rates[at*channels+index];if(rate>maximum)throw Error('墨路比例越界');
  if(rate===maximum){result[at]=1;continue;}if(!rate)continue;
  const rank = thresholds[((y + originY) & 15) * 16 + ((x + originX) & 15)];
  result[at] = (rank + 0.5) * maximum < rate * 256 ? 1 : 0;
 }
 return result;
}
function applyRGBA(data,mask){if(data.length!==mask.length*4)throw Error('覆盖图与像素尺寸不同');for(let i=0;i<mask.length;i++)if(!mask[i])data.fill(0,i*4,i*4+4);return data;}
// The off recipe still prints the original backing colour. Preserve its alpha
// and leave every craft other than this specific colour-plus-spot recipe alone.
function applySpotRecipe(data, coverageMask, withSpotId, backingId) {
 if (data.length !== coverageMask.length * 4 || withSpotId === backingId ||
     ![withSpotId, backingId].every(id => Number.isInteger(id) && id >= 1 && id <= 255)) {
  throw Error('专色工艺编号或遮罩尺寸无效');
 }
 for (let index = 0; index < coverageMask.length; index++) {
  const offset = index * 4;
  if (data[offset + 3] === 0 || coverageMask[index] || data[offset] !== withSpotId ||
      data[offset + 1] !== withSpotId || data[offset + 2] !== withSpotId) continue;
  data[offset] = data[offset + 1] = data[offset + 2] = backingId;
 }
 return data;
}
function effective(mask,channel,channels=4,maximum=100){const c=names.indexOf(channel);if(c<0||c>=channels)throw Error('无效有效策略墨路');const data=new Uint8Array(mask.length*channels);for(let i=0;i<mask.length;i++)if(mask[i])data[i*channels+c]=maximum;return data;}
function rasterPolicy(count,channel,channels=4,maximum=100){const c=names.indexOf(channel);if(c<0||c>=channels)throw Error('无效单路墨路');const data=new Uint8Array(count*channels);for(let i=0;i<count;i++)data[i*channels+c]=maximum;return data;}
async function png(src){const response=await fetch(src);if(!response.ok)throw Error('覆盖图片读取失败');return new Uint8Array(await response.arrayBuffer());}
function policy(bytes){if(bytes[0]!==137||bytes[1]!==80)throw Error('覆盖输入不是PNG');const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let found=null;for(let at=8;at<bytes.length;){if(at+12>bytes.length)throw Error('覆盖PNG损坏');const n=view.getUint32(at);if(at+n+12>bytes.length)throw Error('覆盖PNG长度错误');const name=String.fromCharCode(...bytes.subarray(at+4,at+8));if(name==='phCm'){if(found)throw Error('重复覆盖策略');const p=bytes.subarray(at+8,at+8+n),sig=String.fromCharCode(...p.subarray(0,4));found=sig==='PHL3'?window.EPCPlanarInk.unpack(p):sig==='PHL2'?window.EPCInkDensity.unpack(p):null;if(!found)throw Error('单路比例要求密度策略');found.channels=sig==='PHL3'?6:4;found.maximum=sig==='PHL3'?255:100;}at+=n+12;if(name==='IEND')break;}return found;}
async function pixels(bytes){const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);bitmap.close();return {canvas:c,ctx,image:ctx.getImageData(0,0,c.width,c.height)};}
function install({channel,originX=0,originY=0}={}){
 if(!names.includes(channel))throw Error('请选择单独的墨路');
 const ink=window.EPCLayerInk;if(typeof ink?.rotatePolicy!=='function')throw Error('原版打印策略接口未就绪');
 window.__PH_DEVICE_COVERAGE?.dispose();const original=ink.rotatePolicy;
 let pending=null,disposed=false;const stats={channel,pairs:0,images:0,maskImages:0,rateHistogram:{},offPixels:0};
 const wrapped=async(source,rotated)=>{
  const next=await original(source,rotated);if(disposed)return next;
  const bytes=await png(next),p=policy(bytes);
  if(p){
   if(pending)throw Error('前一覆盖图缺少工艺遮罩，未继续打印');
   const c=names.indexOf(channel),mask=coverage(p.rates,p.width,p.height,channel,p.channels,p.maximum,originX,originY),item=await pixels(bytes);
   try{if(item.canvas.width!==p.width||item.canvas.height!==p.height)throw Error('覆盖策略与实际PNG不一致');
    for(let i=0;i<mask.length;i++)if(item.image.data[i*4+3]){const rate=p.rates[i*p.channels+c];stats.rateHistogram[rate]=(stats.rateHistogram[rate]||0)+1;if(!mask[i])stats.offPixels++;}
    // Encode the ratio once in the final craft mask. Preserve source colour
    // bytes, and leave this plane at 100 in the optional local dot policy.
    const packed=(p.channels===6?window.EPCPlanarInk:window.EPCInkDensity).pack(rasterPolicy(mask.length,channel,p.channels,p.maximum),p.width,p.height);
    const output=await ink.attach(next,packed);
    pending={mask,width:p.width,height:p.height};stats.images++;return output;
   }finally{item.canvas.width=item.canvas.height=0;}
  }
  if(pending){const item=await pixels(bytes);try{
    if(item.canvas.width!==pending.width||item.canvas.height!==pending.height)throw Error('所选单路遮罩尺寸不匹配');
    for(let i=0;i<item.image.data.length;i+=4)if(item.image.data[i+3]&&(item.image.data[i]!==item.image.data[i+1]||item.image.data[i]!==item.image.data[i+2]))throw Error('所选单路工艺遮罩不是灰度ID图');
    applyRGBA(item.image.data,pending.mask);item.ctx.putImageData(item.image,0,0);pending=null;stats.maskImages++;stats.pairs++;return item.canvas.toDataURL('image/png');
   }finally{item.canvas.width=item.canvas.height=0;}}
  return next;
 };
 ink.rotatePolicy=wrapped;
 const api={stats,assertComplete(){if(pending)throw Error('覆盖图未匹配到工艺遮罩');},dispose(){if(pending)throw Error('正在等待工艺遮罩，暂不能移除覆盖处理');disposed=true;if(ink.rotatePolicy===wrapped)ink.rotatePolicy=original;if(window.__PH_DEVICE_COVERAGE===api)delete window.__PH_DEVICE_COVERAGE;}};
 window.__PH_DEVICE_COVERAGE=api;return api;
}
window.EPCDeviceCoverage={coverage,covers,coversWhite,applyRGBA,applySpotRecipe,effective,rasterPolicy,install};
})();

// E1 roll RGB carriers measured with the flat CMY calibration chart.
(() => {
  'use strict';
  const tables = [
    'ffffffffffffdfefffdfefffeaf4f6eaf4f6def1ffdef1ffedfbffd5f1f8e2faffceeeffd8f8ffc9eeffc9eeffc4edfec8f1ffc5f1ffbfedffbfedffc0eaf9bdebfcb9ecffb4ebfebbebfbaee9feb2ebfdb7e7f7ade9fcaeeeffa8eaffade5f6a3e9ffa8e9fd9ee8fea2ebff9ce8fe9deaffa1e4f898e5fb94e9ff94e9ff93e9ff93e8ff89e9ff89e9ff93e2fa83e9ff8ae3fb88e9ff8cddf57fe8ff80e7ff87ddf579e8ff74e7ff74e7ff7bdef86fe3fe7ed8f273e7ff6ee4ff6ae2ff6ae1ff6be0fe65e0ff5fdfff67ddfc63ddfd57dfff61ddfd58defe4edfff4edfff52dcfd4bdefe37e0ff43dbfc4cdafc26e0ff44d9fb36daff2edbfd14dfff37d5f908dbff22dbfe00d8fe19d5fa12d5fc12d5fc3bcbef38c8ec33caef0ecef624caf000cbf228c8ee0ac7ef00c7ef1ac8ef',
    'fffffffffcffeee7edfbebf8fde7f6ffe5f9fedcf1ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffd9f0ffb1dcffb1dcffb1dcffb1dcffb1dcffb1dcffb0dcffafdbffafdbffa4d9ffa4d9fea2d7ffa0d8f99ad1f797cffd97d3fb92cffe91cffe8fcffd8ecffb8bccff8acfff86ccfe83cafc81c8ff80c9f87cc4fb7ac4f578c0ff77c7f472bdff74c6f56ebcff6fbffc6cbdff69c3f668baff64c1f663b8fc63bdf660b7fc5dbaf45cb4f45bb3ff57bdff56bdfc57b8ff55bbff4fbbf54fb0ff4bb9ff4eb5f44cadfc49b3ff43b7f644adf643adff42afff3faef73dadff3dafff3baff737abf637aaff32aef734aaf633a9fd29adfe26b0f62ba7ff22b1ff25aaf624a4fd19abfe19a8f621a4fd18a7fe14a5f61ba2fb01a7ff0ca5fb11a2f50e9ff7039ef5009df6039ef5029d',
    'fffffff6f6f1fffffbefefe4efefe4efefe4efefe4efefe4fdffd4fdffd4fdffd4fdffd4f5f8ccfdffd2feffceedefbcffffc9efefb5ffffc3f7f7b9ffffbeededa9f7f7afededa4f7f7adededa3ffffb0eeed9cf8f8a4ffffa8edec94ffffa3ffffa0feff9eebee8bffff98e9ef87f6f185e9ee82f6f080ffff8ceaef7cf6fa86ebee79f7ee74f7f477ecee72ffff7effff7cf8f872feff7affff77ffff75ffff72edec62edec60edeb5effff69f9ee55ecec57ffff62ecea53f8f24bfeff5bf8f045ffff58ebea48f8e841f7fc4cffff4ffeff4debe841ffff47eaea3ef7f32effff40feff43eae938f7f123eae834f7f423f7f82affff2fe9e828e9e825f3fc26feff29f2e616f3e41fffff1ce9e71ae8e80aefe604f5ff07e9e600eae500ede404ece20dece204ede202ece200',
  ].map(hex => Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16)));

  function apply(data, rates, channels) {
    const maximum = channels === 6 ? 255 : 100;
    if (![4, 6].includes(channels) || data.length / 4 * channels !== rates.length)
      throw Error('卷轴彩图与墨量尺寸不一致');
    let changed = false;
    for (let i = 0, j = 0; i < data.length; i += 4, j += channels) {
      if (!data[i + 3]) continue;
      // A neutral process pixel with every plate off must carry zero process
      // colour even when the receiver ignores the optional PNG policy chunk.
      if (channels === 6 && data[i] === data[i + 1] && data[i] === data[i + 2] &&
          data[i] < 255 && !rates[j] && !rates[j + 1] && !rates[j + 2] &&
          !rates[j + 3] && !rates[j + 4] && !rates[j + 5]) {
        data.fill(255, i, i + 3);
        changed = true;
        continue;
      }
      if (rates[j + 3] || (channels === 6 && (rates[j + 4] || rates[j + 5]))) continue;
      let lane;
      if (data[i] < 255 && data[i + 1] === 255 && data[i + 2] === 255) lane = 0;
      else if (data[i] === 255 && data[i + 1] < 255 && data[i + 2] === 255) lane = 1;
      else if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] < 255) lane = 2;
      else continue;
      if (rates[j + (lane + 1) % 3] || rates[j + (lane + 2) % 3]) continue;
      const tone = Math.round(100 * (255 - data[i + lane]) / 255 * rates[j + lane] / maximum);
      const table = tables[lane];
      for (let c = 0; c < 3; c++) data[i + c] = table[3 * tone + c];
      // The delivered RGB carrier already includes density. Keep the local ink mask.
      if (rates[j + lane]) rates[j + lane] = maximum;
      changed = true;
    }
    return changed;
  }

  async function render(src, rates, width, height, channels) {
    const bitmap = await createImageBitmap(await (await fetch(src)).blob());
    const canvas = document.createElement('canvas');
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw Error('卷轴彩图尺寸已改变');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(bitmap, 0, 0);
      const raster = ctx.getImageData(0, 0, width, height);
      if (!apply(raster.data, rates, channels)) return src;
      ctx.putImageData(raster, 0, 0);
      return canvas.toDataURL('image/png');
    } finally {
      bitmap.close();
      canvas.width = canvas.height = 0;
    }
  }
  // The native recipe IDs live in an 8-bit grayscale mask. Allocate IDs only
  // after confirming that this segment has pixels requiring a black backing.
  function findRecipe(list, model) {
    return list.find(r => r.subPrintModel === model && r.colorLayerNum === 1 &&
      r.whiteLayerNum === (model === 4 || model === 0 ? 1 : -1) && r.varnishLayerNum === -1);
  }

  function makeRecipe(list, model) {
    const match = findRecipe(list, model);
    if (match) return match.maskId;
    const occupied = new Set(list.map(r => r.maskId));
    let id = 1;
    while (occupied.has(id)) id++;
    if (id > 255) throw Error('卷轴工艺编号已用完');
    list.push({maskId:id, subPrintModel:model, colorLayerNum:1,
      whiteLayerNum:model === 4 || model === 0 ? 1 : -1, varnishLayerNum:-1});
    return id;
  }

  async function rgba(src, w, h) {
    const bmp = await createImageBitmap(await (await fetch(src)).blob());
    try {
      if (bmp.width !== w || bmp.height !== h) throw Error('打印图与墨版尺寸不一致');
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(bmp,0,0);
      return {canvas,ctx,image:ctx.getImageData(0,0,w,h)};
    } finally { bmp.close(); }
  }

  // Six bytes for an intermediate pixel: owner, straight RGB, colour coverage,
  // white-under-colour coverage. Native RGBA already includes layer opacity.
  function layerPassTag(obj) {
    const color=Math.max(1,Number(obj?.colorLayerNum)||1),white=Math.max(1,Number(obj?.whiteLayerNum)||1);
    // 0 is outside, 1 is a hole, 2 is a legacy/transient colour sample with
    // no hint. Native 2D pass counts fit in the remaining byte in one field.
    // Larger imported values still resolve from their full native recipe.
    return Number.isInteger(color)&&color<=16&&Number.isInteger(white)&&white<=15?
      3+(color-1)*15+white-1:2;
  }
  function sampleTranslucent(field, at, rgba, offset, limits,passTag=2) {
    const r=rgba[offset],g=rgba[offset+1],b=rgba[offset+2];
    const k=255-Math.max(r,g,b),peak=255-Math.min(r,g,b);
    const black=k*limits[3]/255;
    const c=(255-r-k)*limits[0]/255+black;
    const m=(255-g-k)*limits[1]/255+black;
    const y=(255-b-k)*limits[2]/255+black;
    // Peak normalization preserves hue when all active colour limits move
    // together, including pure yellow where C and M contribute no ink.
    const gain=peak ? Math.max(c,m,y)/peak : Math.max(limits[0],limits[1],limits[2])/255;
    field[at]=passTag;
    field[at+1]=gain ? 255-Math.round(c/gain) : 255;
    field[at+2]=gain ? 255-Math.round(m/gain) : 255;
    field[at+3]=gain ? 255-Math.round(y/gain) : 255;
    const amount=rgba[offset+3]*gain;
    field[at+4]=Math.round(amount);
    field[at+5]=Math.round(amount*limits[4]/255);
  }

  // An isolated white drop stands out through transparent media. Keep the
  // faint tail process-only, and bring one underbase pass up smoothly into
  // the opaque strokes. The logo's solid source strokes have alpha 253/255.
  function standardWhite(field,at) {
    const coverage=field[at+4]/255;
    if(coverage<=0.22)return 0;
    const t=Math.min(1,(coverage-0.22)/(0.98-0.22));
    const eased=t*t*(3-2*t);
    const whiteLimit=Math.min(255,field[at+5]/coverage);
    return whiteLimit*eased*eased*eased;
  }

  // Read only chunk headers in normal base64 PNGs. A roll may have many
  // large images with no translucent layers; bypass decoding their pixels.
  function marker(src) {
    const prefix='data:image/png;base64,';
    if(!src.startsWith(prefix))return 'parse';
    const chars=src.length-prefix.length;
    for(let at=8;Math.ceil((at+8)/3)*4<=chars;){
      const start=prefix.length+Math.floor(at/3)*4;
      const end=prefix.length+Math.ceil((at+8)/3)*4;
      const header=atob(src.slice(start,end)).slice(at%3);
      const size=header.charCodeAt(0)*0x1000000+header.charCodeAt(1)*0x10000+header.charCodeAt(2)*256+header.charCodeAt(3);
      const name=header.slice(4,8);
      if(name==='phTr')return 'standard';
      if(name==='phDt')return 'dtf';
      if(name==='IEND')return null;
      at+=12+size;
    }
    return 'parse';
  }
  const expectedMedia=new WeakMap();
  function remember(layer,policy){
    if(policy?.translucent)expectedMedia.set(layer,policy.translucentMedia==='dtf'?'dtf':'standard');
    else expectedMedia.delete(layer);
    return policy;
  }
  async function translucent(segment, layer, {roll=true,is3dPrint=false,job,originX,originY}={}) {
    const ink=window.EPCLayerInk;
    const p=segment?.dataUrl&&marker(segment.dataUrl)?await ink.readPolicy(segment.dataUrl):null;
    if(!p?.translucent){
      if(segment?.photoHubTranslucentExpected)throw Error('原版导出过程中丢失半透明墨版，请重新生成打印数据');
      return;
    }
    if(p.translucentMedia==='dtf')throw Error('DTF 半透明需要平台的 UV DTF 转印贴纸工艺');
    if(is3dPrint||job?.is3dPrint||job?.selectedInkMode===111)throw Error('半透明需要平面、旋转或卷轴的普通彩印工艺；转印贴纸请选择 DTF 半透明');
    if(layer?.printType!==3||!Array.isArray(layer.maskList)||!segment.dataMaskUrl)
      throw Error('未找到原版彩图与工艺遮罩，无法生成半透明白底');
    const segmentIndex=roll?(job?.rollSegmentIndex??0):0;
    if(!Number.isInteger(segmentIndex)||segmentIndex<0||
        (segmentIndex>0&&(!Array.isArray(job.rollSegmentSizes)||segmentIndex>=job.rollSegmentSizes.length)))
      throw Error('卷轴半透明网点的分段位置无效');
    const preceding=roll?(job?.rollSegmentSizes?.slice(0,segmentIndex)||[]):[];
    if(preceding.some(s=>!Number.isInteger(s.heightPx)||s.heightPx<=0))throw Error('卷轴半透明网点的分段高度无效');
    const startX=originX??Math.round(layer.position?.[0]??0);
    const startY=originY??(Math.round(layer.position?.[1]??0)+preceding.reduce((sum,s)=>sum+s.heightPx,0));
    if(!Number.isInteger(startX)||!Number.isInteger(startY))throw Error('半透明网点的位置无效');
    const color=await rgba(segment.dataUrl,p.width,p.height);
    let mask;
    try{
      mask=await rgba(segment.dataMaskUrl,p.width,p.height);
      const recipes=layer.maskList.slice(), originalJob=job?.maskList;
      // Grab IDs from both copies of the vendor recipe list. The writer later
      // serializes the layer list as well as the job-level catalogue.
      for(const recipe of originalJob||[]){
        const same=recipes.find(r=>r.maskId===recipe.maskId);
        if(!same)recipes.push(recipe);
        else if(['subPrintModel','whiteLayerNum','colorLayerNum','varnishLayerNum'].some(k=>same[k]!==recipe[k]))
          throw Error('工艺编号存在冲突');
      }
      const original=new Map(recipes.map(r=>[r.maskId,r]));
      // The stock mask drops very light antialiased pixels. Recover the
      // colour pass count when there is only one possible value.
      // Never extend the native varnish outline beyond an actual mask pixel.
      const eligible=recipes.filter(r=>[0,1,6,7].includes(r.subPrintModel));
      const fallback=eligible.length&&eligible.every(r=>
        Math.max(1,r.colorLayerNum)===Math.max(1,eligible[0].colorLayerNum))?eligible[0]:null;
      const cache=new Map();
      function recipeId(sourceId,colorOn,whiteOn,owner) {
        const key=((sourceId*256+(sourceId?0:owner))*4)+(colorOn?2:0)+(whiteOn?1:0);
        if(cache.has(key))return cache.get(key);
        const src=original.get(sourceId);
        if(sourceId&&!src)throw Error('原版工艺遮罩含有未登记的编号');
        const inherited=src||fallback;
        if(src&&![0,1,2,6,7].includes(src.subPrintModel))
          throw Error('半透明像素叠加了不兼容的原版工艺');
        if(colorOn&&!inherited&&owner===2&&eligible.length>1)
          throw Error('半透明边缘缺少图层的原版墨层次数，请返回编辑器重新生成');
        const color=colorOn?(inherited?Math.max(1,inherited.colorLayerNum||1):
          owner>=3?1+Math.floor((owner-3)/15):1):-1;
        const white=whiteOn?1:-1;
        const gloss=src?.varnishLayerNum>0?src.varnishLayerNum:-1;
        let id=0;
        if(colorOn||gloss>0){
          const model=colorOn?(whiteOn?(gloss>0?7:0):(gloss>0?6:1)):2;
          let rec=recipes.find(r=>r.subPrintModel===model&&r.colorLayerNum===color&&r.whiteLayerNum===white&&r.varnishLayerNum===gloss);
          if(!rec){
            const used=new Set(recipes.map(r=>r.maskId));
            let next=1;while(used.has(next))next++;
            if(next>255)throw Error('半透明工艺遮罩的编号已用完');
            rec={maskId:next,subPrintModel:model,colorLayerNum:color,whiteLayerNum:white,varnishLayerNum:gloss};
            recipes.push(rec);
          }
          id=rec.maskId;
        }
        cache.set(key,id);
        return id;
      }
      const field=p.translucent,rgb=color.image.data,ids=mask.image.data;
      for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
        const index=y*p.width+x, at=index*6, i=index*4;
        if(!field[at])continue;
        const colorOn=field[at+4]>0;
        const white=colorOn&&window.EPCDeviceCoverage.coversWhite(standardWhite(field,at),startX+x,startY+y);
        const sourceId=ids[i+3]?ids[i]:0;
        const id=recipeId(sourceId,colorOn,white,field[at]);
        const gloss=original.get(sourceId)?.varnishLayerNum>0;
        if(!colorOn){
          rgb.fill(id?255:0,i,i+4);
          ids.fill(id,i,i+3);ids[i+3]=id?255:0;
          p.rates.fill(0,at,at+6);p.rates[at+5]=gloss?255:0;
          continue;
        }
        // Carry the original tone into the native colour RIP only once. Punching
        // holes in this PNG used to put a visible second screen over the ink.
        rgb[i]=field[at+1];rgb[i+1]=field[at+2];rgb[i+2]=field[at+3];rgb[i+3]=field[at+4];
        ids.fill(id,i,i+3);ids[i+3]=255;
        // Source hue, coverage and W were applied above; the RIP must not
        // scale them again. Still respect disabled lanes in the local dot gate.
        for(let c=0;c<4;c++)if(p.rates[at+c])p.rates[at+c]=255;
        p.rates[at+4]=white?255:0;p.rates[at+5]=gloss?255:0;
      }
      color.ctx.putImageData(color.image,0,0);mask.ctx.putImageData(mask.image,0,0);
      const newColor=await ink.attach(color.canvas.toDataURL(),window.EPCPlanarInk.pack(p.rates,p.width,p.height));
      const newMask=mask.canvas.toDataURL();
      segment.dataUrl=newColor;segment.dataMaskUrl=newMask;layer.maskList=recipes;
      if(Array.isArray(originalJob))job.maskList=recipes.slice();
    } finally {
      color.canvas.width=color.canvas.height=0;
      if(mask)mask.canvas.width=mask.canvas.height=0;
    }
  }

  async function prepareTranslucent(segments,job,roll) {
    const ink=window.EPCLayerInk;
    const tags=await Promise.all(segments.map(async(s,i)=>{
      const tag=s.dataUrl&&marker(s.dataUrl);
      return tag==='parse'?(await ink.readPolicy(s.dataUrl))?.translucentMedia:tag;
    }));
    const expect=job.printLayerData||[];
    const expected=segments.map((s,i)=>s.photoHubTranslucentExpected||expectedMedia.get(expect[i]));
    if(!tags.some(Boolean)&&!expected.some(Boolean))return;
    const dtf=tags.includes('dtf')||expected.includes('dtf');
    if(dtf){
      // Stock isStickerPrint uses three separate files and an eroded white base.
      if(roll||job.is3dPrint||job.printModel!==2||job.selectedInkMode!==111||
        segments.length!==3||expect.length!==3||
        !expect.every((r,i)=>r.printType===i&&r.layerNum===[3,1,2][i]))
        throw Error('DTF 半透明需要平台的原版 UV DTF 转印贴纸工艺（白 3 遍、彩 1 遍、光油 2 遍）');
      if(tags.some(t=>t!=='dtf'))throw Error('原版 UV DTF 三个墨版未全部保留半透明映射，请重新生成');
    }else{
      if(job.is3dPrint||job.selectedInkMode===111)throw Error('半透明需要普通二维彩印工艺');
      // The composite recipe mask is processed per segment after the native
      // roll exporter rotates it. Flatbed and rotary use device orientation.
      if(expect.every(r=>r.printType===3))return;
      if(roll||segments.length!==expect.length||tags.some(t=>!t)||!expect.length||
        !expect.every(r=>r.layerNum>0)||
        ![[0,[0,1]],[1,[0,1,2]],[2,[1]]].some(([model,passes])=>
          job.printModel===model&&passes.length===expect.length&&passes.every((type,i)=>expect[i].printType===type)))
        throw Error('原版二维彩印的墨版类型或半透明映射不完整，请重新生成');
    }
    const output=[];
    let reference,width,height;
    const pos=expect[0].position||[0,0];
    const startX=Math.round(pos[0]),startY=Math.round(pos[1]);
    if(!Number.isInteger(startX)||!Number.isInteger(startY))throw Error('半透明墨版的裁切位置无效');
    let extraWhite, singleUnderbase=false;
    for(let index=0;index<segments.length;index++){
      const plane=expect[index].printType,item=segments[index],p=await ink.readPolicy(item.dataUrl),field=p.translucent;
      const localPos=expect[index].position||[0,0];
      if(index===0){reference=field;width=p.width;height=p.height;}
      else if(p.width!==width||p.height!==height||localPos[0]!==pos[0]||localPos[1]!==pos[1]||
        !reference.every((v,i)=>v===field[i]))throw Error('白、彩、光油的裁切位置或图层映射不一致');
      const raster=plane===2?null:await rgba(item.dataUrl,width,height);
      // A global colour-only 2D job has no white file. Add the native white
      // pass only when the selected layer actually requests white dots.
      const addWhite=job.printModel===2&&!dtf&&plane===1;
      const syntheticWhite=addWhite?raster.ctx.createImageData(width,height):null;
      const repeatedWhite=!dtf&&plane===0&&expect[index].layerNum>1;
      try{
        let otherGloss=false,whiteUsed=false,otherWhiteUsed=false;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const index=y*width+x,at=index*6,i=index*4;
          if(!field[at]){
            if(plane===2&&p.rates[at+5]!==255)otherGloss=true;
            if(repeatedWhite&&raster.image.data[i]>0&&raster.image.data[i+3]>0)otherWhiteUsed=true;
            continue;
          }
          if(plane===2){p.rates[at+5]=255;continue;}
          const data=raster.image.data;
          const whiteRate=dtf?field[at+5]:standardWhite(field,at);
          const cover=dtf
            ? window.EPCDeviceCoverage.covers(plane===0?whiteRate:field[at+4],startX+x,startY+y)
            : plane===0 ? window.EPCDeviceCoverage.coversWhite(whiteRate,startX+x,startY+y) : field[at+4]>0;
          if(plane===0){
            // The ordinary stock white plane prints any nonzero alpha at full
            // strength, including opaque black. An off cell must be transparent.
            if(!cover||!dtf){data.fill(cover?255:0,i,i+3);data[i+3]=dtf||cover?255:0;}
            p.rates[at+4]=cover?255:0;
            if(cover)whiteUsed=true;
          }else{
            if(cover){data[i]=field[at+1];data[i+1]=field[at+2];data[i+2]=field[at+3];data[i+3]=dtf?255:field[at+4];}
            else data.fill(0,i,i+4);
            for(let c=0;c<4;c++)p.rates[at+c]=cover&&p.rates[at+c]?255:0;
            if(addWhite&&cover&&window.EPCDeviceCoverage.coversWhite(whiteRate,startX+x,startY+y)){
              syntheticWhite.data.fill(255,i,i+4);whiteUsed=true;
            }
          }
        }
        if(raster)raster.ctx.putImageData(raster.image,0,0);
        const src=raster?raster.canvas.toDataURL():item.dataUrl;
        // A stock gloss plane is kept byte-for-byte, including the native
        // outline expansion. Retain other layers' explicit local gloss policy.
        output.push(plane===2&&!otherGloss?await ink.attach(src,null,true):
          await ink.attach(src,window.EPCPlanarInk.pack(p.rates,width,height)));
        if(addWhite&&whiteUsed){
          raster.ctx.putImageData(syntheticWhite,0,0);
          extraWhite=raster.canvas.toDataURL();
        }
        if(repeatedWhite&&whiteUsed){
          // This legacy global format repeats the entire white image. The
          // receiver ignores a second white row, even with a distinct file.
          if(otherWhiteUsed)throw Error('当前工程共用多遍白墨。请切回逐图层工艺，或将半透明图层单独送印，以保留其他图层的白墨遍数。');
          singleUnderbase=true;
        }
      }finally{if(raster)raster.canvas.width=raster.canvas.height=0;}
    }
    segments.forEach((s,i)=>{s.dataUrl=output[i];s.photoHubTranslucentExpected=false;expectedMedia.delete(expect[i]);});
    if(singleUnderbase){
      expect[0].layerNum=1;
      segments[0].layerNum=1;
    }
    if(extraWhite){
      const original=expect[0];
      const base={printType:0,printTypeFileStr:'PicWhiteInk',layerNum:1,
        printLayerObjIds:[],position:original.position?.slice()};
      job.printModel=0;job.selectedInkMode=0;expect.unshift(base);
      segments.unshift({...base,dataUrl:extraWhite});
    }
  }

  async function backedWhite(segment, layer) {
    if (layer?.printType !== 3 || !Array.isArray(layer.maskList)) return;
    const whiteIds = new Set(layer.maskList.filter(r => r.subPrintModel === 3 &&
      r.whiteLayerNum === 1 && r.varnishLayerNum === -1).map(r => r.maskId));
    if (!whiteIds.size) return;
    const ink = window.EPCLayerInk;
    const p = await ink.readPolicy(segment.dataUrl);
    if (p?.channels !== 6) return;
    const mask = await rgba(segment.dataMaskUrl,p.width,p.height);
    let color;
    try {
      const recipes = layer.maskList.slice();
      const pixels = mask.image.data;
      let on,off,coverage;
      for (let i=0, j=0; i<pixels.length; i+=4,j+=6) {
        if (!pixels[i+3] || !whiteIds.has(pixels[i]) ||
            pixels[i] !== pixels[i+1] || pixels[i] !== pixels[i+2]) continue;
        if (p.rates[j] || p.rates[j+1] || p.rates[j+2] ||
            p.rates[j+3] !== 255 || p.rates[j+5]) continue;
        if (!color) {
          color = await rgba(segment.dataUrl,p.width,p.height);
          on = makeRecipe(recipes,4);
          off = makeRecipe(recipes,1);
          coverage = window.EPCDeviceCoverage.coverage(p.rates,p.width,p.height,'W',6,255);
        }
        const id = coverage[i/4] ? on : off;
        pixels.fill(id,i,i+3);
        color.image.data.fill(0,i,i+3);
        // Spot density is now encoded in the final recipe mask.
        p.rates[j+4] = coverage[i/4] ? 255 : 0;
      }
      if (!color) return;
      color.ctx.putImageData(color.image,0,0);
      mask.ctx.putImageData(mask.image,0,0);
      const output = await ink.attach(color.canvas.toDataURL(),window.EPCPlanarInk.pack(p.rates,p.width,p.height));
      const maskOutput = mask.canvas.toDataURL();
      segment.dataUrl = output;
      segment.dataMaskUrl = maskOutput;
      layer.maskList = recipes;
    } finally {
      mask.canvas.width = mask.canvas.height = 0;
      if (color) color.canvas.width = color.canvas.height = 0;
    }
  }
  window.EPCRollContone = {apply, render, calibrated:(lane,tone)=>tables[lane].subarray(tone*3,tone*3+3), backedWhite, translucent, layerPassTag, sampleTranslucent, prepareTranslucent, prepareDtf:prepareTranslucent, remember,
    expected:layer=>expectedMedia.get(layer)};
})();

/* 5.2.1 editing backend. Render tonal values into the actual job PNGs before
 * the host rotates them. The device may still re-separate the RGB carrier.
 * A native plate proof remains separate from this compatibility path. */
(() => {
 'use strict';
 const laneBits={cmy:2,k:4,w:8};
 function samplePlate(q,role,rgba,i){
  if(role==='cmy')for(let k=0;k<3;k++)q[k]=Math.round(q[k]*(255-rgba[i+k])/255);
  if(role==='k')q[3]=Math.round(q[3]*(1-(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])/255));
 }
 function processPixel(data,i,policy,n,role,roll){
  const mapped=role>1, channels=policy.channels||4, max=channels===6?255:100;
  const rates=policy.rates, j=n*channels;
  let c,m,y,k;
  if(mapped){
   c=rates[j];m=rates[j+1];y=rates[j+2];k=rates[j+3];
  }else{
   const neutral=255-Math.max(data[i],data[i+1],data[i+2]);
   const b=policy.bits?.[n]??15;
   c=(255-data[i]-neutral)*(rates?rates[j]/max:(b&1?1:0));
   m=(255-data[i+1]-neutral)*(rates?rates[j+1]/max:(b&2?1:0));
   y=(255-data[i+2]-neutral)*(rates?rates[j+2]/max:(b&4?1:0));
   k=neutral*(rates?rates[j+3]/max:(b&8?1:0));
  }
  if(roll&&!k&&(!!c+!!m+!!y)===1&&
     (mapped?role===laneBits.cmy:channels===4||(!rates[j+4]&&!rates[j+5]))){
   const lane=c?0:m?1:2;
   const table=window.EPCRollContone.calibrated(lane,Math.round((c+m+y)*100/255));
   data.set(table,i);
  }else{
   data[i]=255-Math.min(255,Math.round(c+k));
   data[i+1]=255-Math.min(255,Math.round(m+k));
   data[i+2]=255-Math.min(255,Math.round(y+k));
  }
  // Mapped plate values already include object opacity.
  if(mapped)data[i+3]=255;
 }
 async function raster(src,p){
  const img=await createImageBitmap(await (await fetch(src)).blob());
  try{
   if(img.width!==p.width||img.height!==p.height)throw Error('分色图与原版输出尺寸不同，已停止生成');
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),w=img.width,h=img.height;
   ctx.drawImage(img,0,0);
   const image=ctx.getImageData(0,0,w,h);
   return {data:image.data,encode(){ctx.putImageData(image,0,0);return canvas.toDataURL('image/png');},
    dispose(){canvas.width=canvas.height=0;}};
  }finally{img.close();}
 }
 function recipeCatalog(job){
  // Reserve existing IDs from the whole job before adding any new recipe.
  // Otherwise a newly allocated ID can mean something different in a later segment.
  const list=[];
  const keys=['subPrintModel','whiteLayerNum','colorLayerNum','varnishLayerNum'];
  const same=(a,b)=>keys.every(k=>a[k]===b[k]);
  for(const input of [job.maskList,...job.printLayerData.map(layer=>layer.maskList)]){
   for(const item of input||[]){
    const prior=list.find(r=>r.maskId===item.maskId);
    if(!prior)list.push(item);
    else if(!same(prior,item))throw Error('工艺遮罩编号冲突');
   }
  }
  const originals=new Map(list.map(r=>[r.maskId,r])),cache=new Map();
  function select(id,white,gloss,mapped){
   const key=id*64+mapped*4+(white?2:0)+(gloss?1:0);
   if(cache.has(key))return cache.get(key);
   const before=originals.get(id);
   if(!before)throw Error('原版工艺未登记，已停止输出');
   const model=before.subPrintModel;
   if(![0,1,2,3,4,6,7].includes(model))throw Error('当前工艺尚不能调节专色，请恢复 W 和 G 默认值');
   const c=mapped>1?(mapped&6?Math.max(1,before.colorLayerNum||1):-1):before.colorLayerNum;
   const w=white&&before.whiteLayerNum>0?before.whiteLayerNum:-1;
   const g=gloss&&before.varnishLayerNum>0?before.varnishLayerNum:-1;
   if(c<=0&&w<=0&&g<=0){cache.set(key,0);return 0;}
   if(c<=0&&w>0&&g>0)throw Error('白墨与光油组合不支持此分版方式');
   const type=c>0?(g>0?(w>0?7:6):(w>0?(model===3||model===4?4:0):1)):(w>0?3:2);
   const recipe={...before,subPrintModel:type,colorLayerNum:c,whiteLayerNum:w,varnishLayerNum:g};
   let result=list.find(r=>same(r,recipe));
   if(!result){
    const used=new Set(list.map(r=>r.maskId));let next=1;
    while(used.has(next))next++;
    if(next>255)throw Error('原版工艺遮罩已无空闲编号');
    result={...recipe,maskId:next};list.push(result);
   }
   cache.set(key,result.maskId);return result.maskId;
  }
  return {select,list};
 }
 async function prepare(segments,job,roll){
  const ink=window.EPCLayerInk,coverage=window.EPCDeviceCoverage;
  if(!segments.length)throw Error('没有可生成的墨量数据');
  if(!Array.isArray(job.printLayerData)||job.printLayerData.length!==segments.length)throw Error('墨版数量与打印段不同');
  const catalog=job.printLayerData.some(layer=>layer.printType===3)?recipeCatalog(job):null;
  const rewritten=[];
  for(const [index,part] of segments.entries()){
   const layer=job.printLayerData?.[index],type=layer?.printType;
   if(!part.dataUrl||![0,1,2,3].includes(type))throw Error('无法识别当前打印墨版，已停止生成');
   const p=await ink.readPolicy(part.dataUrl);
   if(!p?.editorRoles)throw Error('未找到对应图层的墨量数据，请返回画布重新生成');
   const {width,height,editorRoles:roles,channels,rates}=p;
   if(!roles.some(Boolean)){rewritten.push(null);continue;}
   const combined=type===3,process=type===1||combined;
   const pos=layer.position||[0,0],x0=Math.round(pos[0]),y0=Math.round(pos[1]);
   if(!Number.isInteger(x0)||!Number.isInteger(y0))throw Error('墨版原点无效');
   const image=await raster(part.dataUrl,p);
   let mask;
   try{
    if(combined&&part.dataMaskUrl)mask=await raster(part.dataMaskUrl,p);
    const recipes=combined?catalog:null;
    const rgb=image.data,ids=mask?.data;
    let maskChanged=false;
    for(let n=0,i=0,j=0;n<roles.length;n++,i+=4,j+=6){
     const role=roles[n];
     if(!role||p.translucent?.[j]>=2)continue;
     if(process&&(role!==8||!combined))processPixel(rgb,i,p,n,role,roll);
     if(channels!==6)continue;
     const w=rates[j+4],g=rates[j+5];
     if(w===255&&g===255&&role===1)continue;
     const x=x0+n%width,y=y0+Math.floor(n/width);
     const white=coverage.coversWhite(w,x,y),gloss=coverage.covers(g,x,y);
     if(type===0&&!white)rgb.fill(0,i,i+4);
     if(type===2&&!gloss)rgb.fill(0,i,i+4);
     if(!combined)continue;
     if(!ids)throw Error('未找到专色工艺遮罩，已停止生成');
     if(!ids[i+3]||!ids[i])continue;
     if(ids[i]!==ids[i+1]||ids[i]!==ids[i+2])throw Error('原版工艺遮罩编号无效');
     const next=recipes.select(ids[i],white,gloss,role);
     if(next!==ids[i]){
      ids.fill(next,i,i+3);
      if(!next){ids[i+3]=0;rgb.fill(0,i,i+4);}
      maskChanged=true;
     }
    }
    let color=image.encode();
    // Leave the existing translucent code its original independent field.
    // Other pixels have already been adjusted. Never scale them a second time.
    if(p.translucent){
     for(let n=0;n<roles.length;n++)if(roles[n])rates.fill(255,n*6,n*6+6);
     const packed=window.EPCPlanarInk.pack(rates,width,height);
     packed.translucent=window.EPCPlanarInk.pack(p.translucent,width,height);
     packed.translucentMedia=p.translucentMedia;
     color=await ink.attach(color,packed);
    }
    rewritten.push({color,mask:maskChanged?mask.encode():null,recipes:maskChanged?recipes.list:null});
   }finally{image.dispose();mask?.dispose();}
  }
  rewritten.forEach((r,i)=>{
   if(!r)return;
   segments[i].dataUrl=r.color;
   if(r.mask){
    segments[i].dataMaskUrl=r.mask;
    job.printLayerData[i].maskList=r.recipes.slice();
   }
  });
  if(catalog&&Array.isArray(job.maskList)&&rewritten.some(r=>r?.mask))job.maskList=catalog.list.slice();
 }
 window.EPCEditorInk={samplePlate,processPixel,prepare};
})();

/* Validate packet pixels and bound drawing; preserve the device job contract. */
(()=>{'use strict';
function imageSize(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<24||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw Error('卷材打印图片不是有效 PNG；未生成打印包');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=view.getUint32(16),height=view.getUint32(20);
 if(!width||!height)throw Error('卷材打印图片尺寸无效');
 return {width,height};
}
function normalize(config,images,{roll=false,mode='native'}={}){
 if(!roll||mode!=='optimized')return config;
 const index=config.rollSegmentIndex,segment=config.rollSegmentSizes?.[index],dpi=config.imgQuality;
 if(!Number.isInteger(index)||index<0||!segment||!Number.isFinite(dpi)||dpi<=0||dpi>6000)throw Error('卷材当前分段尺寸未确认；未生成打印包');
 const {widthPx,heightPx}=segment;
 if(!Number.isInteger(widthPx)||!Number.isInteger(heightPx)||widthPx<=0||heightPx<=0||widthPx>32767||heightPx>32767)throw Error('卷材当前分段像素尺寸无效');
 if(!Number.isFinite(config.format_size_w)||config.format_size_w<=0||Math.abs(config.format_size_w*dpi/25.4-widthPx)>1)throw Error('卷材横向尺寸与分段像素不一致；未交换横纵尺寸');
 if(!images.length||images.some(i=>!i.width||!i.height||i.width>widthPx+1||i.height>heightPx+1))throw Error('卷材图片与分段尺寸不一致；未生成拉伸数据');
 // These are whole-job fields in the device protocol. Keep them byte-for-byte
 // semantically unchanged; a standalone desktop RIP fixture is not evidence
 // that the device expects segment-local heights here.
 return config;
}
// Clip the draw rectangle before handing it to Canvas2D. A 7.45 m image
// becomes an ~88k-pixel destination at print resolution; submitting that
// entire rectangle can repeat edge rows or lose them in the native renderer.
function boundedArgs(ctx,args){
 const [image]=args,iw=image?.naturalWidth||image?.width,ih=image?.naturalHeight||image?.height;
 if(Math.max(iw||0,ih||0)<=30000)return args;
 let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw,dh;
 if(args.length===9)[,sx,sy,sw,sh,dx,dy,dw,dh]=args;
 else if(args.length===5)[,dx,dy,dw,dh]=args;
 else if(args.length===3){[,dx,dy]=args;dw=iw;dh=ih;}else return args;
 if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||sw<=0||sh<=0||dw<=0||dh<=0)return args;
 const t=ctx.getTransform(),det=t.a*t.d-t.b*t.c;if(!Number.isFinite(det)||Math.abs(det)<1e-16)return args;
 const inv=(x,y)=>({x:(t.d*(x-t.e)-t.c*(y-t.f))/det,y:(-t.b*(x-t.e)+t.a*(y-t.f))/det});
 const corners=[inv(-2,-2),inv(ctx.canvas.width+2,-2),inv(-2,ctx.canvas.height+2),inv(ctx.canvas.width+2,ctx.canvas.height+2)];
 const left=Math.max(dx,Math.min(...corners.map(p=>p.x))),right=Math.min(dx+dw,Math.max(...corners.map(p=>p.x))),top=Math.max(dy,Math.min(...corners.map(p=>p.y))),bottom=Math.min(dy+dh,Math.max(...corners.map(p=>p.y)));
 if(right<=left||bottom<=top)return null;
 const x0=Math.max(sx,Math.floor(sx+(left-dx)*sw/dw)-1),y0=Math.max(sy,Math.floor(sy+(top-dy)*sh/dh)-1),x1=Math.min(sx+sw,Math.ceil(sx+(right-dx)*sw/dw)+1),y1=Math.min(sy+sh,Math.ceil(sy+(bottom-dy)*sh/dh)+1);
 return [image,x0,y0,x1-x0,y1-y0,dx+(x0-sx)*dw/sw,dy+(y0-sy)*dh/sh,(x1-x0)*dw/sw,(y1-y0)*dh/sh];
}
async function render(obj,ctx,canvas,draw){
 if(window.__EPC_PRINT_PIPELINE?.mode!=='optimized'||!ctx?.getTransform)return draw();
 const own=Object.getOwnPropertyDescriptor(ctx,'drawImage'),original=ctx.drawImage;
 ctx.drawImage=function(...args){const bounded=boundedArgs(this,args);if(bounded)return original.apply(this,bounded);};
 try{return await draw();}finally{if(own)Object.defineProperty(ctx,'drawImage',own);else delete ctx.drawImage;}
}
const preparedImages=new WeakSet();
function order(cuts,sizes){
 if(!Array.isArray(cuts)||!cuts.length||cuts.some(c=>!Number.isFinite(c.bgHeightCutTop)||!Number.isFinite(c.bgCutHeight)||c.bgCutHeight<=0))throw Error('卷材分段列表无效');
 if(sizes&&(!Array.isArray(sizes)||sizes.length!==cuts.length))throw Error('卷材分段与像素尺寸数量不一致');
 const pairs=cuts.map((cut,i)=>({cut:{...cut},size:sizes?{...sizes[i]}:null})).sort((a,b)=>b.cut.bgHeightCutTop-a.cut.bgHeightCutTop);
 return {cuts:pairs.map(p=>p.cut),sizes:sizes?pairs.map(p=>p.size):undefined};
}
function prepareCanvas(canvas){
 const visit=obj=>{
  if(obj?.type==='image'&&Math.max(obj.pixelWidth||obj.width||0,obj.pixelHeight||obj.height||0)>30000&&!preparedImages.has(obj)&&typeof obj._renderFill==='function'){
   preparedImages.add(obj);const fill=obj._renderFill;
   obj._renderFill=function(ctx){
    if(window.__EPC_PRINT_PIPELINE?.mode!=='optimized')return fill.call(this,ctx);
    const own=Object.getOwnPropertyDescriptor(ctx,'drawImage'),original=ctx.drawImage;
    ctx.drawImage=function(...args){const bounded=boundedArgs(this,args);if(bounded)return original.apply(this,bounded);};
    try{return fill.call(this,ctx);}finally{if(own)Object.defineProperty(ctx,'drawImage',own);else delete ctx.drawImage;}
   };
  }
  for(const child of obj?._objects||[])visit(child);
 };
 canvas.getObjects().forEach(visit);return canvas;
}
window.EPCRollPacket={imageSize,normalize,boundedArgs,render,prepareCanvas,order};
})();

/* Native split-print menu: choose data generation only, never replace relief. */
(()=>{'use strict';
function create({host,relief,status}){
 let disposed=false,observer=null,root=null,frame=0,pillOwner=null,pillStyle=null,generating=0,activeMode=null;
 const stats={started:0,finished:0,lastMode:null};
 const key=()=> 'photohub-print-pipeline:'+host.project();
 function mode(){try{return localStorage.getItem(key())==='optimized'?'optimized':'native';}catch{return 'native';}}
 function choose(value){
  if(!['native','optimized'].includes(value))throw Error('打印算法选项无效');
  if(generating||relief.running)throw Error('正在生成数据，请完成后再切换打印算法');
  localStorage.setItem(key(),value);update();
  status(value==='optimized'?'已选择超限图片优化算法：按打印段生成数据，保留现有工艺与高度图。':'已选择原版打印算法：用于普通尺寸，保留现有工艺与高度图。');
  return {mode:value};
 }
 function begin(){if(!generating)activeMode=mode();generating++;stats.started++;stats.lastMode=activeMode;update();return activeMode;}
 function end(){generating=Math.max(0,generating-1);stats.finished++;if(!generating)activeMode=null;update();}
 function update(){
  if(!root?.isConnected)return;const selected=activeMode||mode();
  for(const button of root.querySelectorAll('[data-ph-algorithm]')){
   const checked=button.dataset.phAlgorithm===selected;button.disabled=!!generating||relief.running;button.setAttribute('aria-checked',String(checked));const mark=button.querySelector('[data-check]'),text=checked?'✓':'';if(mark.textContent!==text)mark.textContent=text;
  }
  const label=root.querySelector('[data-algorithm-state]'),text=generating?'正在生成打印数据':'打印数据生成（不改变工艺）';if(label.textContent!==text)label.textContent=text;
 }
 function attach(){
  frame=0;if(disposed)return;
  const pill=document.querySelector('div[class*="_printContourPill_"]');
  if(!pill){root?.remove();return;}
  if(pillOwner!==pill){
   if(pillOwner?.isConnected)pillOwner.style.cssText=pillStyle;
   pillOwner=pill;pillStyle=pill.style.cssText;
   Object.assign(pill.style,{height:'auto',width:'max-content',minWidth:'232px',maxWidth:'calc(100vw - 24px)',maxHeight:'calc(100vh - 120px)',overflowY:'auto',right:'0',top:'auto',bottom:'calc(100% + 8px)',boxSizing:'border-box',color:'#333',background:'#fff'});
  }
  if(!root){
   root=document.createElement('div');root.id='epc-print-algorithm';root.setAttribute('role','group');root.setAttribute('aria-label','打印算法');root.style.cssText='border-top:1px solid #eee;padding-top:6px;margin-top:6px;min-width:220px;font:inherit;color:inherit';
   const label=document.createElement('div');label.dataset.algorithmState='';label.style.cssText='font-size:12px;color:#777;padding:4px 12px';root.append(label);
   for(const[value,text]of [['native','原版打印算法（普通图片）'],['optimized','超限图片优化算法']]){
    const button=document.createElement('button');button.type='button';button.dataset.phAlgorithm=value;button.setAttribute('role','menuitemradio');
    button.style.cssText='display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:inherit;font:inherit;text-align:left;padding:10px 12px;cursor:pointer;border-radius:6px';
    const mark=document.createElement('span');mark.dataset.check='';mark.style.cssText='display:inline-block;width:16px';button.append(mark,document.createTextNode(text));
    button.onmouseenter=()=>button.style.background='#f5f5f5';button.onmouseleave=()=>button.style.background='transparent';
    button.onclick=e=>{e.preventDefault();e.stopPropagation();try{choose(value);}catch(error){status(error.message);}};root.append(button);
   }
  }
  const sample=pill.querySelector('button:not([data-ph-algorithm])');for(const button of root.querySelectorAll('button'))if(sample)button.className=sample.className;
  if(root.parentElement!==pill)pill.append(root);update();
 }
 function schedule(){if(!disposed&&!frame)frame=requestAnimationFrame(attach);}
 const guard=e=>{if((generating||relief.running)&&e.target.closest?.('button[class*="_printButtonMain_"],button[class*="_ButtonPreview_"],button[class*="_printContourMenuItem_"]:not([data-ph-algorithm])')){e.preventDefault();e.stopImmediatePropagation();status('正在生成数据，请完成后再预览或打印。');}};
 const controller={choose,mode,begin,end,stats,get busy(){return !!generating;},get modeValue(){return activeMode||mode();},install,dispose};
 function install(){window.__EPC_PRINT_PIPELINE={get mode(){return controller.modeValue;},begin,end,stats};document.addEventListener('click',guard,true);observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});attach();}
 function dispose(){disposed=true;observer?.disconnect();cancelAnimationFrame(frame);document.removeEventListener('click',guard,true);root?.remove();if(pillOwner?.isConnected)pillOwner.style.cssText=pillStyle;if(window.__EPC_PRINT_PIPELINE?.begin===begin)delete window.__EPC_PRINT_PIPELINE;}
 return controller;
}
window.EPCPrintAlgorithm={create};
})();

/* Preserve the supplied raster bytes; import must not require an export canvas. */
(()=>{'use strict';
async function prepare(file,api){
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const mime=bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47?'image/png':bytes[0]===0xff&&bytes[1]===0xd8?'image/jpeg':String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':null;
 if(!mime)throw Error('请选择 PNG、JPEG 或 WebP 图片；文件未修改');
 const blob=new Blob([file],{type:mime}),url=URL.createObjectURL(blob);
 try{
  const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('原始图片读取失败'));reader.readAsDataURL(blob);});
  if(typeof dataUrl!=='string'||!dataUrl.startsWith('data:'+mime+';base64,'))throw Error('原始图片读取失败；未缩小图片');
  const fileName=file.name||'PhotoHub.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[mime]);
  if(api)return api('/raster/prepare',{dataUrl,fileName});
  // Chromium can reject decode() on a drawable 51k JPEG. Read intrinsic
  // dimensions from the load event and retain the exact original byte stream.
  const image=new Image();
  await new Promise((resolve,reject)=>{
   image.onload=resolve;
   image.onerror=()=>reject(Error('原图无法读取，请检查文件是否完整'));
   image.src=url;
  });
  const width=image.naturalWidth,height=image.naturalHeight;
  if(!width||!height)throw Error('原图尺寸无效');
  return {dataUrl,width,height,fileName,singleObject:true};
 }finally{URL.revokeObjectURL(url);}
}
window.EPCImageImport={prepare};
})();

/* Direct eufyMake canvas raster editing; no external editor window. */
(() => {
 'use strict';
 const sig=o=>JSON.stringify([o.id,o._cacheHash,o.width,o.height,o.left,o.top,o.scaleX,o.scaleY,o.angle,o.skewX,o.skewY,o.flipX,o.flipY,o.cropX,o.cropY,o.opacity]);
 function inverse(m,p){const d=m[0]*m[3]-m[1]*m[2];if(!Number.isFinite(d)||Math.abs(d)<1e-12)throw Error('图片变换不可逆。');return{x:(m[3]*(p.x-m[4])-m[2]*(p.y-m[5]))/d,y:(-m[1]*(p.x-m[4])+m[0]*(p.y-m[5]))/d};}
 function create({editor,host,status=()=>{},save=async()=>{},onOptionsChange=()=>{}}){
  const ops=window.EPCRasterOps;
  let state=null,starting=null,previewing=false,tool='brush',options={color:'#000000',color2:'#ffffff',size:20,opacity:1,tolerance:24,contiguous:true,selectionMode:'replace'},working=false,preparation=0,requestedMask=false;
  const say=s=>status(s);
  function begin(){if(state)return Promise.resolve(state);if(!starting)starting=prepare().finally(()=>{starting=null;});return starting;}
  async function prepare(){if(state)return state;const generation=preparation,ed=editor(),o=ed?.canvas?.getActiveObject();if(!o||o.type!=='image'||!ed.canvas.getObjects().includes(o))throw Error('请选中一张普通图片。');
   if(o.group||o._parentId||o.clipPath||o.cropX||o.cropY||(o.cropPath&&o.cropKey!=='free')||o.filters?.length||o.isCanvasTexture||o._isTextureGroup||o._isOutlineTag||/workspace/i.test(o.id||''))throw Error('此工具暂不支持分组、裁切、蒙版、滤镜或工艺层图片；请先准备普通图片。');
   const initialSignature=sig(o),initialProject=host.project?.();let src=o._epcRawElement||await host.original(o);const layerDoc=await window.EPCLayerDocument?.read(src);let baseImage=null;if(layerDoc){src=await EPCLayerDocument.image(layerDoc.base);}if(requestedMask){baseImage=src;src=layerDoc?.mask?await EPCLayerDocument.image(layerDoc.mask):null;if(!src){src=ops.canvas(baseImage.naturalWidth||baseImage.width,baseImage.naturalHeight||baseImage.height);const x=src.getContext('2d');x.fillStyle='white';x.fillRect(0,0,src.width,src.height);}}const w=src?.naturalWidth||src?.width,h=src?.naturalHeight||src?.height;if(sig(o)!==initialSignature||host.project?.()!==initialProject)throw Error('读取期间原图或项目已变化，请重试。');if(!w||!h)throw Error('无法读取原图。');if(o.cropPath&&(o.width!==w||o.height!==h))throw Error('此图片存在裁切区域，请先准备未裁切的普通图片。');if((o.pixelWidth&&w<o.pixelWidth)||(o.pixelHeight&&h<o.pixelHeight))throw Error('原图缓存不可用，拒绝编辑低清预览。');
   if(generation!==preparation)throw Error('已取消图片读取');
   const buffer=document.createElement('canvas');buffer.width=w;buffer.height=h;const context=buffer.getContext('2d',{willReadFrequently:true});if(!context)throw Error('无法分配原图内存。');context.drawImage(src,0,0);context.getImageData(0,0,1,1);
   const overlay=document.createElement('canvas');overlay.dataset.epcRaster='true';overlay.style.cssText='position:fixed;z-index:2147482500;touch-action:none;cursor:crosshair';document.body.append(overlay);
   state={ed,o,buffer,context,overlay,layerDoc,baseImage,maskEditor:requestedMask,signature:sig(o),project:host.project?.(),dirty:false,down:false,last:null,selection:null,history:[],future:[],captures:new Set(),origin:null,cloneOffset:null,gesture:null};
   const current=state;const syncMenu=()=>{if(state!==current)return;const open=[...document.querySelectorAll('div[class*="_menu_div_"]')].some(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none');const z=open?'1':'2147482500';if(overlay.style.zIndex!==z)overlay.style.zIndex=z;};current.menuObserver=new MutationObserver(syncMenu);current.menuObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','hidden']});syncMenu();
   overlay.addEventListener('pointerdown',down);for(const type of ['pointerdown','pointerup','mousedown','mouseup','contextmenu'])overlay.addEventListener(type,forwardRight);overlay.addEventListener('pointermove',move);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',abortGesture,true);window.addEventListener('blur',abortGesture);overlay.addEventListener('lostpointercapture',abortGesture);document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',preview);window.addEventListener('scroll',preview,true);ed.canvas.on?.('after:render',preview);preview();return state;
  }
  function check(){const s=state;if(!s)throw Error('请先选择绘制工具。');if(editor()!==s.ed||!s.ed.canvas.getObjects().includes(s.o)||sig(s.o)!==s.signature||host.project?.()!==s.project)throw Error('原图或打印项目已变化，请取消编辑后重新开始。');return s;}
  function point(event){const s=check(),c=s.ed.canvas,r=c.upperCanvasEl.getBoundingClientRect();if(!r.width||!r.height)throw Error("画布不可见");const p=inverse(c.viewportTransform,{x:(event.clientX-r.left)*c.width/r.width,y:(event.clientY-r.top)*c.height/r.height}),q=inverse(s.o.calcTransformMatrix(),p);return{x:(q.x+s.o.width/2)*s.buffer.width/s.o.width,y:(q.y+s.o.height/2)*s.buffer.height/s.o.height};}
  function inside(p,s){if(p.x<0&&p.x>-1e-7)p.x=0;if(p.y<0&&p.y>-1e-7)p.y=0;return p.x>=0&&p.y>=0&&p.x<s.buffer.width&&p.y<s.buffer.height;}
  function preview(){if(!state||previewing)return;previewing=true;const s=state,c=s.ed.canvas,r=c.lowerCanvasEl.getBoundingClientRect(),el=s.overlay;el.style.left=r.left+'px';el.style.top=r.top+'px';el.style.width=r.width+'px';el.style.height=r.height+'px';el.width=c.lowerCanvasEl.width;el.height=c.lowerCanvasEl.height;const ctx=el.getContext('2d'),old=s.o._render,caching=s.o.objectCaching,dirty=s.o.dirty;try{s.o.objectCaching=false;s.o._render=function(ctx){if(s.maskEditor){const maskPreview=s.maskPreview||(s.maskPreview=ops.canvas(s.buffer.width,s.buffer.height)),mx=maskPreview.getContext('2d');mx.globalCompositeOperation='source-over';mx.clearRect(0,0,maskPreview.width,maskPreview.height);mx.drawImage(s.baseImage,0,0);mx.globalCompositeOperation='destination-in';mx.drawImage(s.buffer,0,0);ctx.drawImage(maskPreview,-this.width/2,-this.height/2,this.width,this.height);}else ctx.drawImage(s.buffer,-this.width/2,-this.height/2,this.width,this.height);if(s.tint)ctx.drawImage(s.tint,-this.width/2,-this.height/2,this.width,this.height);if(s.gesture&&["select-rect","select-ellipse","lasso","gradient"].includes(s.gesture.tool)){const g=s.gesture;ctx.save();ctx.translate(-this.width/2,-this.height/2);ctx.scale(this.width/s.buffer.width,this.height/s.buffer.height);ctx.strokeStyle="#008ad8";ctx.lineWidth=1/(c.getZoom?.()||1)*s.buffer.width/this.width;ctx.beginPath();if(g.tool==="select-rect")ctx.rect(g.start.x,g.start.y,g.end.x-g.start.x,g.end.y-g.start.y);else if(g.tool==="select-ellipse")ctx.ellipse((g.start.x+g.end.x)/2,(g.start.y+g.end.y)/2,Math.abs(g.end.x-g.start.x)/2,Math.abs(g.end.y-g.start.y)/2,0,0,Math.PI*2);else{ctx.moveTo(g.start.x,g.start.y);for(const p of g.points)ctx.lineTo(p.x,p.y);ctx.lineTo(g.end.x,g.end.y);}ctx.stroke();ctx.restore();}};ctx.setTransform(el.width/c.width,0,0,el.height/c.height,0,0);c.renderCanvas(ctx,c.getObjects());}finally{s.o._render=old;s.o.objectCaching=caching;s.o.dirty=dirty;previewing=false;}}
  function current(s){try{return state===s&&check()===s;}catch{return false;}}
  function remember(){const s=check(),bytes=s.buffer.width*s.buffer.height*5;if(bytes>192*1024*1024)throw Error('此图过大，无法分配本次编辑撤销内存；未修改图片');const entry={image:s.context.getImageData(0,0,s.buffer.width,s.buffer.height),mask:s.selection?.slice()||null,dirty:s.dirty};s.history.push(entry);s.future=[];const count=Math.max(1,Math.min(12,Math.floor(192*1024*1024/bytes)));while(s.history.length>count)s.history.shift();}
  function setSelection(mask){const s=check();s.selection=mask;s.mask=mask?ops.maskCanvas(mask,s.buffer.width,s.buffer.height):null;s.tint=mask?ops.maskCanvas(mask,s.buffer.width,s.buffer.height,true):null;preview();}
  function undo(redo=false){if(working)throw Error('请等待当前处理结束');const s=check(),from=redo?s.future:s.history,to=redo?s.history:s.future;if(!from.length)return false;const entry=from.pop();to.push({image:s.context.getImageData(0,0,s.buffer.width,s.buffer.height),mask:s.selection?.slice()||null,dirty:s.dirty});s.context.putImageData(entry.image,0,0);s.dirty=entry.dirty;setSelection(entry.mask);return true;}
  function clipScratch(s,scratch,x=0,y=0){if(s.mask){const c=scratch.getContext('2d');c.globalCompositeOperation='destination-in';c.drawImage(s.mask,-x,-y);c.globalCompositeOperation='source-over';}}
  function stamp(a,b){const s=check(),radius=options.size/2+2;
   const x=Math.max(0,Math.floor(Math.min(a.x,b.x)-radius)),y=Math.max(0,Math.floor(Math.min(a.y,b.y)-radius));
   const right=Math.min(s.buffer.width,Math.ceil(Math.max(a.x,b.x)+radius)),bottom=Math.min(s.buffer.height,Math.ceil(Math.max(a.y,b.y)+radius));if(right<=x||bottom<=y)return;
   const patch=ops.canvas(right-x,bottom-y),ctx=patch.getContext('2d');ctx.translate(-x,-y);ctx.strokeStyle=s.maskEditor?'#ffffff':options.color;ctx.fillStyle=s.maskEditor?'#ffffff':options.color;ctx.lineWidth=options.size;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.beginPath();ctx.arc(b.x,b.y,options.size/2,0,Math.PI*2);ctx.fill();ctx.setTransform(1,0,0,1,0,0);
   if(tool==='clone'||tool==='heal'){
    if(!s.cloneOffset)throw Error('先按 Alt 并点击图片，设置取样点');
    ctx.globalCompositeOperation='source-in';ctx.drawImage(s.cloneSource,-s.cloneOffset.x-x,-s.cloneOffset.y-y);ctx.globalCompositeOperation='source-over';
    if(tool==='heal'){
     // Sampled healing: local mean matching, not content-aware generation.
     const dest=s.context.getImageData(x,y,patch.width,patch.height),src=ctx.getImageData(0,0,patch.width,patch.height);let count=0;const delta=[0,0,0];
     for(let i=0;i<src.data.length;i+=4)if(src.data[i+3]&&dest.data[i+3]){count++;for(let k=0;k<3;k++)delta[k]+=dest.data[i+k]-src.data[i+k];}
     if(count)for(let i=0;i<src.data.length;i+=4)for(let k=0;k<3;k++)src.data[i+k]+=delta[k]/count;ctx.putImageData(src,0,0);
    }
   }
   clipScratch(s,patch,x,y);s.context.save();s.context.globalAlpha=options.opacity;s.context.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';s.context.drawImage(patch,x,y);s.context.restore();patch.width=patch.height=0;s.dirty=true;preview();
  }
  async function region(p,fillMode=false){const s=check();working=true;try{const image=s.context.getImageData(0,0,s.buffer.width,s.buffer.height),mask=await ops.flood(image.data,image.width,image.height,p.x,p.y,options.tolerance,options.contiguous,()=>current(s));if(!current(s))return;remember();if(fillMode){const paint=ops.maskCanvas(mask,image.width,image.height),c=paint.getContext('2d');c.globalCompositeOperation='source-in';c.fillStyle=options.color;c.fillRect(0,0,paint.width,paint.height);clipScratch(s,paint);s.context.save();s.context.globalAlpha=options.opacity;s.context.drawImage(paint,0,0);s.context.restore();s.dirty=true;preview();}else{setSelection(ops.combine(s.selection,mask,options.selectionMode));say('蓝色覆盖表示像素选区；绘画、填充和调整仅影响选区。');}}finally{working=false;}}
  function capture(s,e){try{s.overlay.setPointerCapture(e.pointerId);s.captures.add(e.pointerId);}catch{}}
  function release(s){const ids=[...s.captures];s.captures.clear();for(const id of ids)try{if(s.overlay.hasPointerCapture(id))s.overlay.releasePointerCapture(id);}catch{}}
  function abortGesture(){if(!state)return;const s=state;s.down=false;s.last=null;s.gesture=null;release(s);preview();}
  function visibility(){if(document.hidden)abortGesture();}
  function down(e){if(working||e.button!==0)return;try{const s=check(),p=point(e);if(!inside(p,s))return;e.preventDefault();
   if((tool==='clone'||tool==='heal')&&e.altKey){s.origin=p;s.cloneOffset=null;say('已设置取样点；在目标位置拖动绘制。');return;}
   if(tool==='eyedropper'){const v=s.context.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;options.color='#'+Array.from(v.slice(0,3),x=>x.toString(16).padStart(2,'0')).join('');onOptionsChange({...options});return;}
   if(tool==='wand'||tool==='fill'){region(p,tool==='fill').catch(error=>say(error.message));return;}
   if(['clone','heal'].includes(tool)){if(!s.origin)throw Error('先按 Alt 并点击图片，设置取样点');s.cloneOffset={x:s.origin.x-p.x,y:s.origin.y-p.y};s.cloneSource=ops.canvas(s.buffer.width,s.buffer.height);s.cloneSource.getContext('2d').drawImage(s.buffer,0,0);}
   remember();capture(s,e);s.down=true;s.last=p;s.gesture={tool,start:p,end:p,points:[p]};if(['brush','eraser','clone','heal'].includes(tool))stamp(p,p);
  }catch(error){abortGesture();say(error.message);}}
  function move(e){if(!state?.down||working)return;if(!(e.buttons&1)){abortGesture();return;}try{const s=check(),p=point(e);s.gesture.end=p;if(tool==='lasso'){if(s.gesture.points.length>=20000)throw Error('套索节点过多，请分段选择');s.gesture.points.push(p);}if(['brush','eraser','clone','heal'].includes(tool))stamp(s.last,p);else preview();s.last=p;}catch(error){abortGesture();say(error.message);}}
  function up(e){if(!state)return;const s=state;if(e&&e.button!==0)return;const g=s.gesture;s.down=false;s.last=null;s.gesture=null;release(s);if(!g)return;try{check();if(['select-rect','select-ellipse','lasso'].includes(g.tool)){
   const c=ops.canvas(s.buffer.width,s.buffer.height),ctx=c.getContext('2d');ctx.fillStyle='white';ctx.beginPath();const x=Math.min(g.start.x,g.end.x),y=Math.min(g.start.y,g.end.y),w=Math.abs(g.end.x-g.start.x),h=Math.abs(g.end.y-g.start.y);
   if(g.tool==='select-rect')ctx.rect(x,y,w,h);else if(g.tool==='select-ellipse')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);else{ctx.moveTo(g.start.x,g.start.y);for(const p of g.points)ctx.lineTo(p.x,p.y);ctx.closePath();}ctx.fill();setSelection(ops.combine(s.selection,ops.maskFromCanvas(c),options.selectionMode));
  }else if(g.tool==='gradient'){
   if(Math.hypot(g.end.x-g.start.x,g.end.y-g.start.y)<.5)return;const c=ops.canvas(s.buffer.width,s.buffer.height),ctx=c.getContext('2d'),grad=ctx.createLinearGradient(g.start.x,g.start.y,g.end.x,g.end.y);grad.addColorStop(0,options.color);grad.addColorStop(1,options.color2);ctx.fillStyle=grad;ctx.fillRect(0,0,c.width,c.height);clipScratch(s,c);s.context.save();s.context.globalAlpha=options.opacity;s.context.drawImage(c,0,0);s.context.restore();s.dirty=true;
  }preview();}catch(error){say(error.message);}}
  async function selection(operation,p={}){if(working)throw Error('请等待处理完成');const s=await begin();check();remember();const w=s.buffer.width,h=s.buffer.height;
   if(operation==='all')setSelection(new Uint8ClampedArray(w*h).fill(255));
   else if(operation==='none')setSelection(null);
   else if(operation==='invert'){const m=s.selection?.slice()||new Uint8ClampedArray(w*h).fill(255);for(let i=0;i<m.length;i++)m[i]=255-m[i];setSelection(m);}
   else if(operation==='feather'){if(!s.mask)throw Error('请先创建像素选区');const radius=Number(p.radius??3);if(!Number.isFinite(radius)||radius<0||radius>100)throw Error('羽化半径须为 0–100 像素');const c=ops.canvas(w,h),ctx=c.getContext('2d');ctx.filter=`blur(${radius}px)`;ctx.drawImage(s.mask,0,0);setSelection(ops.maskFromCanvas(c));}
   else if(['delete','fill','cutout'].includes(operation)){if(!s.mask)throw Error('请先创建像素选区');s.context.save();if(operation==='cutout'){s.context.globalCompositeOperation='destination-in';s.context.drawImage(s.mask,0,0);}else{const c=ops.canvas(w,h),ctx=c.getContext('2d');ctx.drawImage(s.mask,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=options.color;ctx.fillRect(0,0,w,h);s.context.globalCompositeOperation=operation==='delete'?'destination-out':'source-over';s.context.globalAlpha=operation==='delete'?1:options.opacity;s.context.drawImage(c,0,0);}s.context.restore();s.dirty=true;preview();}
   else throw Error('未知选区操作');
  }
  async function adjust(operation,params={}){if(working)throw Error('请等待处理完成');const s=await begin();check();working=true;try{remember();const original=s.context.getImageData(0,0,s.buffer.width,s.buffer.height);let result;
   if(operation==='blur'){const radius=Number(params.radius??2);if(!Number.isFinite(radius)||radius<0||radius>40)throw Error('模糊半径须为 0–40 原图像素');const c=ops.canvas(s.buffer.width,s.buffer.height),ctx=c.getContext('2d');ctx.filter=`blur(${radius}px)`;ctx.drawImage(s.buffer,0,0);result=ctx.getImageData(0,0,c.width,c.height);}
   else result=await ops.filter(new ImageData(new Uint8ClampedArray(original.data),original.width,original.height),operation,params,()=>current(s));
   if(!current(s))return;
   if(s.selection)for(let i=0;i<s.selection.length;i++){const a=s.selection[i]/255;for(let k=0;k<4;k++)result.data[i*4+k]=original.data[i*4+k]*(1-a)+result.data[i*4+k]*a;}
   s.context.putImageData(result,0,0);s.dirty=true;preview();
  }finally{working=false;}}

  function forwardRight(event){
   if(!state||(event.button!==2&&event.type!=='contextmenu'))return;
   const s=state,target=s.ed.canvas.upperCanvasEl;if(!target)return;
   event.preventDefault();event.stopPropagation();
   const init={bubbles:true,cancelable:true,composed:true,clientX:event.clientX,clientY:event.clientY,screenX:event.screenX,screenY:event.screenY,button:event.button,buttons:event.buttons,ctrlKey:event.ctrlKey,shiftKey:event.shiftKey,altKey:event.altKey,metaKey:event.metaKey,pointerId:event.pointerId,pointerType:event.pointerType||'mouse',isPrimary:event.isPrimary};
   target.dispatchEvent(event.type.startsWith('pointer')?new PointerEvent(event.type,init):new MouseEvent(event.type,init));
   // Cancelling pointerdown suppresses the browser's compatibility mouse events.
   // Recreate those events explicitly, and retain the matching pointerup even when
   // the native context menu temporarily lowers the editing overlay.
   if(event.type==='pointerdown'){
    target.dispatchEvent(new MouseEvent('mousedown',init));
    try{s.overlay.setPointerCapture(event.pointerId);}catch{}
   }
   if(event.type==='pointerup')target.dispatchEvent(new MouseEvent('mouseup',init));
  }

  function cancel(){preparation++;abortGesture();if(state){state.menuObserver?.disconnect();state.ed.canvas.off?.('after:render',preview);state.overlay.remove();state=null;window.removeEventListener('resize',preview);window.removeEventListener('scroll',preview,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',abortGesture,true);window.removeEventListener('blur',abortGesture);document.removeEventListener('visibilitychange',visibility);}say('已退出图片编辑。');}
  async function activate(name){const maskMode=name.startsWith('mask-');if(maskMode)name=name.slice(5);if(state&&state.maskEditor!==maskMode)await finish();requestedMask=maskMode;if(!['brush','eraser','eyedropper','fill','wand','select-rect','select-ellipse','lasso','gradient','clone','heal'].includes(name))throw Error('未知绘制工具。');if(working)throw Error('请等待处理完成');await begin();check();abortGesture();tool=name;say(state.maskEditor?'蒙版编辑：画笔显示原图，橡皮隐藏原图；完成后保留可编辑蒙版。':state.layerDoc?'正在编辑原始像素；完成后会重新应用已保存的蒙版和图层调整。':'直接在画布图片上操作；完成后点击应用，取消可放弃修改。');}
  async function finish(){if(working)throw Error('正在应用图片。');const s=check();if(!s.dirty){cancel();return false;}working=true;try{let dataUrl=s.buffer.toDataURL('image/png');if(s.layerDoc||s.maskEditor){const doc=s.layerDoc||EPCLayerDocument.defaults((()=>{const c=ops.canvas(s.baseImage.naturalWidth||s.baseImage.width,s.baseImage.naturalHeight||s.baseImage.height);c.getContext('2d').drawImage(s.baseImage,0,0);return c.toDataURL('image/png');})());if(s.maskEditor){doc.mask=dataUrl;doc.maskEnabled=true;}else doc.base=dataUrl;const rendered=await EPCLayerDocument.render(doc);dataUrl=await EPCLayerDocument.encode(rendered,doc);rendered.width=rendered.height=0;}if(!dataUrl.startsWith('data:image/png;base64,'))throw Error('图片超出浏览器导出能力。');await save(dataUrl);check();const command=await EPCLayerDocument.replace({ed:s.ed,host,o:s.o,src:dataUrl});if(!command?.newHash)throw Error('宿主未确认替换成功，请检查项目。');cancel();say('图片已应用，可使用 eufyMake 撤销。');return true;}finally{working=false;}}
  return{activate,adjust,selection,undo,finish,cancel,exportSelection:()=>state?.mask?.toDataURL('image/png')||null,isBusy:()=>working,hasSelection:()=>!!state?.selection,setOptions(next){const merged={...options,...next};if(!Number.isFinite(Number(merged.size))||merged.size<.1||merged.size>4096||!Number.isFinite(Number(merged.opacity))||merged.opacity<0||merged.opacity>1||!/^#[\da-f]{6}$/i.test(merged.color))throw Error('画笔参数无效。');if(!Number.isFinite(Number(merged.tolerance))||merged.tolerance<0||merged.tolerance>255||!/^#[\da-f]{6}$/i.test(merged.color2)||!['replace','add','subtract','intersect'].includes(merged.selectionMode))throw Error('选区参数无效');options={...merged,size:Number(merged.size),opacity:Number(merged.opacity),tolerance:Number(merged.tolerance),contiguous:!!merged.contiguous};onOptionsChange({...options});},getOptions:()=>({...options}),isActive:()=>!!state};
 }
 window.EPCRaster={create};
})();

/* Persistent adjustments and masks use the native replacement command. */
(()=>{'use strict';
function create({editor,host,raster,finish,status,save}){
 function selected(){const ed=editor(),o=ed.canvas.getActiveObject();if(!o||o.type!=='image'||o.group||o._parentId||o.cropX||o.cropY||o.filters?.length||/workspace/i.test(o.id||''))throw Error('请选择未裁切的普通图片或 PSD 图片图层');return{ed,o,project:host.project()};}
 async function documentFor(o){return EPCLayerDocument.fromElement(await host.original(o));}
 async function info(){const {o}=selected(),doc=await documentFor(o);return{adjustments:doc.adjustments,effects:doc.effects,mask:!!doc.mask,maskEnabled:doc.maskEnabled!==false,blendMode:o.globalCompositeOperation||'source-over'};}
 async function update(edit){await finish();const {ed,o,project}=selected(),doc=await documentFor(o),originalSrc=(await host.original(o)).src;await edit(doc);const canvas=await EPCLayerDocument.render(doc);try{const src=await EPCLayerDocument.encode(canvas,doc);if(editor()!==ed||host.project()!==project||!ed.canvas.getObjects().includes(o)||(await host.original(o)).src!==originalSrc)throw Error('图层或项目已变化，未应用');await save(src);const result=await EPCLayerDocument.replace({ed,host,o,src});if(!result?.newHash)throw Error('原版未确认图层更新');status('可编辑图层设置已应用，可使用原版保存和撤销。');return true;}finally{canvas.width=canvas.height=0;}}
 async function apply(v){return update(doc=>{doc.adjustments=[{operation:'brightnessContrast',params:{brightness:Number(v.brightness)/100,contrast:Number(v.contrast)/100}},{operation:'saturation',params:{amount:1+Number(v.saturation)/100}},{operation:'levels',params:{black:Number(v.black),white:Number(v.white),gamma:Number(v.gamma)}},{operation:'curves',params:{q1:Number(v.q1),q2:Number(v.q2),q3:Number(v.q3)}}];doc.effects={stroke:Number(v.stroke),strokeColor:v.strokeColor,shadow:Number(v.shadow),shadowX:Number(v.shadowX),shadowY:Number(v.shadowY),shadowColor:v.shadowColor,shadowOpacity:Number(v.shadowOpacity)/100};});}
 async function mask(operation){const selectedMask=operation==='selection'?raster.exportSelection():null;if(operation==='selection'&&!selectedMask)throw Error('请先建立像素选区');return update(async doc=>{if(operation==='selection')doc.mask=selectedMask;else if(operation==='remove')doc.mask=null;else if(operation==='toggle')doc.maskEnabled=doc.maskEnabled===false;else if(operation==='invert'){if(!doc.mask)throw Error('此图层还没有蒙版');const im=await EPCLayerDocument.image(doc.mask),c=EPCRasterOps.canvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height);for(let i=3;i<d.data.length;i+=4)d.data[i]=255-d.data[i];x.putImageData(d,0,0);doc.mask=c.toDataURL('image/png');}else throw Error('未知蒙版操作');});}
 async function reset(){return update(doc=>{doc.adjustments=[];doc.effects=EPCLayerDocument.defaults('').effects;});}
 async function blend({mode}){const modes=['source-over','multiply','screen','overlay','darken','lighten','color-dodge','color-burn','hard-light','soft-light','difference','exclusion','hue','saturation','color','luminosity'];if(!modes.includes(mode))throw Error('未知混合模式');await finish();const {ed,o}=selected();const result=await ed.executeCommand('propertyCommand',{ids:[o.id],properties:['globalCompositeOperation'],oldValues:{[o.id]:[o.globalCompositeOperation||'source-over']},newValues:{[o.id]:[mode]}});if(!result||o.globalCompositeOperation!==mode)throw Error('原版未确认混合模式');ed.canvas.requestRenderAll();status('混合模式已应用，可使用原版撤销。');}
 return{info,apply,mask,reset,blend};
}
window.EPCLayerControls={create};})();

/* Color segmentation only chooses membership. Output keeps the source RGBA. */
(()=>{'use strict';
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
const distance=(a,b)=>(a[0]-b[0])**2*.2126+(a[1]-b[1])**2*.7152+(a[2]-b[2])**2*.0722;
async function segment(data,width,height,{colors=6,connected=true,minArea=16,maxRegions=32,valid=()=>true}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16*1024*1024||data.length!==width*height*4)throw Error('色块拆分目前支持不超过 1600 万像素的原图，未缩小图片');
 if(!Number.isInteger(colors)||colors<2||colors>16||!Number.isInteger(minArea)||minArea<1||!Number.isInteger(maxRegions)||maxRegions<colors||maxRegions>128)throw Error('色块拆分参数无效');
 const check=async()=>{await pause();if(!valid())throw Error('项目或图片已变化，拆分已取消');};
 const n=width*height,hist=new Map(),keys=new Uint16Array(n);
 for(let i=0;i<n;i++){const p=i*4,key=(data[p]>>3)<<10|(data[p+1]>>3)<<5|data[p+2]>>3;keys[i]=key;if(data[p+3]){const b=hist.get(key)||[0,0,0,0];for(let c=0;c<3;c++)b[c]+=data[p+c]*data[p+3];b[3]+=data[p+3];hist.set(key,b);}if(i&&i%131072===0)await check();}
 const bins=[...hist.entries()].map(([key,b])=>({key,weight:b[3],rgb:b.slice(0,3).map(v=>v/b[3])})).sort((a,b)=>b.weight-a.weight||a.key-b.key);
 if(!bins.length)throw Error('图片完全透明，没有可拆分色块');
 const palette=[bins[0].rgb.slice()];
 while(palette.length<Math.min(colors,bins.length)){let best=null,score=-1;for(const b of bins){const s=Math.min(...palette.map(p=>distance(p,b.rgb)))*b.weight;if(s>score){score=s;best=b;}}if(score<=0)break;palette.push(best.rgb.slice());}
 const nearest=rgb=>{let at=0,best=Infinity;for(let c=0;c<palette.length;c++){const d=distance(rgb,palette[c]);if(d<best){best=d;at=c;}}return at;};
 for(let iteration=0;iteration<8;iteration++){const sums=palette.map(()=>[0,0,0,0]);for(const b of bins){const s=sums[nearest(b.rgb)];for(let c=0;c<3;c++)s[c]+=b.rgb[c]*b.weight;s[3]+=b.weight;}sums.forEach((s,i)=>{if(s[3])palette[i]=s.slice(0,3).map(v=>v/s[3]);});await check();}
 const lookup=new Uint8Array(32768);for(const b of bins)lookup[b.key]=nearest(b.rgb);
 const labels=new Uint16Array(n),regions=[];
 if(!connected){for(let c=0;c<palette.length;c++)regions.push({id:c+1,color:palette[c].map(Math.round),pixels:0});for(let i=0;i<n;i++){if(data[i*4+3]){labels[i]=lookup[keys[i]]+1;regions[labels[i]-1].pixels++;}if(i&&i%131072===0)await check();}}
 else{
  const queue=new Uint32Array(n),seen=new Uint8Array(n),components=[];
  // Remember at most maxRegions candidate components. Tiny regions go to a
  // same-color remainder layer; every visible pixel is retained exactly once.
  for(let i=0;i<n;i++){if(!data[i*4+3]||seen[i])continue;const color=lookup[keys[i]],component={seed:i,color,count:0};let read=0,write=1;queue[0]=i;seen[i]=1;
   const push=j=>{if(!seen[j]&&data[j*4+3]&&lookup[keys[j]]===color){seen[j]=1;queue[write++]=j;}};
   while(read<write){const p=queue[read++],x=p%width;if(x)push(p-1);if(x+1<width)push(p+1);if(p>=width)push(p-width);if(p+width<n)push(p+width);if(read%131072===0)await check();}
   component.count=write;if(write>=minArea){components.push(component);components.sort((a,b)=>b.count-a.count||a.seed-b.seed);if(components.length>maxRegions-palette.length)components.pop();}if(i%131072===0)await check();
  }
  const selected=new Map(components.map((c,i)=>[c.seed,i+1]));seen.fill(0);
  for(let i=0;i<n;i++){if(!data[i*4+3]||seen[i])continue;const color=lookup[keys[i]],id=selected.get(i)||components.length+color+1;let read=0,write=1;queue[0]=i;seen[i]=1;
   const push=j=>{if(!seen[j]&&data[j*4+3]&&lookup[keys[j]]===color){seen[j]=1;queue[write++]=j;}};
   while(read<write){const p=queue[read++],x=p%width;labels[p]=id;if(x)push(p-1);if(x+1<width)push(p+1);if(p>=width)push(p-width);if(p+width<n)push(p+width);if(read%131072===0)await check();}if(i%131072===0)await check();
  }
  components.forEach((c,i)=>regions.push({id:i+1,color:palette[c.color].map(Math.round),pixels:c.count}));
  palette.forEach((color,c)=>regions.push({id:components.length+c+1,color:color.map(Math.round),pixels:0,remainder:true}));
  for(let i=0;i<n;i++){if(labels[i]>components.length)regions[labels[i]-1].pixels++;if(i&&i%131072===0)await check();}
 }
 const visible=regions.filter(r=>r.pixels),boxes=new Map(visible.map(r=>[r.id,{left:width,top:height,right:0,bottom:0}]));
 for(let i=0;i<n;i++){const box=boxes.get(labels[i]);if(box){const x=i%width,y=Math.floor(i/width);box.left=Math.min(box.left,x);box.top=Math.min(box.top,y);box.right=Math.max(box.right,x+1);box.bottom=Math.max(box.bottom,y+1);}if(i&&i%131072===0)await check();}
 for(const r of visible){const b=boxes.get(r.id),left=Math.max(0,b.left-2),top=Math.max(0,b.top-2);r.bounds={left,top,width:Math.min(width,b.right+2)-left,height:Math.min(height,b.bottom+2)-top};}
 await check();return {width,height,labels,regions:visible};
}
function extract(data,labels,id){if(data.length!==labels.length*4)throw Error('色块像素尺寸不一致');const out=new Uint8ClampedArray(data.length);for(let i=0;i<labels.length;i++)if(labels[i]===id)out.set(data.subarray(i*4,i*4+4),i*4);return out;}
function crop(data,labels,id,sourceWidth,bounds){const {left,top,width,height}=bounds,out=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const source=(y+top)*sourceWidth+x+left;if(labels[source]===id)out.set(data.subarray(source*4,source*4+4),(y*width+x)*4);}return out;}
function placement(o,sourceWidth,sourceHeight,bounds){
 const m=o.calcTransformMatrix(),x=((bounds.left+bounds.width/2)/sourceWidth-.5)*o.width,y=((bounds.top+bounds.height/2)/sourceHeight-.5)*o.height;
 const geometry=Object.fromEntries(['scaleX','scaleY','angle','skewX','skewY','flipX','flipY','opacity','subPrintModel','colorLayerNum','whiteLayerNum','varnishLayerNum','colorInkDensity','whiteInkDensity','varnishInkDensity'].filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
 return {...geometry,left:m[0]*x+m[2]*y+m[4],top:m[1]*x+m[3]*y+m[5],width:bounds.width*o.width/sourceWidth,height:bounds.height*o.height/sourceHeight,originX:'center',originY:'center',textureType:'',thickness:0,isRaised:false,perPixelTargetFind:true};
}
function regionConfig(o,sourceWidth,sourceHeight,bounds,region){
 const config=JSON.parse(JSON.stringify(o.customInkModeConfig||{})),planar=config.photoHubPlanarInk;
 if(planar)for(const f of Object.values(planar.fields||{}))if(f.mode==='linear'){f.a=[(f.a[0]*sourceWidth-bounds.left)/bounds.width,(f.a[1]*sourceHeight-bounds.top)/bounds.height];f.b=[(f.b[0]*sourceWidth-bounds.left)/bounds.width,(f.b[1]*sourceHeight-bounds.top)/bounds.height];}
 config.photoHubColorRegion={sourceId:o.id,id:region.id,color:region.color,sourceBounds:{...bounds}};return config;
}
const bound=new WeakSet();
function install(host){const c=host.editor()?.canvas;if(!c)return;const prepare=o=>{if(o?.customInkModeConfig?.photoHubColorRegion)o.perPixelTargetFind=true;};c.getObjects().forEach(prepare);if(!bound.has(c)){bound.add(c);c.on?.('object:added',e=>prepare(e.target));}}
function fingerprint(o){return JSON.stringify(['id','width','height','left','top','scaleX','scaleY','angle','skewX','skewY','flipX','flipY','opacity','cropX','cropY','visible','_cacheHash','_hash','textureType','thickness','customInkModeConfig'].map(k=>o[k]));}
function create({editor,host,finish,addImage,status}){
 let working=false;
 async function split({colors=6,connected=1,minArea=16}={}){
  if(working)throw Error('正在拆分色块');working=true;
  let canvas;const added=[];let ed,project,o,signature,hiding=false,oldVisible=true;
  try{await finish();ed=editor();project=host.project();o=ed.canvas.getActiveObject();
   if(!o||o.type!=='image'||o.group||o._parentId||o.clipPath||o.cropX||o.cropY||o.filters?.length||o.textureType||Number(o.thickness)>0||o.globalCompositeOperation&&o.globalCompositeOperation!=='source-over')throw Error('请选择未裁剪、未设置浮雕的普通图片；拆分后再分别设置工艺');
   const originalOrder=ed.canvas.getObjects().slice();signature=fingerprint(o);const valid=()=>editor()===ed&&host.project()===project&&ed.canvas.getObjects().includes(o)&&fingerprint(o)===signature;
   const image=await host.original(o);if(!valid())throw Error('图片已变化');const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
   if(width*height>16*1024*1024)throw Error('色块拆分目前支持不超过 1600 万像素的原图，未缩小图片');
   if(width<(o.pixelWidth||o.width)||height<(o.pixelHeight||o.height))throw Error('原图缓存未就绪，未使用缩略图拆分');
   canvas=EPCRasterOps.canvas(width,height);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const source=ctx.getImageData(0,0,width,height).data;
   status('正在识别颜色与独立连通区域…');const result=await segment(source,width,height,{colors:Number(colors),connected:!!Number(connected),minArea:Number(minArea),valid});
   if(result.regions.length<2)throw Error('只有一个色块，无需拆分');
   for(const [i,region]of result.regions.entries()){
    if(!valid())throw Error('图片或项目已变化，未继续添加');status('正在创建色块 '+(i+1)+' / '+result.regions.length+'…');
    const b=region.bounds;canvas.width=b.width;canvas.height=b.height;const pixels=ctx.createImageData(b.width,b.height);pixels.data.set(crop(source,result.labels,region.id,width,b));ctx.putImageData(pixels,0,0);const url=canvas.toDataURL('image/png');if(!url.startsWith('data:image/png;base64,'))throw Error('色块超出画布导出能力，未缩小图片');
    const geometry=placement(o,width,height,b);
    const object=await addImage(url,b.width,b.height,100,'PhotoHub-region-'+(i+1)+'.png',true,target=>{added.push(target);Object.assign(target,geometry,{_layerNameCus:'色块 '+(i+1)+(region.remainder?' · 同色余区':''),customInkModeConfig:regionConfig(o,width,height,b,region)});target.setCoords();});if(!added.includes(object))added.push(object);
   }
   const currentBase=ed.canvas.getObjects().filter(item=>!added.includes(item));if(currentBase.length!==originalOrder.length||currentBase.some((item,i)=>item!==originalOrder[i]))throw Error('画布图层顺序已变化，未继续应用');
   // Native LayerCommand.execute records a pre-applied move. Its own redo
   // performs that move and keeps the native data-object order synchronized.
   const sourceIndex=originalOrder.indexOf(o),canvasIndex={},canvasTargetIndex={};added.forEach((item,i)=>{canvasIndex[item.id]=ed.canvas.getObjects().indexOf(item);canvasTargetIndex[item.id]=sourceIndex+1+i;});
   ed.stopSaveHistory?.();try{const order=await ed.executeCommand('layerCommand',{ids:added.map(item=>item.id),index:{...canvasIndex},targetIndex:{...canvasTargetIndex},canvasIndex,canvasTargetIndex});if(!order?.redo||await order.redo()!==true)throw Error('原版未确认色块图层顺序');}finally{ed.startSaveHistory?.(true);}
   if(!valid())throw Error('源图片已变化，未隐藏');oldVisible=o.visible!==false;hiding=true;
   const command=await ed.executeCommand('propertyCommand',{ids:[o.id],properties:['visible'],oldValues:{[o.id]:[oldVisible]},newValues:{[o.id]:[false]}});
   if(!command||o.visible!==false)throw Error('原版未确认隐藏源图');ed.canvas.setActiveObject(added[0]);ed.canvas.requestRenderAll();status('已拆成 '+added.length+' 个独立色块，可选择每个图层单独设置工艺模式。原图已隐藏保留，可在图层中恢复。');return {count:added.length};
  }catch(error){
   // Follow the PSD import's rollback: remove only this operation's objects.
   if(ed&&host.project()===project){for(const last of added)if(ed.canvas.getObjects().includes(last))ed.canvas.remove(last);if(o&&ed.canvas.getObjects().includes(o)){if(hiding)o.set({visible:oldVisible});ed.canvas.setActiveObject(o);}ed.canvas.requestRenderAll();}
   throw error;
  }finally{if(canvas)canvas.width=canvas.height=0;working=false;}
 }
 return {split,get working(){return working;}};
}
window.EPCColorRegions={segment,extract,crop,placement,regionConfig,install,create};
})();
