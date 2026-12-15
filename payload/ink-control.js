/* Physical CMYK selection in the host's existing ink-mode panel. */
(() => {
 'use strict';
 window.EPCInkControl={install({api,host,status}){
  window.__EPC_INK_UI?.dispose();
  const layer=window.EPCLayerInk.install({api,host,status});
  let disposed=false,pending=false,current=null,draft=null,target=null,tick=0,lastRead=0,statusRequest=null;
  const box=document.createElement('section');box.id='epc-ink-control';box.className='epc-native';
  box.style.cssText='font:inherit;color:inherit;border-top:1px solid #e8e8e8;margin-top:12px;padding-top:12px';
  box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span>当前图层墨量</span><button type="button" data-all style="font:inherit;border:0;background:transparent;color:#777;cursor:pointer">全选</button></div><div data-channels style="display:flex;gap:14px;align-items:center"></div><div data-note role="status" style="font-size:11px;color:#888;line-height:1.6;margin-top:9px">正在连接墨路组件…</div><div style="font-size:11px;color:#888;line-height:1.6;margin-top:4px">仅保存当前图层的测试设置。正式打印尚未接通这些独立比例；0%–100% 的数据验证请使用“文件 → 本机 CMYK 测试与导出（实验）”。</div>';
  const note=box.querySelector('[data-note]'),legacyHelp=box.lastElementChild,inputs=[];
  let consent;
  if(window.__EPC_CONFIG?.inkBackend==='editor'){
   const line=document.createElement('label');
   line.style.cssText='display:flex;align-items:flex-start;gap:6px;margin:8px 0;font-size:12px;line-height:1.5';
   consent=document.createElement('input');consent.type='checkbox';
   consent.onchange=()=>layer.allowComposite(consent.checked);
   line.append(consent,'本工程接受 K 由 Studio 再分色（可能混彩）');
   box.append(line);
  }
  const plateRow=document.createElement('label'),plateSelect=document.createElement('select');
  plateRow.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px';
  plateRow.textContent='图层分版';plateSelect.setAttribute('aria-label','当前图层对应的墨版');
  plateSelect.style.cssText='font:inherit;color:inherit;max-width:68%';
  const plateChannels={auto:'CMYKWG',cmy:'CMY',k:'K',w:'W'};
  for(const [key,label] of [['auto','按原图层设置'],['cmy','CMY 彩版'],['k','K 黑版'],['w','W 白版']]){
   const option=document.createElement('option');option.value=key;option.textContent=label;plateSelect.append(option);
  }
  plateRow.append(plateSelect);box.querySelector('[data-channels]').before(plateRow);
  let plateOwner=null,shownPlate=null;
  plateSelect.onpointerdown=plateSelect.onkeydown=()=>{plateOwner=selected();};
  plateSelect.onchange=async()=>{
   const o=plateOwner||shownPlate,role=plateSelect.value;plateOwner=null;
   if(statusRequest)await statusRequest;
   if(disposed||!o||o!==selected()||pending||!current?.planarGradientSupported||current.busy||layer.working){render();return;}
   pending=true;render();let error;
   try{await layer.setPlateRole(o.id,role);}catch(e){error=e.message;}
   finally{pending=false;render();if(error&&selected()===o)note.textContent=error;}
  };
  function renderPlate(o){
   const eligible=!!o?.id&&!!window.EPCPlanarInk?.flat(o)&&typeof layer.getPlateRole==='function';
   plateRow.hidden=!eligible;plateRow.style.display=eligible?'flex':'none';shownPlate=eligible?o:null;
   plateSelect.disabled=!eligible||!current?.planarGradientSupported||current.busy||layer.working||(pending&&!statusRequest);
   const role=eligible?layer.getPlateRole(o.id):'auto';plateSelect.value=role;
   return plateChannels[role]||plateChannels.auto;
  }
  const coverageRow=document.createElement('label'),coverageSelect=document.createElement('select');
  coverageRow.textContent='墨量模式';
  coverageRow.style.cssText=plateRow.style.cssText;
  coverageSelect.style.cssText=plateSelect.style.cssText;
  coverageSelect.setAttribute('aria-label','当前图层墨量模式');
  for(const [value,label] of [['normal','普通'],['translucent','半透明'],['dtf','DTF 半透明']]){
   const option=document.createElement('option');
   option.value=value;option.textContent=label;coverageSelect.append(option);
  }
  coverageRow.append(coverageSelect);
  const coverageHelp=document.createElement('details'),coverageTitle=document.createElement('summary');
  coverageHelp.style.cssText='margin:0 0 10px;font:inherit;line-height:1.6';
  coverageTitle.textContent='半透明用法';coverageHelp.append(coverageTitle);
  const coverageInstructions=document.createElement('p');
  coverageInstructions.style.cssText='margin:4px 0 0';
  const standardInstructions='平面、旋转和卷轴共用此模式。导入带透明通道的图片，给图层选择「按原图层设置」。完全透明处露出材料本色。彩墨连续渐淡。浅色字尾先露出基材，白墨随彩墨变浓而平滑增加，最多一遍。想保留实色笔画的白底，可先用 W 100% 打小样。W 0% 关闭该层的白墨。';
  const dtfInstructions='切换到贴纸平台，在原版墨水模式选「UV DTF贴纸」。按图片透明度联动彩墨与白底，W 滑条调节白底上限。原版工艺使用三遍白墨、一遍彩墨、两遍保护光油。光油按原版覆盖，材料上的透光效果需转印后查看。';
  coverageHelp.append(coverageInstructions);
  const gradientHelp=document.createElement('p');
  gradientHelp.style.cssText=coverageInstructions.style.cssText;
  const standardCoverageExample='例如，W 100% 时，彩墨覆盖低于 22% 的区域只打彩墨，实色笔画可铺满一遍白底。';
  const dtfCoverageExample='例如，彩墨覆盖 50%、W 设为 80% 时，白底目标覆盖 40% 的面积，再按原版贴纸工艺缩边。';
  coverageHelp.append(gradientHelp);
  const coverageIssue=document.createElement('div');
  coverageIssue.style.cssText='margin:0 0 8px;font:inherit;color:#666;line-height:1.5';
  plateRow.before(coverageRow,coverageIssue,coverageHelp);
  let coverageOwner=null,coverageLayer=null;
  coverageSelect.onpointerdown=coverageSelect.onkeydown=()=>{coverageOwner=coverageLayer;};
  coverageSelect.onchange=async()=>{
   const owner=coverageOwner||coverageLayer,choice=coverageSelect.value;coverageOwner=null;
   if(statusRequest)await statusRequest;
   if(disposed||!owner||owner!==selected()||pending||current?.busy||!current?.planarGradientSupported){render();return;}
   const editingHere=planarDirty&&planarTarget===owner&&JSON.stringify(layer.planar(owner))===planarKey;
   pending=true;render();let error;
   try{
    await layer.setTranslucent(owner.id,choice!=='normal',choice==='dtf'?'dtf':'standard');
    if(editingHere&&selected()===owner)planarKey=JSON.stringify(layer.planar(owner));
   }catch(e){error=e.message;}
   finally{pending=false;render();if(error&&selected()===owner)note.textContent=error;}
  };
  function canvasMedium(){
   const project=host.manager?.()?.getProjectData?.();
   const c=project?.canvases?.[project.canvasesIndex??0];
   if(!c)return '';
   if(Number(c.category)===103)return 'roll';
   if(Number(c.category)===4)return 'rotary';
   if([11,12].includes(Number(c.sub_category)))return 'dtf';
   let parameters=c.print_param;
   if(typeof parameters==='string'){try{parameters=JSON.parse(parameters);}catch{return '';}}
   return Number(parameters?.selectedInkMode)===111?'dtf':'';
  }
  function renderCoverage(o){
   const planar=window.EPCPlanarInk,settings=o?layer.planar?.(o):null;
   const active=settings?.translucent?(settings.translucentMedia||'standard'):'';
   const eligible=!!o?.id&&!!planar?.flat(o)&&typeof layer.setTranslucent==='function';
   coverageLayer=eligible||active?o:null;
   coverageRow.hidden=!coverageLayer;coverageRow.style.display=coverageLayer?'flex':'none';
   const issueFor=type=>coverageLayer?planar?.translucentIssue?.(o,type)||'':'';
   const standardIssue=issueFor('standard'),dtfIssue=issueFor('dtf'),medium=coverageLayer?canvasMedium():'';
   let issue=active==='dtf'?dtfIssue:active==='standard'?standardIssue:standardIssue&&dtfIssue?standardIssue:'';
   if(!issue&&active==='dtf'&&(medium==='roll'||medium==='rotary'))issue='当前画布是'+(medium==='roll'?'卷轴':'旋转')+'。DTF 设置已保存，送印前请切换贴纸平台并选择「UV DTF贴纸」。';
   else if(!issue&&active==='dtf'&&medium!=='dtf'&&Number(o?.subPrintModel)!==111)issue='请在原版墨水模式选择「UV DTF贴纸」，并确认设备已换装贴纸平台。';
   else if(!issue&&!active&&(medium==='dtf'||Number(o?.subPrintModel)===111))issue='当前使用贴纸工艺，可选「DTF 半透明」联动彩墨和白底。';
   else if(!issue&&active==='standard'&&medium==='dtf')issue='当前使用贴纸工艺，请选择「DTF 半透明」。';
   coverageIssue.hidden=!issue;
   if(coverageIssue.textContent!==(window.EPCi18n?.lookup(issue)??issue))coverageIssue.textContent=issue;
   coverageSelect.options[1].disabled=!!standardIssue;
   coverageSelect.options[2].disabled=!!dtfIssue;
   coverageSelect.value=active==='standard'?'translucent':active==='dtf'?'dtf':'normal';
   coverageSelect.disabled=!coverageLayer||(!active&&!!standardIssue&&!!dtfIssue)||!current?.planarGradientSupported||current.busy||layer.working||(pending&&!statusRequest);
   coverageHelp.hidden=!active;
   const guide=active==='dtf'?dtfInstructions:standardInstructions;
   if(coverageInstructions.textContent!==(window.EPCi18n?.lookup(guide)??guide))coverageInstructions.textContent=guide;
   const example=active==='dtf'?dtfCoverageExample:standardCoverageExample;
   if(gradientHelp.textContent!==(window.EPCi18n?.lookup(example)??example))gradientHelp.textContent=example;
   return active;
  }
  box.querySelector('span').style.cssText='font:inherit;color:#333';
  for(const [index,name]of ['C','M','Y','K'].entries()){
   const label=document.createElement('label');label.style.cssText='display:flex;gap:4px;align-items:center;cursor:pointer';
   const input=document.createElement('input');input.type='checkbox';input.dataset.channel=name;input.setAttribute('aria-label','当前图层 '+name+' 墨路');input.style.accentColor='#2ac660';input.disabled=true;
   const mark=document.createElement('span');mark.className='epc-channel-mark';mark.dataset.ink=name;mark.textContent=name;
   input.onchange=()=>{const mask=layer.value(selected()),bit=1<<index;change(input.checked?mask|bit:mask&~bit);};label.append(input,mark);inputs.push(input);box.querySelector('[data-channels]').append(label);
  }
  box.querySelector('[data-all]').onclick=()=>change(15);
  const densityBox=document.createElement('div');densityBox.className='epc-ink-density';densityBox.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:9px;margin-top:12px';
  const densityInputs=[],densitySliders=[],spotInputs=[],spotSliders=[];
  function readRates(o){try{return layer.density?.(o)||[100,100,100,100];}catch{return [100,100,100,100];}}
  function percentRow(name,labelText,commit){
   const row=document.createElement('div');row.dataset.inkRow=name;row.style.cssText='display:grid;grid-template-columns:48px minmax(40px,1fr) 54px 12px;gap:6px;align-items:center;min-width:0';
   const label=document.createElement('label');label.textContent=labelText;label.htmlFor='epc-density-'+name;
   const slider=document.createElement('input');Object.assign(slider,{type:'range',min:'0',max:'100',step:'1',value:'100'});slider.dataset.densitySlider=name;slider.setAttribute('aria-label','当前图层 '+labelText+' 比例滑条');slider.style.cssText='width:100%;min-width:0;padding:0;border:0;accent-color:#2ac660;background:transparent';
   const input=document.createElement('input');Object.assign(input,{id:label.htmlFor,type:'number',min:'0',max:'100',step:'1',value:'100'});input.dataset.density=name;input.setAttribute('aria-label','当前图层 '+labelText+' 输出比例百分比');input.style.cssText='width:54px;min-width:0;box-sizing:border-box;font:inherit';
   let owner=null;for(const control of [slider,input]){control.disabled=true;control.onfocus=()=>owner=selected();control.onpointerdown=()=>owner=selected();}
   slider.oninput=()=>input.value=slider.value;input.oninput=()=>{if(input.value!==''&&Number.isFinite(Number(input.value)))slider.value=input.value;};
   const save=()=>{if(owner&&selected()!==owner){render();note.textContent='所选图层已变化，未应用拖动结果。';return;}commit(Number(input.value));};slider.onchange=save;input.onchange=save;
   const percent=document.createElement('span');percent.textContent='%';row.append(label,slider,input,percent);densityBox.append(row);return {input,slider};
  }
  for(const [i,name]of ['C','M','Y','K'].entries()){
   const controls=percentRow(name,name,value=>{const rates=readRates(selected());rates[i]=value;changeDensity(rates);});densityInputs.push(controls.input);densitySliders.push(controls.slider);
  }
  for(const [name,label,property]of [['W','W 白墨','white'],['G','G 光油','varnish']]){
   const controls=percentRow(name,label,value=>changeSpot(property,value));controls.input.name=property;controls.input.setAttribute('form','epc-planar-ink-form');spotInputs.push(controls.input);spotSliders.push(controls.slider);
  }
  const glossRow=densityBox.querySelector('[data-ink-row="G"]'),nativeGloss=document.createElement('span');
  nativeGloss.textContent='按原版保护层 · 2 遍';nativeGloss.style.gridColumn='2 / -1';nativeGloss.hidden=true;glossRow.append(nativeGloss);
  box.querySelector('[data-note]').before(densityBox);
  const planarDetails=document.createElement('details');planarDetails.className='epc-planar-ink';planarDetails.style.cssText='margin-top:12px;font:inherit';
  const planarTitle=document.createElement('summary');planarTitle.textContent='平面墨量与原图渐变';planarDetails.append(planarTitle);
  const planarForm=document.createElement('form');planarForm.id='epc-planar-ink-form';planarForm.className='epc-field';planarForm.style.cssText='display:grid;gap:10px;padding-top:10px';
  const hint=document.createElement('p');hint.style.cssText='font-size:11px;color:#888;line-height:1.6;margin:0';hint.textContent='可按图层灰度、透明度或指定方向生成渐变。渐变会接管该墨路的固定比例。先在原版工艺中启用需要的墨路。适用于平面图片、矩形色块和文字。';planarForm.append(hint);
  function number(name,label,value,min=0,max=100){const row=document.createElement('label');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';row.textContent=label;const input=document.createElement('input');Object.assign(input,{type:'number',name,value,min,max,step:'any',required:true});input.style.cssText='width:76px;box-sizing:border-box;font:inherit';row.append(input);return row;}
  for(const [channel,label]of [['C','C'],['M','M'],['Y','Y'],['K','K'],['W','白墨'],['V','G 光油']]){
   const details=document.createElement('details'),summary=document.createElement('summary');details.dataset.plateChannel=channel==='V'?'G':channel;summary.textContent=label+' 渐变';details.append(summary);const group=document.createElement('div');group.style.cssText='display:grid;gap:8px;padding:10px 0';
   const mode=document.createElement('select');mode.name=channel+'Mode';mode.setAttribute('aria-label',label+' 渐变依据');for(const [value,text]of [['off','固定比例'],['luma','跟随原图灰度'],['alpha','跟随原图透明度'],['linear','线性 A → B']]){const option=document.createElement('option');option.value=value;option.textContent=text;mode.append(option);}group.append(mode,number(channel+'Min','输出起点 %',0),number(channel+'Max','输出终点 %',100));
   const invert=document.createElement('label');invert.textContent='反向过渡';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.name=channel+'Invert';invert.append(checkbox);group.append(invert);
   const endpoints=document.createElement('details'),heading=document.createElement('summary');heading.textContent='线性渐变 A / B 位置（图片坐标 %）';endpoints.append(heading);for(const [part,text,value]of [['Ax','A 横向',0],['Ay','A 纵向',50],['Bx','B 横向',100],['By','B 纵向',50]])endpoints.append(number(channel+part,text,value,-100000000,100000000));group.append(endpoints);details.append(group);planarForm.append(details);
  }
  const planarApply=document.createElement('button');planarApply.type='submit';planarApply.className='epc-primary';planarApply.textContent='应用当前图层墨量与渐变';planarForm.append(planarApply);planarDetails.append(planarForm);densityBox.after(planarDetails);
  const castPanel=document.createElement('details');castPanel.className='epc-color-cast';castPanel.style.cssText='font:inherit;margin-top:12px';
  const castTitle=document.createElement('summary');castTitle.textContent='当前图层去色偏';castPanel.append(castTitle);
  const castBody=document.createElement('div');castBody.style.cssText='display:grid;gap:10px;margin-top:10px;min-width:0';
  const castHint=document.createElement('div');castHint.style.cssText='font-size:11px;color:#666;line-height:1.5';
  castHint.textContent='向偏色的一端调节。0 保留原设置。校正写入本机分色数据，卷轴实印尚待验证。';
  const resetCast=document.createElement('button');resetCast.type='button';resetCast.textContent='复位';
  resetCast.setAttribute('aria-label','复位当前图层的三项去色偏设置');
  resetCast.style.cssText='font:inherit;color:inherit;background:none;border:1px solid #ddd;border-radius:6px;padding:3px 8px;cursor:pointer';
  const castHead=document.createElement('div');castHead.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
  castHead.append(castHint,resetCast);castBody.append(castHead);
  const castRows=[],ends=[['减红','减青'],['减绿','减品红'],['减蓝','减黄']];
  const castNotice=document.createElement('div');castNotice.setAttribute('role','status');castNotice.style.cssText='font:inherit;color:#666';
  const castUnavailable='当前墨路组件不支持去色偏。';
  const eligibleCast=o=>!!o?.id&&o.type!=='group'&&o.type!=='activeSelection'&&typeof layer.getCast==='function'&&typeof layer.setCast==='function';
  let castId=null,gesture=null,resetOwner=null;
  function paintCast(row,v){
   row.slider.value=String(v);row.input.value=String(v);
   row.slider.setAttribute('aria-valuetext',v===0?'0，无校正':ends[row.index][v<0?0:1]+' '+Math.abs(v));
  }
  function renderCast(o){
   const eligible=eligibleCast(o);
   castPanel.hidden=!eligible;
   if(!eligible){castId=null;gesture=null;castNotice.textContent='';return;}
   const switched=castId!==o.id;
   if(switched){castId=o.id;castNotice.textContent='';}
   let axes;
   try{axes=layer.getCast(o.id);}catch(e){castNotice.textContent=e.message;}
   if(current&&!current.densityPolicySupported)castNotice.textContent=castUnavailable;
   else if(castNotice.textContent===(window.EPCi18n?.lookup(castUnavailable)??castUnavailable))castNotice.textContent='';
   const locked=!axes||!current?.densityPolicySupported||(pending&&!statusRequest)||current.busy||layer.working;
   for(const row of castRows){
    row.slider.disabled=row.input.disabled=!!locked;
    if(axes&&(switched||gesture?.id!==o.id||gesture.row!==row))paintCast(row,axes[row.index]);
   }
   resetCast.disabled=!!locked;
  }
  async function saveCast(id,row,raw){
   const origin=gesture;
   if(statusRequest)await statusRequest;
   if(disposed)return;
   const o=selected();if(gesture===origin)gesture=null;resetOwner=null;
   if(!eligibleCast(o)||o.id!==id){renderCast(o);return;}
   if(pending||!current?.densityPolicySupported||current.busy||layer.working){renderCast(o);return;}
   const v=Number(raw);
   if(row&&(raw.trim()===''||!Number.isInteger(v)||Math.abs(v)>100)){
    renderCast(o);castNotice.textContent='请输入 −100 到 100 之间的整数。';return;
   }
   pending=true;castNotice.textContent='';
   try{
    const axes=row?layer.getCast(id).slice():[0,0,0];
    if(row)axes[row.index]=v;
    const saving=layer.setCast(id,axes);render();await saving;
   }catch(e){if(selected()?.id===id)castNotice.textContent=e.message;}
   finally{pending=false;render();}
  }
  ends.forEach(([minus,plus],index)=>{
   const rowElement=document.createElement('div');rowElement.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:8px;align-items:end';
   const rail=document.createElement('div');rail.style.cssText='display:grid;min-width:0';
   const labels=document.createElement('div');labels.style.cssText='display:flex;justify-content:space-between;font-size:11px';
   for(const text of [minus,plus]){const caption=document.createElement('span');caption.textContent=text;labels.append(caption);}
   const slider=document.createElement('input'),input=document.createElement('input');
   for(const [el,type] of [[slider,'range'],[input,'number']]){
    Object.assign(el,{type,min:'-100',max:'100',step:'1',value:'0'});
    el.setAttribute('aria-label',minus+'或'+plus+(type==='range'?'滑条':'数值'));
   }
   slider.style.cssText='width:100%;min-width:0;margin:4px 0;padding:0;accent-color:#2ac660';
   input.style.cssText='font:inherit;width:100%;min-width:0;box-sizing:border-box';
   const row={index,slider,input};castRows.push(row);
   const begin=()=>{gesture={row,id:selected()?.id};};
   for(const c of [slider,input]){c.onfocus=begin;c.onpointerdown=begin;}
   slider.oninput=()=>{if(!gesture)begin();paintCast(row,Number(slider.value));};
   input.oninput=()=>{
    if(!gesture)begin();
    if(input.value!==''&&input.validity.valid)slider.value=input.value;
   };
   // Commit a drag or an edit only for the layer where the gesture began.
   slider.onchange=()=>saveCast(gesture?.id,row,slider.value);
   input.onchange=()=>saveCast(gesture?.id,row,input.value);
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}};
   for(const c of [slider,input])c.onblur=()=>{if(gesture?.row===row)gesture=null;};
   rail.append(labels,slider);rowElement.append(rail,input);castBody.append(rowElement);
  });
  resetCast.onpointerdown=resetCast.onfocus=()=>{resetOwner=selected()?.id;};
  resetCast.onclick=()=>saveCast(resetOwner??castId,null,'0');
  castBody.append(castNotice);castPanel.append(castBody);planarDetails.before(castPanel);
  let planarTarget=null,planarKey='',planarDirty=false;
  planarForm.addEventListener('input',()=>planarDirty=true);planarForm.addEventListener('change',()=>planarDirty=true);
  function renderPlanar(o){
   const enabled=!!current?.planarGradientSupported&&!!layer.planar&&window.EPCPlanarInk?.flat(o);
   for(const input of planarForm.elements)input.disabled=pending||current?.busy||!enabled;
   let settings;try{settings=layer.planar?.(o);}catch{return;}
   if(!settings)return;const nextKey=JSON.stringify(settings);if(o===planarTarget&&(planarDirty||nextKey===planarKey))return;
   planarTarget=o;planarKey=nextKey;planarDirty=false;planarForm.elements.white.value=settings.white;planarForm.elements.varnish.value=settings.varnish;
   for(const name of ['C','M','Y','K','W','V']){const f=settings.fields[name];planarForm.elements[name+'Mode'].value=f?.mode||'off';planarForm.elements[name+'Min'].value=f?.min??0;planarForm.elements[name+'Max'].value=f?.max??100;planarForm.elements[name+'Invert'].checked=!!f?.invert;for(const [suffix,value]of [['Ax',f?.a?.[0]??0],['Ay',f?.a?.[1]??.5],['Bx',f?.b?.[0]??1],['By',f?.b?.[1]??.5]])planarForm.elements[name+suffix].value=value*100;}
  }
  planarForm.onsubmit=async e=>{
   e.preventDefault();if(pending||!current?.planarGradientSupported||!layer.setPlanar)return;
   if(selected()!==planarTarget||JSON.stringify(layer.planar(selected()))!==planarKey){note.textContent='图层或设置已变化，请重新选择图层后再应用';return;}
   const value=name=>Number(planarForm.elements[name].value),fields={};
   for(const name of ['C','M','Y','K','W','V']){const mode=planarForm.elements[name+'Mode'].value;if(mode==='off')continue;fields[name]={mode,min:value(name+'Min'),max:value(name+'Max'),invert:planarForm.elements[name+'Invert'].checked};if(mode==='linear')Object.assign(fields[name],{a:[value(name+'Ax')/100,value(name+'Ay')/100],b:[value(name+'Bx')/100,value(name+'By')/100]});}
   pending=true;render();let error;try{await layer.setPlanar({...layer.planar(planarTarget),white:value('white'),varnish:value('varnish'),fields});planarDirty=false;}catch(e){error=e.message;}finally{pending=false;render();if(error)note.textContent=error;}
  };
  async function changeDensity(rates){if(pending||!current?.densityPolicySupported||!layer.setDensity)return;pending=true;note.textContent='正在保存当前图层比例…';render();let error;try{await layer.setDensity(rates);}catch(e){error=e.message;}finally{pending=false;render();if(error)note.textContent=error;}}
  async function changeSpot(property,value){if(pending||!current?.planarGradientSupported||!layer.setPlanar)return;const o=selected();if(!window.EPCPlanarInk?.flat(o))return;pending=true;render();let error;try{const settings=layer.planar(o);settings[property]=value;await layer.setPlanar(settings);planarKey=JSON.stringify(layer.planar(o));}catch(e){error=e.message;}finally{pending=false;render();if(error)note.textContent=error;}}
  function renderDensity(o){
   const rates=readRates(o);for(let i=0;i<4;i++){const input=densityInputs[i],slider=densitySliders[i];if(document.activeElement!==input&&document.activeElement!==slider)input.value=slider.value=rates[i];input.disabled=slider.disabled=pending||!o||!current?.densityPolicySupported||current.busy;}
   const enabled=!!current?.planarGradientSupported&&!!layer.planar&&window.EPCPlanarInk?.flat(o);const settings=enabled?layer.planar(o):{white:100,varnish:100};for(let i=0;i<2;i++){const input=spotInputs[i],slider=spotSliders[i];if(document.activeElement!==input&&document.activeElement!==slider)input.value=slider.value=settings[i?'varnish':'white'];input.disabled=slider.disabled=pending||current?.busy||!enabled;}
  }
  function selected(){try{return layer.selected();}catch{return null;}}
  function render(){
   const o=selected();renderPlanar(o);renderDensity(o);renderCast(o);let allowed=renderPlate(o);
   const translucent=renderCoverage(o);
   const whiteTip=translucent==='standard'?'W 100% 保留实色笔画的白底。W 0% 保留彩墨并关闭这一层的白墨。':'';
   for(const control of [spotSliders[0],spotInputs[0]])if(control.title!==(window.EPCi18n?.lookup(whiteTip)??whiteTip))control.title=whiteTip;
   if(translucent){allowed='CMYKW';plateSelect.disabled=true;}
   legacyHelp.hidden=translucent;
   if(allowed==='K'||allowed==='W')castPanel.hidden=true;
   if(translucent){
    const glossText=translucent==='dtf'?'按原版保护层 · 2 遍':[6,7].includes(Number(o?.subPrintModel))?'沿用原版工艺光油':'关闭';
    if(nativeGloss.textContent!==(window.EPCi18n?.lookup(glossText)??glossText))nativeGloss.textContent=glossText;
   }
   for(const child of glossRow.children)if(child!==glossRow.firstElementChild)child.hidden=child===nativeGloss?!translucent:!!translucent;
   const help=translucent==='dtf'?'DTF 模式同步调整彩墨与白底，光油采用原版保护层。':translucent?'半透明模式按图层透明度同步调整彩墨与白底。':allowed===plateChannels.auto?'渐变会接管该墨路的固定比例。原版工艺须启用对应墨路。':'当前墨版的比例可整体缩放渐变。';
   const helpText='可按图层灰度、透明度或指定方向生成渐变。'+help;
   if(hint.textContent!==(window.EPCi18n?.lookup(helpText)??helpText))hint.textContent=helpText;
   box.hidden=!document.body.classList.contains('epc-native-layout');
   const disabled=pending||!o||!current?.ready||!current.layerPolicySupported||current.busy;
   for(const [i,name] of ['C','M','Y','K'].entries()){
    const mapped=allowed.includes(name);inputs[i].checked=mapped&&!!((draft??layer.value(o))&1<<i);
    inputs[i].disabled=disabled||!mapped;
    if(!mapped)densityInputs[i].disabled=densitySliders[i].disabled=true;
   }
   for(const [i,name] of ['W','G'].entries())if(!allowed.includes(name))spotInputs[i].disabled=spotSliders[i].disabled=true;
   for(const sections of planarForm.querySelectorAll('details[data-plate-channel]')){
    sections.hidden=!allowed.includes(sections.dataset.plateChannel);
    const alphaOption=sections.querySelector('option[value=alpha]');
    if(alphaOption)alphaOption.disabled=translucent;
   }
   box.querySelector('[data-all]').disabled=disabled||(!translucent&&allowed!==plateChannels.auto);
   if(!pending&&(!consent||!o))note.textContent=!o?'请选择单个图层。':!current?.layerPolicySupported?'逐图层墨路组件尚未就绪，请安装对应更新。':translucent==='dtf'?'当前图层使用 DTF 半透明，保护光油沿用原版覆盖。':translucent?'当前图层使用半透明，W 调节白底覆盖上限。':allowed===plateChannels.auto?message({...current,mask:layer.value(o)}):'此图层只写入 '+allowed+' 墨版。重叠处保留其他墨版；卷轴实印尚未验证。';
   if(consent){
    const plan=layer.editorPlan();
    consent.checked=!!plan.allowed;
    consent.parentElement.style.display=plan.black?'flex':'none';
    if(!pending&&o&&!(window.EPCi18n?.sourceText(note)??note.textContent).startsWith('兼容分色'))note.textContent='兼容分色 · 比例应用到彩图与工艺遮罩。设备会再次分色，不能保证物理单墨路。独立墨版可从文件菜单导出。';
   }
  }
  function message(s){if(s.fault)return '本机墨路组件错误（'+s.fault+'）。';if(s.busy)return '本机正在处理数据，设置已锁定。';const rates=readRates(selected());return '图层设置：'+['C','M','Y','K'].map((name,i)=>name+' '+(s.mask&1<<i?rates[i]:0)+'%').join(' · ')+'。正式打印尚未接通独立比例；本机测试请用“文件”菜单。';}
  async function read(){
   if(pending||disposed)return;pending=true;
   statusRequest=(async()=>{try{current=await (layer.readSettings?.()??api('/ink/status'));if(current.backend!=='editor'&&current.mask!==15&&!current.busy)current=await api('/ink/mask',{mask:15});}catch(e){current=null;note.textContent=e.message+'，点击此处重试。';}})();
   render();
   try{await statusRequest;}finally{statusRequest=null;pending=false;lastRead=Date.now();render();}
  }
  async function change(mask){if(pending||!current?.ready||!current.layerPolicySupported)return;pending=true;draft=mask;note.textContent='正在保存当前图层墨路…';render();let error;try{await layer.set(mask);}catch(e){error=e.message;}finally{pending=false;draft=null;render();if(error)note.textContent=error;}}
  note.onclick=read;
  function attach(){tick=0;if(disposed)return;
   const title=[...document.querySelectorAll('span')].find(e=>(e.textContent.trim()==='墨水模式'||window.EPCi18n?.matches('ink',e.textContent))&&e.getBoundingClientRect().width>0&&!e.closest('#epc-ink-control'));
   const next=title?.parentElement?.parentElement;
   if(next&&next!==target){target=next;next.append(box);if(Date.now()-lastRead>1000)read();}
   else if(!next&&box.isConnected){box.remove();target=null;}
  }
  const observer=new MutationObserver(()=>{if(!tick)tick=requestAnimationFrame(attach);});observer.observe(document.body,{childList:true,subtree:true});
  const timer=setInterval(()=>{if(box.isConnected&&!pending){render();if(Date.now()-lastRead>3000)read();}},300);attach();
  const result={read,change,getState:()=>({...current,mask:layer.value(selected()),objectId:selected()?.id}),dispose(){disposed=true;observer.disconnect();clearInterval(timer);cancelAnimationFrame(tick);box.remove();layer.dispose();}};
  window.__EPC_INK_UI=result;return result;
 }};
})();
