// Two separately played rhythm guitars, electric bass, lead, kit, and
// the title's pulse channel. All notes run on the existing sample clock.
import {samples} from './instruments.js'
const hz=32768,pi=Math.PI,ms=hz/1000
const decoded=new Map()
function sample(id){
 if(decoded.has(id))return decoded.get(id)
 const raw=atob(samples[id]),out=new Float32Array(raw.length)
 for(let i=0;i<raw.length;i++){
  const b=raw.charCodeAt(i)-128
  out[i]=Math.sign(b)*(96**(Math.abs(b)/127)-1)/95
 }
 decoded.set(id,out)
 return out
}
const keys=Object.keys(samples).map(Number).filter(Number.isFinite)
const nearest=Array.from({length:96},(_,n)=>keys.reduce((m,k)=>Math.abs(n-m)<=Math.abs(n-k)?m:k))
const cents={36:-5,45:2,48:-5,50:-2,52:1,55:-7,64:-2,71:-1,74:3,77:2,82:3,85:-2}
const sine=Float32Array.from({length:1024},(_,i)=>Math.sin(i*2*pi/1024))
function pick(out,at,length,key,gain,detune=0,art=''){
 const bass=art==='bass',chop=art==='mute',lead=art!=='chord'&&!chop&&!bass
 const k=nearest[key+(bass?12:0)],body=sample(k)
 const base=.5*2**((key-k+detune-(cents[k]||0)*.01)/12)
 const start=Math.round(at),len=Math.min(out.length-start,Math.round(length))
 const attack=ms*(lead?1.9:chop?.65:1.15),release=Math.min(len*.27,ms*(lead?29:chop?42:bass?17:19))
 const bend=art==='^'?-.13:lead&&art==='!'?-.041:lead?-.009:.003
 const glide=ms*(art==='^'?93:26),shake=ms*(art==='~'?94:150)
 const intensity=art==='~'?.022:art==='^'?.017:.012
 const speed=(5.44+(key%4)*.13)*1024/hz
 let pos=0
 for(let i=0;i<len&&pos<body.length-1;i++){
  const j=pos|0
  const dry=body[j]+(pos-j)*(body[j+1]-body[j])
  const env=Math.min(1,i/attack,(len-i-1)/release)
  const damping=chop?1/(1+i*i*.00000069):1
  out[start+i]+=dry*gain*env*damping
  const slide=i<glide?bend*(1-i/glide)**2:lead&&art==='~'&&i>len-release*1.85?-.083*(1-(len-i)/(release*1.85))**2:0
  const depth=lead&&i>shake?intensity*sine[(i*speed)&1023]*Math.min(1,(i-shake)/(ms*145)):0
  pos+=base*(1+slide+depth)
 }
}

// Two cascaded soft-clipping stages with the low mids trimmed before the
// distortion. Resonance and steep high roll-off model a closed guitar cab.
function filter(x,kind,h,q,db=0){
 const w=2*pi*h/hz,c=Math.cos(w),a=Math.sin(w)/(2*q),g=10**(db/40)
 let b0,b1,b2,a0=1+a,a1=-2*c,a2=1-a
 if(kind==='peak'){
  b0=1+a*g;b1=-2*c;b2=1-a*g;a0=1+a/g;a2=1-a/g
 }else{
  const high=kind==='high'
  b0=b2=(high?1+c:1-c)/2
  b1=high?-1-c:1-c
 }
 b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0
 let u=0,v=0
 for(let i=0;i<x.length;i++){
  const x0=x[i],y=x0*b0+u
  u=x0*b1-y*a1+v;v=x0*b2-y*a2
  x[i]=y
 }
}
function valve(v){
 if(v>=3)return 1
 if(v<=-3)return -1
 return v*(27+v*v)/(27+9*v*v)
}
function amp(x,side){
 const lead=!side
 filter(x,'high',lead?248:147,.75)
 filter(x,'peak',lead?1160:828,.72,lead?5:4)
 let prev=0
 for(let i=0;i<x.length;i++){
  const v=valve(x[i]*(lead?3.4:3.92))
  const hot=valve((lead?2.05:2.28)*v+(lead?.44:.073)*v*v)
  x[i]=.7*hot+.3*prev
  prev=hot
 }
 filter(x,'high',lead?235:82,.85)
 filter(x,'peak',lead?798:375,1.1,lead?-2.65:-1.8)
 filter(x,'peak',lead?1330:side<0?1730:1525,1.5,lead?1.25:2.6)
 filter(x,'peak',lead?3050:3420,1.4,lead?-1.4:-2)
 filter(x,'low',lead?4570:side<0?4340:3950,.736)
 filter(x,'low',lead?4610:5120,.72)
}
const rhythm={
 start:'X..X..X.P-p-P-p-',verse:'P-p-p-p-X--pP-p-',climb:'X---P-p-X--P-P--',
 open:'X-----x-X--x-X--',wide:'X-----x-X---X-x-',solo:'X-p-p-p-X-x-P-p-',
 half:'X-------P--xX---',lift:'X..X..X.X-------',bow:'X-----x-X--x-X--'
}
const variation={
 start:'X---p-p-X--xP-p-',verse:'P-p-X--pP-p-X-x-',climb:'X---X--pX---P-p-',
 open:'X--xX---X-x-X---',wide:'X---X-x-X---X---',solo:'X--xP-p-X-x-P-p-',
 half:'X-----------X---',lift:rhythm.lift,bow:'X--xX---X-------'
}
const at=(keys,j)=>keys[j>=8&&keys.length===2?1:0]
function rhythmGuitar(out,band,step,side){
 const {kind,i,roots}=band
 const strum=kind==='bow'&&i===2?'X---------------':(i%2?variation:rhythm)[kind]
 for(let j=0;j<strum.length;j++){
  const pickDir=strum[j]
  if(pickDir==='.'||pickDir==='-')continue
  let span=1
  while(strum[j+span]==='-'&&!(roots.length===2&&j+span===8))span++
  const root=at(roots,j)
  const mute=pickDir==='p'||pickDir==='P'
  const amp=pickDir==='x'||pickDir==='p'?.75:1
  const start=j*step+ms*((side<0?.7:8)+(i+j*5+(side<0?0:2))%4)
  const duration=kind==='lift'&&j===8?ms*268:mute?Math.min(span*step*.87,ms*144):span*step*.984
  const pitches=mute?[root,root+7]:[root,root+7,root+12]
  if(pickDir==='x')pitches.reverse()
  for(const [n,key] of pitches.entries()){
   const delay=n*ms*(mute?1.5:side<0?2.3:4.7)
   pick(out,start+delay,duration-delay,key,amp*(n===0?.82:n===1?.63:.48),side*.045+.011*((i+j+n)%5-2),mute?'mute':'chord')
  }
 }
 amp(out,side)
}

