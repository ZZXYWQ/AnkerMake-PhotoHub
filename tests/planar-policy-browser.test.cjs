const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{const page=await browser.newPage();for(const f of ['raster-src/ink-density.js','raster-src/planar-ink.js','payload/ink-layer.js'])await page.addScriptTag({path:path.resolve(f)});
 const result=await page.evaluate(async()=>{
  let mode='overlap',ignoreSemi=false;window.__EPC_COMPOSITION={sync:()=>({mode,ignoreSemi})};window.__EPC_LAYER_INK={hasCustom:()=>true,hasPlanar:()=>true,hasDensity:()=>false};
  window.EPCComposition={async renderNative(o,ctx){ctx.save();ctx.globalAlpha=o.opacity;ctx.drawImage(o.bitmap,o.left,o.top,o.width,o.height);ctx.restore();}};
  function image(id,left,width,height,{raised=false,settings,opacity=1}={}){const bitmap=document.createElement('canvas');bitmap.width=width;bitmap.height=height;const ctx=bitmap.getContext('2d'),rgba=ctx.createImageData(width,height);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const at=(y*width+x)*4,v=Math.round(x/(width-1)*255);rgba.data.set([v,v,v,255],at);}ctx.putImageData(rgba,0,0);return {id,type:'image',width,height,left,top:0,opacity,textureType:raised?'pattern':'',thickness:raised?.3:0,bitmap,customInkModeConfig:settings?EPCPlanarInk.config({},settings):{},calcTransformMatrix:()=>[1,0,0,1,left+width/2,height/2],getBoundingRect:()=>({left,top:0,width,height})};}
  const settings={version:1,white:100,varnish:100,fields:{W:{mode:'luma',min:20,max:84,invert:false}}};
  const canvas=objects=>({width:12,height:4,getObjects:()=>objects}),flat=image('flat',0,8,4,{settings}),raised=image('raised',8,4,4,{raised:true});
  const separated=EPCPlanarInk.unpack(await EPCLayerInk.policy(canvas([raised,flat])));if(separated.rates[4]!==51||separated.rates[7*6+4]!==214||separated.rates[8*6+4]!==255)throw Error('incorrect original-image field');
  raised.left=4;raised.getBoundingRect=()=>({left:4,top:0,width:4,height:4});
  let overlapRejected=false;try{await EPCLayerInk.policy(canvas([raised,flat]));}catch(e){overlapRejected=/浮雕像素/.test(e.message);}if(!overlapRejected)throw Error('relief overlap was not protected');
  mode='top';await EPCLayerInk.policy(canvas([raised,flat]));ignoreSemi=true;flat.opacity=.5;
  let semiRejected=false;try{await EPCLayerInk.policy(canvas([raised,flat]));}catch(e){semiRejected=/浮雕像素/.test(e.message);}if(!semiRejected)throw Error('semi-transparent height overlap was not protected');
  ignoreSemi=false;flat.opacity=1;
  const field={mode:'luma',min:100,max:100,invert:false};
  function plate(role,left,width,opts={}){
   const o=image('plate-'+role,left,width,4,{opacity:opts.opacity??1,settings:{
    version:1,white:opts.white??100,varnish:100,fields:opts.fields||{}
   }});
   o.customInkModeConfig=EPCInkDensity.config(o,opts.cmyk||[100,100,100,100]);
   o.customInkModeConfig.photoHubPlateRole=role;return o;
  }
  const cmy=plate('cmy',0,6,{cmyk:[80,50,20,100],fields:{K:field,W:field,V:field}});
  const w=plate('w',0,5,{white:75,fields:{C:field,K:field,V:field}});
  const k=plate('k',0,4,{opacity:.5,fields:{C:field,W:field,V:field}});
  const automatic=image('ordinary',6,5,4,{});
  const samples=async objects=>EPCPlanarInk.unpack(await EPCLayerInk.policy(canvas(objects))).rates;
  function expectPixel(r,x,expected){
   const values=Array.from(r.slice(x*6,x*6+6));
   if(JSON.stringify(values)!==JSON.stringify(expected))throw Error('plate pixel '+x+' got '+values+' expected '+expected);
  }
  let raster=await samples([cmy,w,k,automatic]);
  expectPixel(raster,1,[204,128,51,128,191,0]);expectPixel(raster,4,[204,128,51,0,191,0]);
  expectPixel(raster,5,[204,128,51,0,0,0]);expectPixel(raster,7,[255,255,255,255,255,255]);
  const reversed=await samples([k,w,cmy,automatic]);
  if(!reversed.every((v,i)=>v===raster[i]))throw Error('independent plate order changed overprint');
  k.bitmap.getContext('2d').clearRect(1,0,1,4);
  raster=await samples([cmy,w,k,automatic]);
  expectPixel(raster,1,[204,128,51,0,191,0]);expectPixel(raster,2,[204,128,51,128,191,0]);
  const zeroW=plate('w',0,3,{white:0,fields:{W:field,V:field,K:field}});
  raster=await samples([cmy,w,k,zeroW]);expectPixel(raster,2,[204,128,51,128,0,0]);
  const unmasked=EPCPlanarInk.sampler(w)(new Uint8Array([100,100,100,255]),0,0);
  if(unmasked.join(',')!=='0,0,0,0,191,0')throw Error('inactive gradient leaked colour or gloss');
  const missingK=plate('k',0,3);missingK.globalCompositeOperation='destination-over';
  raster=await samples([cmy,w,missingK]);expectPixel(raster,1,[204,128,51,255,191,0]);
  const atop=plate('k',0,2);atop.globalCompositeOperation='source-atop';
  raster=await samples([cmy,w,atop]);expectPixel(raster,1,[204,128,51,0,191,0]);
  const eraseW=plate('w',0,3,{opacity:.5});eraseW.globalCompositeOperation='destination-out';
  raster=await samples([cmy,w,k,eraseW]);expectPixel(raster,2,[204,128,51,128,95,0]);
  const laterNative=image('ordinary-after',0,3,4,{});
  raster=await samples([cmy,w,k,laterNative]);expectPixel(raster,2,[255,255,255,255,255,255]);
  const unsupported=plate('k',0,3);unsupported.globalCompositeOperation='multiply';
  let badBlend=false;try{await samples([unsupported]);}catch(e){badBlend=/混合模式/.test(e.message);}
  if(!badBlend)throw Error('unsupported blend mode accepted');
  const wide=image('wide',0,480,120,{settings:{version:1,white:100,varnish:100,fields:{W:{mode:'luma',min:20,max:84,invert:false},V:{mode:'linear',min:84,max:20,invert:false,a:[0,.5],b:[1,.5]}}}});wide.customInkModeConfig=EPCInkDensity.config(wide,[0,25,50,100]);
  const wideCanvas={width:480,height:120,getObjects:()=>[wide]},policy=await EPCLayerInk.policy(wideCanvas),decoded=EPCPlanarInk.unpack(policy);if(decoded.rates[0]!==0||decoded.rates[1]!==64||decoded.rates[2]!==128||decoded.rates[3]!==255)throw Error('fixed channel rates changed');
  const attached=await EPCLayerInk.attach(wide.bitmap.toDataURL(),policy),rotated=await EPCLayerInk.rotatePolicy(attached,wide.bitmap.toDataURL());
  const bytes=new Uint8Array(await(await fetch(rotated)).arrayBuffer());let rotatedPolicy;for(let at=8;at<bytes.length;){const n=new DataView(bytes.buffer).getUint32(at),type=String.fromCharCode(...bytes.subarray(at+4,at+8));if(type==='phCm')rotatedPolicy=EPCPlanarInk.unpack(bytes.subarray(at+8,at+8+n));at+=n+12;}
  if(!rotatedPolicy)throw Error('rotated policy missing');for(let i=0,n=decoded.width*decoded.height;i<n;i++)for(let c=0;c<6;c++)if(rotatedPolicy.rates[(n-1-i)*6+c]!==decoded.rates[i*6+c])throw Error('six-channel policy rotation mismatch');
  let binary='';for(let i=0;i<policy.length;i+=32768)binary+=String.fromCharCode(...policy.subarray(i,i+32768));
  return {overlapRejected,semiRejected,sourceSize:[480,120],first:[...decoded.rates.subarray(0,6)],last:[...decoded.rates.subarray(479*6,480*6)],rotationPassed:true,fixture:{width:480,height:120,sourcePng:wide.bitmap.toDataURL(),policy:btoa(binary)}};
 });
 assert.equal(result.overlapRejected,true);assert.equal(result.semiRejected,true);assert.deepEqual(result.first,[0,64,128,255,51,214]);assert.deepEqual(result.last,[0,64,128,255,214,51]);assert.equal(result.rotationPassed,true);
 if(process.env.PH_PLANAR_POLICY_OUT){const output=path.resolve(process.env.PH_PLANAR_POLICY_OUT);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result.fixture));}
 console.log('PASS browser print fields: real original pixels -> six-channel PNG policy -> exact rotation; non-overlapping relief preserved, top-mode ownership and semi-transparent protection');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
