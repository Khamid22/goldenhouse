// Golden House • ElevenLabs sound effects • https://elevenlabs.io/sound-effects
// The edit list in work/audio/mix.py sets the levels, crossfades and cue times.
window.soundscape=(()=>{
 const {random,sin,cos,hypot,max}=Math
 const cues={
  "rug0":[0.0, 0.33],
  "wood0":[0.43, 0.32],
  "stone0":[0.85, 0.3],
  "stairs0":[1.25, 0.4],
  "pavement0":[1.75, 0.264167],
  "lawn0":[2.114167, 0.33],
  "rug1":[2.544167, 0.33],
  "wood1":[2.974167, 0.32],
  "stone1":[3.394167, 0.3],
  "stairs1":[3.794167, 0.4],
  "pavement1":[4.294167, 0.257292],
  "lawn1":[4.651458, 0.33],
  "rug2":[5.081458, 0.33],
  "wood2":[5.511458, 0.32],
  "stone2":[5.931458, 0.3],
  "stairs2":[6.331458, 0.4],
  "pavement2":[6.831458, 0.25075],
  "lawn2":[7.182208, 0.33],
  "rug3":[7.612208, 0.317292],
  "wood3":[8.0295, 0.32],
  "stone3":[8.4495, 0.3],
  "stairs3":[8.8495, 0.4],
  "pavement3":[9.3495, 0.244583],
  "lawn3":[9.694083, 0.317292],
  "wet0":[10.111375, 0.236375],
  "wet1":[10.44775, 0.3],
  "bird0":[10.84775, 2.150542],
  "bird1":[13.098292, 1.086958],
  "bird2":[14.28525, 0.571417],
  "bird3":[14.956667, 1.0],
  "bird4":[16.056667, 1.282042],
  "leaf":[17.438708, 2.439042],
  "water":[19.97775, 10.51],
  "rain":[30.58775, 10.0],
  "crickets":[40.68775, 4.370125],
  "city":[45.157875, 2.797333],
  "room":[48.055208, 3.228583],
  "on":[51.383792, 0.29],
  "off":[51.773792, 0.22],
  "glass":[52.093792, 0.765208],
  "bell":[52.959, 1.190458],
  "drawer":[54.249458, 0.52],
  "close":[54.869458, 0.28],
  "latch":[55.249458, 0.402292],
  "curtain":[55.75175, 0.66],
  "cushion":[56.51175, 0.524375],
  "drops":[57.136125, 7.71]
 }
 const surfaces={pavement:.47,lawn:.34,stone:.43,wood:.405,stairs:.365,rug:.35}
 const trees=[[-10,-16],[10,-16],[-10,10],[10,10],[-10,24],[10,24],[-21.6,-8],[21.6,10]]
 let ctx,master,outside,reflection,bank,loading,active=false,muted=false,timer
 let inside=false,marble=false,grass=false,wet=false,foot=1,next=0,nextCall=0,nextLeaves=0
 let city,room,water,drops,basin,rain,crickets,birds,leaves
 const voices=new Map(),last=Object.create(null)
 const audible=()=>ctx&&active&&!muted&&!document.hidden
 function gain(to,value=0){
  const g=ctx.createGain();g.gain.value=value;g.connect(to);return g
 }
 function pan(to,value=0){
  const p=ctx.createStereoPanner();p.pan.value=value;p.connect(to);return p
 }
 function aim(param,value,time=.16){
  param.setTargetAtTime(value,ctx.currentTime,time)
 }
 function choice(group,n){
  const prior=last[group]
  let i=Math.floor(random()*(prior===undefined?n:n-1))
  if(i>=prior)i++
  last[group]=i
  return i
 }
 function source(name,output,rate=1,loop=false){
  const [start,duration]=cues[name],s=ctx.createBufferSource()
  s.buffer=bank;s.playbackRate.value=rate;s.connect(output)
  if(loop){
   s.loop=true;s.loopStart=start;s.loopEnd=start+duration
   s.start(0,start+random()*duration)
  }else s.start(0,start,duration)
  return s
 }
 function bed(name,to,rate=1){
  const p=pan(to),level=gain(p)
  source(name,level,rate,true)
  return {level:level.gain,pan:p.pan}
 }
 async function load(){
  if(bank||loading)return
  loading=true
  try{
   const res=await fetch('garden-v1.mp3?v=2')
   if(!res.ok)throw Error('HTTP '+res.status)
   const decoded=await ctx.decodeAudioData(await res.arrayBuffer())
   if(decoded.duration<cues.drops[0]+cues.drops[1]-.01)throw Error('Truncated audio')
   bank=decoded
   city=bed('city',outside);room=bed('room',master)
   basin=ctx.createBiquadFilter()
   basin.type='lowpass';basin.Q.value=-4;basin.connect(outside)
   water=bed('water',basin,.91);drops=bed('drops',basin,.96)
   rain=bed('rain',outside)
   crickets=bed('crickets',outside,.94)
   nextCall=ctx.currentTime+.44;nextLeaves=nextCall+2.4
  }catch(e){console.warn('Golden House audio unavailable',e)}
  finally{loading=false}
 }
 function init(){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context||navigator.userActivation?.hasBeenActive===false||muted)return
  if(!ctx){
   try{
    ctx=new Context()
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-10;limit.knee.value=8;limit.ratio.value=5
    limit.connect(ctx.destination);master=gain(limit)
    outside=ctx.createBiquadFilter()
    outside.type='lowpass';outside.frequency.value=10500;outside.Q.value=-3
    outside.connect(master)
    birds=gain(outside);leaves=gain(outside)
    // Short, asymmetric early reflections keep central footfalls intelligible.
    reflection=ctx.createGain()
    for(const [delay,side,level] of [[.022,-.55,.45],[.037,.64,.36],[.061,.15,.23],[.099,-.32,.13]]){
     const d=ctx.createDelay(.12);d.delayTime.value=delay
     reflection.connect(d);d.connect(gain(pan(master,side),level))
    }
    reflection.gain.value=0
   }catch(e){ctx=null;muted=true;volume();return}
  }
  if(!active&&ctx.state!=='running')ctx.resume().catch(()=>{})
  load();volume()
 }
 function volume(){
  const btn=document.getElementById('sound')
  btn?.setAttribute('aria-pressed',String(!muted))
  btn?.setAttribute('aria-label',muted?'Включить звук':'Выключить звук')
  btn?.querySelector('use')?.setAttribute('href',muted?'#i-silent':'#i-sound')
  if(!ctx)return
  clearTimeout(timer)
  if(audible()){
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   next=0;aim(master.gain,.85,.055)
  }else{
   aim(master.gain,0,.02)
   // Don't resume an old step or a door movement when returning to the tour.
   for(const voice of voices.keys())voice.stop(ctx.currentTime+.14)
   timer=setTimeout(()=>{if(!audible())ctx.suspend().catch(()=>{})},200)
  }
 }
 function play(name,level,rate=1,side=0,to=master,point=null){
  if(!audible()||!bank)return
  const p=pan(to,side),g=gain(p,point?0:level)
  if(to===master)p.connect(reflection)
  const s=source(name,g,rate)
  voices.set(s,point?{point,p,g,level}:null)
  s.onended=()=>voices.delete(s)
 }
 function step(land=false,fast=false,surface,side,weight=1){
  if(!audible())return
  if(!surfaces[surface])surface=inside?(marble?'stone':'wood'):grass?'lawn':'pavement'
  const balance=(side||foot)*.115
  foot*=-1
  const strength=weight*(land?1.27:fast?1.06:1)*(.94+random()*.12)
  const rate=(land?.84:fast?1.055:1)*(.955+random()*.09)
  play(surface+choice(surface,4),surfaces[surface]*strength,rate,balance)
  if(wet&&!inside)play('wet'+choice('wet',2),.09*strength,rate*(1.07+.17*random()),balance)
 }
 function update(pos,yaw,indoor,stone,lawn,raining,night=false,basement=false,roomKey,opening=0){
  inside=indoor;marble=stone;grass=lawn;wet=raining
  if(!audible()||!bank)return
  const t=ctx.currentTime
  if(t<next)return
  next=t+.08
  const lateral=(x,z)=>((x-pos.x)*cos(yaw)-(z-pos.z)*sin(yaw))/max(2,hypot(x-pos.x,z-pos.z))
  const balcony=roomKey==='v'||roomKey==='o'
  const open=basement?0:!indoor?1:balcony?.76:.105+.54*opening
  const d=hypot(pos.x,pos.z-1,pos.y)
  aim(outside.frequency,720+10000*open,.24)
  aim(reflection.gain,basement?.65:!indoor||balcony?.04:stone?.49:.17)
  aim(room.level,basement?.15:indoor&&!balcony?.061:0)
  aim(city.level,open*(night?.045:.09)*(.92+.08*sin(t*.32)))
  aim(city.pan,.56*lateral(0,-50))
  // 16 outer jets converge near the centre. The fine splashes are audible
  // at the rim, while the softer central spray carries a little farther.
  const rim=max(0,d-2.43),direction=lateral(0,1)
  const close=1/(1+.15*rim*rim)
  aim(basin.frequency,1600+6200/(1+.15*rim))
  aim(water.level,.192*open/(1+.058*rim*rim))
  aim(drops.level,.094*open*close)
  aim(water.pan,direction*(.84-.24*close)-.17*close)
  aim(drops.pan,direction*(.84-.24*close)+.32*close)
  aim(rain.level,wet&&!basement?(indoor?.05+.16*open:.21):0,.35)
  aim(crickets.level,night?.049*open:0,.45)
  aim(crickets.pan,.54*lateral(-10,10))
  aim(birds.gain,night?0:open*(wet?.33:1))
  aim(leaves.gain,open*(wet?.54:1))
  // Keep each call in one tree throughout the phrase, including while turning.
  const tree=()=>{
   let best=null,score=Infinity
   for(const point of trees){
    const cost=hypot(pos.x-point[0],pos.z-point[1])*(.45+random())
    if(cost<score){score=cost;best=point}
   }
   return best
  }
  if(!night&&open>0&&t>=nextCall){
   play('bird'+choice('calls',5),.155+random()*.064,.91+random()*.16,0,birds,tree())
   nextCall=t+(wet?8:3.1)+random()*5.3
  }
  if(open>0&&t>=nextLeaves){
   play('leaf',.068,.82+.29*random(),0,leaves,tree())
   nextLeaves=t+4+random()*7
  }
  for(const voice of voices.values()){
   if(!voice)continue
   const {point:[x,z],p,g,level}=voice
   const dist=hypot(pos.x-x,pos.y-4,pos.z-z)
   aim(p.pan,.78*lateral(x,z),.065)
   aim(g.gain,level/(1+.003*dist*dist),.08)
  }
 }
 function click(high,bed=false,kind){
  if(bed||kind==='sit')play('cushion',bed?.31:.19,bed?.93:1.12)
  else if(kind==='curtain')play('curtain',.17,high?1.08:.94)
  else if(kind==='window')play('latch',.19,high?1:.89)
  else if(kind==='slideX'||kind==='hinge')play(high?'drawer':'close',.21,kind==='hinge'?.87:1.05)
  else play(high?'on':'off',.17)
 }
 function lift(arrived){
  if(arrived)play('bell',.23)
  else play('close',.18,.69)
 }
 function entrance(open,apartment=false){
  if(apartment)play(open?'drawer':'close',.125,open?.87:.76)
  else play('glass',.19,open?1.12:.91)
 }
 document.addEventListener('visibilitychange',volume)
 for(const e of ['pointerdown','keydown'])document.addEventListener(e,()=>{
  if(active&&!muted&&(!ctx||ctx.state!=='running'||(!bank&&!loading)))init()
 })
 return {init,update,step,lift,entrance,click,
  set(on){active=on;volume()},
  toggle(){muted=!muted;if(!muted)init();else volume()}}
})()