function electricBass(out,band,step){
 const {kind,i,low}=band
 const half=kind==='half',lift=kind==='lift'
 for(let j=0;j<16;){
  const length=kind==='bow'&&i===2?16:lift?(j<6?3:j===6?2:8):half&&j%4===0?4:2
  // A picked octave answers the root at the end of each four bars.
  let key=at(low,j)
  key+=key>=40?-12:0
  if(j===14&&(i%2||kind==='solo'))key+=i%4===3?7:12
  if(j===6&&i%4===2)key+=7
  const start=Math.floor(j*step+ms*(2+j%3))
  const duration=Math.min(out.length-start,Math.round(length*step*(half?.945:.917)))
  const volume=j%4===0?1:.82
  pick(out,start,duration,key,volume,.012,'bass')
  const noteHz=440*2**((key-69)/12)
  const inc=1024*noteHz/hz
  for(let k=0;k<duration;k++){
   const env=Math.min(1,k/(ms*5),(duration-k-1)/(ms*26))
   const transient=Math.max(0,1-k/(ms*44))
   const fundamental=sine[(k*inc)&1023]
   out[start+k]=.57*valve(2.7*out[start+k])+.63*volume*env*fundamental*(1+transient*.17)
  }
  j+=length
 }
 filter(out,'low',2670,.74)
 filter(out,'peak',260,.75,-3.5)
}

