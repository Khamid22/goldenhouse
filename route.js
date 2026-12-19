// Each link belongs to the source image. Coordinates are percentages before cropping.
const route=[
 [10,'Внутренний двор',[[11,26,61],[6,52,61],[12,73,57]],undefined,48,68],
 [11,'Детская площадка',[[10,32,58],[5,71,56]],{spot:1}],
 [5,'Игровая зона',[[11,26,56],[6,62,60]],{spot:1}],
 [6,'Фруктовый сад',[[10,29,51],[4,54,58]],{spot:3}],
 [4,'Беседка вечером',[[6,46,56],[7,78,52]],{spot:2}],
 [12,'Вестибюль',[[16,26,63],[13,53,56]],{b:0,f:1},50,57],
 [16,'Зона отдыха',[[12,50,54]],{b:0,f:1}],
 [13,'Холл',[[12,44,49],[15,69,54]],{b:0,f:1}],
 [15,'Лифтовый холл',[[13,29,54],[14,66,49]],{b:0,f:1,lift:true}],
 [14,'Паркинг',[[15,43,52],[9,71,51]]],
 [9,'Прогулочная улица',[[1,29,59],[0,60,49]]],
 [1,'Первые этажи',[[9,28,62],[12,62,61]]],
 [2,'Фасады',[[3,34,48],[10,66,61]]],
 [0,'Архитектура',[[2,41,54],[7,67,45]]],
 [7,'Вечерний вид',[[0,40,50],[4,70,60]]],
 [3,'План комплекса',[[9,28,48],[10,57,59],[2,76,45]]]
]
const byId=id=>route.find(q=>q[0]===id)
let current=route[0],pending=current,zoom=1,tx=0,ty=0,width,height
const pan=$('pan'),frame=$('frame'),view=$('view'),pinBox=$('pins')
// A direct plan or walk opens over the cover. Its thumbnail doubles as the
// print preview. Load the gallery itself when it becomes the active surface.
let galleryPending=/^#(?:apartment-1|visit-[1-8]-[a-z](?:-detail|-dining)?|plan-[1-8]|courtyard)$/.test(location.hash)
view.src=galleryPending?'golden/s10.webp':'golden/10.jpg'
globalThis.showGallery=()=>{
 if(!galleryPending)return
 galleryPending=false
 view.src='golden/10.jpg'
 renderView()
}
const limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const narrow=()=>matchMedia('(max-width:780px) and (orientation:portrait)').matches
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
function position(reset=false){
 if($('cover').hidden || !view.naturalWidth)return
 const W=pan.clientWidth,H=pan.clientHeight
 const s=Math.max(W/view.naturalWidth,H/view.naturalHeight)*zoom
 width=view.naturalWidth*s;height=view.naturalHeight*s
 if(reset){
  tx=W*.5-width*(narrow()&&current[0]===10?52:current[4]??50)/100
  ty=H*(narrow()?.46:.5)-height*(current[5]??50)/100
 }
 tx=limit(tx,W-width,0);ty=limit(ty,H-height,0)
 frame.style.width=width+'px';frame.style.height=height+'px'
 frame.style.transform='translate3d('+tx+'px,'+ty+'px,0)'
 $('closer').disabled=zoom>=3;$('wider').disabled=zoom<=1
 const placed=[]
 for(const [i,[,x,y]] of current[2].entries()){
  const btn=pinBox.children[i],a=x*width/100+tx,b=y*height/100+ty
  const edge=btn.firstChild.offsetWidth/2+14
  const occupied=[document.querySelector('.intro'),$('lens'),document.querySelector('nav')].some(node=>{
   const r=node.getBoundingClientRect()
   return a+edge>r.left && a-edge<r.right && b+26>r.top && b-70<r.bottom
  })
  btn.style.visibility=a<edge||a>W-edge||b<115||occupied
   ||placed.some(([u,v])=>Math.abs(u-a)<154&&Math.abs(b-v)<85)?'hidden':'visible'
  if(btn.style.visibility==='visible')placed.push([a,b])
 }
}
function buttonFor(row){
 const btn=document.createElement('button')
 btn.title=row[1];btn.setAttribute('aria-label',row[1])
 btn.innerHTML='<img src="golden/s'+row[0]+'.webp" alt="">'
 btn.onclick=()=>{closeDialog();selectView(row)}
 return btn
}
function renderView(){
 const [id,name,links]=current,index=route.indexOf(current)
 $('title').textContent=name;view.alt=name
 $('begin').innerHTML=icon('cube')+(!current[3]&&id!==10?'Во двор в 3D':'Прогулка в 3D')
 $('counter').textContent=String(index+1).padStart(2,'0')
 pinBox.replaceChildren()
 for(const [target,x,y] of links){
  const btn=document.createElement('button')
  btn.style.left=x+'%';btn.style.top=y+'%'
  btn.innerHTML='<span>'+byId(target)[1]+'</span>'
  btn.onclick=()=>selectView(byId(target));pinBox.append(btn)
 }
 $('strip').replaceChildren()
 if(!galleryPending)for(let j=0;j<5;j++){
  const q=route[(index+j)%route.length],btn=buttonFor(q)
  btn.setAttribute('aria-pressed',j===0);$('strip').append(btn)
 }
 zoom=1;position(true)
}
async function selectView(row){
 pending=row
 if(current===row){zoom=1;position(true);return}
 const img=new Image()
 img.src='golden/'+row[0]+'.jpg'
 try{await img.decode()}catch{
  if(pending===row){pending=current;modal('<h2>Вид недоступен</h2><p>Выберите другой ракурс.</p>')}
  return
 }
 if(pending!==row)return
 if(!quiet.matches){
  const old=view.cloneNode()
  old.removeAttribute('id');old.alt=''
  Object.assign(old.style,{position:'absolute',left:tx+'px',top:ty+'px',width:width+'px',height:height+'px',pointerEvents:'none'})
  pan.append(old)
  old.animate([{opacity:1},{opacity:0}],{duration:390,easing:'ease-out'}).onfinish=()=>old.remove()
 }
 current=row;view.src=img.src;renderView()
}
function step(dir){selectView(route[(route.indexOf(pending)+dir+route.length)%route.length])}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('allViews').onclick=()=>{
 modal('<h2>Все виды</h2><div id="views"></div><p class="muted">Визуализации Golden House показывают проект. Построенный комплекс может отличаться. Чтобы осмотреть детали, увеличьте изображение и перетащите его.</p>',true)
 for(const row of route){
  const b=buttonFor(row);b.append(row[1]);b.setAttribute('aria-current',row===current);$('views').append(b)
 }
}
$('inspect').onclick=()=>openProjectPhoto(current[0])
$('begin').onclick=async()=>{
 const label=begin.innerHTML;await start(current[3]);begin.innerHTML=label
 if(api&&current[0]===4){climate=1;api.weather(1)}
}
function magnify(f,x=innerWidth/2,y=innerHeight/2){
 const next=limit(zoom*f,1,3)
 tx=x-(x-tx)*next/zoom;ty=y-(y-ty)*next/zoom
 zoom=next;position(zoom===1)
}
$('closer').onclick=()=>magnify(1.3)
$('wider').onclick=()=>magnify(1/1.3)
pan.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)}
const fingers=new Map()
const span=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
pan.onpointerdown=e=>{
 if(e.target.closest('button')||e.button||fingers.size>=2)return
 pan.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)
}
pan.onpointermove=e=>{
 const last=fingers.get(e.pointerId)
 if(!last)return
 const d=fingers.size===2?span():0
 fingers.set(e.pointerId,e)
 if(d>0){const [a,b]=fingers.values();magnify(span()/d,(a.x+b.x)/2,(a.y+b.y)/2)}
 else{tx+=e.x-last.x;ty+=e.y-last.y;position()}
}
pan.onlostpointercapture=e=>fingers.delete(e.pointerId)
pan.ondblclick=e=>{if(!e.target.closest('button'))magnify(zoom>1?1/zoom:2,e.x,e.y)}
addEventListener('keydown',e=>{
 if($('cover').hidden||!$('shade').hidden||photoViewer.open||e.repeat||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1)
 if(e.key==='+'||e.key==='=')magnify(1.3)
 if(e.key==='-')magnify(1/1.3)
})
addEventListener('resize',()=>position(true))
view.onload=()=>position(true)
renderView()




