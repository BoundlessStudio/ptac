import {briefLine,setupLine} from './kanto/wild-words.js'
import {rewardLines} from './kanto/rewards.js'
import {opponentLevels} from './kanto/lineup.js'
import {questGuide,firstTrialReward} from './kanto/mission-guide.js'
import {canBringBalls} from './capacity.js'
import {localBallLoan} from './balls.js'
import {closingLine} from './kanto/plot.js'
import {finishCommunity} from './community/play.js'
import {reportLink,showBreakdown,oakDebrief} from './battle-report-ui.js'
import {formationRetry} from './formation-rules.js'
import {btn,ib,ico,label,esc,artFace,weatherIcon,pad} from './icons.js'
import {companionInfo,gateBriefing} from './field-cues.js'
import {encounterName,guestFor,fieldTeam,fieldLoan,missedCatch,returnPlan,leaveWild,party,need,contract,chapterFor,encounter,climate,night,expedition,settle,decide,heal,healAtCentre,restPlan,record,prepareExpedition,opponentsFor} from './campaign.js'
import {activeHunt,confirmHunt,huntExit,canDiscard,huntAdvice,emptyBag,catchLoss} from './hunt-ui.js'
import {modeBlock} from './challenges.js'
import {color,clamp} from './rules.js'
import {species,ids,derive,health} from './roster.js'
import {inHabitat,expeditionHints} from './trails.js'
import {victoryDetail} from './objectives.js'
import {fieldSize,unit} from './combat.js'
import {cast,storyline,catalogByKey,complete,guardianPhases,contextOf} from './story.js'
import {worldScreens,surveyGuide} from './kanto/world-ui.js'
import {journalScreens} from './kanto/journal-ui.js'
import {fieldLines} from './kanto/field-lines.js'
import {leagueScreens} from './kanto/league-ui.js'
import {oakScreens,finishLesson,oakInsight} from './kanto/oak-ui.js'
import {whereabouts,landmarks,gymPlaces} from './kanto/atlas.js'
import {pendingChoice,gyms,worldOpen,capFor} from './kanto/progress.js'
import {titleTheme} from './music/catalog.js'
import {fit} from './kanto/care.js'
import {fieldCallAvailable} from './kanto/milestones.js'
import {guideFor,travelNote} from './traversal.js'
import {badge,typeIcon} from './ui.js'
import {firstId,firstPartner} from './trainer.js'
import {trainerScreens,badgeReward} from './trainer-ui.js'
import {medal} from './badges.js'
import {centrePanel} from './centre.js'
import {itemIcon} from './item-icons.js'
import {spentHeld} from './berries.js'
import {joined,growth,faintedReport} from './rewards.js'
import {wildStars,completeDex} from './collection.js'
import {leaveLeague} from './kanto/league.js'
import {gymLesson} from './move-reminder.js'
import {gymCourt} from './kanto/counters.js'
import {gymGuide,legendaryTip,counterOption,counterButton,weakLead,leadWarning,matchupAction,rematchTip,retryGearAction,surgeAction} from './matchup-ui.js'
import {teamScreens} from './team.js'
import {modeScreens} from './modes.js'
import {editorScreens} from './editor.js'
import {person} from './portraits.js'
export {person}
const clock=(d,h)=>'Day '+d+' · '+pad(h)+':00'
function lowHealth(m){
 if(!(m.condition>0&&m.condition<=.25))return
 const {max}=derive(m),hp=health(m,max)
 // Use the same rounded HP and warning threshold as the battle party strip.
 if(hp<=max/4)return hp+'/'+max
}
function starterCare(c,team,limit,down){
 const low=team.slice(0,limit).map(m=>{
  const hp=lowHealth(m)
  return hp&&esc(m.nickname||species[m.id].name)+' '+hp
 }).filter(Boolean)
 if(!low.length)return ''
 const help=whereabouts(c).center?
  down.length?'Tap Heal free below.':btn('healBrief',ico('HeartPulse',17)+'Heal free','mini'):
  fieldCallAvailable(c)?btn('rescueCall',ico('HeartPulse',17)+'Call Rescue','mini'):
  team.slice(limit).some(m=>!lowHealth(m))?'Tap Party to change who starts.':'Heal at a Pokémon Center.'
 return '<div class="starter-care" role="status"><strong>Low HP · '+low.join(', ')+'</strong>'+help+'</div>'
}
function guardianBrief(q,c,weather,suggest){
 const {previous,joined,done,wins}=q.trial
 const name=species[q.enemy[0]].name
 const stage=done?'Challenge complete':previous?'Trial of trust':'Trial of respect'
 const goal=done?'':joined?name+' has already joined you.':previous?'Win here to earn '+name+'’s trust and recruit it.':firstTrialReward(c,q)
 const lines=[goal,...guardianPhases(q)].filter(Boolean)
 const tip=suggest&&legendaryTip(c,{id:q.enemy[0]},weather)
 return `<div class="guardian-progress"><b>${stage} · ${wins}/2 victories</b>${lines.map(s=>'<small>'+esc(s)+'</small>').join('')}${tip?'<small>'+tip.text+' See Type matchups → Move reminder.</small>':''}</div>`
}
function wildLineup(c,foes,q){
 const intro=foes.map(({id,level})=>{
  const caught=c.caught.includes(id),name=species[id].name
  const status=caught?'Caught':'New'
  const sub='Lv. '+level+' · '+status
  return btn('entry:'+id,artFace(id,41)+'<span><b>'+name+'</b><small>'+ico(caught?'Ball':'Sparkles',13)+sub+'</small></span>','wild-intro'+(caught?'':' new-species'),name+' · '+sub)
 }).join('')
 const cap=capFor(c)
 const notice=q.wildRange&&foes.some(v=>v.level>cap)?'<p class="hunt-tip">Your Badge limit is Lv. '+cap+'. Higher-level catches join at Lv. '+cap+'.</p>':''
 return '<div class="wild-lineup">'+intro+'</div>'+notice
}
export const faces=(list,size=47,acts=true)=>`<div class="faces">${list.map(id=>acts?btn('entry:'+id,artFace(id,size),'small-face',species[id].name):artFace(id,size)).join('')}</div>`
const iconFor={defeat:'Ball',duel:'Swords',escort:'Footprints',capture:'Ball',rescue:'HandHeart',control:'Flag',sneak:'EyeOff',block:'Shield',siege:'Castle',boss:'Crown',escape:'Rabbit',guard:'ShieldHalf',survive:'Hourglass'}
const arrow=ico('ChevronRight',16)
// A solo trainer who lost a two-on-one can act on this without making
// another trip. Recheck the habitat and supplies before opening the outing.
function soloOuting(c,b){
 if(b.end!=='loss'||b.reward?.blackout==null||b.mode!=='Story'||b.tutorial||b.fieldLimit<2||
  c.box.length!==1||c.badges.length||!worldOpen(c)||c.league||b.units.filter(v=>v.side&&v.deployed).length<2)return
 const outing=expedition(c)
 if(outing&&!need(c,outing)&&canBringBalls(c,outing))return outing
}
function partnerTip(c,b){
 const hit=b.report?.[0]?.best
 const praise=hit?esc(hit.move)+' did '+hit.hp+' damage! ':''
 return '<aside class="retry-party">'+artFace(c.box[c.order[0]],54)+'<div><strong>Bring a teammate</strong><p>'+
  praise+'You fought alone against a team. Catch a partner in '+esc(whereabouts(c).name)+
  '. Win or use Run to keep your catch.</p></div><div class="retry-actions">'+
  btn('findPartner',ico('PawPrint',16)+'Find a partner','gold')+btn('regroup','Review party','mini')+'</div></aside>'
}
export const screensExtra={
 ...teamScreens,...modeScreens,...editorScreens,...trainerScreens,
 ...worldScreens,...journalScreens,...leagueScreens,...oakScreens,
 brief(ctx,back){
  if(!ctx)return
  if(ctx.expedition&&this.home)ctx={expedition:prepareExpedition(this.c),booking:this.c.hunt}
  const c=this.c,q=contract(c,ctx)
  if(!q){this.toast('No wild habitat here. Try a nearby route.');return}
  this.audio.setScene(q.tutorial&&q.tutorial!=='forest'?titleTheme:'prep',this.c.region)
  const guest=guestFor(c,q),main=ctx.main!=null,done=q.league==null&&q.key&&complete(c,q)
  this.lineupPreview=null;this.preview=ctx;this.previewBack=back||this.previewBack||'world'
  const home=this.home,league=q.league!=null
  const leader=q.speaker??0,g=gyms[gymLesson(q)]
  const name=league?'Pokémon League':q.gym?'Gym Leader':q.rocket?'Team Rocket':q.tutorial?'Professor Oak':main?'Journey':ctx.expedition?'Wild expedition':q.edict?'Legendary':'Request'
  const lock=need(c,q)||(!home?'Finish the current battle first.':'')
  const guide=g&&!done&&!lock&&gymGuide(c,g.id,q.weather)
  const lesson=guide?.trail?'<p class="gym-trail"><span>'+guide.text+'</span>'+counterButton(guide.trail)+'</p>':
   q.coach!=null&&guide?.text?'<p>'+guide.text+'</p>':''
  const loan=fieldLoan(c,ctx)
  const team=(loan?fieldTeam(c,ctx,q):league?c.league.squad:party(c)).filter(fit),limit=q.fieldLimit||fieldSize(q.level)
  const down=home&&!league&&!q.tutorial&&!done&&whereabouts(c).center?party(c).filter(m=>!fit(m)):[]
  const healing=down.length?btn('healBrief',ico('HeartPulse',17)+'<span>'+
   (down.length===1?esc(down[0].nickname||species[down[0].id].name)+' fainted':down.length+' partners fainted')+'<strong>Heal free</strong></span>','mini brief-heal'):''
  const deploy=home&&!lock&&!done
  const formation=deploy&&(!q.tutorial||q.side)?btn('formation',ico('Grid2x2',17)+'Formation','secondary'):''
  const go=formation+healing+(deploy?btn('deploy',ico('Ball',17)+'Battle','gold'):'')
  const trip=home&&!done&&!lock&&!league&&!q.tutorial&&missedCatch(c)
  const leads=team.slice(0,limit).map(m=>esc(m.nickname||species[m.id].name)+(g?' Lv. '+m.level:'')).join(' & ')
  const reserve=home&&!done&&!league&&!c.league?
   ' Change who starts for free. Tap <strong>Party</strong>, pick a partner, then tap <strong>Switch position</strong>. In battle, switching takes a turn.':
   ' Switching uses a turn.'
  const lineup=loan?(canBringBalls(c,q)?'Oak’s Pidgey will cover your throws':'Oak’s Pidgey will help you battle')+' until you catch a partner or earn a Badge. It returns to Oak after each outing.':
   team.length===0?'Heal a partner at a Pokémon Center first.':
   leads+(team.length===1?' starts alone.':' start.')+(team.length>limit?reserve:' No reserve to switch in.')
  const weather=q.weather||(ctx.main===0?'Clear':climate(c,q.region,q.place))
  const foes=opponentsFor(c,ctx,q)
  const supplies=q.tutorial?'':emptyBag(c,q,home)
  const range=foes.length?opponentLevels(foes):q.level
  const ballLoan=localBallLoan(q)
  this.dialog('brief',q.title,`<div class="brief top-story">
   <div class="region-title">${person(leader,90)}<div><h3>${cast[leader][0]} ${g?badge(g.type):''}</h3><p>${esc(briefLine(c,q))}</p>${lesson}</div></div>
   ${deploy&&!league&&!c.league&&!q.tutorial?starterCare(c,team,limit,down):''}
   ${q.branch?'<div class="branch">'+ico('Route',16)+' '+esc(q.branch)+'</div>':''}
   <article class="rule">${questGuide(c,q,true,iconFor[q.objective])}
   ${q.objective==='block'&&home&&!lock&&!done?'<p>'+esc(gateBriefing(foes))+'</p>':''}
   ${guest?companionInfo({npc:true,id:guest}):''}
   ${home&&q.tutorial==='forest'&&!lock&&!done?'<p>Practice first with my Rattata and Pidgey. Your own team and supplies stay as they are.</p>'+btn('rehearse:forest',ico('Play',16)+'Practice with Oak','secondary'):''}
   ${q.edict?guardianBrief(q,c,weather,!done&&!lock):''}
   ${q.setup?'<p>'+esc(setupLine(c,q))+'</p>':''}
   ${ballLoan?'<p>On loan · '+ballLoan.count+' '+ballLoan.name+(ballLoan.count>1?'s':'')+' for this outing.</p>':''}
   ${q.emergency?'<p>Three emergency Poké Balls are on loan for this expedition only.</p>':''}${q.supplies?'<p>Includes '+q.supplies+' loaned Great Balls for this encounter.</p>':''}</article>
   ${supplies}
   <div class="between">${label((q.wild?'Wild':q.edict?'Legendary':'Opponents')+' · Lv. '+range)} <span class="forecast">${ico(weatherIcon[weather],17)} ${weather}</span></div>
   <div class="opponent-guide">${q.wild?wildLineup(c,foes,q):faces(q.enemy,50)}<small>Choose a Pokémon for its Pokédex entry. ${league?'To see its moves, tap Back, then <b>Compare types &amp; swap starters</b>.':'Type matchups shows its equipped moves.'}</small>${q.wild&&(q.charm??completeDex(c))?'<b class="charm-note">'+ico('Sparkles',15)+'Shiny Charm active</b>':''}</div>
   <div class="brief-team"><div class="brief-leads"><b>${ico('Ball',17)} ${Math.min(limit,team.length)} on field · ${Math.max(0,team.length-limit)} in reserve</b>${home&&!done&&!league&&!q.tutorial?btn('matchups',ico('ArrowLeftRight',16)+'Type matchups','mini'):''}</div>
   <p>${lineup}</p>
   ${trip?btn('oakTrip',artFace(trip.enemy[0],36)+'<span><strong>'+(loan?'Catch your own partner':team.length===1?'Bring a second partner':'Add a reserve')+'</strong>Catch a partner with Oak first. He’ll supply the Poké Balls.</span>'+ico('ChevronRight',16),'weak-lead oak-trip-tip','Catch a partner with Oak'):''}
   ${ctx.expedition?huntAdvice(c,q,fieldSize(q.level)):''}
   ${home&&!done&&!league&&!q.tutorial&&!lock?leadWarning(c,ctx,this.settings.difficulty):''}</div>
   ${!lesson&&guide?.text?'<p class="note">'+guide.text+'</p>':''}
   ${!done&&lock?'<p class="note">'+esc(lock)+'</p>':''}
   ${q.gate?'<p class="traversal-note">'+esc(travelNote(c,q.gate))+'</p>':''}
   ${done&&q.closing?'<p><b>'+cast[closingLine(q)[0]][0]+'</b> · '+esc(q.closing)+'</p>':''}
   </div>`,{cls:'k-quest',width:640,back:this.previewBack,label:name+' · '+encounterName(q),foot:done?label('Complete'):home?(league?'':btn('team',ico('Users',18)+'Party','secondary'))+(go||''):''})
 },

 centre(healed=0){
  if(!this.home||!whereabouts(this.c).center||this.c.league)return
  if(!['centre','team','restCheck'].includes(this.page))this.centreBack=this.page==='leagueDesk'?'leagueDesk':'world'
  const back=this.centreBack||'world'
  this.audio.setScene('centre',this.c.region)
  const c=this.c
  this.dialog('centre','Pokémon Center',centrePanel(c,healed),{
   back,label:whereabouts(c).name+' · '+clock(c.day,c.hour),width:688,cls:'centre-room',
   foot:btn('team',ico('Users',16)+'Party','secondary')+
    btn('team:box',ico('Layers',16)+'PC Storage','secondary')+btn(back,'Done','gold')})
 },
 async deploy(ctx){
  if(!ctx||this.acting)return
  if(ctx.expedition)ctx=confirmHunt(this,ctx)
  if(!ctx)return this.toast('Check the current wild tracks on the map.')
  const q=contract(this.c,ctx)
  if(!q||q.region!==this.c.region||need(this.c,q))return this.toast('Return to the map and check mission requirements.')
  this.resume=null;this.preview=null
  const scene=!!q.talk
  await this.start(encounter(this.c,ctx,this.settings.difficulty),{...ctx,intro:scene},true)
 },
 intro(){
  const q=contract(this.c,this.ctx)
  if(!q?.talk){this.ctx.read=true;this.battleMusic();this.save();this.close();return}
  const lines=fieldLines(q,this.c,this.b)
  if(this.b.pairDrill)lines[0]=[0,'Let’s try one combination. Lower Weedle’s Defense with Rattata, then hit the same target with Pidgey. Watch their portraits in the turn order.']
  this.conversation(lines,'enterBattle',q.title,Math.min(this.ctx.dialogStep||0,lines.length-1))
 },
 conversation(lines,next,head,step=0){
  this.script={lines,next,head,step}
  if(next==='enterBattle'){this.ctx.dialogStep=step;this.save()}
  this.stage.frameScene(step)
  const [k,line]=lines[step],[name,role]=cast[k],last=step===lines.length-1
  const title=k===11&&!complete(this.c,'takeover')?'Team Rocket boss':role
  this.dialog('scene',head,`<div class="scene-caption">${label(head)}<span>${pad(step+1)} / ${pad(lines.length)}</span></div>
   <div class="speech">${person(k,172,title===role?undefined:'rocket')}<div>${label(title)}<h2>${name}</h2><p>${esc(line)}</p>
   <div class="row">${!last?btn(next,'Skip','plain'):''}${btn(last?next:'nextLine',(last?next==='enterBattle'?'Battle':'Continue':'Next')+arrow,'gold')}</div></div></div>`,{width:880,lock:true,cls:'cutscene'})
 },
 results(){
  if(this.clubMatch)return finishCommunity(this)
  if(this.loadingHome)return
  const b=this.b,won=b.end==='win',escaped=b.end==='escaped',c=this.c,ctx=this.ctx
  this.audio.setScene(b.tutorial&&b.tutorial!=='forest'?titleTheme:escaped?'world':won?'victory':'defeat',b.region,night(c))
  const q=contract(c,ctx),fresh=!b.reward
  if(fresh){
   this.resultTop=0;this.resultLibrary=false
   if(ctx.replay)b.reward={text:b.pairHit?'Tail Whip lowered Defense, so the physical follow-up hit harder. Try that sequence with your own team.':'Practice complete. Your journey and supplies are unchanged.',names:[],growth:[],arrivals:[],extras:[]}
   else if(q)settle(c,b,ctx)
   else this.modeRewards()
   if(q?.tutorial&&(won||q.tutorial==='duel'))finishLesson(this,q.tutorial)
   this.save()
  }
  const r=b.reward
  if(ctx.kind==='tower'&&r.atCamp&&r.next){
   this.run=r.next;this.roundScreen();return
  }
  const trial=q?.trial&&r.text&&(r.respect||r.guardian)
  const survey=surveyGuide(ctx.expedition?.place,r.extras)
  const extras=rewardLines(r.extras?.filter(k=>k!==survey?.note&&!(trial&&r.respect&&k===q.trial.gift)))
  const partyReport=won&&q&&r.growth?.length
  const consumed=q&&(won||escaped||r.blackout!=null)?b.units.filter(v=>!v.side&&!v.npc&&spentHeld(v)):[]
  const retry=!won&&!escaped&&q&&!q.tutorial
  const recruit=retry&&soloOuting(c,b)
  // A League result survives the run advancing or ending. contract() uses
  // the just-finished match in ctx, so the player hears the right opponent
  // on a fresh win and after reloading that same result.
  const farewell=won&&q?.league!=null&&!ctx.replay?closingLine(q):null
  const contents=`<div class="result${retry?' retry-result':''}">
  ${recruit?partnerTip(c,b):retry?rematchTip(c,b):''}
  ${r.badge?badgeReward(r.badge,b.units.filter(v=>!v.side&&!v.npc&&v.deployed)):''}
  ${farewell?'<div class="region-title league-farewell">'+person(farewell[0],72)+'<div><h3>'+cast[farewell[0]][0]+'</h3><p>'+esc(farewell[1])+'</p></div></div>':''}
  ${partyReport||recruit?'':'<div class="result-faces">'+b.units.filter(v=>!v.side&&!v.npc).map(v=>artFace(v,55)).join('')+'</div>'}
  <p>${esc(won?victoryDetail(b,ctx):b.reason||'Battle ended')}</p>
  ${oakInsight(b)}
  ${reportLink(b)}
  ${survey?.html||''}
  ${q?faintedReport(c,b):''}
  ${ctx.expedition?catchLoss(b):''}
  ${retry&&!recruit?oakDebrief(c,b,formationRetry(c,b,ctx)):''}
  ${won&&q&&r.coins?`<div class="prizes">${ico('Coins')} +${r.coins} ₽</div>`:''}
   ${trial?`<div class="guardian-progress prize-trial">
    <b>${r.respect?'Respect earned · 1/2 victories':'Trust earned · 2/2 victories'}</b>
    <small>${esc(r.text||'')}${r.respect?' Gift · '+esc(q.trial.gift):''}</small></div>`:''}
  ${consumed.length?'<div class="spent-berries">'+consumed.map(v=>'<span>'+itemIcon(spentHeld(v),24)+esc(v.name)+(v.sashUsed?' used a Focus Sash':' ate a '+esc(v.berryUsed))+'</span>').join('')+'</div>':''}
  ${joined(c,r)}
  ${growth(c,r)}
  ${extras?.length?'<p class="gain">'+esc(extras.join(' · '))+'</p>':''}
  ${r.text&&!trial?'<p>'+esc(r.text)+'</p>':''}
  </div>`
  const next=ctx.replay?'finishPractice':escaped||!won&&q?.tutorial!=='duel'?'world':'review'
  const choices=q?btn(next,(ctx.replay?'Finish practice':escaped?'Back to map':r.blackout!=null?'Return to Center':r.champion?'View epilogue':'Continue')+ico('ArrowRight',17),recruit?'secondary':'gold'):this.modeResultButtons()
  this.dialog('result',escaped?'Expedition ended':won?'Victory':q?.tutorial?'Practice over':r.blackout!=null?'Blacked out'+(r.blackout?' · −'+r.blackout+' ₽':''):'Defeat',contents,{lock:true,label:b.label,width:partyReport?665:615,cls:partyReport?'battle-report':'',foot:btn('resultLog','Battle history','secondary')+choices})
  const list=this.modal.querySelector('.move-library')
  if(list&&this.resultLibrary)list.open=true
  this.modal.querySelector('.dialog-body').scrollTop=this.resultTop||0
 },
 async journey(cmd,args){
  const [a,y]=args,i=+a,c=this.c,ctx=this.ctx,b=this.b
  switch(cmd){
   case 'breakdown':if(['result','log'].includes(this.page))showBreakdown(this);break
   case 'resultLog':this.dialog('log','Battle history',b.log.map(r=>'<div class="log-row">'+esc(r)+'</div>').join(''),{back:this.page==='breakdown'?'breakdown':'result'});break
   case 'result':{
    const backToGear=this.page==='retryGear'
    this.results()
    if(backToGear)this.modal.querySelector('[data-act="retryGear"]')?.focus()
    break
   }
   case 'resumeHunt':{
    if(this.page!=='firstReturn'||!this.player())break
    this.close()
    await this.dispatch('auto')
    // Tell the main dispatcher this command is handled. Falling through
    // to the manual battle controls would cancel the newly queued turn.
    break
   }
   case 'runWild':{
    const hunt=activeHunt(this)
    if(!hunt||this.editor||!['','menu','huntExit','autoTrail','firstReturn'].includes(this.page)||hunt===this&&!this.player()||hunt!==this&&this.page!=='huntExit')break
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
     <p>You’ll be back at ${esc(whereabouts(c).name)} in one hour. Your Pokémon keep their current HP.${p.fainted?' Fainted Pokémon need a Revive or a visit to the Center.':''} The Pokémon Center can heal them for free.</p>
     ${p.exit?'<p class="dig-exit">'+ico('Pickaxe',18)+'<span>Or use Dig to leave the cave and reach '+esc(landmarks[p.exit].name)+' in that same hour. '+esc(travelNote(c,'burrow'))+'</span></p>':''}
     <p class="note">${hunt!==this?'This ends practice and returns from your paused hunt. ':''}You’ll keep your catches. Finish the battle to earn EXP, prize money and any trail clues.</p></div>`,
     {back:this.page==='menu'?'menu':this.page==='huntExit'?this.previous:'game',label:'Return · '+clock(p.day,p.hour),width:528,foot:btn('back',hunt===this?'Keep battling':'Cancel',stars.length?'gold':'secondary')+(p.exit?btn('confirmRun:dig',ico('Pickaxe',16)+'Dig out','secondary'):'')+btn('confirmRun',ico('LogOut',16)+'Run',stars.length?'secondary':'gold')})
    this.modal.querySelector('[data-act="back"]')?.focus({preventScroll:true})
    break
   }
   case 'confirmRun':{
    const hunt=activeHunt(this)
    if(this.page!=='runWild'||!hunt||this.editor||hunt===this&&!this.player()||!leaveWild(c,hunt.b,hunt.ctx,a||undefined))break
    this.resultTop=0;this.resultLibrary=false
    if(hunt!==this)await this.restoreStory()
    else this.begin()
   }break
   case 'retryGear':case 'retryEvolve':case 'giveRetryGear':retryGearAction(this,cmd,i,y);break
   case 'retryStone':surgeAction(this);break
   case 'findPartner':{
    if(this.page!=='result'||ctx.replay||!contract(c,ctx)||!soloOuting(c,b))break
    this.world()
    if(this.page==='world')await this.dispatch('explore')
    break
   }
   case 'findCounter':{
    let option
    if(this.page==='brief'&&this.home&&this.preview){
     const q=contract(c,this.preview)
     if(!q||need(c,q)||complete(c,q))break
     option=gymGuide(c,gymLesson(q),q.weather).trail
    }else{
     if(this.page!=='result'||!b.reward||b.end!=='loss'||ctx.replay||!contract(c,ctx))break
     option=counterOption(c,b)||gymGuide(c,gymCourt(b),b.weather).trail
    }
    if(!option)break
    if(option.m){
     this.world()
     this.showTeam('box')
     this.profile(option.index,'bio')
    }else{
     if(this.page==='result'){this.matches=ids;this.entryBack='result'}
     this.entry(option.id)
     this.modal.querySelector('#trail-box .trail-box')?.scrollIntoView({block:'nearest'})
    }
    break
   }
   case 'retryFormation':{
    if(this.page!=='result'||this.home||!formationRetry(c,b,ctx))break
    const q=contract(c,ctx)
    this.world()
    if(this.page!=='world')break
    this.brief(contextOf(q),'world')
    return this.formOpen()
   }
   case 'regroup':{
    if(this.page!=='result'||!b.reward||b.end!=='loss'||ctx.replay||!contract(c,ctx))break
    const q=contract(c,ctx)
    this.world()
    if(ctx.league!=null&&!c.league&&this.page==='world'){
     this.leagueDesk()
     matchupAction(this,'studyLeague',ctx.league)
    }else if((ctx.main!=null||ctx.side!=null)&&!q.tutorial&&!c.league){
     this.brief(contextOf(q),'world')
     matchupAction(this,'matchups')
    }else if(this.page==='world')this.showTeam()
    break
   }
   case 'withdrawLeague':
    if(this.page==='confirm'&&ctx.league!=null&&!b.end&&leaveLeague(c))this.world()
    break
   case 'retry':if(!contract(c,ctx))await this.rematch();break
   case 'retire':
    if(ctx.league!=null)this.confirm('Withdraw from the League?','Your entry party and Bag will be restored. Your next challenge starts with Lorelei.','withdrawLeague','menu')
    else if(ctx.expedition)huntExit(this)
    else if(ctx.kind==='tower')this.confirm('End your Tower run?','Your Tower team and supplies will be lost. Entry fees are only refunded for clearing floor 4.','leave','menu')
    else this.confirm('Leave this encounter?','Changes from this battle will be discarded. You can start the encounter again later.','leave','menu')
    break
   case 'leave':if(contract(c,ctx)){if(canDiscard(this,cmd))this.world()}else await this.finishMode();break
   case 'review':{
    if(this.page!=='result'||!b.reward)break
    if(b.reward.champion){this.ending();break}
    if(pendingChoice(c)){this.choice();break}
    const q=contract(c,ctx)
    if(q?.closing&&q.league==null&&!ctx.replay)this.conversation([closingLine(q)],'world',q.title)
    else this.world()
    break
   }
   case 'nextLine':{const {lines,next,head,step}=this.script;this.conversation(lines,next,head,step+1);break}
   case 'enterBattle':ctx.read=true;this.battleMusic();this.save();this.close();break
   case 'world':if(activeHunt(this))huntExit(this);else this.world();break
   case 'brief':if(['main','side'].includes(a))this.brief({[a]:+y},'world');break
   case 'returnBrief':this.brief(this.preview);break
   case 'deploy':await this.deploy(this.preview);break
   case 'centre':this.centre();break
   case 'healBrief':{
    if(!this.home||this.page!=='brief'||!this.preview||!party(c).some(m=>!fit(m)||lowHealth(m)))break
    if(healAtCentre(c)){
     this.save();this.brief(this.preview);this.audio.fx('heal');this.toast('Your team is ready! HP and status restored for free.')
    }
    break
   }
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
    if(!['world','centre'].includes(this.page)||!this.home||!whereabouts(c).center||c.league)break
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
     {label:whereabouts(c).name+' · Rest',cls:'rest-dialog',width:515,back:'cancelRest',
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
   case 'explore':{
    if(!this.home)break
    const block=modeBlock(c,'wild')
    if(block){this.toast(block);break}
    const q=prepareExpedition(c)
    if(!q){this.toast('Try a nearby route for wild Pokémon.');break}
    this.brief({expedition:q},this.page==='modes'?'modes':'world');break
   }
   case 'gym':{
    const id=gymPlaces.indexOf(c.place)
    if(id>=0)this.viewMission((c.badges.includes(id)?'rematch':complete(c,'coach'+id)?'gym':'coach')+id)
    break
   }
   default:
    if(this.atlasAction(cmd,args)||this.journalAction(cmd,args)||this.leagueAction(cmd,args)||await this.oakAction(cmd,args))break
    if(matchupAction(this,cmd,i)||this.trainerAction(cmd,args)||this.teamAction(cmd,args))break
    if(await this.modeAction(cmd,args))break
    if(await this.editorAction(cmd,args))break
    return false
  }
  return true
 },
 customInput(el){this.searchInput(el);this.modeInput(el);this.editorInput(el)},
 async customChange(el){this.partyChange(el);this.modeChange(el);await this.editorChange(el)}
}

