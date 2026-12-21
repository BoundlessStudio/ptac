import {caseReport} from './check-in.js'
import {briefLine} from './wild-words.js'
import {battleQuest,battleStep} from './battle-advice.js'
import {questGuide,activeGuide,caseStatus,helperNote,missingMove,reportChips,choiceHint} from './mission-guide.js'
import {closingLine} from './plot.js'
import {shapes} from './legend-stamps.js'
import {signals} from './silph.js'
import {featCount,featPanel,milestoneAction} from './milestone-ui.js'
import {boxFull,freeSpaces} from '../capacity.js'
import {btn,ico,esc,artFace,label} from '../icons.js'
import {person} from '../portraits.js'
import {catalogByKey,guilds,requests,storyline,complete,contextOf,choices,cast,endings,passes} from '../story.js'
import {decide,claimPartner} from '../campaign.js'
import {species} from '../roster.js'
import {landmarks,towns,gymPlaces} from './atlas.js'
import {missionLink} from './world-ui.js'
import {secretLeader,secretMission,publicTitle,gymLabel,followGym,showGyms} from './gym-ui.js'
import {workAt} from './map.js'
import {localFor} from './requests.js'
import {benefits,standing,ranks,rankAt,honor,honors,gyms,notoriety,notorietyNames,pendingChoice,investigation,worldOpen,goalOptions,leagueNext,missionAt,chapter,unmet,hometown,currentStep,nextStep,gymHint} from './progress.js'

