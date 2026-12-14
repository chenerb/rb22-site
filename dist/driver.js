import {configureLanguage} from './language.js';
const moments={
  2015:['17 岁，出现在发车格','澳大利亚大奖赛，维斯塔潘驾驶 Toro Rosso 完成 F1 首秀，成为当时锦标赛历史上最年轻的参赛车手。'],
  2016:['巴塞罗那，首次获胜','第一次代表红牛车队出战，他就在西班牙大奖赛守住领先。18 岁零 228 天，他成为 F1 最年轻的分站冠军。'],
  2021:['阿布扎比，首个世界冠军','赛季收官战的最后一圈，维斯塔潘取得领先，成为首位赢得 F1 车手世界冠军的荷兰人。'],
  2024:['拉斯维加斯，四连冠','从 2021 到 2024，他连续四个赛季赢得车手世界冠军，并在拉斯维加斯提前锁定第四冠。']
};
const englishMoments={
  2015:['On the grid at 17','Verstappen made his F1 debut for Toro Rosso at the Australian Grand Prix, becoming the youngest driver to start a Formula One race.'],
  2016:['A first victory in Barcelona','In his first race for Red Bull, Verstappen held the lead in Spain. At 18 years and 228 days old, he became the youngest Grand Prix winner in F1 history.'],
  2021:['A first world title in Abu Dhabi','Verstappen took the lead on the final lap of the season finale to become the first Dutch Formula One world champion.'],
  2024:['Four in a row in Las Vegas','Verstappen won the drivers’ championship in four consecutive seasons from 2021 to 2024, securing his fourth title in Las Vegas.']
};
const moment=document.querySelector('#moment');
const years=[...document.querySelectorAll('[data-year]')];
let activeYear=years[0].dataset.year;
let language='zh-CN';
function renderMoment(){
  const [title,copy]=(language==='en'?englishMoments:moments)[activeYear];
  moment.querySelector('span').textContent=activeYear;
  moment.querySelector('h3').textContent=title;
  moment.querySelector('p').textContent=copy;
  years.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.year===activeYear)));
}
for(const button of years)button.addEventListener('click',()=>{
  activeYear=button.dataset.year;
  renderMoment();
});
configureLanguage('Max Verstappen · Driver archive and Engineering Lab',next=>{
  language=next;
  renderMoment();
});
const hero=document.querySelector('.hero-section'),canvas=hero.querySelector('canvas');
function drawContours(){
 const w=hero.clientWidth,h=hero.clientHeight,dpr=Math.min(devicePixelRatio,2);
 canvas.width=w*dpr;canvas.height=h*dpr;const c=canvas.getContext('2d');if(!c)return;
 c.scale(dpr,dpr);c.strokeStyle='rgba(153,172,210,.18)';c.lineWidth=.8;
 for(let band=0;band<37;band++){
   c.beginPath();
   for(let step=0;step<=220;step++){
     const t=step/220*Math.PI*2,r=60+band*22;
     const wave=1+.15*Math.sin(t*3+band*.035)+.07*Math.cos(t*5-band*.045);
     const x=w*.76+r*wave*Math.cos(t)*1.33,y=h*.56+r*wave*Math.sin(t)*.82;
     if(step)c.lineTo(x,y);else c.moveTo(x,y);
   }
   c.closePath();c.stroke();
 }
}
new ResizeObserver(drawContours).observe(hero);
const motion=matchMedia('(prefers-reduced-motion:no-preference) and (pointer:fine)');
hero.addEventListener('pointermove',e=>{if(!motion.matches)return;const rect=hero.getBoundingClientRect();hero.style.setProperty('--px',((e.clientX-rect.left)/rect.width-.5)*10+'px');hero.style.setProperty('--py',((e.clientY-rect.top)/rect.height-.5)*5+'px')});
hero.addEventListener('pointerleave',()=>{hero.style.setProperty('--px','0px');hero.style.setProperty('--py','0px')});

// Derive every layer from the same scroll position so reversing a swipe retraces the scene.
const archive=document.querySelector('.career');
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let scrollFrame=0;
function updateScrollLayers(){
  scrollFrame=0;
  if(reduceMotion.matches)return;
  const bounds=hero.getBoundingClientRect();
  const progress=Math.min(1,Math.max(0,-bounds.top/bounds.height));
  const distance=progress*bounds.height;
  hero.style.setProperty('--portrait-travel',distance*.42+'px');
  hero.style.setProperty('--title-travel',-distance*.17+'px');
  hero.style.setProperty('--title-drift',-progress*Math.min(bounds.width*.035,52)+'px');
  hero.style.setProperty('--number-travel',distance*.19+'px');
  const remaining=Math.min(1,Math.max(0,(archive.getBoundingClientRect().top/innerHeight-.32)/.68));
  archive.style.setProperty('--archive-offset',remaining*28+'px');
}
function scheduleLayers(){
  if(!scrollFrame&&!reduceMotion.matches)scrollFrame=requestAnimationFrame(updateScrollLayers);
}
window.addEventListener('scroll',scheduleLayers,{passive:true});
window.addEventListener('resize',scheduleLayers);
window.addEventListener('pageshow',scheduleLayers);
reduceMotion.addEventListener('change',scheduleLayers);
updateScrollLayers();
