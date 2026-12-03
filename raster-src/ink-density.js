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
