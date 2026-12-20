import {fieldSize} from '../combat.js'
import {ico,btn,artFace,esc,label} from '../icons.js'
import {person} from '../portraits.js'
import {meter} from '../ui.js'
import {derive,health,species} from '../roster.js'
import {party} from '../campaign.js'
import {elite,leagueAdvice} from './leaders.js'
import {canEnterLeague,leagueEncounter} from './progress.js'
import {enterLeague,leaveLeague,leagueContext,leagueKit,leagueHeal,leagueLead} from './league.js'

function teamList(squad,pack,limit){
 let position=0
 return squad.map((m,i)=>{
  const max=derive(m).max,hp=health(m,max)
  const role=!hp?'Fainted':position++<limit?'Starter '+position:'Reserve'
  const options=hp?['Potion','Full Restore']:['Revive']
  const name=m.nickname||species[m.id].name
  const choices=pack?options.map(k=>btn('leagueHeal:'+i+':'+k,k+' ×'+pack[k],'mini','Use '+k+' on '+name,pack[k]&&(hp<max||k==='Full Restore'&&m.fieldAilments)?'':'disabled')).join(''):''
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
  const line=r?leagueAdvice[n]:(c.ending?'Win five rematches to defend your title.':'Win five battles in a row to become Champion.')+' Entry locks your party, moves and current health. You can swap starters between matches. Damage and status carry over, and the League provides one recovery kit for the run. Losing or leaving restores your entry team and Bag. You start again with Lorelei.'
  const kit=Object.entries(r?.pack||leagueKit).map(([k,v])=>k+' ×'+v).join(' · ')
  const controls=r?btn('leagueLeave','Withdraw','secondary')+btn('saveMenu','Save files','secondary')+btn('leagueNext','Face '+current.name+ico('ArrowRight',17),'gold'):
   btn('centre','Pokémon Center','secondary')+btn('team','Party','secondary')+btn('leagueEnter','Enter challenge','gold')
  this.dialog('leagueDesk',r?leagueEncounter(c).title:c.ending?'Defend your title':'The Pokémon League',
   `<div class="k-run-info">${r?'':'<p class="k-study-hint">Choose an opponent to compare moves and prepare your team.</p>'}<div class="k-elite">${people}</div><p>${esc(line)}</p>
    <div class="k-kit">${label('League kit')}<b>${esc(kit)}</b></div>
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
   case 'leagueHeal':if(this.page==='leagueDesk'&&leagueHeal(c,+i,k)){this.audio.fx('heal');this.save();this.leagueDesk(true)}break
   case 'leagueNext':if(c.league&&this.page==='leagueDesk')this.brief(leagueContext(c),'leagueDesk');break
   case 'leagueLeave':if(c.league)this.confirm('Withdraw from the League?','Your entry party and Bag will be restored. The next challenge starts with Lorelei.','leagueExit','leagueDesk');break
   case 'leagueExit':if(leaveLeague(c)){this.save();this.world()}break
   default:return false
  }
  return true
 }
}
