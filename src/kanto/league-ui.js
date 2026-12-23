import {fieldSize} from '../combat.js'
import {ico,btn,artFace,esc,label} from '../icons.js'
import {person} from '../portraits.js'
import {meter} from '../ui.js'
import {derive,health,species} from '../roster.js'
import {battleSupplies,baseMedicines} from '../rules.js'
import {party,fit} from './care.js'
import {elite,leagueAdvice} from './leaders.js'
import {canEnterLeague,leagueEncounter} from './progress.js'
import {enterLeague,leaveLeague,leagueContext,leagueStock,leagueHeal,leagueLead} from './league.js'

const partner=m=>m.nickname||species[m.id].name
const starters=run=>run.squad.filter(fit).slice(0,fieldSize(elite[run.n].level))
function teamList(squad,pack,limit){
 let position=0
 return squad.map((m,i)=>{
  const max=derive(m).max,hp=health(m,max)
  const role=!hp?'Fainted':position++<limit?'Starter '+position:'Reserve'
  const options=hp?['Potion','Full Restore']:['Revive']
  if(hp&&m.fieldAilments&&pack?.['Full Heal'])options.push('Full Heal')
  const name=partner(m)
  const choices=pack?options.map(k=>btn('leagueHeal:'+i+':'+k,k+' ×'+(pack[k]||0),'mini','Use '+k+' on '+name,pack[k]&&(hp<max||k!=='Potion'&&m.fieldAilments)?'':'disabled')).join(''):''
  return `<div class="k-contender">${artFace(m,42)}
    <span><b>${esc(name)} · Lv. ${m.level}</b>${meter('HP',hp,max)}<small>${[role,...Object.keys(m.fieldAilments||{})].join(' · ')}</small></span>
    <div>${choices}${pack&&i>0&&hp?btn('leagueLead:'+i,'Lead','mini','Put '+name+' first'):''}</div>
   </div>`
 }).join('')
}
export const leagueScreens={
 leagueDesk(keepPlace=false){
  const top=keepPlace?this.modal.querySelector('.dialog-body')?.scrollTop:0
  const c=this.c,r=c.league
  if(!r&&!canEnterLeague(c))return
  this.lineupPreview=null
  const n=r?.n||0,squad=r?.squad||party(c),current=elite[n]
  const people=elite.map((e,i)=>{
   const face=person(e.npc,58)
   if(!r)return btn('studyLeague:'+i,face+'<span>'+e.name+'</span>','','Plan for '+e.name+' · '+e.type)
   return `<div class="${n===i?'active':''}">${face}<span>${n>i?'✓ ':''}${e.name}</span></div>`
  }).join('')
  const line=r?leagueAdvice[n]:(c.ending?'Defend your title with one League kit for all five rematches. Your Bag stays untouched.':
   'Bring your own Bag for all five battles. Stock up before entering. Items you use are spent when you become Champion.')+
   ' Your party, moves and gear are locked. HP and status carry over. Heal and swap starters between matches. Losing or leaving restores your entry team and supplies. Restart with Lorelei.'
  const stock=r?.pack||leagueStock(c)
  const names=c.ending?Object.keys(stock):battleSupplies.filter(k=>k!=='Fluffy Tail'&&(stock[k]||baseMedicines.includes(k)))
  const kit=names.map(k=>k+' ×'+(stock[k]||0)).join(' · ')
  const shop=!r&&!c.ending?btn('shop',ico('ShoppingBag',16)+'Poké Mart','mini'):''
  const controls=r?btn('leagueLeave','Withdraw','secondary')+btn('saveMenu','Save files','secondary')+btn('leagueNext','Face '+current.name+ico('ArrowRight',17),'gold'):
   btn('centre','Pokémon Center','secondary')+btn('team','Party','secondary')+btn('leagueEnter','Enter challenge','gold')
  this.dialog('leagueDesk',r?leagueEncounter(c).title:c.ending?'Defend your title':'The Pokémon League',
   `<div class="k-run-info">${r?'':'<p class="k-study-hint">Choose an opponent to compare moves and prepare your team.</p>'}<div class="k-elite">${people}</div><p>${esc(line)}</p>
    <div class="k-kit">${label(c.ending?'League kit':'Your Bag')}<b>${esc(kit)}</b>${shop}</div>
    ${r?btn('matchups',ico('ArrowLeftRight',16)+'Compare types & swap starters','secondary k-league-plan')+btn('club:enter:gear:people',ico('BookMarked',16)+'Pokégear','secondary k-league-phone'):''}
    </div><div class="k-contenders">${teamList(squad,r?.pack,fieldSize(current.level))}</div>`,
   {cls:r?'k-league-desk':'',width:705,lock:!!r,back:'world',label:'Indigo Plateau · '+(r?'Match '+(n+1)+' / 5 · Saved':'Entry desk'),foot:controls})
  if(top)this.modal.querySelector('.dialog-body').scrollTop=top
 },
 leagueAction(cmd,args){
  const c=this.c,[i,k]=args
  if(!this.home)return false
  switch(cmd){
   case 'leagueDesk':this.leagueDesk();break
   case 'leagueEnter':if(this.page==='leagueDesk'&&enterLeague(c)){this.save();this.leagueDesk()}break
   case 'leagueLead':if(this.page==='leagueDesk'&&leagueLead(c,+i)){this.save();this.leagueDesk()}break
   case 'leagueHeal':{
    if(this.page!=='leagueDesk'||!c.league)break
    const before=starters(c.league)
    if(!leagueHeal(c,+i,k))break
    const m=c.league.squad[+i],max=derive(m).max,after=starters(c.league)
    const promoted=after.includes(m)&&!before.includes(m),reserve=before.find(v=>!after.includes(v))
    const change=reserve?' '+partner(reserve)+' moves to reserve.':''
    this.audio.fx('heal');this.save();this.leagueDesk(true)
    this.toast(k+' · '+partner(m)+(promoted?' starts at ':' now has ')+health(m,max)+'/'+max+' HP.'+change,promoted?5000:3200)
    break
   }
   case 'leagueNext':if(c.league&&this.page==='leagueDesk')this.brief(leagueContext(c),'leagueDesk');break
   case 'leagueLeave':if(c.league)this.confirm('Withdraw from the League?','Your entry party and Bag will be restored. The next challenge starts with Lorelei.','leagueExit','leagueDesk');break
   case 'leagueExit':if(leaveLeague(c)){this.save();this.world()}break
   default:return false
  }
  return true
 }
}