function solo(out,notes,step,twin,octave=0){
 for(const n of notes){
  const {tick,len,key,art}=n
  const start=tick*step+ms*(twin?8+twin:1+(tick+key)%4)
  const gate=art==='.'?.57:art==='~'?.997:len>3?.978:.926
  pick(out,start,len*step*gate,key+octave,(art==='!'?1.16:.94)*(key===61?1.25:1),twin?.062:0,art)
 }
 amp(out,0)
}
function hit(l,r,id,time,gain,pan,ratio=1){
 const s=sample(id),start=Math.round(time)
 const a=gain*(1-pan),b=gain*(1+pan)
 let m=0
 for(let i=start;i<l.length&&m<s.length-1;i++){
  const j=m|0,v=s[j]+(m-j)*(s[j+1]-s[j])
  l[i]+=v*a;r[i]+=v*b;m+=ratio
 }
}
function drums(l,r,bar,step){
 const {kind,i}=bar.band
 const fill=i%4===3||kind==='lift'
 const loud=['wide','solo','open'].includes(kind)
 const half=kind==='half'
 const ending=kind==='bow'&&i===2
 const crash=ending||kind!=='verse'&&(i===0||i===4||loud&&i%2===0)
 const side=i%4===2?1:-1
 if(crash)hit(l,r,i===2&&loud?'china':'crash',0,.235,side*.31,i===4?1.088:.996)
 for(let j=0;j<16;j++){
  const time=j*step
  const k=bar.drums[j]
  if(k==='K'||k==='k'){
   const power=k==='K'?1:.77
   hit(l,r,'kick',time,.527*power,0,.95+(i+j)%3*.007)
   // Reinforce the close mic with a short downward sweep.
   const start=Math.round(time)
   let phase=0
   for(let s=0;s<ms*145&&start+s<l.length;s++){
    const t=s/hz
    phase+=(49+113*Math.exp(-t*59))*1024/hz
    const v=.17*power*sine[phase&1023]*Math.exp(-t*22)*Math.min(1,s/18)
    l[start+s]+=v;r[start+s]+=v
   }
  }else if(k==='S'||k==='s'){
   const t=time+ms*(3.1+(j*3+i)%5)
   if(fill&&j>=12){
    const down=j>=14
    hit(l,r,down?'floor':'tom',t,(down?.27:.31)*(j%2?.79:1),down?.29:-.25,(j%2?.926:1.075))
   }else if(k==='S'){
    hit(l,r,'snare',t,.453,-.04,1.07+(i+j)%5*.006)
    hit(l,r,'rim',t+ms*2,.375,.08,.97+(i+j)%3*.006)
   }else hit(l,r,'ghost',t,.193,.02,.96+(i+j)%5*.02)
  }
  if(!ending&&j%2===0&&!(crash&&j===0)&&!(fill&&j>10)){
   const ht=time+ms*((i+j*3)%8)
   const hat=half?'ride':loud?j%4?'open':'splash':j===14?'open':'hat'
   const loudness={hat:.196,open:.182,splash:.103,ride:.212}[hat]
   hit(l,r,hat,ht,loudness*(j%4?.76:1),half?.28:-.31,1+((i*3+j)%5-2)*.024)
  }
 }
 // Short stereo room with a reflective back wall on the snare.
 for(let j=0;j<l.length;j++){
  if(j>851)l[j]+=.14*r[j-851]
  if(j>1161)r[j]+=.136*l[j-1161]
  if(j>1973)l[j]+=.113*r[j-1973]
  if(j>2269)r[j]+=.108*l[j-2269]
 }
}

// A short plate for the kit, with longer reflections on the two leads.
// All delay lines here are bounded by one measure.
function plate(l,r,lead,high){
 const room=new Float32Array(l.length)
 for(let i=0;i<l.length;i++)room[i]=.129*(l[i]+r[i])+.067*lead[i]+.044*high[i]
 const feedback=new Float32Array(l.length)
 for(const d of [821,997,1231,1411,1583,1823]){
  const out=d%4===1?l:r
  let v=0
  for(let i=0;i<room.length;i++){
   const past=i<d?0:feedback[i-d]
   v=.32*v+.68*past
   feedback[i]=room[i]+.69*v
   out[i]+=v*.32
  }
 }
}
export function renderBand(bar,step,size,volume,tone){
 const array=()=>new Float32Array(size)
 const left=array(),right=array(),lead=array(),high=array(),bass=array()
 const l=array(),r=array()
 const part=bar.band
 drums(l,r,bar,step)
 rhythmGuitar(left,part,step,-1)
 rhythmGuitar(right,part,step,1)
 electricBass(bass,part,step)
 const low=['start','verse','lift'].includes(part.kind)||part.kind==='climb'&&part.i<4
 solo(lead,bar.lead,step,false,low?-12:0)
 if(part.twin)solo(high,bar.reply,step,true,low?-12:0)
 else if(!low&&part.kind!=='half')solo(high,bar.lead,step,true,-12)
 plate(l,r,lead,high)
 if(part.chip){
  const level=part.returning&&part.i===0?.157:part.returning?.092:part.kind==='half'?.092:.047
  for(const n of bar.reply)tone(l,r,step,n,'brass',level,.145)
 }
 const gain=part.kind==='verse'?.116:part.kind==='half'?.079:.132
 const echo=Math.round(step*3)
 const lift=part.returning?1.08:part.kind==='half'?.91:part.kind==='verse'?.96:1
 const ring=part.kind==='bow'&&part.i===2
 for(let j=0;j<size;j++){
  const main=lead[j]*(low?.133:.122),second=high[j]*(part.twin?.074:.049)
  const center=bass[j]*.196
  const delay=j>=echo?lead[j-echo]*.037:0
  const late=j>=echo*2?lead[j-echo*2]*.018:0
  l[j]+=center+.95*main+1.16*second+gain*(left[j]*.94+right[j]*.10)+delay+late*.6
  r[j]+=center+1.05*main+.79*second+gain*(right[j]*.94+left[j]*.10)+late+.46*delay
  const breakAt=part.kind==='lift'?Math.max(0,Math.min(1,(size-step*.89-j)/(ms*19))):1
  const release=ring?Math.min(1,(size-j)/(size*.78))**1.5:1
  const fade=volume*.878*lift*breakAt*release*Math.min(1,j/29,(size-j-1)/186)
  l[j]=valve(l[j]*fade*1.05)
  r[j]=valve(r[j]*fade*1.05)
 }
 return [l,r]
}

