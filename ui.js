const $=s=>document.getElementById(s),icon=n=>'<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const captions=['Архитектура','Первые этажи','Фасады','План комплекса','Беседка вечером','Игровая площадка','Сад','Вечерний вид',null,'Прогулочная улица','Внутренний двор','Детская площадка','Вестибюль','Холл','Паркинг','Лифтовый холл','Зона отдыха']
document.querySelectorAll('.full').forEach(b=>{b.hidden=!document.fullscreenEnabled;b.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()})
const PI=Math.PI,blocks=[[-19,-32,0,'А'],[19,-32,0,'Б'],[-37,1,PI/2,'В'],[37,1,-PI/2,'Г']]
// Room boundaries in metres for the repeated landing. Door openings connect
// two named spaces. The same data drives walls, room labels, map and visits.
const roomTypes={h:'Прихожая',a:'Ванная',u:'Санузел',k:'Кухня',l:'Гостиная',c:'Кухня-гостиная',b:'Спальня',s:'Спальня',t:'Детская',o:'Лоджия',v:'Балкон',d:'Гардеробная',r:'Коридор',j:'Прихожая'}
function suite(w,area,n,entry,windows,spaces,gates){
 const rooms=Object.entries(spaces).map(([id,[m,x,z,X,Z,u,v,U,V]])=>({id,name:roomTypes[id],area:m,bounds:[x,z,X,Z],view:[u,v,U,V]}))
 return {w,area,n,entry,windows,rooms,gates}
}
const layouts=[
 suite(5.7,36.3,1,2.455,[3.06],{
 h:[3.64,1.85,1.34,3.06,4.12,2.455,1.98,2.31,5.95],
 a:[3.30,0,1.34,1.85,4.12,1.3,2.93,.62,1.79],
 b:[9.89,3.06,1.34,5.7,5.31,3.63,4.14,4.83,2.8],
 k:[8.85,0,4.12,3.06,7.92,2.41,4.57,.38,6.82],
 l:[8.02,3.06,5.31,5.7,9.34,3.42,5.99,4.55,8.2],
 o:[2.60,0,7.92,3.06,9.34,2.04,8.5,.36,9.17]
 },[['h','a',2.94],['h','b',3.52],['h','k',2.35,.93],['k','l',6.06],['k','o',1.51,1.05]]),
 suite(9.8,82.75,4,3.95,[3.125,5.91],{
 h:[8.28,3.125,1.34,4.6,5.98,3.94,1.94,4.08,5.88],
 c:[15.99,0,1.34,3.125,7.87,2.77,3.01,1.22,6.92],
 o:[5.57,0,7.87,3.125,9.34,1.79,8.6,.31,9.07],
 t:[17.05,3.125,5.98,5.91,9.34,4.04,6.5,5.1,8.49],
 j:[null,4.6,4.83,7.32,5.98,5.23,5.39,6.85,5.39],
 r:[4.10,6.29,1.34,7.32,4.83,6.79,4.42,6.81,1.73],
 a:[3.52,4.6,1.34,6.29,3.16,5.91,2.188,4.85,1.73],
 u:[3.05,4.6,3.16,6.29,4.83,5.91,3.98,5.03,3.54],
 b:[13.02,7.32,1.34,9.8,5.98,7.77,4.37,8.57,2.81],
 s:[11.55,5.91,5.98,9.8,9.34,6.55,6.54,8.83,7.73]
 },[['h','c',2.95,1.12],['c','o',1.16,1.1],['h','t',3.98],['h','j',5.405,1.15,'open'],['j','r',6.805,1.03,'open'],['r','a',2.156,.92],['r','u',4,.91],['r','b',4.05],['j','s',6.59,1.02]]),
 suite(7.65,51.8,2,3.69,[2.68,4.98],{
 h:[7.59,1.95,1.34,4.98,3.82,3.71,2.04,5.77,3.68],
 a:[4.43,0,1.34,1.95,3.82,1.52,2.91,.59,1.68],
 d:[2.97,0,3.82,1.49,5.44,.368,5.296,1.272,4.46],
 b:[10.22,0,5.44,2.68,9.34,2.17,5.92,.78,7.82],
 j:[null,1.49,3.82,2.68,5.44,2.24,4.56,1.59,7.67],
 k:[9.37,2.68,3.82,4.98,9.34,3.28,4.35,4.43,7.5],
 l:[15.40,4.98,1.34,7.65,8.02,5.53,3.74,6.93,6.75],
 v:[1.82,4.98,8.02,7.65,9.34,6.02,8.65,7.56,9.2]
 },[['h','a',2.9],['h','j',2.315,.73,'open'],['j','b',2.1],['b','d',.59,.88],['h','k',3.51],['h','l',3.01,1.21],['l','v',6.01,1.03]]),
 suite(7.85,54.33,2,3.32,[3.27],{
 h:[5.81,2.47,1.34,4.53,4.63,3.34,2.14,3.98,5.84],
 a:[5.12,0,1.34,2.47,4.63,1.95,2.96,.51,1.7],
 b:[11.82,4.53,1.34,7.85,4.63,5.09,2.79,7.4,3.51],
 k:[8.74,0,4.63,3.27,7.96,2.77,5.4,.35,6.36],
 o:[3.63,0,7.96,3.27,9.34,2.36,8.64,.81,9.19],
 l:[19.21,3.27,4.63,7.85,9.34,4.07,5.27,6.42,7.69]
 },[['h','a',2.97],['h','b',2.78],['h','l',3.93,1.02],['l','k',5.5],['k','o',1.83,1.07]]),
 suite(5.75,39.1,2,2.42,[3.08],{
 h:[5.23,1.8,1.34,3.08,5.29,2.42,1.96,2.3,5.29],
 u:[1.72,0,1.34,1.8,2.94,1.28,2.12,.25,1.89],
 a:[2.74,0,2.94,1.8,5.29,1.33,4.05,.21,3.34],
 b:[10.88,0,5.29,3.08,9.34,2.38,5.8,.96,7.49],
 c:[14.9,3.08,1.34,5.75,8.02,3.56,3.83,5.23,1.93],
 o:[3.63,3.08,8.02,5.75,9.34,4.25,8.65,5.54,9.23]
 },[['h','a',4.06],['h','u',2.13,.93],['h','b',2.39,1.01],['h','c',3.84,1.11],['c','o',4.27,1.02]]),
 suite(9.75,76.67,3,1.86,[2.47,5.89],{
 h:[4.98,0,1.34,3.48,3.58,1.85,1.97,2.36,4.13],
 k:[11.90,0,3.58,2.47,8.07,1.13,4.09,.54,6.41],
 o:[5.19,0,8.07,2.47,9.34,1.92,8.58,.3,9.17],
 l:[19.15,2.47,4.97,5.89,9.34,4.182,6.258,5.18,7.6],
 j:[null,2.47,3.58,3.841,4.97,3.23,4.17,4.38,6.9],
 r:[2.34,3.841,3.58,7.02,4.97,4.79,4.24,7.3,4.21],
 a:[2.96,3.48,1.34,5.48,3.58,4.237,3.08,5.14,1.62],
 u:[2.23,5.48,1.34,7.02,3.58,6.17,3.13,6.64,1.66],
 b:[12.54,5.89,4.97,9.75,9.34,6.56,5.47,8.93,7.45],
 t:[15.95,7.02,1.34,9.75,4.97,7.514,4.297,8.88,2.6]
 },[['h','k',1.76],['k','o',1.74,1.06],['h','j',2.975,1.01,'open'],['j','r',4.275,1.39,'open'],['r','a',4.369,.96],['t','u',2.798,1.02],['j','l',3.15,1.35,'open'],['r','b',6.46,1.01],['r','t',4.24]]),
 suite(6.9,40.1,2,2.24,[3.48],{
 h:[6.72,0,1.34,4.82,3.81,1.574,3.29,3.858,1.761],
 a:[3.66,4.82,1.34,6.9,3.81,5.28,2.66,6.45,1.94],
 k:[13.21,0,3.81,3.48,7.81,2.42,4.36,1.02,6.95],
 o:[5.57,0,7.81,3.48,9.34,2.54,8.5,.32,9.1],
 b:[10.96,3.48,3.81,6.9,9.34,4.16,4.51,5.75,7.76]
 },[['h','a',2.65],['h','k',2.35],['h','b',4.14,1.03],['k','o',2.02,1.1]]),
 suite(8.6,50.7,2,3.45,[3.83],{
 h:[4.39,2.52,1.34,4.4,4.67,3.45,1.98,3.16,6.81],
 a:[4.44,0,1.34,2.52,4.67,2,3.16,.41,2.14],
 b:[14.15,4.4,1.34,8.6,4.67,4.98,3.25,7.34,2.82],
 l:[10.93,0,4.67,3.83,9.34,3.23,5.26,1.11,7.67],
 k:[13.83,3.83,4.67,8.6,8.01,4.47,5.55,7.99,6.51],
 o:[2.97,3.83,8.01,8.6,9.34,5.08,8.62,7.48,9.21]
 },[['h','a',3.14],['h','b',3.21],['h','l',3.19,1.06],['l','k',5.76,1.78,'open'],['k','o',5.22,1.15]])
]
// Staging proposals keep the drawing's original room IDs for map hit testing.
const schemes=[
 '1 спальня · отдельная кухня и гостиная',
 '3 спальни · кухня-гостиная · 2 ванные',
 '1 спальня · отдельная кухня и гостиная',
 '2 спальни · кухня-гостиная',
 '1 спальня · кухня-гостиная',
 '2 спальни · отдельная кухня и гостиная · 2 ванные',
 '1 спальня · кухня-гостиная',
 '1 спальня · отдельная кухня и гостиная'
]
function stage(i,id,name,view){
 const r=layouts[i].rooms.find(r=>r.id===id)
 r.name=name
 if(view)r.view=view
}
stage(1,'o','Лоджия',[1.15,8.53,1.5,10.4])
stage(1,'u','Гостевая душевая',[5.892,4.132,4.88,3.76])
stage(1,'a','Душевая',[5.936,2.223,4.85,1.986])
stage(0,'a','Душевая',[1.426,2.931,.498,1.78])
stage(2,'a','Душевая',[1.492,2.88,.49,1.785])
stage(4,'a','Душевая',[1.394,4.185,.283,3.53])
stage(5,'a','Душевая',[4.289,3.126,4.758,1.642])
stage(6,'a','Душевая',[5.284,2.624,6.539,1.732])
stage(3,'k','Вторая спальня',[2.81,5.32,.52,6.71])
stage(3,'l','Кухня-гостиная',[4.27,5.36,6.05,7.74])
stage(4,'u','Постирочная')
stage(4,'c','Кухня-гостиная',[4.516,7.48,4.44,2.53])
stage(5,'l','Гостиная',[3.11,5.57,4.94,7.63])
stage(5,'t','Главная спальня',[7.58,4.18,8.72,2.13])
stage(5,'u','Душевая при спальне',[6.704,3.163,5.899,1.585])
stage(6,'k','Кухня-гостиная')
layouts.forEach((p,i)=>Object.assign(p,{x:i%4===0?-18.5:i%4===1?-3-p.w:i%4===2?3:18.5-p.w,s:i<4?1:-1}))
const spots=[['Фонтан',0,10,0],['Площадка',-12,1,0],['Беседка',14,1,0],['Фруктовый сад',-1.7,22,2.91]]
// Hotspots are in original image pixels. Disjoint polygons are joined to
// the room that owns them rather than guessed from the nearest room centre.
const drawings=[
 [515,331,{h:'291,100 430,100 430,161 291,161',a:'291,17 430,17 430,99 291,99',k:'117,15 288,15 288,162 117,162',o:'14,14 116,14 116,162 14,162',l:'117,164 262,164 262,316 117,316',b:'263,164 437,164 437,316 263,316'}],
 [673,463,{c:'101,57 316,57 316,179 101,179',o:'21,57 99,57 99,179 21,179',s:'101,180 263,180 263,294 101,294',t:'101,295 317,295 317,418 101,418',h:'264,180 392,180 392,296 363,335 318,335 318,294 264,294',r:'365,295 470,295 470,336 365,336',a:'318,337 393,337 393,418 318,418',u:'405,337 470,337 470,418 405,418',b:'471,295 641,295 641,418 471,418'}],
 [426,443,{a:'17,22 152,22 152,109 17,109',h:'94,110 282,110 282,197 94,197',d:'18,110 93,110 93,197 18,197',b:'18,198 152,198 152,358 18,358',k:'153,198 281,198 281,358 153,358',l:'282,110 413,110 413,358 282,358',v:'282,360 413,360 413,428 282,428'}],
 [422,424,{a:'100,24 192,24 192,148 100,148',h:'100,150 192,150 192,273 100,273',b:'17,274 192,274 192,403 17,403',k:'193,24 337,24 337,148 193,148',l:'193,150 337,150 337,402 193,402',o:'339,24 401,24 401,148 339,148'}],
 [492,484,{h:'223,22 306,22 306,120 291,120 291,212 223,212',u:'307,23 379,23 379,98 307,98',a:'292,120 379,120 379,212 292,212',b:'223,213 379,213 379,397 223,397',c:'78,120 222,120 222,397 78,397',o:'78,398 222,398 222,473 78,473'}],
 [423,573,{o:'60,10 158,10 158,77 60,77',k:'60,78 158,78 158,222 60,222',h:'60,223 262,223 262,289 60,289',l:'159,78 262,78 262,222 159,222',b:'263,78 362,78 362,222 263,222',r:'263,223 301,223 301,355 263,355',a:'302,223 362,223 362,289 302,289',u:'302,304 362,304 362,354 302,354',t:'263,356 362,356 362,538 263,538'}],
 [521,442,{h:'61,69 150,69 150,291 61,291',k:'151,69 391,69 391,234 151,234',o:'392,69 502,69 502,234 392,234',a:'61,292 203,292 203,384 61,384',b:'151,235 391,235 391,384 204,384 204,291 151,291'}],
 [426,495,{h:'61,314 192,314 192,383 61,383',a:'61,384 192,384 192,467 61,467',b:'61,109 197,109 197,313 61,313',o:'193,20 337,20 337,109 193,109',k:'198,110 337,110 337,313 198,313',l:'193,314 337,314 337,467 193,467'}]
]
// Door normals always point to the approach side of the opening in plan space.
// The catalogue gives room areas, but no dimension strings. Estimate the outer
// spans from each printed polygon, preserving its aspect even in mirrored flats.
const metres=(n,places=2)=>n.toFixed(places).replace('.',',')
function roomSpan(points,area){
 const path=points.split(' ').map(q=>q.split(',').map(Number))
 const twice=path.reduce((sum,[x,y],j)=>{
  const [X,Y]=path[(j+1)%path.length]
  return sum+x*Y-y*X
 },0)
 const scale=Math.sqrt(2*area/Math.abs(twice))
 return [0,1].map(j=>{
  const axis=path.map(xy=>xy[j])
  return metres((Math.max(...axis)-Math.min(...axis))*scale,1)
 }).join(' × ')+' м'
}
for(const [i,p] of layouts.entries()){
 const space=id=>p.rooms.find(r=>r.id===id)
 p.type=schemes[i]
 p.notes=[]
 const add=(from,id,X,Z,nx,nz,x,z,y,w)=>{
  const r=space(id)
  r.span=roomSpan(drawings[i][2][id],r.area)
  p.notes.push({a:i,from,id,X,Z,nx,nz,x,z,y,w})
 }
 add(null,'h',p.entry,1.34,0,-1,p.entry-.96,1.34,1.65,.446)
 for(const [j,id,m,dw=.99,kind] of p.gates){
  if(id==='j')continue
  const A=space(j).bounds,B=space(id).bounds
  const v=A[0]===B[2]||B[0]===A[2],k=v?1:0,axis=Math.max(A[1-k],B[1-k])
  const sign=A[1-k]<B[1-k]?-1:1
  const left=m-dw*.5-Math.max(A[k],B[k]),right=Math.min(A[k+2],B[k+2])-m-dw*.5
  // Mount over the opening on short returns, glazed walls and occupied panels.
  const glazed='ov'.includes(id),arch=kind==='open'
  const high=glazed||arch||Math.max(left,right)<.631||i===2&&id==='a'||i===7&&id==='b'
  const t=high?m:m+(left>right?-1:1)*(dw*.5+.346)
  const y=glazed||arch?2.895:high?2.595:1.585
  add(j,id,v?axis:m,v?m:axis,v?sign:0,v?0:sign,v?axis:t,v?t:axis,y,glazed||arch?.336:high?.468:.392)
 }
}

