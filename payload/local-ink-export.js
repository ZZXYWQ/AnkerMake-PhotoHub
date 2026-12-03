/* PhotoHub 0.8.8.5: local CMYK fixture export only; no print-route integration. */
(() => {
 'use strict';
 const pending=new Set(['queued','running']);
 function create({api,status=()=>{}}){
  let view=null,job=null,result=null,cap=null,error='',busy=false,timer=null,disposed=false;
  const element=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  function render(){
   if(!view?.isConnected)return;
   const s=view.querySelector('[data-local-state]');
   const labels={queued:'排队中',running:'正在生成并核验',done:'本机数据核验通过',error:'本机测试失败',cancelled:'已取消'};
   s.textContent=error||(!cap?'正在检查本机组件…':!cap.ready?cap.message||'当前原版版本尚不支持本机分色测试':job?labels[job.status]||job.status:'本机组件已就绪');
   view.querySelector('[data-local-run]').disabled=busy||!cap?.ready||pending.has(job?.status);
   view.querySelector('[data-local-check]').disabled=busy||pending.has(job?.status);
   const cancel=view.querySelector('[data-local-cancel]');cancel.hidden=!pending.has(job?.status);cancel.disabled=busy||job?.cancelRequested===true;
   const bar=view.querySelector('progress');bar.hidden=!pending.has(job?.status);bar.value=Number(job?.progress)||0;
   const output=view.querySelector('[data-local-result]');output.replaceChildren();
   if(job?.status==='done'&&result?.verified===true){
    output.append(element('p','本机 PRN 数据已核验，未发送到打印机。'));
    const label=element('label','输出文件夹'),path=element('input');path.type='text';path.readOnly=true;path.value=result.outputFolder||'';path.style.width='100%';path.onclick=()=>path.select();label.style.display='block';label.append(path);output.append(label);
    output.append(element('p','目录内包含原始 CMYK TIFF、PRN、六路图像和逐格审计记录。'));
   }
  }
  async function check(){if(disposed||busy)return;busy=true;error='';render();try{cap=await api('/ink/local-export/capabilities');}catch(e){cap={ready:false};error=e.message;}finally{busy=false;render();}}
  async function poll(){
   clearTimeout(timer);if(disposed||!job||!pending.has(job.status))return;
   try{job=await api('/ink/local-export/jobs/'+job.id);error=job.status==='error'?(job.error||job.message||'本机计算失败'):'';
    if(job.status==='done'){result=await api('/ink/local-export/jobs/'+job.id+'/result');if(result.verified!==true)throw Error('最终数据尚未通过核验');status('本机 CMYK 测试完成；未发送到打印机。');}
   }catch(e){error=e.message;job={...job,status:'error'};status(error);}
   render();if(pending.has(job?.status))timer=setTimeout(poll,500);
  }
  async function start(){if(disposed||busy||!cap?.ready||pending.has(job?.status))return;busy=true;error='';result=null;render();try{job=await api('/ink/local-export/jobs',{kind:'cmyk-30-cells'});status('正在本机生成 30 格 CMYK 验证数据…');}catch(e){error=e.message;status(error);}finally{busy=false;render();}if(pending.has(job?.status))timer=setTimeout(poll,150);}
  async function cancel(){if(disposed||busy||!pending.has(job?.status))return;busy=true;render();try{job=await api('/ink/local-export/jobs/'+job.id+'/cancel',{});}catch(e){error=e.message;}finally{busy=false;render();}if(pending.has(job?.status))timer=setTimeout(poll,150);}
  function mount(root){
   view=root;root.classList.add('epc-field');root.innerHTML='<p>仅在本机生成固定的 30 格 CMYK 测试数据，不使用或更改当前设计。</p><p>C、M、Y、K 各验证 0%、20%、40%、60%、80%、100%，另含六格混合比例。完成后导出原始数据和逐格核验记录。</p><p><strong>实验功能：打印机接收此数据的流程尚未接通，正式打印中的比例问题仍未修复。</strong></p><div class="epc-actions"><button type="button" class="epc-primary" data-local-run>生成并核验 30 格样张</button><button type="button" data-local-check>重新检查</button><button type="button" data-local-cancel hidden>取消计算</button></div><progress max="100" value="0" hidden></progress><p role="status" data-local-state></p><div data-local-result></div>';
   root.querySelector('[data-local-run]').onclick=start;root.querySelector('[data-local-check]').onclick=check;root.querySelector('[data-local-cancel]').onclick=cancel;render();if(!cap)check();
   return ()=>{if(view===root)view=null;};
  }
  return {mount,check,start,cancel,getState:()=>({capabilities:cap,job,result,error}),dispose(){disposed=true;view=null;clearTimeout(timer);}};
 }
 window.EPCLocalInkExport={create};
})();
