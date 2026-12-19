// Room dimensions in model metres. Use the plan's object records so the
// footprint, collision boundary and loaded furniture stay in the same place.
function roomSurvey({T,layouts,objects,fixtures,world,camera,H,active}){
 const get=id=>document.getElementById(id)
 const toggle=get('measure'),canvas=get('traces'),context=canvas.getContext('2d')
 const panel=get('survey'),plot=get('roomPlot'),list=get('footprints')
 const fmt=v=>v.toFixed(2).replace('.',',')
 const size=o=>fmt(o.w)+' × '+fmt(o.d)+' м'
 const numbers=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2,minimumFractionDigits:2})
 const area=n=>numbers.format(n)+' м²'
 let enabled=false,previous='',entries=[],selected=-1,roomId=''
 const c=plot.getContext('2d'),mat=new T.Matrix4()
 function covered(rects){
  const cuts=[...new Set(rects.flatMap(o=>[o.x-o.w/2,o.x+o.w/2]))].sort((a,b)=>a-b)
  let sum=0
  for(let i=1;i<cuts.length;i++){
   const mid=(cuts[i-1]+cuts[i])/2
   const spans=rects.filter(o=>Math.abs(o.x-mid)<o.w/2).map(o=>[o.z-o.d/2,o.z+o.d/2]).sort((a,b)=>a[0]-b[0])
   let high=-Infinity
   for(const [a,b] of spans){
    sum+=(cuts[i]-cuts[i-1])*Math.max(0,b-Math.max(a,high))
    high=Math.max(high,b)
   }
  }
  return sum
 }
 function switchMode(){
  enabled=!enabled
  previous='';selected=-1
  toggle.setAttribute('aria-pressed',String(enabled))
  panel.hidden=canvas.hidden=!enabled
 }
 toggle.onclick=switchMode
 addEventListener('keydown',e=>{
  if(e.code==='KeyG'&&!e.repeat&&active()&&!toggle.hidden&&!get('hud').hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey)switchMode()
 })
 function drawPlan(p,r){
  const [a,b,x1,z1]=r.bounds,d=z1
  const [sx,sz]=p.units,w=(x1-a)/sx,h=(d-b)/sz,rotate=h>w
  const W=rotate?plot.height:plot.width,D=rotate?plot.width:plot.height
  c.setTransform(1,0,0,1,0,0)
  if(rotate){c.translate(D,0);c.rotate(Math.PI/2)}
  const k=Math.min((W-32)/w,(D-28)/h)
  const X=u=>(W-k*w)/2+(u-a)*k/sx,Z=v=>(D-k*h)/2+(v-b)*k/sz
  c.clearRect(0,0,W,D)
  c.fillStyle='#eeeae1';c.strokeStyle='#fff';c.lineWidth=5
  c.fillRect(X(a),Z(b),k*w,k*h);c.strokeRect(X(a),Z(b),k*w,k*h)
  for(const [j,l,t,len=.99] of p.gates){
   if(j!==r.id&&l!==r.id)continue
   const q=p.rooms.find(o=>o.id===(j===r.id?l:j)).bounds
   c.fillStyle='#294039'
   if(q[0]===x1||q[2]===a)c.fillRect(X(q[0]===x1?x1:a)-4,Z(t-len/2),8,len*k/sz)
   else c.fillRect(X(t-len/2),Z(q[1]===z1?d:b)-4,len*k/sx,8)
  }
  for(const [i,o] of entries.entries()){
   const u=X(o.x-p.x),v=Z(o.z*p.s)
   c.fillStyle=i===selected?'#ffb1a0':'#f4cfc1';c.strokeStyle='#c2362d';c.lineWidth=2
   c.fillRect(u-k*o.w/2,v-k*o.d/2,k*o.w,k*o.d);c.strokeRect(u-k*o.w/2,v-k*o.d/2,k*o.w,k*o.d)
   c.fillStyle='#872e26';c.font='bold 18px Arial';c.textBaseline='middle';c.textAlign='center'
   c.save();c.translate(u,v);if(rotate)c.rotate(-Math.PI/2);c.fillText(i+1,0,0);c.restore()
  }
 }
 function describe(p,r,show){
  const [a,b,x1,z1]=r.bounds,end=z1
  entries=[...fixtures,...(show?objects():[])].filter(([name,x,z])=>x>=p.x+a&&x<p.x+x1&&z*p.s>=b&&z*p.s<end)
   .map(([name,x,z,w,d])=>({name,x,z,w:w/p.units[0],d:d/p.units[1]})).sort((a,b)=>b.w*b.d-a.w*a.d)
  selected=-1;panel.scrollTop=0
  get('surveyName').textContent=r.name
  get('usedArea').textContent=area(covered(entries))
  list.replaceChildren()
  drawPlan(p,r)
  for(const [i,o] of entries.entries()){
   const line=document.createElement('button')
   line.innerHTML='<b>'+(i+1)+'</b><span>'+o.name+'<small>'+size(o)+'</small></span><em>'+area(o.w*o.d)+'</em>'
   line.setAttribute('aria-pressed','false')
   line.onclick=()=>{
    selected=selected===i?-1:i
    ;[...list.children].forEach((q,n)=>q.setAttribute('aria-pressed',n===selected))
    drawPlan(p,r)
   }
   list.append(line)
  }
  if(!entries.length)list.textContent=show?'В комнате нет мебели':'Мебель скрыта'
 }
 function draw(loc,show){
  const p=layouts[loc.apt],r=p?.rooms.find(r=>r.id===loc.roomKey)
  toggle.hidden=!r
  if(!enabled||!r){panel.hidden=canvas.hidden=true;return}
  panel.hidden=canvas.hidden=false
  roomId=loc.b+'-'+loc.floor+'-'+loc.apt+'-'+loc.roomKey+'-'+show
  if(previous!==roomId){previous=roomId;describe(p,r,show)}
  const W=innerWidth,D=innerHeight,k=Math.min(2,devicePixelRatio||1)
  if(canvas.width!==Math.round(W*k)||canvas.height!==Math.round(D*k)){
   canvas.width=Math.round(W*k);canvas.height=Math.round(D*k)
  }
  const ctx=context
  ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,D)
  camera.updateMatrixWorld()
  mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const point=(x,z)=>{
   const [u,v]=world(x,z,loc.b)
   return new T.Vector4(u,(loc.floor-1)*H+.065,v,1).applyMatrix4(mat)
  }
  const pixel=q=>[(1+q.x/q.w)*W/2,(1-q.y/q.w)*D/2]
  const labels=[]
  for(const [i,o] of entries.entries()){
   if(selected!==-1&&selected!==i)continue
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>point(o.x+a*o.w*p.units[0]/2,o.z+b*o.d*p.units[1]/2))
   ctx.beginPath()
   for(let n=0;n<4;n++){
    let a=corners[n].clone(),b=corners[(n+1)%4].clone()
    if(a.w<.1&&b.w<.1)continue
    if(a.w<.1)a.lerp(b,(.1-a.w)/(b.w-a.w))
    if(b.w<.1)b.lerp(a,(.1-b.w)/(a.w-b.w))
    ctx.moveTo(...pixel(a));ctx.lineTo(...pixel(b))
   }
   ctx.lineWidth=4;ctx.strokeStyle='#fff8';ctx.stroke()
   ctx.lineWidth=2;ctx.strokeStyle='#ea2726';ctx.stroke()
   const center=point(o.x,o.z)
   if(center.w<.15)continue
   const [x,y]=pixel(center),title=(i+1)+'   '+size(o)
   if(x<0||x>W||y<60||y>D+25)continue
   ctx.font='600 12px Arial'
   const w=ctx.measureText(title).width+18,u=Math.max(w/2+5,Math.min(W-w/2-5,x))
   let v=Math.min(D-103,y)
   while(labels.some(([px,py])=>Math.abs(u-px)<w+6&&Math.abs(v-py)<28))v-=29
   if(v<74)continue
   labels.push([u,v])
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
   ctx.fillStyle='#a91d1b';ctx.beginPath();ctx.roundRect(u-w/2,v-12,w,24,7);ctx.fill()
   ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,u,v)
  }
 }
 return draw
}
