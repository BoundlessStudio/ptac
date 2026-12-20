import {deflateSync,inflateSync} from 'fflate'
import {validate,requireRule,int,formats,strategies,supplies,props,badgeOptions} from './design.js'
import {terrain,architecture,goals,moveNames,specialties,natures,itemNames,weather} from './tables.js'

export const prefix='https://ptac.rgbknights.com/#c='
const utf=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
export const maxUrl=2180
const tables=Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=v&1?0xedb88320^(v>>>1):v>>>1
 return v>>>0
})
// Detect transport damage. A local replay, not this checksum, checks wins.
export function crc32(bytes){
 let n=-1
 for(const b of bytes)n=(n>>>8)^tables[(n^b)&255]
 return (n^-1)>>>0
}
const levels=['Level 50','Original']
export function rawCard(c,tape=[]){
 validate(c)
 requireRule(tape.length<=3200&&Array.from(tape).every(x=>int(x,0,255)),'The solution is too long. Try a shorter win to fit a QR code.')
 const bytes=[]
 const push=(...a)=>bytes.push(...a)
 const u16=n=>push(n>>>8,n&255)
 const text=s=>{const a=utf.encode(s);u16(a.length);push(...a)}
 const pick=(a,k)=>{const n=a.indexOf(k);requireRule(int(n,0,255));push(n)}
 const team=row=>{
  push(row?.length||0)
  for(const m of row||[]){
   push(m.id,m.level,m.luminous?1:0,m.bond)
   pick(natures,m.nature);pick(itemNames,m.held)
   u16(m.iv.reduce((n,k)=>(n<<2)|k,0))
   push(m.skills.length,...m.skills,m.moves.length)
   for(const k of m.moves)u16(moveNames.indexOf(k))
  }
 }
 push(c.version,c.revision,c.portrait,c.active,c.limit,(c.night?1:0)|(c.blind?2:0))
 for(const key of ['name','author','opening','victory','loss'])text(c[key])
 text(c.badge.name)
 for(const [key,values] of Object.entries(badgeOptions))pick(values,c.badge[key])
 pick(formats,c.format);pick(specialties,c.specialty);pick(weather,c.weather)
 pick(goals,c.objective);pick(strategies,c.strategy);pick(levels,c.levels);pick(supplies,c.items)
 team(c.team);team(c.allies)
 const b=c.map
 text(b.name);push(b.id,b.region);pick(architecture,b.feature)
 push(b.goal??255)
 for(const r of b.starts)push(r.length,...r)
 for(const t of b.tiles)u16(((terrain.indexOf(t.kind)*5+props.indexOf(t.prop))*7)+t.h)
 u16(tape.length);push(...tape)
 requireRule(bytes.length<=6144)
 return Uint8Array.from(bytes)
}
export function readRaw(raw){
 let at=0
 const get=()=>{requireRule(at<raw.length);return raw[at++]}
 const u16=()=>get()*256+get()
 const take=n=>{requireRule(n>=0&&at+n<=raw.length);at+=n;return raw.slice(at-n,at)}
 const text=()=>decoder.decode(take(u16()))
 const pick=(items,i=get())=>{requireRule(i<items.length);return items[i]}
 const list=(max,fn)=>{const n=get();requireRule(n<=max);return Array.from({length:n},()=>fn())}
 function team(){
  return list(6,()=>{
   const id=get(),level=get(),glow=get(),bond=get(),nature=pick(natures),held=pick(itemNames)
   const bits=u16()
   requireRule(bits<4096&&glow<=1)
   const skills=list(4,get),moves=list(4,()=>pick(moveNames,u16()))
   return {id,level,nature,iv:Array.from({length:6},(_,i)=>(bits>>(10-i*2))&3),moves,skills,bond,held,luminous:!!glow}
  })
 }
 const version=get()
 requireRule(version===2,'Unsupported Challenge Card version. Create a new card with the current combat rules.')
 const revision=get(),portrait=get(),active=get(),limit=get(),flags=get()
 requireRule(flags<4)
 const name=text(),author=text(),opening=text(),victory=text(),loss=text()
 const badge={name:text()}
 for(const [key,values] of Object.entries(badgeOptions))badge[key]=pick(values)
 const format=pick(formats),specialty=pick(specialties),sky=pick(weather),objective=pick(goals),strategy=pick(strategies),levelRule=pick(levels),items=pick(supplies)
 const defenders=team(),allies=team()
 const mapName=text(),id=get(),region=get(),feature=pick(architecture),goal=get()
 const starts=[list(6,get),list(6,get)]
 const tiles=Array.from({length:88},(_,i)=>{
  const n=u16()
  return {i,x:i%11,z:Math.floor(i/11),kind:pick(terrain,Math.floor(n/35)),h:n%7,prop:pick(props,Math.floor(n/7)%5)}
 })
 const map={id,name:mapName,w:11,h:8,region,feature,tiles,starts}
 if(goal!==255)map.goal=goal
 const tape=Array.from(take(u16()))
 requireRule(at===raw.length&&tape.length<=3200)
 const card=validate({version,revision,name,author,portrait,format,specialty,badge,opening,victory,loss,
  weather:sky,night:!!(flags&1),map,objective,active,levels:levelRule,items,blind:!!(flags&2),limit,strategy,team:defenders,allies:allies.length?allies:null})
 return {card,tape}
}
const hex=v=>v.toString(16).padStart(8,'0')
// Identity is independent of image size and which win demonstrates a puzzle.
export function cardId(c){
 const b=rawCard(c)
 return hex(crc32(b))+hex(crc32(b.reverse()))
}
const byteText=b=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
function fromText(s){
 const b=Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),v=>v.charCodeAt(0))
 requireRule(byteText(b)===s)
 return b
}
export function encodeCard(c,tape=[]){
 const raw=rawCard(c,tape),body=deflateSync(raw,{level:7})
 const bytes=new Uint8Array(body.length+11)
 const dv=new DataView(bytes.buffer)
 bytes[0]=2
 dv.setUint16(1,raw.length)
 dv.setUint32(3,crc32(raw))
 bytes.set(body,7);dv.setUint32(body.length+7,crc32(bytes.subarray(0,-4)))
 const link=prefix+byteText(bytes)
 requireRule(link.length<=maxUrl,'This challenge exceeds the QR limit. Shorten the dialogue or solution. No data was removed.')
 return link
}
export function decodeCard(input){
 requireRule(typeof input==='string'&&input.length<=maxUrl+12,'Choose a Challenge Card or its complete link.')
 const url=input.trim()
 requireRule(url.startsWith(prefix)&&url.length<=maxUrl&&/^[\w-]+$/.test(url.slice(prefix.length)),'Use a complete Pokémon Tactics Challenge link.')
 let raw
 try{
  const bytes=fromText(url.slice(prefix.length)),view=new DataView(bytes.buffer)
  requireRule(bytes.length>=12&&crc32(bytes.subarray(0,-4))===view.getUint32(bytes.length-4))
  requireRule(bytes[0]===2,'Unsupported Challenge Card version. Create a new card with the current combat rules.')
  const size=view.getUint16(1)
  requireRule(size>=16&&size<=6144)
  raw=inflateSync(bytes.subarray(7,-4),{out:new Uint8Array(size+1)})
  requireRule(raw.length===size&&crc32(raw)===view.getUint32(3))
 }catch(e){throw Error(e.message?.startsWith('Unsupported')?e.message:'Damaged or incomplete Challenge Card. Ask for a fresh export.')}
 return readRaw(raw)
}
