// Visitor preferences are local to this device.
;(()=>{
 const $=id=>document.getElementById(id)
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const key='assalom.camera.1'
 const modes={
  cinema:['Кино',0,86,87,78,54,86],
  natural:['Естественно',0,53,56,44,18,83],
  still:['Стабильно',0,0,0,0,0,80]
 }
 const sliders=[
  ['lens','Эффект объектива',0,100],['body','Движение корпуса',0,125],
  ['bob','Покачивание при ходьбе',0,125],['inertia','Инерция',0,100],
  ['blur','Размытие в движении',0,100],['fov','Поле зрения',62,104],
  ['sensitivity','Чувствительность',25,200],['ev','Экспозиция',-12,12],
  ['sharp','Резкость',0,100]
 ]
 const def=()=>media.matches?'still':'cinema'
 const state={quality:'auto',sensitivity:100,ev:0,sharp:48}
 const format=(k,v)=>k==='ev'?(v>0?'+':'')+(v/10).toFixed(1).replace('.',',')+' EV':v+(k==='fov'?'°':' %')
 function select(id){
  state.mode=id
  for(let i=0;i<6;i++)state[sliders[i][0]]=modes[id][i+1]
 }
 select(def())
 const qualities={auto:'Авто',eco:'Быстрое',balanced:'Баланс',high:'Высокое',ultra:'Ультра'}
 try{
  const stored=JSON.parse(localStorage.getItem(key))
  if(stored){
   if(Object.hasOwn(qualities,stored.quality))state.quality=stored.quality
   if(Object.hasOwn(modes,stored.mode))select(stored.mode)
   for(const [k,,lo,hi] of sliders)if(Number.isInteger(stored[k])&&stored[k]>=lo&&stored[k]<=hi)state[k]=stored[k]
   if(media.matches)select('still')
  }
 }catch{}
 const panel=$('cameraPanel'),open=$('cameraButton')
 panel.innerHTML=`
 <div class="camHead"><h2 id="cameraTitle">Камера</h2><button id="camClose" aria-label="Закрыть настройки"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
 <div class="profiles" role="group" aria-label="Режим камеры">${Object.entries(modes).map(([id,[title]])=>'<button data-mode="'+id+'">'+title+'</button>').join('')}</div>
 <div class="camScroll">
 ${sliders.map(([k,name,lo,hi],i)=>(i===0?'<h3>Движение</h3>':i===5?'<h3>Изображение и управление</h3>':'')+
  '<label class="camControl" for="cam-'+k+'"><span>'+name+'</span><output id="out-'+k+'" for="cam-'+k+'"></output><input type="range" id="cam-'+k+'" min="'+lo+'" max="'+hi+'" step="1"></label>').join('')}
 <label class="camQuality">Качество графики<select id="cam-quality">${Object.entries(qualities).map(([id,t])=>'<option value="'+id+'">'+t+'</option>').join('')}</select></label>
 <p id="camNote"></p></div>
 <div class="camFoot"><button id="camReset">Сбросить</button><button id="camDone">Готово</button></div>`
 let gpu=true
 function sync(write=true){
  for(const [k,,lo,hi] of sliders){
   const range=$('cam-'+k),v=state[k],off=!gpu&&['lens','blur','sharp'].includes(k)
   range.value=v;range.disabled=off
   range.style.setProperty('--fill',100*(v-lo)/(hi-lo)+'%')
   const val=off?'WebGL':format(k,v)
   $('out-'+k).textContent=val
   range.setAttribute('aria-valuetext',val)
  }
  $('cam-quality').value=state.quality
  for(const b of panel.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode))
  const motion=state.body+state.bob+state.blur+state.inertia
  $('camNote').textContent=(!gpu?'Без WebGL часть эффектов недоступна. ':'')+
   (media.matches&&!motion?'Включено уменьшение движения. ':'')+'Настройки сохраняются на этом устройстве.'
  if(write)try{localStorage.setItem(key,JSON.stringify(state))}catch{}
 }
 function close(){
  if(panel.hidden)return
  panel.hidden=true;open.setAttribute('aria-expanded','false')
  document.body.classList.remove('camShow')
  open.focus({preventScroll:true})
 }
 function show(){
  if(document.body.classList.contains('riding')||!$('shade').hidden||$('hud').hidden||document.querySelector('.photoViewer[open]'))return
  api.releaseControls()
  sync(false)
  panel.hidden=false;panel.querySelector('.camScroll').scrollTop=0
  document.body.classList.add('camShow');open.setAttribute('aria-expanded','true')
  panel.querySelector('button[aria-pressed=true]').focus({preventScroll:true})
 }
 for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{select(b.dataset.mode);sync()}
 for(const [k] of sliders)$('cam-'+k).oninput=e=>{state[k]=Number(e.target.value);sync()}
 $('cam-quality').onchange=e=>{state.quality=e.target.value;sync()}
 $('camReset').onclick=()=>{select(def());Object.assign(state,{quality:'auto',sensitivity:100,ev:0,sharp:48});sync()}
 $('camDone').onclick=$('camClose').onclick=close
 open.onclick=()=>panel.hidden?show():close()
 $('camScrim').onclick=close
 media.addEventListener('change',()=>{if(media.matches){select('still');sync(false)}})
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyC'&&!e.repeat&&!$('hud').hidden&&$('shade').hidden&&!document.querySelector('.photoViewer[open]')){
   e.stopImmediatePropagation();e.preventDefault();panel.hidden?show():close();return
  }
  if(panel.hidden)return
  if(e.key==='Escape'){e.preventDefault();close()}
  if(e.key==='Tab'){
   const all=panel.querySelectorAll('button,input:enabled,select'),first=all[0],last=all[all.length-1]
   if(document.activeElement===(e.shiftKey?first:last)){e.preventDefault();(e.shiftKey?last:first).focus()}
  }
  if(!['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(e.code))e.stopImmediatePropagation()
 },true)
 globalThis.tourCamera={state,ready(useGPU){gpu=useGPU;sync(false)},close}
 sync(false)
})()
