import {configureLanguage} from './language.js';
const $=s=>document.querySelector(s);
const parts=[
 ['主动前翼','Front wing','多层翼片引导气流绕过前轮，调节前轴下压力与整车气动平衡。','The multi-element front wing directs airflow around the front tyres and adjusts front downforce and aerodynamic balance.'],
 ['碳纤维单体壳','Monocoque','碳纤维复合材料构成座舱的承力结构，并为车手提供碰撞保护。','The carbon-fibre survival cell carries chassis loads and protects the driver in a collision.'],
 ['Halo 防护架','Halo','围绕驾驶舱的钛合金结构保护车手头部，将载荷传递至车身。','A titanium structure surrounds the cockpit, shielding the driver’s head and transferring loads into the chassis.'],
 ['悬挂系统','Suspension','连杆将车轮与底盘相连，控制车轮运动并维持轮胎接地。','Suspension links connect the wheels to the chassis, controlling wheel movement and keeping the tyres in contact with the track.'],
 ['冷却系统','Cooling','侧箱内的散热器和风道将动力系统产生的热量带走。','Radiators and ducts inside the sidepods carry heat away from the powertrain.'],
 ['混合动力单元','Power unit','DM01 动力单元位于座舱后方，将 V6 内燃机与电驱系统集成。','Behind the cockpit, the DM01 power unit combines a V6 combustion engine with an electric drive system.'],
 ['变速箱','Transmission','八速变速箱将动力传递至后轴，同时构成车尾的承力结构。','The eight-speed gearbox transmits power to the rear axle and forms part of the rear load-bearing structure.'],
 ['主动尾翼','Rear wing','可调翼片改变尾部气流，在直线阻力和弯道下压力之间取得平衡。','Adjustable flaps alter rear airflow to balance straight-line drag and cornering downforce.'],
 ['底板','Floor','车底流道与扩散器共同控制底部气流，为赛车产生下压力。','Underfloor channels and the diffuser control airflow beneath the car to generate downforce.'],
 ['光头轮胎','Slick tyres','无花纹胎面扩大干地接触面积，为制动、转向与加速提供抓地力。','A treadless surface maximises dry contact with the track for grip under braking, cornering and acceleration.']
];
let english=false;
let loadFailed=false;
const tr=(zh,en)=>english?en:zh;
const metrics=[['动力架构','V6','HYBRID','engine','Powertrain'],['发动机排量','1.6','L','piston','Displacement'],['最高转速','15,000','RPM','gauge','Maximum engine speed'],['综合输出','>1,000','BHP','bolt','Combined output']];
const icons={box:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',layers:'<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',expand:'<path d="M9 3H3v6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',rotate:'<ellipse cx="12" cy="12" rx="9" ry="5"/><path d="m16 4 3 4-5 1"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',reset:'<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>',mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v4"/>',gauge:'<path d="M3 18a10 10 0 1 1 18 0H3zM12 14l5-6M6 12l2 1M10 7l1 2"/>',engine:'<path d="M3 8h4l2-3h7l2 3h3v10h-5l-2 2H8l-3-4H3zM9 2h6M1 9v6"/>',piston:'<path d="m7 3 11 5-3 7-11-5zM6 6l10 5M9 13l-3 6 4 2 3-7"/>',bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>'};
function icon(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const num=i=>String(i+1).padStart(2,'0');
function renderSpecs(){
 const rows=metrics.map(([zh,value,unit,ic,en])=>[tr(zh,en),value,unit,ic]);
 $('#metrics').innerHTML=rows.map(([label,val,unit,ic])=>'<div class="metric"><span class="metlabel">'+icon(ic)+label+'</span><strong>'+val+'</strong><small>'+unit+'</small></div>').join('');
 const specs=[...rows.map(([label,value,unit])=>[label,value+' '+unit]),
   [tr('动力单元','Power unit'),'Red Bull Ford Powertrains DM01'],
   [tr('变速箱','Transmission'),tr('8 速','8-speed')],
   [tr('参考车宽','Reference width'),tr('约 2,000 mm','Approx. 2,000 mm')]];
 $('#specbody').innerHTML='<table>'+specs.map(([label,value])=>'<tr><td>'+label+'</td><td>'+value+'</td></tr>').join('')+'</table><p>'+tr('参数取自所附概念示意图。展台中的三维结构为示意重建。','Specifications are taken from the supplied concept drawing. The 3D model is an illustrative reconstruction.')+'</p>';
}
$('#parts').innerHTML=parts.map(([zh,en],i)=>'<button class="part" data-part="'+i+'"><span class="num">'+num(i)+'</span><strong>'+zh+'</strong><small>'+en+'</small><span class="chev">›</span></button>').join('');
let viewer,spin=false,selected=-1;
const stage=$('#stage'),pinLayer=$('#pins');
const pinIds=[0,2,7];
pinLayer.innerHTML=pinIds.map(i=>'<button class="pin" data-part="'+i+'" title="'+parts[i][0]+'" aria-label="'+parts[i][0]+'">'+num(i)+'</button>').join('');
const pinButtons=[...pinLayer.children];
function positionPins(){
 if(!$('#markers').checked||$('#show').hidden)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!viewer)return;
 const anchors=viewer.getAnchors();
 pinButtons.forEach((button,k)=>{
   const point=anchors[pinIds[k]];
   button.hidden=!point.visible;
   button.style.left=point.x*w+'px';
   button.style.top=(point.y*h-20)+'px';
 });
}
new ResizeObserver(positionPins).observe(stage);
const slider=$('#disassembly'),scrubber=$('#scrubber');
function progress(value){
 const percent=Math.round(value*1000)/10;
 slider.value=String(percent);
 $('#percentage').textContent=percent+'%';
 slider.setAttribute('aria-valuetext',percent+'%');
}
const tourButton=$('#tour');
const stopDuration=4500;
let tourState='idle',timer=0,deadline=0,remaining=stopDuration;
function renderTour(){
 tourButton.textContent=tourState==='running'?tr('暂停巡览','Pause tour'):
   tourState==='paused'?tr('继续巡览','Resume tour'):tr('自动巡览','Auto tour');
 tourButton.disabled=!viewer;
}
function stopTour(){
 clearTimeout(timer);
 tourState='idle';
 remaining=stopDuration;
 viewer?.pauseFlight(false);
 renderTour();
}
function advanceAfter(delay){
 deadline=performance.now()+delay;
 timer=setTimeout(()=>{
   if(selected===parts.length-1){stopTour();return}
   selectPart(selected+1,null,true);
   advanceAfter(stopDuration);
 },delay);
}
function pauseTour(){
 if(tourState!=='running')return;
 clearTimeout(timer);
 remaining=Math.max(0,deadline-performance.now());
 tourState='paused';
 viewer.pauseFlight(true);
 renderTour();
}
tourButton.onclick=()=>{
 if(!viewer)return;
 if(tourState==='running'){pauseTour();return}
 if(tourState==='idle'){selectPart(0,null,true);remaining=stopDuration}
 viewer.pauseFlight(false);
 tourState='running';
 renderTour();
 advanceAfter(remaining);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTour()});
