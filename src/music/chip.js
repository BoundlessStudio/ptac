import {renderBand} from './band.js'
// The handheld score uses two pulse voices, a bass wavetable and a noise kit.
// Render a measure at a time. Model decoding or a slow frame cannot pull
// individual notes off the beat. The left and right mixes also fold to mono.
export const rate=32768
const tau=2*Math.PI,cycle=1024
const pitch=Array.from({length:128},(_,i)=>440*2**((i-69)/12))
const waves=new Map(),kits=new Map()
const colors={
 // pulse duty, pulse content, output trim, vibrato depth, brightness
 square:[.5,.96,1,.015,5400],
 reed:[.125,.73,.81,.012,4950],
 brass:[.25,1,.90,.016,5800],
 round:[.5,.67,1,.01,4100],
 flute:[.25,.45,.96,.018,3600],
 bell:[.125,.41,1,.005,4900],
 bass:[.5,0,1,0,2200]
}
function wave(voice,n){
 const code=voice+n
 if(waves.has(code))return waves.get(code)
 const [width,color,trim,,cut]=colors[voice],f=pitch[n]
 const out=new Float32Array(cycle)
 // A band-limited pulse keeps a high note from folding back into the bass.
 // Leave the fundamental intact even when the pulse becomes very narrow.
 for(let j=1;j<=Math.min(40,Math.floor(11800/f));j++){
  const pulse=Math.sin(j*Math.PI*width)/(j*Math.sin(Math.PI*width))
  let a=voice==='bass'?(j%2?1/(j*j):j===2?.32:j===4?.088:.027/j):
   j===1?1:pulse*color+(voice==='bell'&&j===3?.19:0)
  a*=trim/Math.sqrt(1+(j*f/cut)**4)
  if(Math.abs(a)<.001)continue
  for(let i=0;i<cycle;i++)out[i]+=a*vib[(i*j+256)&1023]
 }
 waves.set(code,out)
 return out
}
const vib=Float32Array.from({length:cycle},(_,i)=>Math.sin(tau*i/cycle))
function tone(left,right,step,n,voice,gain,pan){
 const bass=voice==='bass',bell=voice==='bell'
 const {tick,len,key,art}=n
 const body=wave(voice,key)
 const transient=wave(bass?'brass':voice==='square'?'brass':'square',key)
 const start=Math.round(tick*step)
 const gate=art==='.'?.55:art==='~'?.99:bass?.87:len===1?.94:len>3?.93:.86
 const count=Math.min(left.length-start,Math.round(len*step*gate))
 const inc=cycle*pitch[key]/rate,depth=colors[voice][3]
 const a=rate*(bell?.0016:bass?.0019:.0024),fade=Math.min(count*.22,rate*(bell?.024:bass?.007:.009))
 const hold=rate*(bass?.028:.041),release=1/fade
 const volume=gain*(art==='!'?1.14:tick%4===0?1:tick%2===0?.955:.91)
 const l=volume*(1-pan),r=volume*(1+pan)
 const drop=bell?.82:bass?.49:art==='~'?.22:.32
 const bend=art==='^'?-.138:bass?.047:art==='!'?.019:.003
 const glide=rate*(art==='^'?.052:.016)
 const width=bass?.128:.54
 const shake=rate*(art==='~'?.078:.149),speed=cycle*(bass?0:5.95)/rate
 let phase=0
 for(let i=0;i<count;i++){
  const level=(i<a?i/a:1)*(i>count-fade?(count-i)*release:1)
  const strength=1-drop*i/(i+(bell?.104:bass?.085:.057)*rate)
  const head=i<hold?width*(1-i/hold):0
  const idx=phase&1023,frac=phase-(phase|0),next=(idx+1)&1023
  const waveA=body[idx]+frac*(body[next]-body[idx])
  const waveB=transient[idx]+frac*(transient[next]-transient[idx])
  const sample=(waveA+head*(waveB-waveA))*strength*level
  left[start+i]+=sample*l;right[start+i]+=sample*r
  const slide=i<glide?bend*(1-i/glide)**2:0
  const vibrato=i>shake?depth*vib[(i*speed)&1023]*Math.min(1,(i-shake)/1800):0
  phase+=inc*(1+slide+vibrato)
 }
}
function drum(id){
 if(kits.has(id))return kits.get(id)
 const kick=id==='K'||id==='k',snare=id==='S'||id==='s',open=id==='H',rim=id==='t'
 const seconds=kick?.142:snare?.162:open?.24:rim?.048:.072
 const out=new Float32Array(Math.ceil(seconds*rate))
 let shift=0x7fff,noise=0,low=0,last=0,p=0
 for(let i=0;i<out.length;i++){
  const t=i/rate
  // 15-bit shift register, stepped at a different period for each drum.
  if(i%(kick?6:snare?3:1)===0){
   shift=(shift>>1)|(((shift^(shift>>1))&1)<<14)
   noise=(shift&1)*2-1
  }
  low+=(noise-low)*(kick?.32:snare?.77:.61)
  const hiss=low-last;last+=hiss*(snare?.12:.52)
  if(kick){
   p+=tau*(54+151*Math.exp(-t*52))/rate
   out[i]=(.91*Math.sin(p)+.18*Math.sin(2*p))*Math.exp(-t*23)+.28*hiss*Math.exp(-t*270)
  }else if(snare){
   p+=tau*(162+148*Math.exp(-t*64))/rate
   out[i]=(.89*hiss+.39*Math.sin(p)*Math.exp(-t*18))*Math.exp(-t*26)
  }else{
   out[i]=(rim?(.44*hiss+.35*Math.sin(tau*t*1280)):hiss)*Math.exp(-t*(open?18:rim?86:63))
  }
  out[i]*=Math.min(1,i/11,(out.length-i)/90)
 }
 kits.set(id,out)
 return out
}
const levels={K:.37,k:.245,S:.274,s:.163,h:.133,H:.153,t:.147}
export function renderBar(bar,bpm,volume=1,night=false,offset=0){
 const step=rate*15/bpm,size=Math.round(step*bar.size+offset)-Math.round(offset)
 volume*=bar.gain??1
 if(bar.band)return renderBand(bar,step,size,volume,tone)
 const l=new Float32Array(size),r=new Float32Array(size)
 const a=night?bar.a==='flute'?'round':'flute':bar.a,b=night?'bell':bar.b
 for(const n of bar.bass)tone(l,r,step,n,'bass',volume*.242,0)
 for(const n of bar.reply)tone(l,r,step,n,b,volume*.134,.244)
 for(const n of bar.lead)tone(l,r,step,n,a,volume*.226,-.095)
 for(let j=0;j<bar.drums.length;j++){
  const id=bar.drums[j]
  if(id==='.')continue
  const buf=drum(id),k=Math.round(j*step),hat=id==='H'||id==='h'
  const g=volume*levels[id]*(night?.64:1)
  for(let i=0;i<buf.length&&i+k<size;i++){
   l[i+k]+=g*buf[i]*(hat?.846:1);r[i+k]+=g*buf[i]
  }
 }
 // Short reflections add a little space without blurring the next attack.
 // These run behind the dry notes, leaving a clean boundary at each bar.
 for(let i=size-1;i>=0;i--){
  const soften=Math.min(1,(size-i)/256)
  if(i>1587)l[i]+=.061*r[i-1587]*soften
  if(i>2087)r[i]+=.074*l[i-2087]*soften
  l[i]=l[i]/(1+.24*l[i]*l[i]);r[i]=r[i]/(1+.24*r[i]*r[i])
 }
 // A late snare can outlast its final sixteenth. Release its noise tail
 // over three milliseconds to meet the next downbeat at a zero crossing.
 for(let i=0;i<96;i++){l[size-1-i]*=i/96;r[size-1-i]*=i/96}
 return [l,r]
}