let api,loading=false
function modal(html,wide=false){api?.stop();$('dialog').classList.remove('unitView');$('shade').hidden=false;$('dialog').classList.toggle('wide',wide);$('content').innerHTML=html;$('dialog').scrollTop=0;$('close').focus()}
function closeDialog(){$('shade').hidden=true;document.activeElement.blur();if(!loading&&!$('cover').hidden)globalThis.showGallery?.()}
$('close').onclick=closeDialog
$('shade').onclick=e=>{if(e.target===$('shade'))closeDialog()}
const projectUrl='https://gh.uz/assalom-boglar/'
const catalogueUrl='https://gh.uz/wp-content/uploads/katalog-golden-house.pdf#page=29'
const mark='<img class="projectLogo" src="golden/boglar.svg" alt="Assalom Bog’lar">'
const external=(href,name)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+name+' ↗</a>'
const photoViewer=document.createElement('dialog')
photoViewer.className='photoViewer'
photoViewer.setAttribute('aria-label','Фотография проекта')
photoViewer.innerHTML='<div class="photoTools"><b id="photoLabel"></b><button id="zoomPicture">Увеличить</button><button class="round" id="closePicture" aria-label="Закрыть фотографию">'+icon('close')+'</button></div><div id="photoFrame"><img id="original" alt=""></div>'
document.body.append(photoViewer)
const photoArea=$('photoFrame'),original=$('original')
original.draggable=false
let photoPan=null
function zoomPicture(full,x=.5,y=.5){
 photoArea.classList.toggle('fullSize',full)
 $('zoomPicture').textContent=full?'Вписать':'Увеличить'
 $('zoomPicture').setAttribute('aria-pressed',full)
 photoArea.scrollTo(photoArea.scrollWidth*x-photoArea.clientWidth/2,photoArea.scrollHeight*y-photoArea.clientHeight/2)
}
const fullPhoto=()=>photoArea.classList.contains('fullSize')
$('zoomPicture').onclick=()=>zoomPicture(!fullPhoto())
original.onpointerdown=e=>{
 photoPan=null
 if(!fullPhoto()||e.pointerType!=='mouse'||e.button!==0)return
 original.setPointerCapture(e.pointerId)
 photoPan={id:e.pointerId,x:e.clientX,y:e.clientY,left:photoArea.scrollLeft,top:photoArea.scrollTop}
}
original.onpointermove=e=>{
 if(photoPan?.id!==e.pointerId||!(e.buttons&1))return
 const dx=photoPan.x-e.clientX,dy=photoPan.y-e.clientY
 if(!photoPan.moved&&Math.hypot(dx,dy)<4)return
 photoPan.moved=true
 photoArea.scrollTo(photoPan.left+dx,photoPan.top+dy)
}
original.onpointercancel=()=>{photoPan=null}
original.onclick=e=>{
 if(photoPan?.moved){photoPan=null;return}
 if(fullPhoto())return zoomPicture(false)
 // Account for letterboxing when centering the selected detail.
 const box=original.getBoundingClientRect()
 const scale=Math.min(box.width/original.naturalWidth,box.height/original.naturalHeight)
 const x=.5+(e.clientX-box.left-box.width/2)/(original.naturalWidth*scale)
 const y=.5+(e.clientY-box.top-box.height/2)/(original.naturalHeight*scale)
 if(x>=0&&x<=1&&y>=0&&y<=1)zoomPicture(true,x,y)
}
$('closePicture').onclick=()=>photoViewer.close()
photoViewer.addEventListener('keydown',e=>e.stopPropagation())
photoViewer.addEventListener('keyup',e=>e.stopPropagation())
globalThis.openProjectPhoto=k=>{
 api?.stop()
 $('zoomPicture').disabled=true
 original.onload=()=>{
  $('photoLabel').textContent=captions[k]+' · '+original.naturalWidth+' × '+original.naturalHeight
  $('zoomPicture').disabled=false
 }
 original.onerror=()=>{$('photoLabel').textContent='Не удалось загрузить фотографию'}
 $('original').alt=captions[k]
 $('original').src='golden/'+k+'.jpg'+(k===17?'?v=12':'')
 $('photoLabel').textContent=captions[k]
 photoViewer.showModal()
 zoomPicture(false)
}
$('about').onclick=()=>{
 const ids=[2,0,7,3,1,9,10,4,6,5,11,12,13,15,16,14]
 modal('<div class="official">'+mark+'<h2>Галерея проекта</h2><div class="album"><button class="bigImage" id="albumZoom" aria-label="Открыть оригинал"><img id="albumImage" alt=""><span id="caption"></span></button><div id="thumbs"></div></div><p>Assalom Bog’lar расположен в Мирзо-Улугбекском районе Ташкента. В галерее собраны изображения проекта с сайта Golden House.</p><p class="muted">Для прогулки воссозданы четыре корпуса по 16 этажей с восемью повторяющимися планировками. Расположение корпусов, нумерация, интерьер и благоустройство показаны приблизительно.</p><div class="sources">'+external(projectUrl,'Сайт Golden House')+external(catalogueUrl,'Каталог 2025')+'</div></div>',true)
 ids.forEach((k,i)=>{
  const button=document.createElement('button')
  button.innerHTML='<img src="golden/s'+k+'.webp" alt="'+captions[k]+'">'
  button.onclick=()=>{
   $('albumImage').src='golden/'+k+'.jpg'+(k===17?'?v=12':'')
   $('albumZoom').onclick=()=>globalThis.openProjectPhoto(k)
   $('albumImage').alt=captions[k]
   $('caption').textContent=captions[k]+'   ·   '+(i+1)+' / '+ids.length
   for(const item of $('thumbs').children)item.setAttribute('aria-pressed',item===button)
  }
  $('thumbs').append(button)
 })
 $('thumbs').children[0].click()
}
let noteShown=''
globalThis.onRoomNote=target=>{
 const key=target?[target.a,target.id,target.f,target.b].join('/'):''
 if(key===noteShown)return
 noteShown=key
 $('notes').hidden=!target
 if(target){
  const r=layouts[target.a].rooms.find(q=>q.id===target.id)
  $('noteTitle').textContent=r.name+' · '+metres(r.area)+' м²'
 }
}
// The seventh print includes a partial caption above the plan border.
const planImage=(a,w,h)=>'<image width="'+w+'" height="'+h+'" href="plan'+a+'.png"/>'+(a===6?'<rect width="521" height="30" fill="#fff"/>':'')
function openRoomNote({a,b,f,id}){
 const p=layouts[a],num=(f-2)*8+a+1
 const [w,h,areas]=drawings[a]
 const options=p.rooms.filter(r=>r.id!=='j').map(r=>'<option value="'+r.id+'">'+r.name+' · '+metres(r.area)+' м²</option>').join('')
 const location='Корпус '+blocks[b][3]+' · '+f+' этаж · Квартира № '+num
 modal('<div class="notesCard"><div class="notesTop">'+mark+'<span>Заметки</span></div><div class="noteLayout"><div><div class="address">'+location+'</div><h2 id="roomName"></h2><div class="metrics"><div><span>По каталогу</span><strong id="roomSize"></strong></div><div><span>Размеры по схеме</span><strong id="roomSpan"></strong></div></div><div class="unitDetails"><span>Квартира целиком</span><strong>'+metres(p.area)+' м² · '+p.type+'</strong></div><label for="roomList">Помещения квартиры</label><select id="roomList">'+options+'</select></div><svg viewBox="0 0 '+w+' '+h+'" id="notePlan" role="img" aria-label="План квартиры с выделенным помещением">'+planImage(a,w,h)+'<polygon id="highlight"/></svg></div><div class="noteFoot"><p class="muted">Площади и число комнат указаны по '+external(catalogueUrl,'каталогу Golden House')+' (стр. 54–55). Размеры оценены по пропорциям схемы и площади, от края до края. Для ремонта и заказа мебели нужен обмерный план.</p><button class="gold" id="visitRoom"></button></div></div>',true)
 const select=$('roomList')
 function show(){
  const r=p.rooms.find(q=>q.id===select.value)
  $('roomName').textContent=r.name
  $('highlight').setAttribute('points',areas[r.id])
  $('roomSize').textContent=metres(r.area)+' м²'
  $('roomSpan').textContent='≈ '+r.span
  const s=$('cover').hidden?api.state():null
  const same=s&&s.b===b&&s.floor===f&&s.apt===a&&(s.roomKey==='j'?'h':s.roomKey)===r.id
  $('visitRoom').textContent=same?'Продолжить прогулку':'Перейти в помещение'
  $('visitRoom').onclick=()=>same?closeDialog():start({a,b,f,room:p.rooms.indexOf(r)})
 }
 select.value=id==='j'?'h':id
 select.onchange=show
 show()
}
globalThis.openRoomNote=openRoomNote
$('notes').onclick=()=>{const target=api?.noteTarget();if(target)openRoomNote(target)}
addEventListener('keydown',e=>{
 if(e.code==='KeyN'&&!e.repeat&&$('cover').hidden&&$('shade').hidden)$('notes').click()
})
$('help').onclick=()=>modal('<h2>Как осмотреть дом</h2><p><b>Квартира № 1 · корпус А · этаж 2</b></p><p>Коснитесь предмета или нажмите на него мышью. В режиме обзора наведите точку и нажмите R. Открывайте шкафы и холодильник, выдвигайте ящики. В гостиной можно сесть на диван, включить телевизор, открыть окно и задвинуть шторы. Чтобы встать, начните движение. На кровать можно запрыгнуть с разбега или нажатием на покрывало.</p><p>Щёлкните по сцене и двигайте мышью для обзора. Удерживайте левую кнопку, чтобы идти вперёд, или правую, чтобы идти назад. Нажмите Esc, чтобы вернуть курсор.</p><p>Можно также идти с помощью WASD или стрелок и поворачивать камеру перетаскиванием мыши. На телефоне ведите пальцем по экрану, а для ходьбы используйте круг слева.</p><p>Значок камеры или клавиша C открывает настройки. «Кино» передаёт движение при ходьбе, «Естественно» смягчает его, а «Стабильно» подходит для осмотра деталей. Для быстрого шага удерживайте Shift. Пробел — прыжок. Значок солнца меняет освещение и погоду. Динамик включает и выключает звук.</p><p>Двери квартир открываются при приближении. В конце вестибюля лестница. Для подъёма держитесь левой стороны, на площадке развернитесь направо.</p><p>В доме нажмите «Лифт» и выберите этаж. Нажмите на фотографию в рамке, чтобы рассмотреть оригинал. У двери нажмите на табличку или откройте «Заметки» (N). В карточке можно выбрать любое помещение квартиры. Откройте «Карту» (M), выберите корпус, этаж и квартиру. Нажмите на комнату на чертеже, чтобы сразу перейти в неё. Значок дивана (F) показывает и скрывает мебель.</p><p class="muted">Расположение помещений и благоустройство показаны приблизительно.</p>')
async function start(target){
 if(loading)return
 soundscape.init();loading=true;closeDialog()
 const begin=$('begin');document.body.classList.add('loading');begin.disabled=true;begin.textContent='Загрузка модели…'
 try{
 if(!api){await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));api=await (await import('./walk.js?v=18b')).create({blocks,layouts,spots,captions,arrival:target})}
 const travel=target?.lift&&!$('hud').hidden&&api.state().floor!==target.f
 if(travel){
  const direction=Math.sign(target.f-api.state().floor)
  soundscape.lift(false);api.elevator(-direction)
  $('liftTransit').textContent=(direction>0?'↑ ':'↓ ')+(target.parking?'−1 · Паркинг':target.f+' этаж')
  document.body.classList.add('riding')
  await new Promise(r=>setTimeout(r,240))
  api.go(target)
  await new Promise(r=>setTimeout(r,200))
  document.body.classList.remove('riding')
  api.elevator(direction);soundscape.lift(true)
 }else{
  // Keep the last complete frame until the destination is ready. The cover
  // remains in place on a cold link.
  api.pause()
  api.go(target)
  await api.prepare(target)
 }
 $('cover').hidden=true;$('hud').hidden=false;document.activeElement.blur();api.play();soundscape.set(true)
 }catch(e){console.error(e);modal('<h2>Модель не загрузилась</h2><p>Обновите страницу или откройте тур в новой версии браузера.</p><p class="muted" id="err"></p>');$('err').textContent=e.message}
 finally{document.body.classList.remove('loading','riding');loading=false;begin.disabled=false;begin.innerHTML=icon('cube')+'Прогулка в 3D'}
}