window.addEventListener('pagehide',pauseTour);
stage.addEventListener('pointerdown',event=>{if(event.target.tagName==='CANVAS')pauseTour()},true);
stage.addEventListener('wheel',pauseTour,{passive:true});
function selectPart(i,hit,fromTour=false){
 if(!fromTour)stopTour();
 selected=i;
 document.querySelectorAll('.part').forEach((el,j)=>el.classList.toggle('selected',i===j));
 if(i<0)viewer?.leaveFocus();
 viewer?.select(i);
 const detail=$('#detail');
 detail.hidden=i<0;
 if(i<0)return;
 spinning(false);
 viewer?.focusPart(i,hit);
 renderDetail(i);
}
function renderDetail(i){
 const detail=$('#detail');
 const [zh,en,zhDescription,enDescription]=parts[i];
 detail.querySelector('small').textContent=num(i)+' / '+en.toUpperCase();
 detail.querySelector('strong').textContent=tr(zh,en);
 detail.querySelector('p').textContent=tr(zhDescription,enDescription);
 renderTour();
 $('#previous-part').disabled=i===0;
 $('#next-part').disabled=i===parts.length-1;
}
$('#previous-part').onclick=()=>selectPart(selected-1);
$('#next-part').onclick=()=>selectPart(selected+1);
$('#detail .back').onclick=()=>selectPart(-1);
const mobile=matchMedia('(max-width:760px)');
function placeDetail(){const detail=$('#detail');if(mobile.matches)stage.after(detail);else stage.append(detail)}
mobile.addEventListener('change',placeDetail);placeDetail();
slider.onpointerdown=()=>{if(viewer)viewer.scrub(viewer.getProgress())};
slider.oninput=()=>{selectPart(-1);viewer?.scrub(Number(slider.value)/100);progress(Number(slider.value)/100)};
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>selectPart(Number(b.dataset.part)));
async function initialize(){
 try{
   const {createViewer}=await import('./model.js');
   viewer=await createViewer($('#webgl'),selectPart,progress);
   viewer.select(selected);
   renderTour();
   $('#error').hidden=true;
   pinLayer.hidden=!$('#markers').checked;
   function update(){if(!document.hidden)positionPins();requestAnimationFrame(update)}
   update();
 }catch{
   loadFailed=true;
   renderStatus();
   for(const id of ['spin','plus','minus','reset','assembled','exploded','markers'])$('#'+id).disabled=true;
 }
}
function spinning(v){spin=v;viewer?.setRotate(v);$('#spin').classList.toggle('on',v);$('#spin').setAttribute('aria-pressed',String(v))}
function mode(ex){if(!viewer)return;selectPart(-1);scrubber.hidden=!ex;$('#assembled').classList.toggle('chosen',!ex);$('#exploded').classList.toggle('chosen',ex);$('#viewname').textContent=ex?'EXPLODED':'PERSPECTIVE';$('.viewtag small').textContent=ex?'/ 02':'/ 01';viewer?.setExplode(ex?1:0)}
function restore(){spinning(false);mode(false);selectPart(-1);viewer?.reset()}
$('#assembled').onclick=()=>mode(false);
$('#exploded').onclick=()=>mode(true);
$('#spin').onclick=()=>{if(viewer){pauseTour();spinning(!spin)}};
for(const [id,factor] of [['plus',1.16],['minus',1/1.16]])$('#'+id).onclick=()=>{pauseTour();viewer?.zoom(factor)};
$('#reset').onclick=restore;$('#markers').onchange=e=>{pinLayer.hidden=!e.target.checked;positionPins()};
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.viewer').requestFullscreen()}catch{stage.scrollIntoView({block:'center'})}};
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>{pauseTour();document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==b.dataset.page);document.querySelectorAll('nav button').forEach(n=>n.classList.toggle('active',n===b));spinning(false);positionPins()};
stage.onkeydown=e=>{
 if(e.target!==stage)return;
 if(e.key==='Escape'&&selected<0)restore();
 if(e.key==='+'||e.key==='-')viewer?.zoom(e.key==='+'?1.16:.86);
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected>=0)selectPart(-1)});
function renderStatus(){
 $('#error').textContent=loadFailed
   ?tr('无法启动 WebGL。请启用浏览器硬件加速，或打开参考图纸查看整车结构。','WebGL could not start. Enable hardware acceleration or open the reference drawing to explore the car.')
   :tr('正在加载三维模型…','Loading 3D model…');
}
configureLanguage('APEX LAB · RB22 Engineering Lab',language=>{
 english=language==='en';
 renderSpecs();
 renderStatus();
 document.querySelectorAll('.part').forEach((button,i)=>{
   button.querySelector('strong').textContent=tr(parts[i][0],parts[i][1]);
   button.querySelector('small').hidden=english;
 });
 pinButtons.forEach((button,k)=>{
   const part=parts[pinIds[k]];
   button.title=tr(part[0],part[1]);
   button.setAttribute('aria-label',button.title);
 });
 if(selected>=0)renderDetail(selected);
});
initialize();
