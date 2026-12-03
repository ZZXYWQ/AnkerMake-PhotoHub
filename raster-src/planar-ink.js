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