function mysteryClue(c,scene){
 const id=scene.enemy[0]
 const met=c.seen.includes(id)
 const clue=scene.trial?.wins?'You earned '+species[id].name+'’s respect. Win again to earn its trust.':
  met?'You’ve seen '+species[id].name+'. Win two battles to earn its trust.':'There’s an unusual Pokémon to discover here.'
 const face=met?artFace(id,51):'<img src="'+shapes[id]+'" alt="A mysterious silhouette" width="58" height="58">'
 return '<p class="task-mystery">'+face+'<span>'+esc(clue)+'</span></p>'
}
const arrow=ico('ChevronRight',16)
const tabs=[['story','Journey'],['requests','Requests'],['groups','Reputation'],['towns','Towns'],['moves','Field moves'],['log','History']]
function orgs(c){
 return `<div class="k-affiliation">${Object.keys(guilds).map((org,i)=>{
  const n=standing(c,org),points=c.bond[org]
  const [,name,who,about]=guilds[org]
   const lock=c.commitment?'Rank five is reserved for '+c.commitment+'.':'Choose '+org+' at Silph Co. and reach '+rankAt[4]+' points.'
  return `<article><div class="region-title">${person([0,2,4][i],56)}<div>${label(name)}<h3>${n?ranks[org][n-1]:who}</h3></div></div>
   <p>${about}</p>
   ${org==='League'?'<p>'+ico('Trophy',15)+' '+(c.arenas?'Tournament titles · '+c.arenas:'Win your first tournament in Modes for +3.')+'</p>':''}
   <div class="k-score"><i style="width:${points*2.5}%"></i></div>
   <strong>${points} / 40 ${c.commitment===org?'· Your commitment':''}</strong>
   ${ranks[org].map((name,j)=>`<div class="k-perk${j<n?' earned':''}"><i>${j<n?ico('Check',15):j===4&&c.commitment!==org?ico('Lock',14):rankAt[j]}</i><div><b>${name}</b><small>${benefits[org][j]}</small>${j===4&&c.commitment!==org?'<small>'+lock+'</small>':''}</div></div>`).join('')}
  </article>`
 }).join('')}</div>
 <p class="note">${c.commitment?'Your decision at Silph Co. reserved rank five for '+c.commitment+'. The other groups can still reach rank four.':'All three groups can reach rank four. At Silph Co. you’ll permanently choose one for rank five and your ending.'}</p>
 <div class="region-title k-heat">${person(19,65)}<div>${label('Team Rocket notoriety')}<h3>${notorietyNames[notoriety(c)]}</h3><p>${['Break up a Rocket operation to get their attention.','The grunts know your face.','Rocket scouts have issued a challenge.','Executives are moving against you.','Even Giovanni knows your name.'][notoriety(c)]}</p></div></div>`
}
function settlements(c){
 return `<div class="k-list">${towns.map(id=>{
  const g=gymPlaces.indexOf(id)
  const milestones=['gym','mentor','rematch'].map(k=>complete(c,k+g))
  const detail=g===-1?'':(['Badge','Request','Rematch'].map((s,i)=>(milestones[i]?'✓ ':'○ ')+s).join(' · '))
  return btn('local:'+id,`<span>${label(localFor(id).filter(q=>complete(c,q)).length+' / 3 requests'+(honor(c,id)?' · Recognized':''))}<b>${landmarks[id].name}</b><small>${honors[id]}</small>${detail?'<small>'+(secretLeader(c,g)?'Unknown Leader':gyms[g].name)+' · '+detail+'</small>':''}</span>${arrow}`,'k-task')
 }).join('')}</div>`
}
function techniques(c){
 return `<p>Earn a field move, then ask a Pokémon that can use it to help. Pokémon in your PC can help too. No battle move slot needed.</p>
 <div class="k-list">${Object.entries(passes).map(([k,name])=>{
  const q=storyline.find(q=>q.tech===k)
  return btn('mission:'+q.key,`<i>${ico(c.techniques.includes(k)?'Check':'Lock',16)}</i><span><b>${name}${c.techniques.includes(k)?' · Earned':''}</b>${helperNote(c,k,true,true)}</span>${arrow}`,'k-task')
 }).join('')}</div>
 <h3 class="k-block">Key items</h3><p>${c.keyItems.join(' · ')||'No key items yet.'}</p>`
}
function missions(c,source,showPlace=true,field){
 const live=source.includes(field)?field:null
 const current=live?btn('mission:'+live.key,ico('Flag',17)+'<span>'+label('In battle')+esc(live.title)+'</span>'+arrow,'k-task'):''
 if(live)source=source.filter(q=>q!==live)
 return current+['Ready','Later','Completed'].map((title,i)=>{
  const set=source.filter(q=>(complete(c,q)?2:unmet(c,q)?1:0)===i)
  return set.length?`<details class="k-missions"${!i||!source.some(q=>!unmet(c,q))&&i===1?' open':''}><summary>${title} · ${set.length}</summary>
    <div class="k-list">${set.map(q=>missionLink(c,q,showPlace)).join('')}</div></details>`:''
 }).join('')
}
function caseLink(c){
 if(!worldOpen(c)||c.league)return ''
 const {solved,found,next}=investigation(c)
 const title=solved?'Silph network recovered':found+' / 3 leads'
 const tag=solved&&next.length?' · '+next.length+' open':solved?' · '+c.commitment:''
 return btn('casebook',person(3,42)+'<span>'+label('Officer Jenny · '+title+tag)+'<b>Rocket investigation</b></span>'+arrow,'k-feature k-case-link')
}
function casebook(app,source){
 const c=app.c
 if(!worldOpen(c)||c.league)return
 const {found,solved,next,missing}=investigation(c)
 const live=!app.home&&battleQuest(app.b,app.ctx)
 const current=live&&[...next,...missing].some(q=>q.key===live.key)
 const list=(heading,jobs)=>jobs.length?'<h3 class="k-block">'+heading+'</h3><div class="k-cases">'+jobs.map(q=>current&&q.key===live.key?btn('mission:'+q.key,'In battle · '+esc(app.b.label),'k-task'):missionLink(c,q,true)).join('')+'</div>':''
 const reminder=!solved&&found<3&&next.length?'<p class="note">The last report is still needed for the service lift at Silph Co.</p>':''
 const agreement=solved?'<p class="note">The Silph network is in the care of Pokémon '+esc(c.commitment)+'.</p>':''
 app.caseSource=source==='gyms'?'gyms':'journal'
 const go=app.caseSource==='gyms'?'gyms':'journal:story'
 app.dialog('casebook','Rocket investigation',
  '<div class="region-title">'+person(3,81)+'<div><h3>Officer Jenny</h3><p>'+esc(current?battleStep(app.b):caseReport(c))+'</p></div></div>'+
  reportChips(c)+
  list(solved?'Remaining operations':'Follow the trail',next)+
  list(found===2?'Last report':'Choose a lead',missing)+reminder+agreement,
  {label:solved?'Silph network recovered':found+' / 3 leads · '+notorietyNames[notoriety(c)],width:635,back:go})
}
function stepLink(c,step,home){
 if(!step)return ''
 if(step.q)return missionLink(c,step.q,true)
 const text=step.gyms?gymHint(c):step.hint||'Complete the Pokémon League challenge.'
 return home?btn(step.gyms?'gyms':'locate:'+step.place,ico(step.gyms?'Medal':'MapPin',18)+'<span>'+esc(text)+'</span>'+arrow,'k-task'):'<p>'+esc(text)+'</p>'
}
function nextStop(c,home){
 if(c.league)return ''
 const step=currentStep(c),pin=catalogByKey[c.focus]
 if(step&&pin&&!complete(c,pin)&&step.q!==pin)return '<div class="k-focus">'+label('Following · '+publicTitle(c,pin))+stepLink(c,step,home)+'</div>'
 const next=goalOptions(c)[0]
 if(leagueNext(c)&&!step?.q){
  const here=c.place==='indigo'
  const text=ico('Trophy',20)+'<span>'+label('Indigo Plateau')+'<b>'+(here?'Enter the League':'Travel to the Pokémon League')+'</b><small>Face the Elite Four and your rival. Recovery is limited between battles.</small></span>'
  return '<div class="k-focus">'+label('The final challenge')+(home?btn(here?'leagueDesk':'locate:indigo',text+arrow,'k-task'):'<p>'+text+'</p>')+'</div>'
 }
 return next?'<div class="k-focus">'+label(c.focus===next.key?'Following':'Suggested next stop')+missionLink(c,next,true)+'</div>':''
}
export const journalScreens={
 local(id){
  const c=this.c,here=c.place===id,p=landmarks[id]
  if(!p)return
  const extra=towns.includes(id)?`<div class="k-recognition">${label(honor(c,id)?'Local recognition earned':localFor(id).filter(q=>complete(c,q)).length+' of 3 local requests complete')}<p>${honors[id]}</p></div>`:''
  this.dialog('local',p.name,extra+missions(c,workAt(id),false),{width:735,label:'Local missions',back:this.home?'world':'journal',
   foot:this.home?btn('locate:'+id,ico('MapPin',17)+(here?'Return to map':'View route'),'gold'):''})
 },
 journal(tab='story'){
  const c=this.c
  if(!tabs.some(t=>t[0]===tab))tab='story'
  this.jtab=tab
  const claims=featCount(c)
  const buttons=`<nav class="tabs k-journal-tabs">${tabs.map(([id,title])=>btn('journal:'+id,id==='groups'&&claims?title+' · '+claims+' ready':title,id===tab?'active':'',id==='groups'&&claims?title+' · '+claims+' ready to claim'+(this.home?'':' after battle'):'')).join('')}</nav>`
  const jump=claims&&this.home?btn('milestoneList',ico('Award',17)+'Claim reputation · '+claims+' ready'+ico('ChevronDown',16),'k-continue'):''
  const live=!this.home&&battleQuest(this.b,this.ctx)
  const now=!this.home&&this.b?.units&&!this.b.end?activeGuide(this.b):''
  const group=tab==='groups'?jump+orgs(c)+featPanel(c,this.home&&!c.league):tab==='towns'?settlements(c):tab==='moves'?techniques(c)+(this.home?btn('revisit',ico('MapPinned',17)+'Places to revisit'+arrow,'k-continue'):''):tab==='log'?
   c.log.map(line=>'<div class="log-row">'+esc(line)+'</div>').join('')||'<p>Oak’s first lesson starts in Pallet Town.</p>':
   (tab==='story'?(now||nextStop(c,this.home))+caseLink(c)+(this.home?btn('revisit',ico('MapPinned',17)+'Places to revisit'+arrow,'k-continue'):''):'')+
   (tab!=='story'&&live?.side?now:'')+missions(c,tab==='story'?storyline:requests,true,live)
  this.dialog('journal','Field journal',buttons+group,{label:chapter(c)+' · '+c.badges.length+' / 8 Badges',width:880,back:this.home?'world':'menu',
   foot:(this.home&&!c.league?btn('gyms',ico('Medal',17)+gymLabel(c),'secondary'):'')+(c.ending?btn('ending','Epilogue','secondary'):'')+btn('oak',ico('BookMarked',18)+'Call Oak','gold')})
 },
 viewMission(key,returnTo){
  const c=this.c,q=catalogByKey[key]
  if(!q)return
  const back=returnTo||(this.page==='casebook'?'casebook:'+this.caseSource:this.page==='local'?'local:'+q.place:this.page==='journal'?'journal:'+this.jtab:this.home?'world':'menu')
  if(!this.home&&battleQuest(this.b,this.ctx)?.key===key){
   return this.dialog('mission',this.b.label,activeGuide(this.b),{
    cls:'k-quest',label:landmarks[q.place].name+' · '+(this.ctx.replay?'Practice':'In battle'),back,width:620,
    foot:btn('close','Return to battle','gold')})
  }
  if(this.home&&q.place===c.place&&!unmet(c,q)&&!c.league)return this.brief(contextOf(q),back)
  const lock=unmet(c,q),done=complete(c,q)
  const step=lock&&!done?nextStep(c,q):null
  const hidden=secretMission(c,q),scene=missionAt(c,q)
  const [speaker,text]=hidden?[0,'The Leader’s identity is a mystery. Earn seven Badges and stop Team Rocket at Silph Co. to open this Gym.']:
   done?(c.skipped.includes(q.n)&&!q.side?[0,'You skipped this lesson.']:closingLine(scene)):
   lock?[0,q.rematch!=null?'Gym Leaders offer new challenges after the League. Finish their training requests to arrange a rematch.':
    q.edict?'Follow the clues in your Journal. I’ll share the field report when you’re ready to investigate.':
    q.rocket?'Keep in touch with Officer Jenny. She’ll let you know when the next report is ready.':
    this.home?'You can follow this assignment now. I’ll point you to the next step on your map.':'You can follow this assignment when you return to the map.']:[scene.speaker,briefLine(c,scene)]
  const target=landmarks[q.place],branch=!done&&!hidden&&!lock?scene.branch:''
  const field=lock&&!done&&missingMove(c,target)
  const casework=lock&&!done&&!hidden&&caseStatus(c,scene,back)
  const order=key==='ambush'&&!lock&&!done
  const leadLock=casework&&/^\d+\/[23] (leads|reports)/.test(lock)
  this.dialog('mission',publicTitle(c,q),`<div class="region-title">${person(speaker,86)}<div><h3>${cast[speaker][0]}</h3><p>${order?'<em>To the other Grunts</em><br>“'+esc(text)+'”':esc(text)}</p></div></div>
   ${order?'<p>Team Rocket plans to trap you between two trucks.</p>':''}
   ${!lock&&scene.setup?'<p>'+esc(scene.setup)+'</p>':''}
   ${branch?'<div class="branch">'+ico('Route',16)+' '+esc(branch)+'</div>':''}
   ${!lock&&!done&&!hidden?questGuide(c,scene):''}
   ${casework||''}
   ${lock&&!done&&!leadLock?'<p class="note">'+esc(lock)+'</p>':''}
   ${field?helperNote(c,field,!lock.startsWith('Unlock ')):''}
   ${q.edict&&!done&&lock?mysteryClue(c,scene):''}
   ${step?label(leadLock&&q.key==='raid'?'Suggested lead':'Next step')+stepLink(c,step,this.home):''}`,
   {cls:'k-quest',label:target.name+(done?' · Complete':lock?' · Later':' · Lv. '+scene.level),back,width:620,foot:this.home&&!c.league?
    (!done?btn('focusMission:'+q.key,ico('Flag',15)+(c.focus===q.key?'Unpin':'Follow quest'),'secondary'):'')+btn('locate:'+q.place,ico('MapPin',15)+'View on map','gold'):''})
 },
 choice(){
  const c=this.c,q=pendingChoice(c)
  if(!q)return this.world()
  if(q.pick){
   if(!freeSpaces(c))return this.dialog('choice','Make room for your partner','<p>'+boxFull+'</p>',{lock:true,width:460,foot:btn('team:box','Open PC Storage','gold')})
   const fossil=q.key==='fossilLab'
   const cards=q.pick.map((id,j)=>btn('giftReview:'+id,artFace(id,80)+'<span>'+label(fossil?['Helix Fossil','Dome Fossil'][j]:species[id].types.join(' · '))+'<b>'+species[id].name+'</b></span>','k-gift')).join('')
   return this.dialog('choice','Who will join you?',`<p>${esc(q.closing)}</p><div class="k-gifts">${cards}</div><p class="note">${esc(choiceHint(c,q))}</p>`,{lock:true,label:q.title,width:610})
  }
  const [,line,options]=choices[q.n]
  const [v,conclusion]=closingLine(missionAt(c,q))
  const permanent=q.key==='takeover'
  const rows=options.map(([org,title,note])=>btn('chooseGroup:'+org,
   `<i>${ico(guilds[org][0],19)}</i><span>${label(org+' · +'+Math.min(2,(permanent?40:39)-c.bond[org]))}<b>${esc(title)}</b><small>${esc(this.branchNote(q,org,note))}</small></span>${arrow}`,'k-task')).join('')
  this.dialog('choice',permanent?'The Silph agreement':'The last lift',
    `<div class="region-title">${person(v,83)}<div><h3>${cast[v][0]}</h3><p class="choice-handoff">${esc(conclusion)}</p><p>${esc(line)}</p></div></div><div class="k-decisions">${rows}</div>`,
    {label:permanent?'Permanent decision · Silph Co.':'Story decision · Mt. Moon',width:650,lock:true})
 },
 branchNote(q,org,note){
  if(q.key==='takeover')return note+' '+signals[org].benefit
  return q.key==='fossils'&&complete(this.c,'raid')?
   ({Research:'The museum identifies a side entrance to the Silph transmitter.',Rescue:'The Clefairy you rescued will help disable Silph’s transmitter.',League:'Rook reveals a shift change. One fewer guard will defend Silph’s transmitter.'})[org]:note
 },
 ending(){
  const c=this.c
  if(!c.ending)return
  this.audio.setScene('ending',c.region)
  const [title,body]=endings[c.ending],achieved=standing(c,c.ending)===5
  const partner={Research:0,Rescue:2,League:4}[c.ending]
  const thanks=towns.filter(t=>honor(c,t)).map(t=>landmarks[t].name)
  const moon={
   Research:'The Pewter Museum opens a new exhibit. Your name is on the case beside the fossils you saved at Mt. Moon.',
   Rescue:'A familiar Clefairy slips through the crowd. It still remembers the day you stopped to help at Mt. Moon.',
   League:'Jenny brings you the last page of her case file. It starts with the day you followed Rook out of Mt. Moon.'
  }[c.flags[catalogByKey.fossils.n]]
  const text=thanks.length===towns.length?'From Pallet Town to Cinnabar Island, every town that sent you out on a job is holding a celebration tonight.':
   thanks.length>2?'A parcel arrives from '+thanks[0]+'. Inside are letters from all '+thanks.length+' towns you helped, tied with a League ribbon.':
   thanks.length?'In '+thanks.join(' and ')+', the people you helped gather around the radio to hear your name.':
   'Across Kanto, a new group of trainers takes the road from Pallet Town.'
  const count=hometown(c)
  const honors=count===1?' · 1 town honor':count?' · '+count+' towns honored you':''
  const lead=species[c.trainer.first].name
  const team=c.hall.team.map(m=>'<span role="img" aria-label="'+esc(m.nickname||species[m.id].name)+'">'+artFace(m,50)+'</span>').join('')
  this.dialog('ending',title,`<div class="epilogue k-epilogue">
   <section class="k-victory">
    ${label('Hall of Fame · Day '+c.hall.day)}
    <h3>${esc(c.hall.name||'Trainer')} · Kanto Champion</h3>
    <div class="k-last-team">${team}</div>
    <span>${c.badges.length} Badges${honors} · ${c.caught.length} species caught</span>
   </section>
   <section class="k-last-word">${person(1,70)}<p>“Remember our first day in Pallet Town? I thought I knew how to beat you the moment you chose ${lead}.”</p></section>
   <section class="k-last-word">${person(partner,70)}<p>${achieved?label(ranks[c.ending][4]):''}${body}</p></section>
   <p>${moon?moon+' ':''}${text}</p>
   <small>The Battle Tower is open. Revisit the Gym Leaders, investigate Cerulean Cave or track the legendary birds.</small></div>`,
    {width:645,lock:true,label:c.ending+' · Epilogue',foot:btn('hall',ico('Trophy',18)+'Hall of Fame','secondary')+btn(this.home||this.b.end?'world':'journal','Keep exploring'+arrow,'gold')})
 },
 journalAction(cmd,args){
  const [a]=args,c=this.c
  switch(cmd){
   case 'casebook':casebook(this,a);break
   case 'gyms':showGyms(this);break
   case 'gymGuide':followGym(this,+a);break
   case 'local':this.local(a);break
   case 'journal':this.journal(a);break
   case 'quests':this.local(c.place);break
   // A lead opens the normal mission. Back retraces both the investigation
   // and its original source, including a Journal tab or Local missions.
   case 'mission':this.viewMission(a,args.slice(1).join(':'));break
   case 'focusMission':if(catalogByKey[a]&&this.home){
    if(c.focus===a)delete c.focus
    else{c.focus=a;delete c.destination}
    const step=currentStep(c)
    this.world(step?.place||c.place,true)
   }break
   case 'choice':this.choice();break
   case 'chooseGroup':{
    const q=pendingChoice(c),option=q&&choices[q.n]?.[2].find(o=>o[0]===a)
    if(!option||q.side)break
    const final=q.key==='takeover',note=this.branchNote(q,a,option[2])
    const end=final?' This permanently unlocks the '+ranks[a][4]+' rank and the “'+endings[a][0]+'” ending. Other groups stop at rank four.':' This choice cannot be changed.'
    this.dialog('choiceReview',option[1]+'?',`<p>${esc(note+end)}</p>`,{label:'Confirm your choice',lock:true,width:520,foot:btn('choice','Back','secondary')+btn('commitGroup:'+a,'Confirm '+a,'gold')})
    break
   }
   case 'commitGroup':{
    const q=pendingChoice(c)
    if(this.page==='choiceReview'&&q&&!q.side&&decide(c,q.n,a)){this.save();this.world();this.toast(q.key==='takeover'?'Jenny found Giovanni’s key to Viridian Gym.':'Recorded in your journal · '+a)}
    break
   }
   case 'giftReview':if(pendingChoice(c)?.pick?.includes(+a)){
    this.dialog('giftReview','Choose '+species[+a].name+'?',`<p>Lv. ${missionAt(c,pendingChoice(c)).level} · ${c.order.length===6?'Your partner will go to your PC.':'Your partner will travel in your party.'}</p>`,{lock:true,width:460,foot:btn('choice','Back','secondary')+btn('acceptPartner:'+a,'Choose','gold')})
   }break
   case 'acceptPartner':if(this.page==='giftReview'&&claimPartner(c,pendingChoice(c)?.key,+a)){this.save();this.world();this.toast(species[+a].name+' joined you!')}break
   case 'ending':this.ending();break
   default:return milestoneAction(this,cmd,a)
  }
  return true
 }
}
