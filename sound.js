// All sounds are made locally. The first user gesture starts the audio graph.
window.soundscape=(()=>{
 const {random:r,sin,cos,PI,hypot,exp,min,max}=Math
 let ctx,master,air,water,rain,send,room,treePan,waterPan,wind,muted=false,ready=false,active=false
 let street,travelPan,rainPan,birdPan=0,nextCall=0,nextDrip=0,inside=false,marble=false,wet=false,grass=false
 const gain=(to,value=0)=>{let g=ctx.createGain();g.gain.value=value;g.connect(to);return g}
 const pan=(to,pos)=>{let p=ctx.createStereoPanner();p.pan.value=pos;p.connect(to);return p}
 const aim=(p,value,s=.23)=>p.setTargetAtTime(value,ctx.currentTime,s)
 function noise(duration,decay=0){
  let b=ctx.createBuffer(2,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
  for(let j=0;j<2;j++){
   let a=b.getChannelData(j),low=0
   for(let i=0;i<a.length;i++){
    let t=i/ctx.sampleRate,w=2*r()-1;low+=.43*(w-low)
    a[i]=(.62*low+.38*w)*(decay?exp(-t*decay):1)
   }
  }
  return b
 }
 function hiss(to,freq,q,type='bandpass'){
  let n=ctx.createBufferSource(),b=ctx.createBiquadFilter()
  n.buffer=wind;n.loop=true;b.type=type;b.frequency.value=freq;b.Q.value=q
  n.connect(b);b.connect(to);n.start(0,r()*5);return b
 }
 function init(){
  const C=window.AudioContext||window.webkitAudioContext
  if(!C||navigator.userActivation?.hasBeenActive===false)return
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  try{
   ctx=new C()
   let limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=5;limit.connect(ctx.destination)
   master=gain(limit);wind=noise(7.2)
   air=gain(master);waterPan=pan(master,0);water=gain(waterPan);rain=gain(master)
   hiss(air,380,.68);hiss(gain(air,.28),1850,.75);hiss(gain(air,.52),116,.8)
   hiss(water,720,.74);hiss(gain(water,.58),3600,.7);hiss(gain(water,.64),1820,1.2)
   hiss(rain,2440,.6);hiss(gain(rain,.65),540,.63);hiss(gain(rain,.33),7300,.6)
   let con=ctx.createConvolver()
   con.buffer=noise(1.68,4.5)
   room=gain(master);con.connect(room);send=gain(con,1)
   // Early reflections arrive at different times on each side of a tiled hall.
   for(let [t,x] of [[.036,-.52],[.067,.61],[.109,-.31]]){
    let delay=ctx.createDelay();delay.delayTime.value=t
    send.connect(delay);delay.connect(gain(pan(room,x),.26))
   }
   treePan=pan(master,0)
   travelPan=pan(master,0);street=gain(travelPan);hiss(street,142,.84);hiss(gain(street,.28),442,.69)
   rainPan=pan(master,0);rain.disconnect();rain.connect(rainPan)
   ready=true;volume()
  }catch{muted=true}
 }
 function volume(){
  if(ready)aim(master.gain,!muted&&active&&!document.hidden?.64:0,.045)
  let btn=document.getElementById('sound')
  btn.setAttribute('aria-pressed',!muted)
  btn.setAttribute('aria-label',muted?'Включить звук':'Выключить звук')
  btn.querySelector('use').setAttribute('href',muted?'#i-silent':'#i-sound')
 }
 function bird(t){
  // Linked frequency sweeps form a short phrase, with a quiet harmonic and vibrato.
  let f=(r()<.52?1780:2520)*(1+r()*.25),n=3+Math.floor(r()*4),length=.09+r()*.073
  treePan.pan.setTargetAtTime(birdPan,t,.062)
  let amp=(wet?.008:.024)*(.5+r()*.53)*(inside?.14:1)
  for(let j=0;j<n;j++){
   let p=f*(.84+.34*r()),l=length*(.72+r()*.66),slope=r()<.45?-.26:.32
   for(let harmonic of [1,2]){
    let source=ctx.createOscillator(),g=gain(treePan)
    source.connect(g)
    for(let i=0;i<=16;i++){
     let u=i/16
     source.frequency.linearRampToValueAtTime(harmonic*p*(1+slope*u+.134*sin(PI*u)+.015*sin(26*u)),t+l*u)
    }
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*(harmonic===1?1:.082),t+.015)
    g.gain.exponentialRampToValueAtTime(.00001,t+l)
    source.start(t);source.stop(t+l+.01)
   }
   t+=l+.016+r()*.076
  }
 }
 let foot=1
 function step(land=false,fast=false,surface,side,weight=1){
  if(!ready||muted||!active)return
  const t=ctx.currentTime,rug=surface==='rug',stairs=surface==='stairs'
  const stone=surface?surface==='stone'||stairs:marble
  const hard=stone||surface==='pavement'||(!surface&&!inside&&!grass)
  let out=pan(master,.118*(side||foot));foot*=-1
  out.connect(send)
  const force=(land?1.45:fast?1.1:1)*(.87+r()*.19)*weight*(rug?.82:1)
  function pulse(offset,freq,level,len,q=1,tonal=false){
   let s=t+offset,g=gain(out),src
   if(tonal){
    src=ctx.createOscillator();src.frequency.setValueAtTime(freq,s);src.frequency.exponentialRampToValueAtTime(freq*.67,s+len);src.connect(g)
   }else{
    src=ctx.createBufferSource();src.buffer=wind
    let filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=q;filter.frequency.value=freq
    src.connect(filter);filter.connect(g)
   }
   g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(level*force,s+.004);g.gain.exponentialRampToValueAtTime(.00002,s+len)
   if(tonal)src.start(s);else src.start(s,r()*6)
   src.stop(s+len+.03)
  }
  pulse(0,land?99:146+r()*21,grass?.045:.108,.165,1,true)
  pulse(0,hard?640:rug?224:312,.48,rug?.083:.122,.67)
  pulse(.048,hard?962:rug?305:453,.31,.11,.65)
  if(!rug)pulse(.071,grass?3200:1510,grass?.42:.148,.21,.79)
  if(surface==='wood')pulse(.014,204+r()*17,.039,.108,1,true)
  if(stone){
   pulse(.002,2400+r()*320,.47,.066,1.3)
   pulse(.004,959+r()*51,.033,.067,1,true)
   pulse(.057,3180,.21,.075,1)
  }
  if(wet&&!inside)pulse(.036,4070,.43,.195,.62)
 }
 function update(pos,yaw,indoor,stone,lawn,raining,night=false,basement=false){
  if(!ready||!active||muted||document.hidden)return
  inside=indoor;marble=stone;grass=lawn;wet=raining
  let t=ctx.currentTime
  if(t<nextDrip)return
  nextDrip=t+.095
  let d=hypot(pos.x,pos.z-1,pos.y),open=inside?.095:1
  aim(room.gain,inside?(marble?.79:.34):.09)
  aim(water.gain,.245*open/(1+.026*d*d)*(.93+.07*sin(2.8*t)))
  aim(waterPan.pan,(-pos.x*cos(yaw)+(pos.z-1)*sin(yaw))/max(3,d))
  aim(air.gain,(.032+.011*sin(t*.66)+.006*sin(t*1.4))*open+(inside?.006:0))
  aim(rain.gain,wet?(inside?.022:.17):0)
  const side=(x,z)=>((x-pos.x)*cos(yaw)-(z-pos.z)*sin(yaw))/max(1,hypot(x-pos.x,z-pos.z))
  birdPan=side(14*sin(t*.43),-8+13*cos(t*.31))
  aim(treePan.pan,birdPan,.14)
  aim(travelPan.pan,side(43*sin(t*.218),-50));aim(street.gain,basement?.009:(night?.008:.018)*open*(1+.43*sin(t*.79)))
  aim(rainPan.pan,side(12,1)*.48)
  if(!night&&!basement&&t>nextCall){bird(t+.03);nextCall=t+(wet?6:1.65)+r()*4.2}
 }
 document.addEventListener('visibilitychange',volume)
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{if(active&&!muted&&(!ctx||ctx.state==='suspended'))init()})
 function click(high,bed=false){
  if(!ready||muted||!active)return
  const t=ctx.currentTime
  for(const freq of bed?[69,94,146]:high?[392,932]:[201,436]){
   const g=gain(master,0),o=ctx.createOscillator()
   o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.67,t+.085)
   o.connect(g);g.gain.linearRampToValueAtTime(bed?.054:.023,t+.006)
   g.gain.exponentialRampToValueAtTime(.0001,t+(bed?.32:.091));o.start(t);o.stop(t+.34)
  }
 }
 function lift(arrived){
  if(!ready||muted||!active)return
  const t=ctx.currentTime
  for(const [f,offset,len] of arrived?[[658,0,.49],[988,.09,.59]]:[[86,0,.39],[169,.015,.21]]){
   const g=gain(master),src=ctx.createOscillator()
   src.frequency.value=f;src.connect(g);g.connect(send)
   g.gain.setValueAtTime(0,t+offset);g.gain.linearRampToValueAtTime(arrived?.018:.035,t+offset+.043)
   g.gain.exponentialRampToValueAtTime(.0001,t+offset+len)
   src.start(t+offset);src.stop(t+offset+len+.008)
  }
 }
 function entrance(open){
  if(!ready||muted||!active)return
  const t=ctx.currentTime,g=gain(master),src=ctx.createBufferSource(),b=ctx.createBiquadFilter()
  src.buffer=wind;b.type='bandpass';b.frequency.setValueAtTime(open?710:570,t)
  b.frequency.exponentialRampToValueAtTime(open?414:292,t+.47);b.Q.value=1.46
  src.connect(b);b.connect(g);g.connect(send);g.gain.linearRampToValueAtTime(.092,t+.087)
  g.gain.exponentialRampToValueAtTime(.0001,t+.57);src.start(t,r()*5);src.stop(t+.59)
 }
 return {entrance,lift,click,init,set(on){active=on;volume()},toggle(){muted=!muted;if(!muted)init();volume()},step,update}
})()
