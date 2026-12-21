// The 2.1 rulebook, in test code only. No live move data, combat helpers,
// production RNG, preview or action calls. The fixed geometry is documented
// alongside the independent field builder in exercise.mjs.
import {chart,dex,rules,skies} from './reference.mjs'

const climate={Clear:{},Rain:{Fire:.7,Water:1.25},Sun:{Fire:1.25,Water:.7},
 Snow:{Ice:1.25},Sandstorm:{Ground:1.2,Rock:1.2},Thunder:{Electric:1.3}}
const boosts={attackUp:{attack:1},attackDown:{attack:-1},defenseUp:{defense:1},defenseDown:{defense:-1},
 spAttackUp:{spAttack:1},spAttackDown:{spAttack:-1},spDefenseUp:{spDefense:1},spDefenseDown:{spDefense:-1},
 haste:{speed:1},slow:{speed:-1},bulkUp:{attack:1,defense:1},calmMind:{spAttack:1,spDefense:1},
 growth:{attack:1,spAttack:1},dragonDance:{attack:1,speed:1},allStats:{attack:1,defense:1,spAttack:1,spDefense:1,speed:1}}
const conditions=new Set('burn poison snare sleep paralysis flinch seed bind toxic confusion pursuit grounded'.split(' '))
const physicalReaction={Static:'paralysis','Poison Point':'poison','Flame Body':'burn'}
const passiveType={Blaze:'Fire',Torrent:'Water',Overgrow:'Grass',Swarm:'Bug'}
const reductions={sleep:['Insomnia','Vital Spirit'],paralysis:['Limber'],flinch:['Inner Focus'],confusion:['Own Tempo'],attackDown:['Hyper Cutter']}
const prevents={burn:['Fire'],poison:['Steel','Poison'],toxic:['Steel','Poison'],paralysis:['Electric'],seed:['Grass']}
function resists(v,k){
 return prevents[k]?.some(t=>v.types.includes(t))||reductions[k]?.includes(v.passive)||
  v.passive==='Clear Body'&&(k==='slow'||k.endsWith('Down'))
}
const absorbs={Fire:['Flash Fire'],Water:['Water Absorb','Dry Skin'],Electric:['Lightning Rod','Volt Absorb'],Ground:['Levitate']}
const scaled=(n,s=0)=>s>0?n*(2+s)/2:n*2/(2-s)
const rounded=n=>Math.floor(n+.50000000001)
const stat=(v,k)=>rounded(scaled(v[k],v.stages[k]))
export function clock(v,sky,quick=false){
 let speed=scaled(v.speed,v.stages.speed)
 if((v.passive==='Chlorophyll'&&sky==='Sun')||(v.passive==='Swift Swim'&&sky==='Rain'))speed*=27/20
 if(v.status.paralysis)speed/=2
 return Math.max(37,rounded((quick?6600:9500)/speed))
}
// Bold, zero IVs, no training. These are authored field stats. The ordinary
// Pokédex base stats are separately checked against reference-roster.json.
export function fighter(id,level=55){
 const {hp,atk,def,spa,spdDef,spd,passive,types,mode}=dex[id],max=hp+rounded(16*level/5)
 return {id,level,passive,types,mode,max,hp:max,attack:atk+Math.floor(6*level/5),defense:def+Math.floor(3*level/4)+3,
  spAttack:spa+Math.floor(6*level/5),spDefense:spdDef+Math.floor(3*level/4),speed:spd,stages:{},status:{}}
}
function multiplier(m,v){
 if(m.target==='ally'||!m.p&&m.target==='empty'||m.effect==='haze')return 1
 if(absorbs[m.type]?.includes(v.passive)&&!(v.status.grounded&&m.type==='Ground'))return 0
 if(m.p<=0)return m.type==='Electric'&&v.types.includes('Ground')?0:1
 let factor=1
 for(const type of v.types)if(!(type==='Flying'&&m.type==='Ground'&&v.status.grounded))factor*=chart[m.type][type]
 return m.name==='Seismic Toss'&&factor?1:factor
}
// The modifier list is intentionally explicit. Compute base damage in
// thousandths and round only the final product, including half-HP ties.
export function hit(m,u,v,sky,opt={}){
 const mult=multiplier(m,v)
 if(!mult)return {power:0,mult}
 if(m.effect==='wish')return {power:0,mult}
 if(m.p<0){
  const missing=v.max-v.hp
  const gain=m.effect==='rest'?missing:m.effect==='synthesis'?Math.floor(v.max*(sky==='Clear'?.5:sky==='Sun'?2/3:.25)):u.level-m.p
  return {power:Math.max(-missing,-gain)||0,mult}
 }
 if(!m.p)return {power:0,mult:resists(v,m.effect)?0:1}
 const fixed=m.name==='Seismic Toss',physical=m.category==='Physical'
 const offense=stat(u,physical?'attack':'spAttack'),defense=stat(v,physical?'defense':'spDefense')
 const same=u.types.includes(m.type),angle=v.passive==='Shell Armor'?'Front':opt.angle||'Front'
 const weather=opt.umbrella&&['Rain','Sun'].includes(sky)?1:climate[sky][m.type]??1
 const rates=[mult,weather,1+Math.min(3,Math.max(-2,opt.high||0))*.07,({Front:1,Flank:1.15,Rear:1.35})[angle]]
 if(same)rates.push(1.18)
 if(u.hp*2<=u.max&&passiveType[u.passive]===m.type)rates.push(1.4)
 if(u.passive==='Technician'&&m.p<=15)rates.push(1.3)
 if(u.passive==='Iron Fist'&&m.name.endsWith(' Punch'))rates.push(1.2)
 if(u.passive==='Tinted Lens'&&mult<1)rates.push(1.5)
 if(u.passive==='Guts'&&physical&&Object.keys(u.status).some(k=>conditions.has(k)))rates.push(1.25)
 if(u.passive==='Flash Fire'&&u.flash&&m.type==='Fire')rates.push(1.5)
 if(u.passive==='Analytic'&&opt.acted)rates.push(1.2)
 if(m.name==='Flail')rates.push((5*u.max-3*u.hp)/(2*u.max))
 if(u.status.help)rates.push(1.5)
 if(opt.repeat)rates.push(1+.2*Math.min(2,opt.repeat))
 if(opt.gear)rates.push(1.15)
 if(opt.bond)rates.push(1.1)
 if(opt.wet&&m.type==='Electric')rates.push(1.15)
 if(opt.cover)rates.push(.8)
 if(v.status.guard)rates.push(.5)
 if((physical?v.status.reflect:v.status.screen)&&!['Brick Break','Psychic Fangs'].includes(m.name))rates.push(.5)
 if(v.passive==='Thick Fat'&&['Fire','Ice'].includes(m.type))rates.push(.5)
 if(v.passive==='Multiscale'&&v.hp===v.max)rates.push(.5)
 if(v.passive==='Dry Skin'&&m.type==='Fire')rates.push(1.25)
 if(v.passive==='Filter'&&mult>1)rates.push(.75)
 if(v.passive==='Sand Veil'&&sky==='Sandstorm')rates.push(.8)
 if(physical&&opt.intimidate&&!['Inner Focus','Own Tempo'].includes(u.passive))rates.push(.87)
 const base=(m.p*(1000+21*u.level)+460*offense-500*defense)/1000
 let power=fixed?u.level:Math.max(1,rounded(rates.reduce((n,r)=>n*r,base)))
 if(m.name==='False Swipe'||v.hp===v.max&&(v.passive==='Sturdy'||opt.sash))power=Math.min(power,v.hp-1)
 return fixed?{power,mult}:{power,mult,offense,defense,same,angle,weather}
}

