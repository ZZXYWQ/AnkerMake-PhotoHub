/* Native-styled menus; all tools operate on the existing host canvas. */
(() => {
 'use strict';
function mountCalibration(panel) {
  panel.innerHTML = `
    <label>平台 <select id="plate"><option value="large">大板</option><option value="mini">迷你小板</option></select></label>
    <p>输入实际标定区域尺寸，单位 mm。使用白色样片，按原尺寸打印点阵，关闭缩放和镜像。</p>
    <label>宽 <input id="cw" type="number" min="30" max="600" style="width:75px"></label>
    <label>高 <input id="ch" type="number" min="30" max="600" style="width:75px"></label>
    <p><button id="target">下载 9 × 7 点阵 PNG</button></p>
    <p>将相机照片正向裁到标定区域四边，保留全部黑点。检测后可校正相同机位、高度和裁切的照片。只校正点阵内部。</p>
    <input id="photo" type="file" accept="image/png,image/jpeg" style="max-width:100%">
    <p><button id="detect">自动检测并保存</button> <button id="warp">校正并下载照片</button></p>
    <output role="status"></output><canvas style="width:100%;height:auto"></canvas>`;
  const find = selector => panel.querySelector(selector);
  const preview = find('canvas'), ctx = preview.getContext('2d',{willReadFrequently:true});
  const report = message => {find('output').textContent=message;};
  const key = () => 'PhotoHub.calibration.v1.'+find('#plate').value;
  const saved = () => JSON.parse(localStorage.getItem(key())||'null');
  function restore(){
    const model=saved();
    find('#cw').value=model?.width||'';
    find('#ch').value=model?.height||'';
    find('#photo').value='';
    preview.width=1;
    report(model?model.summary:'此平台尚未校准');
  }
  find('#plate').onchange=restore;
  restore();
  function download(name){
    const link=document.createElement('a');
    link.download=name+'.png';
    link.href=preview.toDataURL();
    link.click();
  }
  function position(col,row,w,h){return [(col+0.5)*w/9,(row+0.5)*h/7];}
  function detect(pixels,w,h,width,height){
    const grid=[];
    for(let row=0;row<7;row++){
      for(let col=0;col<9;col++){
        const [cx,cy]=position(col,row,w,h);
        const radius=Math.min(w/9,h/7)*0.42;
        let count=0,sx=0,sy=0;
        for(let y=Math.ceil(cy-radius);y<cy+radius;y++){
          for(let x=Math.ceil(cx-radius);x<cx+radius;x++){
            const i=(y*w+x)*4;
            if(pixels[i+3]>200&&pixels[i]+pixels[i+1]+pixels[i+2]<345){
              count++;sx+=x+0.5;sy+=y+0.5;
            }
          }
        }
        const area=Math.PI*(Math.min(width/9,height/7)*0.11)**2*w*h/(width*height);
        if(count<area*0.4||count>area*1.9)throw Error('第 '+(row+1)+' 行第 '+(col+1)+' 点异常，请检查裁切、阴影或反光');
        grid.push([sx/count/w,sy/count/h]);
      }
    }
    return grid;
  }
  // Even nodes fit the inverse map. Odd nodes independently measure residual error.
  function sample(grid,x,y){
    const u=(x*9-0.5)/2,v=(y*7-0.5)/2;
    const i=Math.min(3,Math.floor(u)),j=Math.min(2,Math.floor(v));
    const k=j*18+i*2,dx=u-i,dy=v-j;
    return [0,1].map(axis=>(1-dy)*((1-dx)*grid[k][axis]+dx*grid[k+2][axis])
      +dy*((1-dx)*grid[k+18][axis]+dx*grid[k+20][axis]));
  }
  async function run(action){
    const width=Number(find('#cw').value),height=Number(find('#ch').value);
    if(![width,height].every(v=>v>=30&&v<=600))throw Error('请输入 30–600 mm 范围内的宽和高');
    const label=find('#plate').value+'-'+width+'x'+height+'mm';
    if(action==='target'){
      preview.width=Math.round(width*8);preview.height=Math.round(height*8);
      ctx.fillStyle='white';ctx.fillRect(0,0,preview.width,preview.height);ctx.fillStyle='black';
      for(let n=0;n<63;n++){
        ctx.beginPath();
        ctx.arc(...position(n%9,Math.floor(n/9),preview.width,preview.height),Math.min(width/9,height/7)*0.88,0,2*Math.PI);
        ctx.fill();
      }
      download(label);report('请在画布设置 '+width+' × '+height+' mm');return;
    }
    const file=find('#photo').files[0];
    if(!file)throw Error('请选择相机照片');
    const plate=key();
    const image=await createImageBitmap(file);
    const w=image.width,h=image.height;
    if(plate!==key()||w*h>16000000||Math.min(w,h)<300||Math.abs(w*height/h/width-1)>0.05){
      image.close();throw Error('请核对平台尺寸和裁切，照片短边至少 300 像素，最多 1600 万像素');
    }
    preview.width=w;preview.height=h;ctx.drawImage(image,0,0);image.close();
    const pixels=ctx.getImageData(0,0,w,h).data;
    if(action==='detect'){
      const grid=detect(pixels,w,h,width,height);
      let before=0,after=0,max=0;
      grid.forEach(([x,y],n)=>{
        const col=n%9,row=Math.floor(n/9);
        if(!(col%2||row%2))return;
        const [u,v]=position(col,row,1,1),[px,py]=sample(grid,u,v);
        const error=Math.hypot((px-x)*width,(py-y)*height);
        before+=Math.hypot((u-x)*width,(v-y)*height);after+=error;max=Math.max(max,error);
      });
      const summary='43 个独立检查点平均偏差 '+(before/43).toFixed(3)+' → '+(after/43).toFixed(3)+' mm，最大残差 '+max.toFixed(3)+' mm';
      if((after-before)/43>Math.max(width/w,height/h)*0.5||max>1)throw Error(summary+'，校正未通过，保留原记录');
      localStorage.setItem(plate,JSON.stringify({width,height,w,h,grid,summary}));
      report(summary);return;
    }
    const model=saved();
    if(!model||model.width!==width||model.height!==height||model.w!==w||model.h!==h)throw Error('请先用相同尺寸和分辨率校准此板');
    const output=ctx.createImageData(w,h);
    for(let y=Math.ceil(h/14);y<h-h/14-1;y++){
      for(let x=Math.ceil(w/18);x<w-w/18-1;x++){
        const [u,v]=sample(model.grid,(x+0.5)/w,(y+0.5)/h);
        const src=(Math.floor(v*h)*w+Math.floor(u*w))*4;
        output.data.set(pixels.subarray(src,src+4),(y*w+x)*4);
      }
    }
    ctx.putImageData(output,0,0);download(label+'-corrected');report('已校正点阵内部，未覆盖的边缘为透明');
  }
  for(const action of ['target','detect','warp']){
    find('#'+action).onclick=()=>run(action).catch(error=>report(error.message));
  }
}

 const MENUS=[['文件',[['new-form','新建空白图片…'],['psd-form','导入 PSD（保留图层）…']]],['图像',[['color-split-form','色块拆分为图层…'],['layer-form','可编辑图层调整与效果…'],['mask-brush','蒙版画笔（显示）'],['mask-eraser','蒙版橡皮（隐藏）'],['brush','像素画笔'],['clone','仿制图章（Alt 取样）'],['heal','取样修复（Alt 取样）'],['gradient','双色线性渐变'],['eraser','像素橡皮（透明擦除）'],['eyedropper','吸管'],['fill','连续同色填充'],['adjust-form','亮度／对比度／饱和度…'],['levels-form','色阶…'],['curves-form','曲线（五点）…'],['grayscale','灰度'],['invert','反相']]],['选区',[['wand','魔术棒'],['select-rect','矩形像素选区'],['select-ellipse','椭圆像素选区'],['lasso','自由套索'],['selection-all','像素全选'],['selection-none','取消像素选区'],['selection-invert','反选像素'],['feather-form','羽化选区…'],['selection-fill','填充选区'],['selection-delete','删除选区像素'],['selection-cutout','按选区抠图'],['raster-undo','撤销本次像素操作'],['raster-redo','重做本次像素操作']]],['滤镜',[['blur-form','高斯模糊…'],['sharpen','锐化']]],['轮廓',[['contour-form','高级轮廓识别…'],['contour-edit','编辑轮廓节点'],['contour-new','绘制轮廓'],['rect','矩形轮廓'],['ellipse','椭圆轮廓'],['simplify','简化轮廓'],['smooth','平滑轮廓'],['delete-node','删除选中节点']]],['窗口',[['tools','PhotoHub 工具'],['calibrate-form','相机校准…']]],['帮助',[['help','功能与操作说明']]]];
 const TOOLS=[['wand','✧','魔术棒'],['select-rect','▭','矩形像素选区'],['select-ellipse','⬭','椭圆像素选区'],['lasso','⌁','自由套索'],['clone','▥','仿制图章'],['heal','✚','取样修复'],['gradient','◩','双色渐变'],['brush','✎','像素画笔'],['eraser','▱','像素橡皮'],['eyedropper','⌖','吸管'],['fill','▣','连续同色填充'],['adjust-form','◐','亮度／对比度／饱和度'],['contour-new','⌁','绘制轮廓'],['contour-edit','◇','编辑轮廓节点'],['contour-form','◌','高级轮廓识别'],['rect','□','矩形轮廓'],['ellipse','○','椭圆轮廓'],['simplify','⌁','简化轮廓'],['smooth','∿','平滑轮廓'],['delete-node','−','删除选中节点']];
 MENUS[0][1].push(['local-ink-form','本机 CMYK 测试与导出（实验）…']);
 MENUS[0][1].push(['export-plates','导出当前设计的五路墨版…']);
 function install({actions={},contextItems}={}) {
  let sideCleanup=null;
  window.__EPC_NATIVE_UI?.dispose();
  const style=document.createElement('style');style.id='epc-native-style';
  style.textContent=`body.epc-native-layout #root{position:absolute!important;top:64px!important;left:0;right:0;height:calc(100% - 64px)!important}body.epc-native-layout #root>[class*="_root_"]{height:100%!important}body.epc-native-layout .layoutContainer,body.epc-native-layout .uiContainer,body.epc-native-layout .uiCenterWrap{height:100%!important}.epc-native{font:400 13px "Mont For Anker",sans-serif;color:#333;box-sizing:border-box}.epc-native button{font:inherit;color:#333;background:#fff;border:1px solid #ddd;border-radius:5px;padding:5px 9px;cursor:pointer}.epc-native button:hover{background:#eef6f1}.epc-native button:disabled{color:#aaa;cursor:default}.epc-native input,.epc-native select{font:inherit;color:#333;background:white;border:1px solid #d9dcdf;border-radius:4px;padding:4px;box-sizing:border-box}.epc-native input[type=number]{width:75px}.epc-native label{color:#333;font:inherit;display:flex;align-items:center;justify-content:space-between;gap:8px}.epc-native [role=menuitem]{border:0;text-align:left;border-radius:0;display:block;width:100%;padding:8px 14px}.epc-native details{border-bottom:1px solid #eee;padding:7px 0}.epc-native summary{cursor:pointer;padding:4px}.epc-native .epc-tool-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.epc-native .epc-tool-grid button{min-height:48px;font-size:12px}.epc-native .epc-field{display:grid;gap:10px;margin:12px 0}#epc-native-bar{position:fixed;inset:0 0 auto;height:32px;background:#fff;border-bottom:1px solid #e6e6e6;display:flex;align-items:center;gap:2px;padding:0 10px;z-index:2147483000}#epc-native-options{position:fixed;inset:32px 0 auto;height:32px;background:#fafafa;border-bottom:1px solid #e5e5e5;display:flex;align-items:center;gap:10px;padding:0 12px;z-index:2147482999}#epc-native-options button{padding:2px 8px}#epc-native-side{position:fixed;top:64px;bottom:0;width:245px;overflow:auto;background:white;border-right:1px solid #ddd;padding:12px;z-index:2147482990}#epc-native-side[hidden]{display:none}#epc-native-status{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);max-width:65vw;background:#fff;border:1px solid #d9e2dc;box-shadow:0 3px 14px #0002;padding:9px 15px;border-radius:6px;z-index:2147483646;pointer-events:none;white-space:pre-wrap}#epc-native-status[hidden]{display:none}`;
  style.textContent+='#epc-native-options{overflow-x:auto;white-space:nowrap}#epc-native-options>*{flex-shrink:0}.epc-native[role=menu]{max-height:calc(100vh - 42px);overflow-y:auto}';
  style.textContent+='body:not(.epc-native-layout) #epc-native-bar,body:not(.epc-native-layout) #epc-native-options,body:not(.epc-native-layout) #epc-native-side,body:not(.epc-native-layout) #epc-native-entry{display:none!important}';
  document.head.append(style);window.EPCTheme?.install();document.body.classList.add('epc-native-layout');
  const bar=document.createElement('nav');bar.id='epc-native-bar';bar.className='epc-native';bar.setAttribute('aria-label','PhotoHub 菜单');
  const options=document.createElement('div');options.id='epc-native-options';options.className='epc-native';options.innerHTML='<span>PhotoHub</span><label>颜色 <input data-opt="color" type="color" value="#222222" style="width:28px;height:22px;padding:0"></label><label>大小 <input data-opt="size" type="number" min="1" max="2000" value="20" style="width:52px;height:24px"></label><label>不透明度 <input data-opt="opacity" type="number" min="1" max="100" value="100" style="width:48px;height:24px">%</label><label>渐变末色 <input data-opt="color2" type="color" value="#ffffff" style="width:28px;height:22px;padding:0"></label><label>容差 <input data-opt="tolerance" type="number" min="0" max="255" value="24" style="width:48px"></label><label>连续 <input data-opt="contiguous" type="checkbox" checked></label><label>选区 <select data-opt="selectionMode"><option value="replace">替换</option><option value="add">增加</option><option value="subtract">减去</option><option value="intersect">交集</option></select></label><button data-action="raster-undo">像素撤销</button><button data-action="raster-redo">像素重做</button><button data-action="finish">完成编辑</button><button data-action="cancel">取消</button><span data-role="mode" style="color:#777;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">选择图片或轮廓开始</span>';
  const side=document.createElement('aside');side.id='epc-native-side';side.className='epc-native';side.hidden=true;
  const notice=document.createElement('div');notice.id='epc-native-status';notice.className='epc-native';notice.setAttribute('role','status');notice.hidden=true;
  const limits=document.createElement('div');limits.id='epc-image-limit';limits.className='menu-item normal epc-native';limits.title='解除图片限制，保留原图像素';
  limits.innerHTML='<span class="epc-limit-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 9-3M5 10h14v11H5zM12 14v3"/></svg></span><div class="menu-item-text">图片限制</div><button role="switch" aria-label="解除图片限制" aria-checked="true"><span></span></button><span data-limit-note hidden>保留原图像素</span>';
  limits.querySelector('button').onclick=()=>{const button=limits.querySelector('button'),on=button.getAttribute('aria-checked')!=='true';button.setAttribute('aria-checked',String(on));limits.querySelector('[data-limit-note]').textContent=on?'保留原图像素':'使用原版图片尺寸校验';dispatch('image-limit',{enabled:on});};
  document.body.append(bar,options,side,notice);
  let dropdown=null,sideButton=null,timer=null,disposed=false;
  const enabled=id=>{try{const a=actions[id];return typeof a==='function'||!!(a&&typeof a.run==='function'&&!(typeof a.disabled==='function'?a.disabled():a.disabled));}catch{return false;}};
  async function dispatch(id,values){closeDropdown();if(id.endsWith('-form')||id==='tools'||id==='help'){showSide(id);return;}if(!enabled(id))return;try{const a=actions[id];await(typeof a==='function'?a(values):a.run(values));}catch(e){status(e.message||String(e));}}
  function status(message){notice.textContent=message;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{notice.hidden=true;},6500);}
  function closeDropdown(){dropdown?.remove();dropdown=null;}
  for(const [label,items]of MENUS){const button=document.createElement('button');button.textContent=label;button.style.cssText='border:0;padding:4px 10px';button.setAttribute('aria-haspopup','menu');button.onclick=()=>{const previous=dropdown?.dataset.label;closeDropdown();if(previous===label)return;dropdown=document.createElement('div');dropdown.className='epc-native';dropdown.dataset.label=label;dropdown.setAttribute('role','menu');const r=button.getBoundingClientRect();dropdown.style.cssText=`position:fixed;left:${r.left}px;top:32px;min-width:205px;z-index:2147483600;background:white;border:1px solid #ddd;box-shadow:0 5px 18px #0002;border-radius:5px;padding:5px 0`;for(const[id,text]of items){const b=document.createElement('button');b.textContent=text;b.dataset.action=id;b.setAttribute('role','menuitem');b.disabled=!id.endsWith('-form')&&!['tools','help'].includes(id)&&!enabled(id);b.onclick=()=>dispatch(id);dropdown.append(b);}document.body.append(dropdown);
    window.EPCi18n?.refresh(dropdown);
    const rightEdge=innerWidth-dropdown.offsetWidth-6;
    dropdown.style.left=Math.max(6,Math.min(rightEdge,dropdown.dir==='rtl'?r.right-dropdown.offsetWidth:r.left))+'px';
   };bar.append(button);}
  const languages=window.EPCi18n?.mount(bar,closeDropdown);
  function toolOptions(){return{color2:options.querySelector('[data-opt=color2]').value,tolerance:Number(options.querySelector('[data-opt=tolerance]').value),contiguous:options.querySelector('[data-opt=contiguous]').checked,selectionMode:options.querySelector('[data-opt=selectionMode]').value,color:options.querySelector('[data-opt=color]').value,size:Number(options.querySelector('[data-opt=size]').value),opacity:Number(options.querySelector('[data-opt=opacity]').value)/100};}
  options.onchange=()=>dispatch('tool-options',toolOptions());options.onclick=e=>{if(e.target.dataset.action)dispatch(e.target.dataset.action);};
  function showSide(kind='tools'){
   sideCleanup?.();sideCleanup=null;
   document.body.classList.add('epc-side-open');
   side.hidden=false;const r=sideButton?.getBoundingClientRect();side.style.left=(r?.right||64)+'px';
   side.innerHTML='<div data-ph-panel-header style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><span>PhotoHub</span><button data-close>×</button></div>';
   const content=document.createElement('div');side.append(content);side.querySelector('[data-ph-panel-header]>span').textContent=({'tools':'PhotoHub 工具','help':'操作说明','color-split-form':'色块拆分','layer-form':'图层调整','new-form':'新建图片','psd-form':'导入 PSD','contour-form':'轮廓识别','adjust-form':'图像调整','blur-form':'高斯模糊','levels-form':'色阶','curves-form':'曲线','feather-form':'选区羽化'})[kind]||'PhotoHub';
   if(kind==='calibrate-form'){side.querySelector('[data-ph-panel-header]>span').textContent='相机校准';mountCalibration(content);}else if(kind==='local-ink-form'){
    side.querySelector('[data-ph-panel-header]>span').textContent='本机 CMYK 测试（实验）';
    const tool=window.__EPC_APP?.localInkExport;
    if(tool)sideCleanup=tool.mount(content);else content.textContent='本机分色组件尚未就绪，请完成安装并重启。';
   }
   else if(kind==='tools'){
    for(const [title,ids]of [['选区',['wand','select-rect','select-ellipse','lasso']],['绘画与修复',['brush','eraser','clone','heal','eyedropper','fill','gradient','adjust-form']],['轮廓',['contour-new','contour-edit','contour-form','rect','ellipse','simplify','smooth','delete-node']]]){
     const group=document.createElement('section');group.className='epc-tool-group';const heading=document.createElement('h3');heading.textContent=title;group.append(heading);const grid=document.createElement('div');grid.className='epc-tool-grid';
     for(const id of ids){const entry=TOOLS.find(t=>t[0]===id);if(!entry)continue;const b=document.createElement('button');b.innerHTML='<span class="epc-tool-icon">'+(window.EPCTheme?.icon(id)||'')+'</span>';b.append(document.createTextNode(entry[2]));b.dataset.action=id;b.onclick=()=>dispatch(id);grid.append(b);}group.append(grid);content.append(group);
    }
    const label=document.createElement('label');label.textContent='原图高清显示';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.setAttribute('role','switch');checkbox.checked=window.EPCFullResolution?.enabled!==false;checkbox.onchange=()=>window.EPCFullResolution?.setEnabled(checkbox.checked,window.__EPC_HOST);label.append(checkbox);content.append(label);
   }
   else if(kind==='help'){content.innerHTML='<p>所有操作都在 eufyMake 原画布中完成。</p><p>图片：画笔、橡皮、吸管、容差填充、魔术棒、矩形/椭圆选区、套索、仿制与取样修复、双色渐变、色阶、五点曲线、调色与滤镜。</p><p>轮廓：识别透明边缘或深色区域，编辑节点、简化、平滑。</p><p>工具编辑后点击“完成编辑”。图片原始像素不会因画布缩放而降低。</p><p>蓝色覆盖表示像素选区，不会写入导出图片。选区可增减、求交、反选、羽化，并约束绘画与滤镜。仿制/取样修复先按 Alt 点击取样；取样修复采用局部颜色匹配，不是生成式填充。色阶、曲线、抠图应用后写入像素，可撤销；可从“可编辑图层调整与效果”保存亮度、色阶、曲线、描边、阴影与蒙版；像素工具编辑原始内容，完成后重新合成。</p>';}
   else if(kind==='layer-form'){
    const form=document.createElement('form');form.className='epc-field';const defs=[['brightness','亮度',0,-100,100],['contrast','对比度',0,-100,100],['saturation','饱和度',0,-100,100],['black','色阶黑点',0,0,254],['white','色阶白点',255,1,255],['gamma','色阶中间调',1,.1,10],['q1','曲线 64 →',64,0,255],['q2','曲线 128 →',128,0,255],['q3','曲线 192 →',192,0,255],['stroke','外描边半径 px',0,0,20],['strokeColor','描边颜色','#000000'],['shadow','阴影模糊 px',0,0,40],['shadowX','阴影水平 px',0,-200,200],['shadowY','阴影垂直 px',0,-200,200],['shadowColor','阴影颜色','#000000'],['shadowOpacity','阴影不透明度 %',50,0,100]];
    let fieldTarget=form;for(const[name,label,value,min,max]of defs){if(name==='black'||name==='stroke'){const details=document.createElement('details'),summary=document.createElement('summary'),inner=document.createElement('div');summary.textContent=name==='black'?'色阶与曲线':'描边与阴影';inner.className='epc-field';details.append(summary,inner);form.append(details);fieldTarget=inner;}const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.name=name;input.type=name.endsWith('Color')?'color':'number';input.value=value;if(input.type==='number'){input.min=min;input.max=max;input.step='any';input.required=true;}l.append(input);fieldTarget.append(l);}
    const blend=document.createElement('select');blend.name='blendMode';for(const [value,label]of [['source-over','正常'],['multiply','正片叠底'],['screen','滤色'],['overlay','叠加'],['darken','变暗'],['lighten','变亮'],['color-dodge','颜色减淡'],['color-burn','颜色加深'],['hard-light','强光'],['soft-light','柔光'],['difference','差值'],['exclusion','排除'],['hue','色相'],['saturation','饱和度'],['color','颜色'],['luminosity','明度']]){const o=document.createElement('option');o.value=value;o.textContent=label;blend.append(o);}const blendLabel=document.createElement('label');blendLabel.textContent='图层混合模式';blendLabel.append(blend);const blendButton=document.createElement('button');blendButton.type='button';blendButton.textContent='应用';blendButton.title='应用混合模式';blendButton.onclick=()=>dispatch('layer-blend',{mode:blend.value});const blendRow=document.createElement('div');blendRow.className='epc-inline-row';blendRow.append(blendLabel,blendButton);content.append(blendRow);const note=document.createElement('p');note.style.cssText='font-size:12px;line-height:1.6;color:#777';note.textContent='调整保留，可随时重新修改。';note.title='参数和原图随图片保存。效果限制在原图片边界内。';form.prepend(note);const submit=document.createElement('button');submit.type='submit';submit.textContent='应用图层调整';submit.className='epc-primary';form.append(submit);submit.disabled=true;
    window.__EPC_APP.layer.info().then(info=>{if(!form.isConnected)return;blend.value=info.blendMode;const values={};for(const a of info.adjustments){const p=a.params||{};if(a.operation==='brightnessContrast'){values.brightness=(p.brightness||0)*100;values.contrast=(p.contrast||0)*100;}else if(a.operation==='saturation')values.saturation=((p.amount??1)-1)*100;else if(['levels','curves'].includes(a.operation))Object.assign(values,p);}Object.assign(values,info.effects);if(info.effects?.shadowOpacity!==undefined)values.shadowOpacity=info.effects.shadowOpacity*100;for(const[name,value]of Object.entries(values))if(form.elements[name])form.elements[name].value=value;note.textContent+=(info.mask?' 此层包含可编辑蒙版。':'');submit.disabled=false;}).catch(e=>{note.textContent=e.message;});
    form.onsubmit=e=>{e.preventDefault();const values={};for(const input of form.elements)if(input.name)values[input.name]=input.type==='color'?input.value:Number(input.value);dispatch('layer-apply',values);};content.append(form);
    const maskDetails=document.createElement('details'),maskTitle=document.createElement('summary'),maskGrid=document.createElement('div');maskTitle.textContent='蒙版与重置';maskGrid.className='epc-mask-grid';maskDetails.append(maskTitle,maskGrid);content.append(maskDetails);
    for(const[id,label]of [['mask-brush','蒙版画笔：显示'],['mask-eraser','蒙版橡皮：隐藏'],['mask-selection','选区转蒙版'],['mask-invert','反转蒙版'],['mask-toggle','启用／停用蒙版'],['mask-remove','移除蒙版'],['layer-reset','清除图层调整和效果']]){const b=document.createElement('button');b.textContent=label;b.className='epc-mask-action';b.onclick=()=>dispatch(id);maskGrid.append(b);}
   }
   else {const fields={
    'color-split-form':[['colors','识别颜色数',6,2,16],['minArea','独立区域最小像素数',16,1,1000000]],
    'psd-form':[['widthMm','PSD 整体打印宽度 mm',100,.1,10000]],
    'new-form':[['width','宽度 px',2000,1,2147483647],['height','高度 px',2000,1,2147483647],['mm','打印宽度 mm',100,.1,10000]],
    'adjust-form':[['brightness','亮度',0,-100,100],['contrast','对比度',0,-100,100],['saturation','饱和度',0,-100,100]],
    'levels-form':[['black','输入黑点',0,0,254],['white','输入白点',255,1,255],['gamma','中间调 gamma',1,.1,10]],
    'curves-form':[['q1','输入 64 → 输出',64,0,255],['q2','输入 128 → 输出',128,0,255],['q3','输入 192 → 输出',192,0,255]],
    'feather-form':[['radius','羽化半径 px',3,0,100]],
    'blur-form':[['radius','模糊半径 px',2,.1,40]],
    'contour-form':[['threshold','识别阈值',127,0,255],['resolution','识别最长边 px',1024,16,2048],['epsilon','简化容差 px',1,0,100]]
   }[kind]||[];const form=document.createElement('form');form.className='epc-field';for(const[name,label,value,min,max]of fields){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type='number';input.name=name;input.value=value;input.min=min;input.max=max;input.step=name==='width'||name==='height'?'1':'any';input.required=true;l.append(input);form.append(l);}if(kind==='psd-form'){const input=document.createElement('input');input.type='file';input.accept='.psd';input.name='file';input.required=true;input.style.width='100%';input.setAttribute('aria-label','PSD 文件');form.prepend(input);const note=document.createElement('p');note.textContent='保留图层位置、透明度、隐藏状态和顺序。每层为独立图片，可在右侧设置工艺。支持 8 位 RGB / 灰度；复杂效果请先栅格化。';note.style.cssText='font-size:12px;line-height:1.6;color:#777';form.prepend(note);}if(kind==='color-split-form'){const label=document.createElement('label');label.textContent='拆分方式';const select=document.createElement('select');select.name='connected';select.innerHTML='<option value=1>独立连通色块</option><option value=0>同色合并图层</option>';label.append(select);form.prepend(label);const note=document.createElement('p');note.textContent='按颜色和连通区域拆成独立图片，保留原像素与位置。拆分后选择某块，在右侧设置平面或浮雕。原图隐藏保留。暂支持 1600 万像素；细碎区域合并为同色余区。';form.prepend(note);}if(kind==='contour-form'){const label=document.createElement('label');label.textContent='识别依据';const select=document.createElement('select');select.name='mode';select.innerHTML='<option value="alpha">透明度</option><option value="luma">深色区域</option>';label.append(select);form.append(label);}const submit=document.createElement('button');submit.type='submit';submit.textContent=kind==='psd-form'?'分层导入到画布':kind==='contour-form'?'识别并转为轮廓':kind==='new-form'?'创建到画布':'应用';form.append(submit);form.onsubmit=e=>{e.preventDefault();const values={};for(const input of form.elements)if(input.name)values[input.name]=input.type==='file'?input.files?.[0]:input.tagName==='SELECT'?input.value:Number(input.value);dispatch({'color-split-form':'color-split','levels-form':'levels','curves-form':'curves','feather-form':'selection-feather','psd-form':'psd-import','new-form':'new','adjust-form':'adjust','blur-form':'blur','contour-form':'contour-recognize'}[kind],values);};content.append(form);}
   side.querySelector('[data-close]').onclick=()=>{side.hidden=true;};
  }
  function attach(){if(disposed||sideButton?.isConnected)return;const list=document.querySelector('.menu-list');if(!list)return;sideButton=document.createElement('div');sideButton.className='menu-item normal';sideButton.id='epc-native-entry';sideButton.setAttribute('role','button');sideButton.tabIndex=0;sideButton.title='PhotoHub 图片和轮廓工具';sideButton.innerHTML='<span>'+(window.EPCTheme?.icon('entry')||'')+'</span><div class="menu-item-text">PhotoHub</div>';sideButton.onclick=()=>{if(side.hidden)showSide();else side.hidden=true;};sideButton.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')sideButton.click();};const last=list.querySelector('.menu-item');if(last)last.after(sideButton);else list.append(sideButton);sideButton.after(limits);}
  style.textContent+='body.epc-side-open [class*="_tabsContent_"]{display:none!important}body.epc-native-layout .menu-list-container{height:100%!important;min-height:0!important;display:flex;flex-direction:column}body.epc-native-layout .menu-list{flex:1;min-height:0;overflow-y:auto}';
  function hideSide(){side.hidden=true;document.body.classList.remove('epc-side-open');}
  let replaying=false;
  const nativeSwitch=async e=>{const item=e.target.closest?.('.menu-list .menu-item,.menu-settings');if(!item||item===sideButton||item===limits||replaying)return;const restoreActive=document.body.classList.contains('epc-side-open')&&item.classList.contains('active');hideSide();closeDropdown();const app=window.__EPC_APP;if(app&&(app.raster.isActive()||app.contours.isEditing())){e.preventDefault();e.stopImmediatePropagation();const ok=await actions.finish.run();if(ok&&!restoreActive){replaying=true;try{item.click();}finally{replaying=false;}}}else if(restoreActive){e.preventDefault();e.stopImmediatePropagation();}};
  document.addEventListener('click',nativeSwitch,true);
  const sideVisibility=new MutationObserver(()=>{document.body.classList.toggle('epc-side-open',!side.hidden);});sideVisibility.observe(side,{attributes:true,attributeFilter:['hidden']});
  // Place beside the native credits row, outside the sidebar and above canvas tools.
  let layoutFrame=0,limitHeight=76;const observed=new Set();
  const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(scheduleLayout):null;
  function scheduleLayout(){if(!disposed&&!layoutFrame)layoutFrame=requestAnimationFrame(positionLimits);}
  function positionLimits(){layoutFrame=0;if(disposed)return;const editing=!!(window.__EPC_APP?.raster.isActive()||window.__EPC_APP?.contours.isEditing());document.body.classList.toggle('epc-tool-editing',editing);const canvas=document.querySelector('canvas.upper-canvas'),workspace=canvas||document.querySelector('.uiCenterWrapWorkspace');
   const sidebar=document.querySelector('.menu-list-container')||document.querySelector('.menu-list');
   for(const el of [workspace,sidebar])if(el&&!observed.has(el)){observed.add(el);resizeObserver?.observe(el);}
   for(const el of observed)if(!el.isConnected){resizeObserver?.unobserve(el);observed.delete(el);}
   const sr=sidebar?.getBoundingClientRect(),r=workspace?.getBoundingClientRect();
   const left=Math.max(0,r?.left||0,sr?.right||64)+12;
   const edge=Math.min(innerWidth,r?.right||innerWidth),bottom=Math.min(innerHeight,r?.bottom||innerHeight)-12;
   limitHeight=limits.offsetHeight||limitHeight;
   // Fail closed outside the ordinary, unobstructed 2D canvas (preview, dialogs, home).
   const cr=canvas?.getBoundingClientRect(),cs=canvas&&getComputedStyle(canvas);
   const x=cr?Math.min(innerWidth-1,Math.max(0,cr.left+cr.width/2)):0,y=cr?Math.min(innerHeight-1,Math.max(0,cr.top+cr.height/2)):0;
   const hit=canvas&&document.elementsFromPoint(x,y).find(el=>!el.closest('.epc-native,[data-epc-context-panel],div[class*="_menu_div_"]'));
   const onCanvas=hit===canvas||!!hit?.closest?.('[data-epc-raster],svg[aria-label="原画布轮廓节点编辑"]');
   const ordinary=!!canvas&&cr.width>0&&cr.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&onCanvas;
   if(document.body.classList.contains('epc-native-layout')!==ordinary){document.body.classList.toggle('epc-native-layout',ordinary);if(!ordinary){closeDropdown();hideSide();}window.dispatchEvent(new Event('resize'));}
   limits.hidden=!ordinary;
  }
  const visibilityTimer=setInterval(scheduleLayout,350);
  const observer=new MutationObserver(()=>{attach();scheduleLayout();});observer.observe(document.body,{childList:true,subtree:true});attach();scheduleLayout();window.addEventListener('resize',scheduleLayout);
  const outside=e=>{if(dropdown&&!dropdown.contains(e.target)&&!bar.contains(e.target))closeDropdown();};document.addEventListener('pointerdown',outside,true);
  const escape=e=>{if(e.key==='Escape')closeDropdown();};document.addEventListener('keydown',escape);
  window.dispatchEvent(new Event('resize'));
  const api={status,showSide,toolOptions,setColor(color){options.querySelector('[data-opt=color]').value=color;},dispose(){languages?.dispose();window.__EPC_COMPOSITION_UI?.dispose();disposed=true;clearInterval(visibilityTimer);sideVisibility.disconnect();document.removeEventListener('click',nativeSwitch,true);document.body.classList.remove('epc-side-open','epc-tool-editing');observer.disconnect();resizeObserver?.disconnect();cancelAnimationFrame(layoutFrame);window.removeEventListener('resize',scheduleLayout);clearTimeout(timer);closeDropdown();sideButton?.remove();bar.remove();options.remove();side.remove();notice.remove();limits.remove();style.remove();document.body.classList.remove('epc-native-layout');document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);window.dispatchEvent(new Event('resize'));}};
  window.__EPC_NATIVE_UI=api;return api;
 }
 window.EPCNativeUI={install,MENUS,TOOLS};
})();