$('apartmentOne').onclick=()=>start({b:0,f:2,a:0,room:2})
captions[17]='Кухня · визуализация в Blender'
$('renderOne').onclick=()=>openProjectPhoto(17)
function openSuite(){
 const match=/^#visit-([1-8])-([a-z])(-detail)?$/.exec(location.hash)
 if(match){
  const a=Number(match[1])-1,room=layouts[a].rooms.findIndex(q=>q.id===match[2])
  const details={
   '1-l':[4.07,6.22,3.32,7.76,-.55],
   '2-s':[6.89,6.76,6.32,8.13,-.49],
   '2-t':[3.72,6.94,5.12,6.32,-.51],
   '3-l':[6.41,4.56,5.28,6.11,-.45],
   '5-c':[4.39,4.57,5.26,6.46,-.36],
   '7-k':[1.57,5.76,3.21,5.12,-.49],
   '8-b':[6.46,4.22,5.24,4.32,-.52]
  }
  const inspection=match[3]?details[match[1]+'-'+match[2]]:null
  if(room>=0)start({a,room,b:0,f:2,inspection})
  return
 }
 if(location.hash==='#courtyard'){start({spot:0});return}if(location.hash==='#apartment-1')$('apartmentOne').click()}
addEventListener('hashchange',openSuite)
openSuite()
$('back').onclick=()=>{api.pause();if(location.hash.startsWith('#visit-')||['#apartment-1','#courtyard'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search);soundscape.set(false);$('cover').hidden=false;globalThis.showGallery?.();$('hud').hidden=true;window.dispatchEvent(new Event('resize'))}
$('furn').onclick=()=>api.toggle()
function showDrawing(a,b,f,pos){
 const [width,height,regions]=drawings[a],unit=layouts[a],sel=pos?.b===b&&pos.floor===f&&pos.apt===a?pos.roomKey:null
 const label=r=>r.name+' · '+r.area.toFixed(2).replace('.',',')+' м²'
 const visible=unit.rooms.filter(q=>q.id!=='j')
 const here=sel==='j'?'h':sel
 const go=id=>start({a,b,f,room:unit.rooms.findIndex(q=>q.id===id)})
 const svg=$('sourcePlan')
 svg.setAttribute('viewBox','0 0 '+width+' '+height)
 svg.innerHTML=planImage(a,width,height)+visible.map(r=>'<polygon class="'+(r.id===here?'here':'')+'" data-room="'+r.id+'" points="'+regions[r.id]+'"><title>'+label(r)+'</title></polygon>').join('')
 $('planHint').textContent=schemes[a]+' · '+(a===5?'Вход в душевую из главной спальни':a===3?'Кухня перенесена в гостиную':a===4?'С постирочной':'Вариант меблировки')
 $('places').replaceChildren()
 for(const r of visible){
  const poly=svg.querySelector('[data-room="'+r.id+'"]'),button=document.createElement('button')
  button.innerHTML='<span>'+r.name+'</span><span>'+r.area.toFixed(2).replace('.',',')+' м²</span>'
  button.classList.toggle('here',r.id===here)
  if(here===r.id)button.title='Вы здесь'
  button.onclick=poly.onclick=()=>go(r.id)
  function light(focus){
   for(let el of [button,poly])el.classList.toggle('selected',focus)
  }
  for(let el of [button,poly]){
   el.onpointerenter=el.onfocus=()=>light(true)
   el.onpointerleave=el.onblur=()=>light(false)
  }
  $('places').append(button)
 }
 $('planTitle').textContent='Квартира № '+((f-2)*8+a+1)+' · '+String(unit.area).replace('.',',')+' м²'
}


function mapView(selection){
 let pos=$('cover').hidden?api.state():null,b=pos?.b??0,f=pos?.floor||1,a=pos?.apt??-1
 if(b<0)b=0
 if(Number.isInteger(selection)){a=selection;f=2;b=0}
 modal('<h2>Карта комплекса</h2><div class="cols"><div class="mapbox"><div id="drawing" hidden><div class="planHead"><strong id="planTitle"></strong><button id="showSite" class="placebtn">Схема двора</button></div><svg id="sourcePlan" role="group" aria-label="План квартиры из каталога" xmlns="http://www.w3.org/2000/svg"></svg><div id="planHint">Нажмите на комнату на плане или выберите её в списке</div><div id="places"></div><button class="placebtn" id="planNotes" data-icon="note">Заметки о помещениях</button></div><canvas id="map" width="800" height="720"></canvas><div class="spots">'+spots.map(([n],i)=>'<button class="placebtn" id="spot'+i+'">'+n+'</button>').join('')+'</div></div><div><label class="sub">Корпус</label><div class="opts" id="build"></div><label class="sub">Этаж</label><div class="opts" id="floors"></div><div id="units"></div><button class="gold" id="enter"></button></div></div><small>На рисунке — исходный план из каталога Golden House, стр. 54–55. Мебель, перегородки, назначение комнат и сантехника в 3D — проектное предложение. Выберите комнату для просмотра.</small>',true)
 const c=$('map'),ctx=c.getContext('2d')
 function paint(){
 ctx.setTransform(7,0,0,7,400,385);ctx.fillStyle='#e4eadb';ctx.fillRect(-60,-60,120,120)
 function rect(x,z,w,h,col){ctx.fillStyle=col;ctx.fillRect(x-w/2,z-h/2,w,h)}
 function circle(x,z,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,z,r,0,PI*2);ctx.fill()}
 for(let i=-50;i<=50;i+=10)for(let j=-40;j<=40;j+=10){circle(i+2,j,2.7,'#ccdbbe');circle(i,j+2,2.2,'#b5caa7')}
 for(let x of [-19,0,19])rect(x,6,4,73,'#fffaf1')
 for(let z of [-17,1,16,31])rect(0,z,78,4,'#fffaf1')
 circle(0,1,7,'#fffcf2');circle(0,1,4,'#72b8b5');rect(-12,-7,10,9,'#dfa779');rect(14,-7,8,6,'#aa8059')
 blocks.forEach(([x,z,r,n],i)=>{ctx.save();ctx.translate(x,z);ctx.rotate(-r);rect(0,0,37,19,b===i?'#23483c':'#a09581');rect(0,9.6,6,1.2,'#f4ba36');ctx.restore();ctx.fillStyle='white';ctx.font='bold 5px Arial';ctx.textAlign='center';ctx.fillText(n,x,z+1.7)})
 if(pos){ctx.save();ctx.translate(pos.x,pos.z);ctx.rotate(-pos.yaw);circle(0,0,2.1,'white');ctx.fillStyle='#1665cc';ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(1.6,1.6);ctx.lineTo(0,1);ctx.lineTo(-1.6,1.6);ctx.fill();ctx.restore()}
 }
 function opts(id,list,sel,fn){const node=$(id);node.replaceChildren();list.forEach((n,i)=>{let btn=document.createElement('button');btn.textContent=n;btn.classList.toggle('active',sel===i);btn.onclick=()=>{fn(i);refresh()};node.append(btn)})}
 function refresh(){paint();opts('build',blocks.map(q=>q[3]),b,i=>b=i);opts('floors',Array.from({length:16},(_,i)=>i+1),f-1,i=>{f=i+1;a=-1})
 $('units').innerHTML=f===1?'<p class="muted">Вестибюль, кафе, магазины и выход во двор</p>':'<label class="sub">Квартира</label><div id="apt" class="opts apts"></div>'
 if(f>1)opts('apt',layouts.map((p,i)=>'№ '+((f-2)*8+i+1)+' · '+(''+p.area).replace('.',',')+' м²'),a,i=>a=a===i?-1:i)
 $('drawing').hidden=a<0;c.hidden=a>=0
 document.querySelector('.spots').hidden=a>=0
 $('dialog').classList.toggle('unitView',a>=0)
 if(a>=0){
  showDrawing(a,b,f,pos)
  $('planNotes').onclick=()=>openRoomNote({a,b,f,id:pos?.apt===a&&b===pos.b&&pos.floor===f?pos.roomKey:'h'})
 }
 $('showSite').onclick=()=>{a=-1;refresh()}
 $('enter').textContent=f===1?'Войти в вестибюль':a<0?'На '+f+'-й этаж':'Войти в квартиру № '+((f-2)*8+a+1)}
 c.onclick=e=>{let r=c.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*800-400)/7,z=((e.clientY-r.top)/r.height*720-385)/7;blocks.forEach(([u,v,t],i)=>{if(Math.abs(x-u)<(t?10:18.5)&&Math.abs(z-v)<(t?18.5:10)){b=i;refresh()}})}
 $('enter').onclick=()=>start({b,f,a})
 spots.forEach((s,i)=>$('spot'+i).onclick=()=>start({spot:i}))
 refresh()
}
$('tourmap').onclick=$('openmap').onclick=mapView
if(/^#plan-[1-8]$/.test(location.hash))mapView(Number(location.hash.slice(6))-1)
$('lift').onclick=()=>{let {b,floor}=api.state();if(b<0)return;modal('<h2>Лифт · корпус '+blocks[b][3]+'</h2><div class="opts" id="dest"></div><p class="muted">1 этаж · Выход во двор</p>');for(let f=1;f<=16;f++){let btn=document.createElement('button');btn.textContent=f;if(f===floor)btn.className='active';btn.onclick=()=>start({b,f,a:-1,lift:true});$('dest').append(btn)}
 const park=document.createElement('button');park.textContent='−1 · Паркинг'
 if(floor===0)park.className='active'
 park.onclick=()=>start({b,f:0,lift:true,parking:true})
 park.style.gridColumn='1 / -1';$('dest').append(park)
 $('dest').nextElementSibling.textContent='1 этаж · Выход во двор. Планировка паркинга условная.'
}
addEventListener('keydown',e=>{if(document.body.classList.contains('riding'))return;if(e.code==='Escape')closeDialog();if(!$('shade').hidden||e.repeat)return;if(e.code==='KeyM')mapView();if(!$('cover').hidden)return;if(e.code==='KeyF')api.toggle();if(e.code==='KeyE'&&!$('lift').hidden)$('lift').click()})


let climate=0
$('weather').onclick=()=>{
 modal('<h2>Погода и свет</h2><div id="skies"></div>')
 ;['Солнечный день','Золотой час','Облачно','Дождь','Раннее утро','Ночь'].forEach((label,i)=>{
  let btn=document.createElement('button');btn.textContent=label;btn.setAttribute('aria-pressed',climate===i)
  btn.onclick=()=>{climate=i;api.weather(i);closeDialog()}
  $('skies').append(btn)
 })
}
$('sound').onclick=()=>{soundscape.toggle();$('sound').blur()}
$('jump').onpointerdown=e=>{e.preventDefault();api.jump()}
addEventListener('keydown',e=>{
 if($('cover').hidden&&$('shade').hidden&&!e.repeat){
 if(e.code==='KeyP')$('weather').click()
 if(e.code==='KeyV')$('sound').click()
 }
})


function furnitureMenu(){
 const options=[
  [1,4,'c','Кухня-гостиная','Спальня и ванная'],
  [2,3,'l','Кухня-гостиная','Две спальни и ванная'],
  [2,2,'l','Отдельная кухня','Спальня, гостиная и ванная'],
  [3,1,'c','Кухня-гостиная','Три спальни и две ванные'],
  [3,5,'t','Отдельная кухня','Две спальни, гостиная и две ванные. Одна при главной спальне']
 ]
 modal('<section class="arrangements"><small>ASSALOM BOG’LAR &nbsp; / &nbsp; А · 02</small><h2>Варианты меблировки</h2><p>Выберите планировку. Внутри квартиры откройте карту, чтобы перейти в другую комнату.</p><div id="schemes"></div><p class="schemeCredit">Проектные варианты расстановки. Исходные планы Golden House доступны на карте.</p></section>')
 for(const [count,a,id,title,desc] of options){
  const button=document.createElement('button')
  button.innerHTML='<span class="roomCount">'+count+'<small>тип</small></span><span><b>'+title+'</b><small>'+desc+'</small></span><span class="roomSize">'+String(layouts[a].area).replace('.',',')+' м² <b>›</b></span>'
  button.onclick=()=>start({a,room:layouts[a].rooms.findIndex(r=>r.id===id),b:0,f:2})
  $('schemes').append(button)
 }
}
$('arrange').onclick=furnitureMenu
if(location.hash==='#furniture')furnitureMenu()