// An action's random secondary is keyed by participant IDs and activation,
// so movement probes do not advance a shared RNG stream.
function proc(seed,uid,m){
 if(!m.stageChance)return true
 let roll=seed^73856093^Math.imul(uid,19349663)^83492791
 for(const ch of m.name)roll=Math.imul(16777619,roll^ch.codePointAt(0))
 roll=Math.imul(73244475,roll^(roll>>>16))
 return ((roll^(roll>>>16))>>>0)%100<m.stageChance
}
export function stages(v,k,n){
 for(const [stat,sign] of Object.entries(boosts[k])){
  if(sign<0&&resists(v,k))continue
  const was=v.stages[stat]||0
  const next=Math.max(-6,Math.min(6,was+n*sign))
  if(next)v.stages[stat]=next
  else delete v.stages[stat]
  if(next<was&&v.passive==='Competitive')stages(v,'spAttackUp',2)
 }
}
function apply(v,k,duration,mirror){
 if(!v.hp||resists(v,k))return
 v.status[k]=duration
 if(mirror&&v.passive==='Synchronize'&&['paralysis','poison','toxic','burn'].includes(k))apply(mirror,k,duration)
}
function heal(v,n){v.hp=Math.min(v.max,v.hp+n)}

// Choose the varying species as a legal recipient wherever possible.
// For self/field actions the opponent stays on the board. It is never
// passed off as the recipient of a heal, self buff or terrain placement.
export function scenario(row,id,sky,seed,copyAlly=false){
 const m=rules[row.move],e=m.effect
 const ally=m.target==='ally'&&(m.r||m.shape==='cross')||e==='wish'||e==='ferry'||copyAlly
 const role=e==='baton'?'reserve':ally?'ally':e==='haze'?'field':
  e==='weather'?'weather':m.target==='empty'&&!m.p?'tile':m.target==='ally'?'self':'foe'
 const u=fighter(row.id),v=fighter(ally||role==='reserve'?133:id),g=fighter(ally?id:7)
 const sub=fighter(e==='baton'?id:133)
 const distance=m.shape==='burst'?Math.min(3,m.r):
  m.shape==='cross'||e==='pull'||e==='dash'&&m.r>1?2:1
 u.i=48;v.i=role==='foe'?48+distance:49;g.i=ally?47:77
 const allyTarget=role==='ally'&&e!=='ferry'&&m.r
 const i=m.target==='empty'?m.p?49:37:!m.r?48:allyTarget?47:v.i
 if(e==='haze'||e==='smog')v.stages={speed:2}
 if(e==='haze'||e==='baton')u.stages={defense:1}
 if(e==='berry')v.held='Sitrus Berry'
 if(e==='cleanse')g.status.snare=2
 if(e==='rest')u.status.snare=2
 if(e==='interrupt')v.casting=true
 if(m.name==='Feint')v.status.protect=2
 if(m.name==='Brick Break'||m.name==='Psychic Fangs')v.status.screen=2
 if(m.name==='Flail')u.hp=1+Math.floor((u.max-2)*skies.indexOf(sky)/5)
 else if(m.p<0||e==='drain'||e==='berry')u.hp=sky==='Clear'?u.max-1:Math.ceil(u.max/2)
 if(ally&&m.p<0)g.hp=sky==='Clear'?g.max-1:Math.ceil(g.max/3)
 if(sky==='Rain'&&m.p>0&&e!=='berry')v.hp=19
 if(sky==='Thunder'&&m.p>0&&e!=='berry')v.hp=Math.ceil(v.max/2)
 const delay=m.name==='Solar Beam'&&sky==='Sun'?0:m.delay
 const block=e==='copy'&&id===132?'Ditto has no copyable form':e==='rest'&&resists(u,'sleep')?'Sleep immunity':''
 return {row,id,m,role,seed,sky,u,g,v,sub,i,delay,block,allyTarget:!!allyTarget}
}
function applySide(m,u,v,uid,seed,sky){
 const e=m.effect
 if(boosts[e]){
  if(proc(seed,uid,m))stages(v,e,e==='growth'&&sky==='Sun'?2:m.stages)
 }else if(e==='help')v.status.help=1
 else if(conditions.has(e)||['reflect','screen','protect','ingrain','aquaRing'].includes(e))apply(v,e,m.arg,u!==v?u:null)
 if(m.name==='Whirlpool'||m.name==='Fire Spin')apply(v,'bind',2)
}
const copy=v=>({...v,status:{...v.status},stages:{...v.stages}})
export function outcome(s){
 const {m,role,i,delay,sky,seed}=s,e=m.effect
 const u=copy(s.u),v=copy(s.v),g=copy(s.g),sub=copy(s.sub)
 const foe=role==='foe',target=foe?v:s.allyTarget?g:u
 const close=v.i===49
 const contact=m.category==='Physical'&&(close||e==='dash'||m.name==='Dig')
 const raw=hit(m,u,target,sky,{intimidate:close&&v.passive==='Intimidate'})
 const ok=raw.mult!==0
 const loss=foe?Math.min(v.hp,raw.power):0
 const result={u,g,v,sub,raw,loss,ep:6-m.c,sky:e==='weather'?m.arg:sky,changes:{}}
 if(role==='weather'||role==='tile'||e==='ferry')delete result.raw
 if(e==='haze'){v.stages={};u.stages={}}
 if(e==='wish'){
  result.wish=Math.ceil(u.max/2);heal(g,result.wish)
 }else if(m.target==='ally'){
  const targets=m.shape==='cross'?[u,g]:[target]
  for(const recipient of targets){
   if(m.p<0)heal(recipient,-hit(m,u,recipient,sky).power)
   if(e==='rest'){recipient.status={sleep:2}}
   else if(e==='cleanse')recipient.status={}
   else if(e==='substitute'){u.decoy=Math.floor(u.max/4);u.hp-=u.decoy}
   else if(e==='protect'){u.status.protect=m.arg;u.protectWait=1}
   else if(e==='shift')g.i=59
   else applySide(m,u,recipient,recipient===u?1:2,seed,sky)
  }
 }
 if(e==='ferry'){u.i=i;g.i=38}
 if(e==='warp')u.i=i
 if(e==='dash')u.i=close?50:49
 if(e==='copy'){
  u.transformed=target.id
  for(const k of ['passive','mode','types','attack','defense','spAttack','spDefense','speed'])u[k]=target[k]
 }
 if(foe&&!ok){
  const absorb=absorbs[m.type]?.includes(v.passive)
  if(absorb){
   if(v.passive==='Flash Fire')v.flash=true
   if(v.passive==='Lightning Rod')stages(v,'spAttackUp',1)
   if(['Dry Skin','Water Absorb','Volt Absorb'].includes(v.passive))heal(v,Math.floor(v.max/4))
  }
 }
 if(foe&&ok&&(!m.p||raw.power)){
  if(e==='berry'){
   v.held='';v.berryUsed='Sitrus Berry'
   heal(u,Math.floor(u.max/4))
  }
  if(m.name==='Feint')delete v.status.protect
  if(m.name==='Brick Break'||m.name==='Psychic Fangs')delete v.status.screen
  v.hp-=loss
  if(!v.hp){v.stages={};delete v.casting}
  if(loss&&contact){
   const status=physicalReaction[v.passive]
   if(status&&u.passive!=='Shield Dust')apply(u,status,2)
   if(v.passive==='Cursed Body')u.disabled=m.name
   if(u.passive==='Poison Touch'&&v.passive!=='Shield Dust')apply(v,'poison',2)
  }
  if(v.hp){
   if(e==='push')v.i+=m.arg
   if(e==='pull')v.i=Math.max(u.i+1,v.i-m.arg)
   if(e==='throw')v.i=47
   if(e==='swap')[u.i,v.i]=[v.i,u.i]
   if(e==='interrupt')delete v.casting
   if(e==='smog'&&loss)v.stages={}
   if(!(m.p>0&&v.passive==='Shield Dust'))applySide(m,u,v,5,seed,sky)
  }
  if(e==='drain')heal(u,Math.ceil(loss/2))
  if(e==='recoil'&&u.passive!=='Magic Guard')u.hp-=Math.ceil(loss/4)
  if(loss&&m.afterHit&&proc(seed,1,m))stages(u,m.afterHit,m.stages)
 }
 if(e==='baton'||e==='pivot'&&loss){
  result.pivot=true
  u.reserve=true;sub.i=u.i
  if(e==='baton')sub.stages={...u.stages}
  u.stages={}
  if(u.passive==='Natural Cure')u.status={}
  if(u.passive==='Regenerator')heal(u,Math.floor(u.max/3))
  delete u.disabled
 }
 if(m.recharge)u.status.recharge=1
 const activation=clock(delay?s.u:u,result.sky,m.name==='Quick Attack')
 result.first=activation
 result.ticks=result.pivot?18+Math.ceil(clock(sub,sky)/2):m.recharge?activation+clock(u,sky):activation
 if(e==='wall'||e==='vines')Object.assign(result.changes,{prop:e,duration:4})
 if(e==='pit')result.changes.h=0
 if(e==='splash')Object.assign(result.changes,{kind:'water',flood:4})
 if(m.type==='Fire'&&m.p>0&&sky!=='Rain')result.changes.burn=sky==='Sun'?4:3
 if(m.type==='Poison'&&m.p>0&&e!=='smog'||e==='cloud')result.changes.cloud=3
 return result
}
