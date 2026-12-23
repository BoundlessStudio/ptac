import {switchingMove,act,actions,active,wait,undo,rally,switchPokemon,sendReplacement,useReserveMedicine,itemMove,medicines,battle,move,withReplacementChoice} from '../combat.js'
import {board} from '../boards.js'
import {battleRounds} from '../objectives.js'
import {auto} from '../ai.js'
import {baseMedicines,balls} from '../rules.js'
import {species} from '../roster.js'
import {requireWin,fixedParty,prepared,requireRule,int,deployment,loaners} from './design.js'
import {cardId,decodeCard,encodeCard} from './codec.js'

// Published replays encode items by index. Keep the original medicine and ball IDs fixed.
const battleItems=[...baseMedicines,...balls,'Full Heal']
export function buildMatch(card,chosen){
 const allies=fixedParty(card)||chosen
 const map=deployment(card,allies)
 const enemy=prepared(card,card.team),team=prepared(card,allies)
 const {objective,weather,night,active:fieldLimit,strategy,limit}=card
 const bag=card.items.startsWith('Medicine')?{Potion:3,Revive:1,Ether:1}:{}
 if(objective==='capture')bag['Ultra Ball']=8
 const level=Math.max(...enemy.map(m=>m.level))
 const edict=({Ice:'frost',Water:'tide',Fire:'flare',Grass:'seed',Electric:'storm',Rock:'quake',Ground:'quake',Ghost:'echo'})[species[enemy[0].id].types[0]]||'mirror'
 const original=board(map.id)
 const stock=original.feature===map.feature&&original.region===map.region&&original.tiles.every((t,i)=>t.kind===map.tiles[i].kind&&t.h===map.tiles[i].h&&t.prop===map.tiles[i].prop)
 const b=battle({map,team,enemy,objective,weather,night,level,goal:map.goal,fieldLimit,bag,edict,wild:false,difficulty:'Expert',mode:'Community',
  label:card.name,desc:card.opening,community:{strategy,limit,stock},seed:parseInt(cardId(card).slice(0,8),16)})
 for(const [side,list] of [team,enemy].entries()){
  const actual=b.units.filter(u=>u.side===side&&u.index!=null)
  requireRule(actual.length===list.length,'There is not enough space to deploy these teams.')
  requireRule(actual.every((u,i)=>u.id===list[i].id&&(i>=fieldLimit?u.reserve:!u.reserve&&u.i===map.starts[side][i])),'One of the chosen starting tiles is obstructed.')
 }
 return b
}
export const matchTurns=b=>b.units.reduce((n,u)=>n+u.turns,0)
export function summary(b){
 const party=side=>b.units.filter(v=>v.side===side&&!v.npc&&v.index!=null)
 const score=u=>b.community.stats[u.uid]||{damage:0,kos:0,super:0,combos:0}
 const tally=u=>score(u).damage+score(u).kos*45+score(u).combos*15
 const team=party(0),mvp=team.toSorted((a,c)=>tally(c)-tally(a)||c.hp-a.hp)[0]
 const line=v=>({id:v.id,luminous:!!v.luminous,hp:Math.max(0,v.hp),max:v.max})
 const sum=k=>team.reduce((n,u)=>n+score(u)[k],0)
 return {outcome:b.end,turns:matchTurns(b),round:battleRounds(b),team:team.map(line),enemy:party(1).map(line),
  mvp:{...line(mvp),...score(mvp)},effective:sum('super'),combos:sum('combos'),damage:sum('damage'),kos:sum('kos')}
}
// A solution is a stream of legal controller inputs. The high bit requests
// the normal replacement prompt. Neither saved battle objects nor outcomes
// are taken on trust. The recipient's AI computes every opposing turn.
export function command(b,op='auto',v,x,p){
 if(op==='auto')return [0]
 if(op==='move')return [1,v]
 if(op==='undo')return [2]
 if(op==='rally')return [3]
 if(op==='wait')return [4,v?x??4:5]
 if(op==='switch')return [5,v]
 if(op==='replace')return [x===false?7:6,v]
 if(op==='medicine')return [8,v,battleItems.indexOf(x)]
 if(op==='act'){
  const n=v.item?4+battleItems.indexOf(v.name):actions(active(b),b).findIndex(m=>m.name===v.name)
  requireRule(n>=0)
  return [9+n,x,p??0]
 }
 throw Error('Unknown battle action.')
}
export function executeCommand(b,bytes,ask=false){
 requireRule(!b.end&&Array.isArray(bytes)&&bytes.every(x=>int(x,0,255)))
 const [op,v,x]=bytes
 const u=active(b)
 const replacement=op===6||op===7
 requireRule(replacement===!!b.replacement&&(!op||replacement||!u.side&&!u.npc),'This is not a legal action on this turn.')
 const take=()=>{
  if(op===0){auto(b);return true}
  if(op===1)return move(b,v)
  if(op===2)return undo(b)
  if(op===3)return rally(b)
  if(op===4)return v<=5&&wait(b,v!==5,v<4?v:undefined)
  if(op===5)return switchPokemon(b,v)
  if(replacement)return sendReplacement(b,v,op===6)
  if(op===8)return medicines.includes(battleItems[x])&&useReserveMedicine(b,v,battleItems[x])
  if(op>=9&&op<13+battleItems.length){
   const m=op<13?actions(u,b)[op-9]:itemMove(battleItems[op-13])
   return m&&v<88&&(!x||m.effect==='ferry'||switchingMove(m)||m.target==='fallen')&&act(b,m,v,x||null)
  }
  return false
 }
 b.events=[]
 requireRule(ask?withReplacementChoice(b,take):take(),'The solution uses an unavailable action.')
 return [(ask?128:0)|op,...bytes.slice(1)]
}
export function replay(card,chosen,tape){
 requireRule(Array.isArray(tape)&&tape.length<=4800&&tape.every(x=>int(x,0,255)))
 const b=buildMatch(card,chosen)
 for(let pos=0,i=0;pos<tape.length;i++){
  requireRule(i<1200,'The match has too many actions.')
  const head=tape[pos++],op=head&127,count=[0,1,0,0,1,1,1,1,2][op]??2
  requireRule(pos+count<=tape.length)
  executeCommand(b,[op,...tape.slice(pos,pos+count)],!!(head&128))
  pos+=count
 }
 b.events=[]
 return b
}
function checkSolution(card,tape){
 if(!requireWin(card)){
  requireRule(!tape.length)
  deployment(card,loaners([25,6,9,3,94,143]))
  return
 }
 requireRule(tape.length,'Win this exact challenge in Test battle before sharing it.')
 requireRule(replay(card,null,tape).end==='win','This card does not contain a winning solution.')
}
export function publishable(card,tape=[]){
 checkSolution(card,tape)
 return encodeCard(card,tape)
}
export function openCard(url){
 const {card,tape}=decodeCard(url)
 checkSolution(card,tape)
 return {card,tape,id:cardId(card)}
}
