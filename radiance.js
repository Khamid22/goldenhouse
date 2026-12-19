// Network transport for the exact six Phase 2 radiance planes. Integers
// only. Decode green first, then the red and blue offsets from green.
// A binary range coder separates sparse low bits from the octave deltas.
export function unpackSky(input){
 const size=512*256,words=new Int16Array(3*size),out=new Uint8Array(size*6)
 const counts=new Uint16Array(2*32768).fill(1)
 let lo=0,hi=0xffffffff,code=0,at=0
 for(let i=0;i<4;i++)code=(code<<8|input[at++])>>>0
 function bit(context){
  const j=2*context
  const mid=lo+Math.floor((hi-lo)*counts[j]/(counts[j]+counts[j+1]))
  const b=Number(code>mid)
  if(b)lo=mid+1
  else hi=mid
  if(++counts[j+b]>2048){counts[j]=1+(counts[j]>>1);counts[j+1]=1+(counts[j+1]>>1)}
  while(lo>>>24===hi>>>24){
   lo=lo<<8>>>0;hi=(hi<<8|255)>>>0;code=(code<<8|input[at++])>>>0
  }
  return b
 }
 for(const channel of [1,0,2]){
  const errors=new Uint16Array(size)
  let prev=0
  for(let i=0;i<size;i++){
   const k=i+channel*size,green=channel===1?0:words[i+size]
   const activity=(errors[i-1]||0)+(errors[i-2]||0)+(errors[i-511]||0)+(errors[i-512]||0)+(errors[i-513]||0)
    +(channel===1?0:4*Math.abs(green-(i?words[i+size-1]:0)))
   const group=16*channel+Math.min(15,31-Math.clz32(activity+1))
   let prefix=0
   for(let j=13;j>=0;j--)prefix=prefix*2+bit(group*128+j*8+Math.min(prefix,7))
   const high=(prev>>3)+((prefix>>1)^-(prefix&1))
   const exponent=((high+(green>>3))>>7)&31
   const base=8192+((channel*32+exponent)*8+(green&7))*32
   let low=0
   for(let j=0;j<3;j++)low|=bit(base+j*8+low)<<j
   const value=words[k]=(high<<3)|low
   const delta=value-prev,zigzag=(delta<<1)^(delta>>31)
   out[k]=zigzag&255;out[k+3*size]=zigzag>>8
   prev=value;errors[i]=Math.abs(delta)
  }
 }
 if(at!==input.length)throw Error('Unexpected radiance length')
 return out.buffer
}
