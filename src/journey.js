import {btn,ib,ico,label,esc,artFace,weatherIcon,pad} from './icons.js'
import {companionInfo} from './field-cues.js'
import {guestFor,returnPlan,leaveWild,party,need,contract,chapterFor,encounter,climate,lastRegion,night,travel,advance,expedition,settle,decide,heal,healAtCentre,restPlan,record,prepareExpedition,revealExpedition,opponentsFor} from './campaign.js'
import {activeHunt,huntExit,canDiscard,huntAdvice,emptyBag,catchLoss} from './hunt-ui.js'
import {color,clamp} from './rules.js'
import {species} from './roster.js'
import {inHabitat,expeditionHints} from './trails.js'
import {victoryDetail} from './objectives.js'
import {fieldSize,unit,goalTitle,goalHelp} from './combat.js'
import {regions,battlefields} from './boards.js'
import {cast,storyline,requests,choices,crests,guilds,prologue,endings,guardianPhases,routes,atlasPoints,atlasFocus} from './story.js'
import {guideFor,travelNote} from './traversal.js'
import {badge,typeIcon} from './ui.js'
import {firstId,firstPartner} from './trainer.js'
import {trainerScreens,badgeReward} from './trainer-ui.js'
import {medal} from './badges.js'
import {centrePanel} from './centre.js'
import {berryIcon} from './berry-icons.js'
import {joined,growth} from './rewards.js'
import {wildStars,completeDex} from './collection.js'
import {weakLead,leadWarning,matchupAction,rematchTip} from './matchup-ui.js'
import {teamScreens} from './team.js'
import {modeScreens} from './modes.js'
import {editorScreens} from './editor.js'
import {person} from './portraits.js'
export {person}
const money=c=>`<span class="money">${ico('Coins',17)} ${c.coins} ₽</span>`
const clock=(d,h)=>'Day '+d+' · '+pad(h)+':00'
function restButton(c){
 const {wakeDay}=restPlan(c),label=wakeDay>c.day?'End day':'Rest to 07:00'
 return btn('rest',ico('Bed',17)+label,'mini rest-map',label+' · Review rest until '+clock(wakeDay,7),'aria-haspopup="dialog"')
}
const time=c=>`<span class="time">${ico(night(c)?'Moon':'Sun',16)} Day ${c.day} · ${pad(c.hour)}:00</span>`
function guardianBrief(q){
 const {previous,joined,gift,done,wins}=q.trial
 const name=species[q.enemy[0]].name
 const stage=done?'Challenge complete':previous?'Trial of trust':'Trial of respect'
 const goal=done?'':joined?name+' has already joined you.':previous?'Win here to earn '+name+'’s trust and recruit it.':
  'Win to earn '+name+'’s respect and receive '+gift+'. Win both challenges to recruit it.'
 const lines=[goal,...guardianPhases(q)].filter(Boolean)
 return `<div class="guardian-progress"><b>${stage} · ${wins}/2 victories</b>${lines.map(s=>'<small>'+esc(s)+'</small>').join('')}</div>`
}
function wildLineup(c,foes){
 const intro=foes.map(({id,level})=>{
  const caught=c.caught.includes(id),name=species[id].name
  const status=caught?'Caught':'New'
  const sub='Lv. '+level+' · '+status
  return btn('entry:'+id,artFace(id,41)+'<span><b>'+name+'</b><small>'+ico(caught?'Ball':'Sparkles',13)+sub+'</small></span>','wild-intro'+(caught?'':' new-species'),name+' · '+sub)
 }).join('')
 return '<div class="wild-lineup">'+intro+'</div>'
}
export const faces=(list,size=47,acts=true)=>`<div class="faces">${list.map(id=>acts?btn('entry:'+id,artFace(id,size),'small-face',species[id].name):artFace(id,size)).join('')}</div>`
const iconFor={defeat:'Ball',duel:'Swords',escort:'Footprints',capture:'Ball',rescue:'HandHeart',control:'Flag',sneak:'EyeOff',block:'Shield',siege:'Castle',boss:'Crown',escape:'Rabbit',guard:'ShieldHalf',survive:'Hourglass'}
const arrow=ico('ChevronRight',16)
const regionIcon=(r)=>typeIcon(r.type,21)
function graph(c){
 const n=lastRegion(c)
 const paths=routes.map(([a,b])=>{
  const [x,y]=atlasPoints[a],[u,v]=atlasPoints[b]
  return `<path d="M${x} ${y} Q${a===4&&b===5?68:((x+u)/2+2)} ${a===4&&b===5?6:((y+v)/2+5)} ${u} ${v}" class="${b<=n?'open':''}"/>`
 }).join('')
 const nodes=regions.map((r,i)=>{
  const [x,y]=atlasPoints[i],here=c.region===i,locked=i>n
  const trail=inHabitat(c.trail,i)
  const done=c.badges.includes(i),next=chapterFor(c)?.region===i
  const seal=locked?'<i class="locked-seal">'+ico('Lock',12)+'</i>':''
  return btn('region:'+i,`<span>${regionIcon(r)}</span>${seal}${trail?'<em>'+ico('Footprints',15)+'</em>':''}<b>${r.name.replace(/^The /,'')}</b>${next?'<i>'+ico('Flag',14)+'</i>':done?'<i>'+ico('Check',14)+'</i>':''}`,'node '+(here?'here ':'')+(locked?'locked ':'')+(next?'next':''),r.name+(locked?' · Locked':here?' · Current region':'')+(trail?' · '+species[c.trail].name+' habitat':''),`style="--x:${x}%;--y:${y}%;--type:${color(r.type)}"`)
 }).join('')
 return `<div class="map-art ${night(c)?'after-dark':''}"><div class="atlas"><svg aria-hidden="true" class="routes" viewBox="0 0 100 100" preserveAspectRatio="none"><g class="road-edges">${paths}</g><g>${paths}</g></svg>${nodes}</div></div>`
}
const menuLink=(cmd,i,t,sub='')=>btn(cmd,ico(i,20)+'<span>'+t+(sub?'<small>'+sub+'</small>':'')+'</span>'+arrow,'location')
const row=(cmd,t,complete,locked,hint='',i='')=>btn(cmd,`<span class="stamp">${ico(complete?'CircleCheck':locked?'Lock':i||'Flag',19)}</span><span><b>${esc(t)}</b>${hint?'<small>'+esc(hint)+'</small>':''}</span>${arrow}`,'contract-row '+(complete?'cleared':locked?'muted':''))