/* Handle middle-button panning inside this editor without browser autoscroll.
   No OS mouse hooks, remote-session changes, or synthetic global input. */
(() => {
 window.EPCPanGuard={install({editor}){
  window.__EPC_PAN_GUARD?.dispose();let drag=null,disposed=false;const listeners=[];
  const on=(target,type,fn)=>{target.addEventListener(type,fn,{capture:true,passive:false});listeners.push([target,type,fn]);};
  function end(){const old=drag;drag=null;if(!old)return;old.canvas.isDragging=false;old.element.style.cursor=old.cursor;try{if(old.element.hasPointerCapture(old.id))old.element.releasePointerCapture(old.id);}catch{}old.canvas.requestRenderAll?.();}
  function down(e){if(e.button!==1||!document.body.classList.contains('epc-native-layout'))return;let canvas;try{canvas=editor()?.canvas;}catch{return;}
   const target=e.target,el=target?.closest?.('canvas.upper-canvas,[data-epc-raster],svg[aria-label="原画布轮廓节点编辑"]');
   if(!canvas||!el||window.__EPC_APP?.raster?.isBusy())return;
   e.preventDefault();e.stopImmediatePropagation();end();drag={canvas,element:el,id:e.pointerId,x:e.clientX,y:e.clientY,cursor:el.style.cursor};el.style.cursor='grabbing';try{el.setPointerCapture(e.pointerId);}catch{}
  }
  function move(e){if(!drag)return;if(!(e.buttons&4)){end();return;}if(e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();const d=drag,r=d.canvas.upperCanvasEl.getBoundingClientRect(),dx=(e.clientX-d.x)*d.canvas.width/r.width,dy=(e.clientY-d.y)*d.canvas.height/r.height;if(Number.isFinite(dx)&&Number.isFinite(dy)){const v=d.canvas.viewportTransform.slice();v[4]+=dx;v[5]+=dy;d.canvas.setViewportTransform(v);d.canvas.requestRenderAll();}d.x=e.clientX;d.y=e.clientY;}
  function up(e){if(drag&&(e.button===1||e.type==='pointercancel')){e.preventDefault();e.stopImmediatePropagation();end();}}
  function mouse(e){if(e.button===1&&(drag||e.target?.closest?.('canvas.upper-canvas,[data-epc-raster],svg[aria-label="原画布轮廓节点编辑"]'))&&document.body.classList.contains('epc-native-layout')){e.preventDefault();e.stopImmediatePropagation();}}
  on(window,'pointerdown',down);on(window,'pointermove',move);on(window,'pointerup',up);on(window,'pointercancel',up);on(window,'blur',end);on(window,'lostpointercapture',end);on(window,'mousedown',mouse);on(window,'mouseup',mouse);on(window,'auxclick',mouse);
  on(document,'visibilitychange',()=>{if(document.hidden)end();});on(document,'keydown',e=>{if(e.key==='Escape')end();});
  const api={isDragging:()=>!!drag,dispose(){if(disposed)return;disposed=true;end();for(const [target,type,fn]of listeners)target.removeEventListener(type,fn,true);}};window.__EPC_PAN_GUARD=api;return api;
 }};
})();
