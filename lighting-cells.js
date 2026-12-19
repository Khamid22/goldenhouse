import * as T from 'three'

// The existing shader indexes all maps in building coordinates. Assemble
// exact rectangular subarrays into one shared grid. Never swap out an
// apartment on departure, so out-of-order responses and revisits are safe.
export function lightingCells(store,effects){
 const {flux,dayAxis,lampAxis,contact,lampPlan,lampDepth}=effects
 function put(uniform,texture,linear=false){
  texture.generateMipmaps=false
  texture.minFilter=texture.magFilter=linear?T.LinearFilter:T.NearestFilter
  uniform.value=texture
 }
 function setup(){
  if(flux.value)return
  for(const uniform of [flux,dayAxis,lampAxis]){
   const t=new T.Data3DTexture(new Uint8Array(240*120*20*4),240,120,20)
   t.format=T.RGBAFormat
   put(uniform,t,true)
  }
  put(contact,new T.DataTexture(new Uint8Array(2496*1248*4),2496,1248,T.RGBAFormat),true)
  put(lampPlan,new T.DataTexture(new Uint8Array(512*400*4),512,400,T.RGBAFormat))
  put(lampDepth,new T.DataTexture(new Uint8Array(2048*2096),2048,2096,T.RedFormat))
 }
 const fetchCell=index=>store.share('floor-lights-'+index,async()=>{
  const bytes=await store.bytes('lighting/cells/'+index+'.bin')
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const data=new Uint8Array(await new Response(stream).arrayBuffer())
  let at=2+data[0]+256*data[1]
  const [grid,props,plan,n]=JSON.parse(new TextDecoder().decode(data.subarray(2,at)))
  const expected=at+grid[2]*grid[3]*240+props[2]*props[3]*3+2048+plan[2]*plan[3]*4+n*(1+184*184)
  if(data.length!==expected)throw Error('Invalid lighting cell '+index)
  setup()
  function rows(u,[x,y,w,h],channels=4,slices=1){
   const {data:dst,width,height}=u.value.image
   for(let i=0;i<slices;i++)for(let row=y;row<y+h;row++){
    const offset=(x+width*(row+height*i))*(channels===3?4:channels)
    if(channels===3){
     for(let j=offset;j<offset+4*w;j+=4){
      dst[j]=data[at++];dst[j+1]=data[at++];dst[j+2]=data[at++];dst[j+3]=255
     }
    }else{
     dst.set(data.subarray(at,at+channels*w),offset)
     at+=channels*w
    }
   }
   if(w&&h)u.value.needsUpdate=true
  }
  for(const u of [flux,dayAxis,lampAxis])rows(u,grid,4,20)
  rows(contact,props,3)
  rows(lampPlan,[0,0,512,1])
  rows(lampPlan,plan)
  const ids=data.subarray(at,at+n);at+=n
  for(const id of ids)rows(lampDepth,[184*((id-1)%11),184*Math.floor((id-1)/11),184,184],1)
 })
 return (i,pilot=false)=>i===0?
  Promise.all([fetchCell('0-grid'),!pilot&&fetchCell(0)]):fetchCell(i)
}