export const screensExtra={
 ...teamScreens,...modeScreens,...editorScreens,...trainerScreens,
 world(){
  if(!this.home){this.seq++;this.stage.fxToken++;this.stage.playing=false;this.acting=false}
  this.home=true;this.auto=false;clearTimeout(this.autoTimer);this.editor=null
  this.audio.setScene('world',this.c.region,night(this.c))
  this.float.innerHTML='';this.hud.innerHTML=''
  const c=this.c,r=regions[c.region],chapter=chapterFor(c)
  const {tracks,pin}=expeditionHints(c,prepareExpedition(c))
  const left=requests.filter(q=>q.region===r.id&&!c.side.includes(q.n)).length
  const weather=climate(c),here=chapter?.region===r.id
  const focus=chapter?(here?
    btn('brief:main:'+chapter.n,`<span>${label((chapter.gym?'Gym trial':'Chapter '+pad(chapter.n+1))+' · Lv. '+chapter.level)}<b>${esc(chapter.title)}</b><small>${battlefields[chapter.map].name}</small></span>${ico(chapter.gym?'Medal':'Flag',28)}`,'main-quest'):
    btn('region:'+chapter.region,`<span>${label('Chapter '+pad(chapter.n+1))}<b>Travel to ${regions[chapter.region].town}</b><small>${chapter.title}</small></span>${ico('Route',27)}`,'main-quest')):
    btn('ending',`<span>${label('Epilogue')}<b>${endings[c.ending]?.[0]||'Home'}</b></span>${ico('BookOpen',25)}`,'main-quest')
  const links=[
   ['team','Users','Party'],['dex','BookOpen','Pokédex'],['journal','ScrollText','Journal'],['bagView','Backpack','Bag'],['modes','Gamepad2','Modes'],['menu','Menu','Menu']
  ]
  this.dialog('world','Atlas of the Eight',`<div class="atlas-layout">
   <div class="map-box${night(c)?' moonlit':''}">${graph(c)}<div class="map-title"><span>${ico('Compass',23)} Atlas of the Eight</span><div>${time(c)} ${money(c)}</div></div>
    <div class="map-badges">${crests.map((v,i)=>btn('trainer:'+i,medal(i,29,'map'),c.badges.includes(i)?'earned':'',v+' Badge · '+regions[i].name)).join('')}</div>
   </div>
   <aside class="local-pane">
   <div class="between">${label(r.name)} ${btn('trainer',ico('Award',16)+'Card','mini compact-trainer','Trainer Card')}<span class="forecast">${ico(weatherIcon[weather],16)} ${weather}</span></div>
   <h2>${r.town}</h2><p>${r.lore}</p>
   ${focus}
   <div class="town-links">
   ${menuLink('centre','HeartPulse','Pokémon Centre')}
   ${menuLink('shop','ShoppingBag','Poké Mart')}
   ${menuLink('quests','ScrollText','Request board',left?left+' available':'All complete')}
   ${menuLink('explore','Compass','Wild expedition',tracks)}
   ${menuLink('gym','Medal',r.town+' Gym',r.leader+' · '+r.type)}
   ${c.trail?btn('showTrail',artFace(c.trail,34)+'<span><b>'+ico('Footprints',14)+' '+species[c.trail].name+'</b><small>'+pin+'</small></span>'+arrow,'trail-pin','Tracking '+species[c.trail].name+' · '+pin):''}
   </div>
   <div class="map-party">${btn('team',party(c).map(m=>artFace(m,38)).join(''),'squad-stack','Manage party')}${restButton(c)}</div>
   </aside></div>`,{width:1400,cls:'world-map',lock:true,foot:`${btn('trainer',artFace(firstPartner(c)||firstId(c),37)+'<span>Trainer Card<small>'+c.badges.length+' badges · '+c.caught.length+' caught</small></span>'+arrow,'rank map-trainer','Trainer Card')}<nav class="travel-nav">${links.map(([k,i,t])=>btn(k,ico(i,19)+'<span>'+t+'</span>','map-link')).join('')}</nav>`})
  this.save()
 },
 route(i){
  const c=this.c,r=regions[i],here=i===c.region
  const locked=i>lastRegion(c),connected=routes.some(p=>p.includes(i)&&p.includes(c.region))
  const fast=guideFor(c,'fly')
  const hint=here?'You’re in '+r.town+' · '+climate(c,i):locked?'Earn the '+crests[i-1]+' Badge in '+regions[i-1].town+' to open this route.':
   fast?'Fly with '+esc(fast.nickname||species[fast.id].name)+' · 1 hour':connected?'Direct road · 2 hours':'Follow the caravan road · '+(Math.abs(i-c.region)*2)+' hours'
  // Crop to the landmark, leaving the interactive pin just off its top.
  const [x,y]=atlasFocus[i]
  this.dialog('region',r.name,`<div class="district-art${night(c)?' moonlit':''}" style="background-position:${clamp((x*2.9-50)/1.9,0,100)}% ${clamp((y-9)/.82,0,100)}%"></div><div class="region-title">${person(i,79)}<div><h3>${r.leader} · ${r.town} Gym</h3><p>${r.lore}</p></div></div>
   ${inHabitat(c.trail,i)?'<div class="branch">'+ico('Footprints',18)+' '+species[c.trail].name+' habitat · Wild expeditions</div>':''}
   <div class="note">${ico(here?'MapPin':locked?'Lock':fast?'Wind':'Route',17)} ${hint}</div>`,{width:580,back:'world',label:'Route '+pad(i+1),foot:btn('world','Back to map','secondary')+(locked||here?'':btn('travel:'+i+':'+Number(connected),'Travel '+ico('ArrowRight',17),'gold'))})
 },
 quests(journal=false){
  const c=this.c,r=regions[c.region]
  const body=requests.filter(q=>q.region===r.id).map(q=>{
   const done=c.side.includes(q.n),lock=need(c,q),trial=contract(c,{side:q.n})
   const goal=q.edict?(trial.trial.previous?'Trial of trust':'Trial of respect'):goalTitle(q)
   return row('brief:side:'+q.n,q.title,done,lock,done?'Completed':lock||('Lv. '+trial.level+' · '+battlefields[q.map].name+' · '+goal),iconFor[q.objective])
  }).join('')
  this.dialog('quests',r.town+' requests',body,{width:670,back:journal?'journal':'world',label:'Request board · '+c.side.length+' / '+requests.length+' complete'})
 },
 journal(tab='story'){
  const c=this.c
  if(this.page!=='journal')this.backJournal=this.page==='world'?'world':'menu'
  this.jtab=tab
  const tabs=[['story','Campaign'],['requests','Requests'],['factions','Factions'],['log','Travel log']]
  const entries=tab==='story'?storyline.map(q=>{
   const done=c.done.includes(q.n),lock=q.n>c.done.length
   if(lock)return ''
   return row('brief:main:'+q.n,pad(q.n+1)+'   '+q.title,done,false,regions[q.region].name+' · '+(q.gym?crests[q.region]+' badge':c.flags[q.n]||goalTitle(q)),iconFor[q.objective])
  }).reverse().join(''):tab==='requests'?regions.map((r,i)=>{
   const count=c.side.filter(n=>requests[n].region===i).length
   return row('journalArea:'+i,r.name,count===7,i>lastRegion(c),count+' / 7 · '+r.town,'MapPin')
  }).join(''):tab==='factions'?Object.entries(guilds).map(([name,[icon,text,perk]])=>`<article class="guild rule"><h3>${ico(icon)}${name}<b>+${c.bond[name]}</b></h3><p>${text}</p><p class="${c.bond[name]>=3?'gain':''}">${c.bond[name]>=3?'Active':'At 3 reputation'} · ${perk}</p></article>`).join('')+'<p class="note">The faction with the most support at the last gate determines the ending. The decision before the final battle breaks ties.</p>':c.log.map(r=>'<div class="log-row">'+esc(r)+'</div>').join('')||'<p>Complete a mission to start your log.</p>'
  this.dialog('journal','Quest journal',`<nav class="tabs">${tabs.map(([k,t])=>btn('journal:'+k,t,tab===k?'active':'')).join('')}</nav>
   <div class="statbar">${ico('Medal',17)} ${c.badges.length} / 8 badges ${ico('Flag',17)} ${c.done.length} / 32 chapters ${ico('ScrollText',17)} ${c.side.length} / 56 requests</div>
   ${entries}`,{width:720,back:this.backJournal,label:'Trainer rank '+c.rank,foot:c.ending?btn('ending','Read ending','gold'):''})
 },
 brief(ctx,back){
  this.audio.setScene('prep',this.c.region)
  if(ctx.expedition&&this.home)ctx={expedition:prepareExpedition(this.c)}
  const c=this.c,q=contract(c,ctx),guest=guestFor(c,q),main=ctx.main!=null,done=main?c.done.includes(q.n):c.side.includes(q.n)
  this.lineupPreview=null;this.preview=ctx;this.previewBack=back||this.previewBack||'world'
  const r=regions[q.region],home=this.home
  const leader=q.gym?r.id:q.talk?.[0]?.[0]??(q.edict?10:8)
  const name=main?'Chapter '+pad(q.n+1)+(q.gym?' · Gym trial':''):ctx.expedition?'Wild expedition':q.edict?'Sanctuary':'Request '+pad(q.n+1)
  const lock=need(c,q)||(!home?'Finish the current battle first.':main&&q.n!==c.done.length?'Complete the previous chapter.':'')
  const go=home&&!lock&&!done&&(q.region!==c.region?btn('region:'+q.region,'Travel to '+r.town,'gold'):btn('formation',ico('Grid2x2',17)+'Formation','secondary')+btn('deploy',ico('Ball',17)+'Battle','gold'))
  const weather=q.weather||(ctx.main===0?'Clear':climate(c,q.region))
  const wild=q.wild?opponentsFor(c,ctx,q):[],levels=wild.map(v=>v.level)
  const supplies=emptyBag(c,q,home),defeatOnly=ctx.expedition&&supplies
  const range=levels.length?[...new Set([Math.min(...levels),Math.max(...levels)])].join('–'):q.level
  this.dialog('brief',q.title,`<div class="brief top-story">
   <div class="region-title">${person(leader,90)}<div><h3>${cast[leader][0]} ${q.gym?badge(r.type):''}</h3><p>${esc(q.details||q.talk[0][1])}</p></div></div>
   ${q.branch?'<div class="branch">'+ico('Route',16)+' '+esc(q.branch)+'</div>':''}
   <article class="rule"><h3>${ico(iconFor[q.objective])} ${defeatOnly?'Defeat all wild Pokémon':goalTitle(q)}</h3>
   ${q.traveler?companionInfo({npc:true,id:q.traveler,escort:true},goalHelp(q)+' '+(q.objective==='rescue'?'Once free, it':'It')+' follows the gold route on its own.'):defeatOnly?'':'<p>'+goalHelp(q)+'</p>'}
   ${guest?companionInfo({npc:true,id:guest}):''}
   ${q.edict?guardianBrief(q):''}
   ${q.setup?'<p>'+esc(q.setup)+'</p>':''}
   ${q.supplies?'<p>Includes '+q.supplies+' loaned Great Balls for this encounter.</p>':''}</article>
   ${supplies}
   <div class="between">${label((q.wild?'Wild':q.edict?'Guardian':'Rival')+' · Lv. '+range)} <span class="forecast">${ico(weatherIcon[weather],17)} ${weather}</span></div>
   <div class="opponent-guide">${q.wild?wildLineup(c,wild):faces(q.enemy,50)}<small>Choose a Pokémon for its Pokédex entry. Type matchups shows its four battle moves.</small>${q.wild&&(q.charm??completeDex(c))?'<b class="charm-note">'+ico('Sparkles',15)+'Shiny Charm active</b>':''}</div>
   <div class="brief-team"><div class="brief-leads"><b>${ico('Ball',17)} ${Math.min(fieldSize(q.level),c.order.length)} on field · ${Math.max(0,c.order.length-fieldSize(q.level))} in reserve</b>${home&&!done?btn('matchups',ico('ArrowLeftRight',16)+'Type matchups','mini'):''}</div>
   <p>${party(c).slice(0,fieldSize(q.level)).map(m=>esc(m.nickname||species[m.id].name)).join(' & ')} start. Switching uses a turn.</p>
   ${ctx.expedition?huntAdvice(c,q,fieldSize(q.level)):''}
   ${home&&!done&&!lock?leadWarning(c,ctx,this.settings.difficulty):''}</div>
   ${!done&&lock?'<p class="note">'+esc(lock)+'</p>':''}
   ${q.gate?'<p class="traversal-note">'+esc(travelNote(c,q.gate))+'</p>':''}
   ${done&&q.talk?'<p>'+cast[q.talk[1][0]][0]+' · '+esc(q.talk[1][1])+'</p>':''}
   </div>`,{width:640,back:this.previewBack,label:name+' · '+battlefields[q.map].name,foot:done?label('Complete'):home?btn('team',ico('Users',18)+'Party','secondary')+(go||''):''})
 },

 centre(healed=0){
  if(!this.home)return
  this.audio.setScene('centre',this.c.region)
  const c=this.c
  this.dialog('centre','Pokémon Centre',centrePanel(c,healed),{
   back:'world',label:regions[c.region].town+' · '+clock(c.day,c.hour),width:688,cls:'centre-room',
   foot:btn('team',ico('Users',16)+'Party','secondary')+
    btn('team:box',ico('Layers',16)+'PC Storage','secondary')+btn('world','Done','gold')})
 },
 async deploy(ctx){
  if(ctx.expedition){
   ctx={expedition:prepareExpedition(this.c)}
   revealExpedition(this.c,ctx.expedition)
   ctx.expedition=expedition(this.c)
  }
  const q=contract(this.c,ctx)
  if(!q||q.region!==this.c.region||need(this.c,q))return this.toast('Return to the map and check mission requirements.')
  this.resume=null;this.preview=null
  const scene=ctx.main!=null&&ctx.main!==0
  await this.start(encounter(this.c,ctx,this.settings.difficulty),{...ctx,intro:scene},true)
 },
 intro(){
  const q=contract(this.c,this.ctx)
  if(!q?.talk){this.ctx.read=true;this.battleMusic();this.save();this.close();return}
  this.conversation(q.talk,'enterBattle',q.title)
 },
 conversation(lines,next,head,step=0){
  this.script={lines,next,head,step}
  this.stage.frameScene(step)
  const [k,line]=lines[step],[name,title]=cast[k],last=step===lines.length-1
  this.dialog('scene',head,`<div class="scene-caption">${label(head)}<span>${pad(step+1)} / ${pad(lines.length)}</span></div>
   <div class="speech">${person(k,172)}<div>${label(title)}<h2>${name}</h2><p>${esc(line)}</p>
   <div class="row">${!last?btn(next,'Skip','plain'):''}${btn(last?next:'nextLine',(last?next==='enterBattle'?'Battle':'Continue':'Next')+arrow,'gold')}</div></div></div>`,{width:880,lock:true,cls:'cutscene'})
 },
 council(k){
  const [v,line,opts]=choices[k]
  this.dialog('choice','Council at '+regions[storyline[k].region].town,`<div class="region-title">${person(v,94)}<div><h3>${cast[v][0]}</h3><p>${esc(line)}</p></div></div>
   <div class="decisions">${opts.map(([f,title])=>btn('decide:'+k+':'+f,ico(guilds[f][0],22)+'<b>'+esc(title)+'</b><small>'+f+' +2</small>'+arrow,'location')).join('')}</div>
   <p class="note">Your decision changes a later route or ally and contributes to the ending.</p>`,{label:'Choose a course',width:680,lock:true})
 },
 ending(){
  this.audio.setScene('ending',this.c.region)
  const f=this.c.ending,[title,body]=endings[f]
  this.dialog('ending',title,`<div class="epilogue"><div>${person(8,85)}${person(9,85)}${person(10,85)}</div><p>${body}</p>
  ${label('Legends of the Wild')}<p>${this.c.badges.length} badges · ${this.c.side.length} requests · ${this.c.caught.length} partners recorded</p>
  <small>You can keep exploring the eight regions.</small></div>`,{width:640,lock:true,label:f+' · Epilogue',foot:(this.c.hall?btn('hall',ico('Trophy',19)+'Hall of Fame','secondary'):'')+btn(this.home||this.b.end?'world':'journal','Continue '+ico('ArrowRight',17),'gold')})
 },
 results(){
  if(this.loadingHome)return
  const b=this.b,won=b.end==='win',escaped=b.end==='escaped',c=this.c,ctx=this.ctx
  this.audio.setScene(escaped?'world':won?'victory':'defeat',b.region,night(c))
  const q=contract(c,ctx),fresh=!b.reward
  if(fresh){
   this.resultTop=0
   if(q)settle(c,b,ctx)
   else this.modeRewards()
   this.save()
  }
  const r=b.reward
  if(ctx.kind==='tower'&&r.atCamp&&r.next){
   this.run=r.next;this.roundScreen();return
  }
  // Pre-trial saves can already have a recruitment screen after one win.
  const trial=q?.trial&&r.text&&(r.respect||r.guardian)
  const extras=trial&&r.respect?r.extras?.filter(k=>k!==q.trial.gift):r.extras
  const partyReport=won&&q&&r.growth?.length
  const berries=q&&(won||escaped)?b.units.filter(v=>!v.side&&!v.npc&&v.berryUsed):[]
  const contents=`<div class="result">
  ${partyReport?'':'<div class="result-faces">'+b.units.filter(v=>!v.side&&!v.npc).map(v=>artFace(v,55)).join('')+'</div>'}
  <p>${esc(won?victoryDetail(b):b.reason)}</p>
  ${ctx.expedition?catchLoss(b):''}
  ${!won&&!escaped&&q?rematchTip(c,b):''}
  ${r.badge?badgeReward(r.badge):''}
  ${won&&q?`<div class="prizes">${ico('Coins')} +${r.coins} ₽</div>`:''}
   ${trial?`<div class="guardian-progress prize-trial">
    <b>${r.respect?'Respect earned · 1/2 victories':'Trust earned · 2/2 victories'}</b>
    <small>${esc(r.text||'')}${r.respect?' Gift · '+esc(q.trial.gift):''}</small></div>`:''}
  ${berries.length?'<div class="spent-berries">'+berries.map(v=>'<span>'+berryIcon(v.berryUsed,21)+esc(v.name)+' ate a '+esc(v.berryUsed)+'</span>').join('')+'</div>':''}
  ${joined(c,r)}
  ${growth(c,r)}
  ${extras?.length?'<p class="gain">'+esc(extras.join(' · '))+'</p>':''}
  ${r.text&&!trial?'<p>'+esc(r.text)+'</p>':''}
  </div>`
  const choices=escaped?btn('world','Return to town','gold'):q?(won?btn('review','Continue '+ico('ArrowRight',17),'gold'):btn('leave','Leave','secondary')+btn('retry','Retry','gold')):this.modeResultButtons()
  this.dialog('result',escaped?'Expedition ended':won?'Victory':'Defeat',contents,{lock:true,label:b.label,width:partyReport?665:615,cls:partyReport?'battle-report':'',foot:btn('resultLog','Battle history','secondary')+choices})
  this.modal.querySelector('.dialog-body').scrollTop=this.resultTop||0
 },
 async journey(cmd,args){
  const [a,y]=args,i=+a,c=this.c,ctx=this.ctx,b=this.b
  switch(cmd){
   case 'resultLog':this.dialog('log','Battle history',b.log.map(r=>'<div class="log-row">'+esc(r)+'</div>').join(''),{back:'result'});break
   case 'result':this.results();break
   case 'runWild':{
    const hunt=activeHunt(this)
    if(!hunt||this.editor||!['','menu','huntExit','autoTrail'].includes(this.page)||hunt===this&&!this.player()||hunt!==this&&this.page!=='huntExit')break
    const {b,ctx}=hunt
    const p=returnPlan(c,b,ctx)
    if(!p)break
    this.auto=false;clearTimeout(this.autoTimer)
    const spent=p.spent.map(([k,n])=>n+' × '+esc(k)).join(' · ')
    const stars=wildStars(b)
    const caught=p.caught.map(v=>'<div>'+artFace(v,35)+'<b>'+(v.luminous?'✦ ':'')+esc(v.name)+'</b></div>').join('')
    this.dialog('runWild','Run from the expedition?',`<div class="wild-return">
     ${stars.length?'<div class="rare-warning">'+artFace(stars[0],48)+'<b>You’ll leave behind '+stars.map(v=>'Shiny '+esc(v.name)).join(' and ')+'.</b></div>':''}
     ${caught?'<h3>Coming home with you</h3><div class="wild-catches">'+caught+'</div>':'<p>You haven’t caught a Pokémon here yet.</p>'}
     <p>${spent?'Used from your Bag · '+spent:'You haven’t spent any of your own supplies.'}</p>
     <p>You’ll be back at ${esc(regions[c.region].town)} in one hour. Your Pokémon keep their current HP.${p.fainted?' Fainted Pokémon return with 1 HP.':''} The Pokémon Centre can heal them for free.</p>
     <p class="note">${hunt!==this?'This ends practice and returns from your paused hunt. ':''}You’ll keep your catches. Finish the battle to earn EXP, prize money and any trail clues.</p></div>`,
     {back:this.page==='menu'?'menu':this.page==='huntExit'?this.previous:'game',label:'Return · '+clock(p.day,p.hour),width:528,foot:btn('back',hunt===this?'Keep battling':'Cancel',stars.length?'gold':'secondary')+btn('confirmRun',ico('LogOut',16)+'Run',stars.length?'secondary':'gold')})
    this.modal.querySelector('[data-act="back"]')?.focus({preventScroll:true})
    break
   }
   case 'confirmRun':{
    const hunt=activeHunt(this)
    if(this.page!=='runWild'||!hunt||this.editor||hunt===this&&!this.player()||!leaveWild(c,hunt.b,hunt.ctx))break
    this.resultTop=0
    if(hunt!==this)await this.restoreStory()
    else this.begin()
   }break
   case 'regroup':if(this.page==='result'&&b.end==='loss'&&contract(c,ctx)){
    const foe=weakLead(c,b)?.index
    this.world();this.brief(ctx,'world');matchupAction(this,'matchups',foe)
   }break
   case 'retry':if(b.end==='escaped')break;else if(contract(c,ctx))await this.deploy(ctx);else await this.rematch();break
   case 'retire':
    if(ctx.expedition)huntExit(this)
    else if(ctx.kind==='tower')this.confirm('End your Tower run?','Your Tower team and supplies will be lost. Entry fees are only refunded for clearing floor 4.','leave','menu')
    else this.confirm('Leave this encounter?','Changes from this battle will be discarded. You can start the encounter again later.','leave','menu')
    break
   case 'leave':if(contract(c,ctx)){if(canDiscard(this,cmd))this.world()}else await this.finishMode();break
   case 'review':{
    const n=ctx.main
    if(n===0){
     const start=prologue.map(([id,line])=>[id,line.replace('Pikachu',species[firstId(c)].name)
      .replace('You made it!',()=>c.trainer?.name?c.trainer.name+', you made it!':'You made it!')])
     this.conversation(start,'world','A river in reverse')
    }
    else if(choices[n]&&!c.flags[n])this.council(n)
    else if(n===31)this.ending()
    else this.world()
    break
   }
   case 'nextLine':{const {lines,next,head,step}=this.script;this.conversation(lines,next,head,step+1);break}
   case 'enterBattle':ctx.read=true;this.battleMusic();this.save();this.close();break
   case 'decide':if(decide(c,i,y)){
    this.save();const [v,,opts]=choices[i];this.conversation([[v,opts.find(a=>a[0]===y)[2]]],'world',y+' · Reputation +2')
   }break
   case 'ending':this.ending();break
   case 'world':if(activeHunt(this))huntExit(this);else this.world();break
   case 'region':this.route(i);break
   case 'travel':{
    let ambush=travel(c,i,y==='1')
    this.world()
    if(ambush)this.brief({expedition:expedition(c)},'world')
    break
   }
   case 'journalArea':if(!this.home)this.toast('Visit the atlas between battles to take requests.')
    else if(i!==c.region)this.route(i)
    else this.quests(true)
    break
   case 'quests':this.quests();break
   case 'journal':this.journal(a);break
   case 'brief':this.brief({[a]:+y},this.page==='quests'?'quests':this.page==='journal'?'journal:'+this.jtab:'world');break
   case 'returnBrief':this.brief(this.preview);break
   case 'deploy':await this.deploy(this.preview);break
   case 'centre':this.centre();break
   case 'healParty':{
    if(!this.home||this.page!=='centre')break
    const count=healAtCentre(c)
    if(count){
     this.save();this.centre(count);this.audio.fx('heal')
    }
    break
   }
   case 'showTrail':if(c.trail){this.dex();this.entry(c.trail)}break
   case 'rest':{
    if(!['world','centre'].includes(this.page)||!this.home)break
    const p=restPlan(c,a==='dusk')
    this.restChoice={...p,from:this.page}
    const tomorrow=p.wakeDay>p.day,at=pad(p.wakeHour)+':00'
    const heading=tomorrow?'End day '+p.day+'?':'Rest until '+at+'?'
    const duration=p.hours===24?'A full day (24 hours)':p.hours+' hour'+(p.hours===1?'':'s')
    const action=tomorrow?'End day '+p.day:'Rest until '+at
    this.dialog('restCheck',heading,
     `<div id="rest-forecast"><div class="rest-summary">
       <div>${label('Now')}<strong>${clock(p.day,p.hour)}</strong></div>
       ${ico('ArrowRight',21)}
       <div>${label(tomorrow?'Wake up tomorrow':'Wake up today')}<b>${clock(p.wakeDay,p.wakeHour)}</b></div>
      </div><p>${duration} will pass. Your Pokémon will recover all HP.</p></div>`,
     {label:regions[c.region].town+' · Rest',cls:'rest-dialog',width:515,back:'cancelRest',
      foot:btn('cancelRest','Cancel','secondary rest-cancel')+btn('confirmRest',ico('Bed',17)+action,'gold','','disabled')})
    this.modal.querySelector('.rest-dialog').setAttribute('aria-describedby','rest-forecast')
    this.modal.querySelector('.rest-cancel').focus({preventScroll:true})
    // Ignore the second tap of a double click, even if the confirm button
    // happens to appear under the pointer on a different screen size.
    const ok=this.modal.querySelector('[data-act="confirmRest"]')
    setTimeout(()=>{if(ok.isConnected)ok.disabled=false},380)
    break
   }
   case 'cancelRest':case 'confirmRest':{
    const p=this.restChoice
    if(this.page!=='restCheck'||!this.home||!p)break
    if(cmd==='confirmRest'&&this.modal.querySelector('[data-act="confirmRest"]').disabled)break
    delete this.restChoice
    if(cmd==='cancelRest'||p.day!==c.day||p.hour!==c.hour){
     if(p.from==='centre')this.centre()
     else this.world()
     break
    }
    heal(c,p.dusk);this.world();this.audio.fx('heal')
    this.toast(clock(c.day,c.hour)+' · Your Pokémon are at full health.')
    break
   }
   case 'explore':this.brief({expedition:expedition(c)},this.page==='modes'?'modes':'world');break
   case 'gym':{
    const q=storyline.find(q=>q.gym&&q.region===c.region)
    if(c.done.includes(q.n))this.rematchGym(q)
    else this.brief({main:q.n},'world')
    break
   }
   default:if(matchupAction(this,cmd,i)||this.trainerAction(cmd,args)||this.teamAction(cmd,args))break
    if(await this.modeAction(cmd,args))break
    if(await this.editorAction(cmd,args))break
    return false
  }
  return true
 },
 customInput(el){this.searchInput(el);this.modeInput(el);this.editorInput(el)},
 async customChange(el){this.partyChange(el);this.modeChange(el);await this.editorChange(el)}
}

