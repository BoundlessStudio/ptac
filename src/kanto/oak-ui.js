import {labLink} from './drill-ui.js'
import {btn,esc,label,ico,artFace} from '../icons.js'
import {person} from '../portraits.js'
import {species,getLearn} from '../roster.js'
import {skipLesson,skipToViridian,missedCatch,practiceLoans,catchPracticePartner} from '../campaign.js'
import {actions,active,unit} from '../combat.js'
import {catalogByKey,contextOf,complete} from '../story.js'
import {adviceFor,topics} from './advice.js'
import {lessonKnown,markLesson} from './preferences.js'
import {goalOptions,worldOpen} from './progress.js'
import {lessonResult,lessons,replayLesson,offerReturn} from './oak.js'
import {landmarks} from './atlas.js'
import {titleTheme} from '../music/catalog.js'
import {missionLink} from './world-ui.js'

const city=[
 ['A safe place to rest','At any Pokémon Center, Nurse Joy heals your party and PC for free. You can also rest until morning or evening. Rest changes the wild tracks.','HeartPulse','Visit the Center','centre'],
 ['Stock up for the road','See the prices at the Mart? Take some Poké Balls for your next trip. You can leave the shop without buying anything.','ShoppingBag','Visit the Mart','shop'],
 ['Choose your leads','The first two Pokémon in your party usually start the battle. Fainted partners sit out. Tougher battles bring out three. Review your party and PC to decide who will lead.','Users','Check your party','team'],
 ['Remember a move','Look at the moves your partner already knows. You can swap any of the four equipped moves for another learned one, for free.','BookMarked','Open Move Reminder','reminder'],
 ['Which Gym will you try?','Use “Choose your first Gym” on the map to compare all seven Leaders. You can also meet me in Viridian Forest to practice team attacks.','Map','Explore Kanto','world']
]
function oakAnswer(info,title){
 if(!info.notes)return oakLine(info.paragraphs||info.text,title)
 return oakLine(info.intro,title)+info.notes.map(([icon,key,text])=>
  '<div class="oak-advice-note">'+ico(icon,18)+'<div><b>'+key+'</b><p>'+esc(text)+'</p></div></div>').join('')
}
const oakLine=(text,title='Professor Oak')=>`<div class="oak-speech">${person(0,104)}<div><h3>${esc(title)}</h3>${[text].flat().map(p=>'<p>'+esc(p)+'</p>').join('')}</div></div>`
// Keep the answer specific to this Pokémon. Let the player ask about
// one rule at a time, including when the call is opened from battle.
const moveQuestions=[
 ['Will Speed let me move farther?', 'No. Speed helps your next turn come sooner. Steps show how far you can move.'],
 ['What do +1 and −1 mean?', 'They’re changes to a stat. Add one to cancel a drop of one. Each stat can go from −6 to +6.'],
 ['Can I heal away a stat drop?', 'Healing restores HP. It leaves stat changes alone. Switch out to clear boosts and drops, or use Baton Pass to share them with your next partner.'],
 ['When does my move hit?', 'An instant move hits now. A charge move hits later, so your target might move away. A recharge move hits now and costs you your next turn.']
]
const moveAnswers=()=>'<div class="cl-questions oak-facts">'+moveQuestions.map(([q,a])=>
 '<details><summary>'+esc(q)+ico('ChevronDown',17)+'</summary><p>'+esc(a)+'</p></details>').join('')+'</div>'
export function oakInsight(b){
 const finding=lessonResult(b)
 if(!finding)return ''
 const status=finding.shown?'Skill demonstrated':b.end==='loss'&&b.tutorial!=='duel'?'Practice tip':'Try in practice'
 return '<aside class="retry-oak lesson-result">'+person(0,54)+'<div>'+label('Oak · '+status)+'<p>'+esc(finding.message)+'</p></div></aside>'
}
export function finishLesson(app,key){
 markLesson(key)
 if(lessonResult(app.b)?.shown)markLesson('demo-'+key)
 if(key==='relay'&&!app.ctx?.replay)app.c.cityStep=0
}
export const oakScreens={
 explainRun(){
  const {b,c,ctx}=this
  if(!offerReturn(c,b,ctx)||lessonKnown('return'))return false
  const caught=b.captured.length===1?unit(b,b.captured[0]).name:'your new partners'
  const wasAuto=this.auto
  this.auto=false
  this.paint()
  this.dialog('firstReturn','Bring your catch home',oakLine(
   'You can bring '+caught+' home now with Run. It takes one hour. Stay and win to earn EXP, too. If you black out, this expedition’s catches will return to the wild.'
  ),{width:565,label:wasAuto?'Wild expedition · Auto paused':'Wild expedition',
   foot:btn(wasAuto?'resumeHunt':'back',wasAuto?'Resume Auto':'Keep battling','secondary')+
    btn('runWild',ico('LogOut',16)+'Review Run','gold')})
  markLesson('return')
  return true
 },
 introduction(){
  const c=this.c,q=goalOptions(c)[0],key=q.tutorial
  this.audio.setScene(titleTheme,c.region)
  const [name,place]=lessons[key]
  const first=key==='catch2'?c.grassPick||19:q.enemy[0]
  const choose=key==='catch2'?`<div class="k-gifts">${(q.tracks||q.enemy).map(id=>btn('pickTracks:'+id,artFace(id,60)+'<b>'+species[id].name+'</b>','k-gift',species[id].name,'aria-pressed="'+(id===first)+'"')).join('')}</div>`:''
  const next=key==='catch2'?'Catch '+species[first].name:key==='relay'?'Practice switching':key==='catch'?'Find Pidgey':'Meet your rival'
  const loans=key==='relay'?practiceLoans(c).map(id=>species[id].name):[]
  const note=loans.length?'I’ll lend you '+loans.join(' and ')+' for this lesson. You’ll give them back after the match.':key==='catch2'?'We’ll follow '+species[first].name+' alone. You can find '+species[q.tracks.find(id=>id!==first)].name+' on a later expedition.':''
  const intro=key==='relay'?'Tess brought two partners to practice with us. A switch before moving lets a tired partner recover its energy in its Poké Ball.':
   key==='catch'?'Look, '+(c.trainer?.name||'Trainer')+'! That Pidgey is busy pecking at my berries. Let’s make friends. I brought some Poké Balls for you.':
   key==='catch2'?'Rattata darts in close with Tackle. Bellsprout can pull you in with Vine Whip. Whose tracks should we follow?':
   c.trainer?.first===25?'Let’s start with a friendly match. Pikachu can try Iron Tail against Eevee’s Tackle. We’ll stop at half HP.':
   'Let’s start with a friendly match. You’ll both use Tackle, and we’ll stop at half HP. I’ll show you how to move and attack.'
  const starter=c.box[0]
  const practice=q.wild&&catchPracticePartner(starter)
  const rests=practice&&starter.moves.find(k=>!practice.moves.includes(k))
  const tip=rests?' '+species[starter.id].name+' will use False Swipe for catching practice. '+rests+' comes back afterward.':''
  this.dialog('lessonStart',name,oakLine(intro+tip)+choose+(note?'<p class="note">'+esc(note)+'</p>':''),
   {label:place+' · Lesson '+(q.n+1)+' / 4'+(lessonKnown(key)?' · Reviewed':''),width:610,lock:true,foot:
    btn('menu',ico('Menu',16),'mini','Menu')+btn('oakSkip','Skip lesson','secondary')+btn('oakBegin:'+key,next+ico('ArrowRight',16),'gold')})
 },
 cityLesson(revisit=false){
  const c=this.c,i=revisit?this.cityReview||0:c.cityStep
  if(!city[i])return this.world()
  this.audio.setScene('world',c.region)
  const [title,text,icon,action]=city[i]
  const line=i===4&&revisit?'Open the Journal to review your next stop. Use Pokégear on the map if you’d like my advice.':text
  if(i===0&&!revisit){
   const invited=globalThis.location?.hash.startsWith('#c=')
   const trip=missedCatch(c)&&!invited
   const welcome=invited?'Your invitation is waiting. Ready to see the challenge?':
    trip?'Want to catch a partner with me before you choose a Gym? I’ll bring the Poké Balls.':
    'Your team is ready. Choose your first Gym on the map, or take a tour of the Center, Mart and party tools.'
   return this.dialog('cityLesson','Where to first?',oakLine(welcome)+
    '<p class="note">'+ico('Trophy',16)+' Community League unlocked! Open Menu → Game modes to play.</p>',
    {label:'Viridian City',lock:true,width:590,foot:btn('cityDo','Tour town','secondary')+
     (trip?btn('cityCatch','Catch a partner','secondary'):'')+
     btn('citySkip',ico(invited?'Trophy':'Map',17)+(invited?'Open challenge':'Explore Kanto'),'gold')})
  }
  this.dialog('cityLesson',title,oakLine(line)+`<div class="oak-tour">${city.map(([t,,k],n)=>`<span title="${t}" class="${n===i?'active':n<i?'past':''}">${ico(n<i?'Check':k,21)}</span>`).join('')}</div>`,
   {label:'Viridian City · '+(i+1)+' / 5',lock:true,width:580,foot:btn('citySkip',revisit?'End review':'Skip tour','secondary')+
     btn(revisit?'cityReview':'cityDo',ico(icon,17)+(revisit?i===4?'Finish':'Next':action),'gold oak-lit')})
 },
 moveReminder(){
  const c=this.c
  if(!worldOpen(c))return this.toast('Oak will show you the Move Reminder in Viridian City.')
  this.dialog('reminder','Move Reminder',`<p>Choose a partner, then an equipped move. Compare it with any of the moves you’ve learned. You can always switch back.</p>
  <div class="k-list">${c.order.map(i=>{
   const m=c.box[i]
   return btn('recallMoves:'+i,artFace(m,43)+'<span><b>'+esc(m.nickname||species[m.id].name)+'</b><small>'+m.moves.join(' · ')+'</small><small>'+getLearn(m).length+' known</small></span>'+ico('ChevronRight',15),'k-task')
  }).join('')}</div>`,
   {label:'Viridian City · Free service',width:710,back:'world',foot:btn('world','Done','gold')})
 },
 oak(topic,subject){
  const c=this.c,own=!this.home&&!this.editor
  this.oakSubject=subject
  const id=subject?.id,b=own?this.b:null
  const info=adviceFor(c,topic,{id,b,actor:b&&!b.end?active(b):null})
  const lessonsOpen=this.home&&worldOpen(c)&&!c.league
  const buttons=Object.entries(topics).map(([k,title])=>btn('oak:'+k,title,'k-chip'+(k===topic?' selected':''),'','aria-pressed="'+(k===topic)+'"')).join('')
  const title=info.species?species[info.species].name+' · '+topics[topic]:topics[topic]||'Professor Oak'
  const back=subject?'oakReturn':own?'menu':c.league?'leagueDesk':'world'
  // A call may preview the very same square as the Moves panel. Keep the
  // turn, target and amount, then check them again before entering aim.
  this.oakPlan=info.preview&&!subject&&!this.auto&&this.player()?info.preview:null
  let follow=this.oakPlan?btn('oakPreview',ico('Crosshair',17)+'Preview '+esc(this.oakPlan.move),'k-continue'):''
  if(lessonsOpen){
   if(!topic&&!subject&&missedCatch(c)){
    follow=btn('oakTrip',ico('Ball',18)+'Catch a partner with Oak','k-continue')
   }else if(info.gyms){
    follow=btn('gyms',ico('Medal',18)+'Choose a Gym','k-continue')
   }else if(info.place){
    const league=info.place==='indigo'&&info.place===c.place
    const teacher=catalogByKey[info.teacher]
    follow=teacher?btn('mission:'+teacher.key,ico('Flag',17)+'View “'+esc(teacher.title)+'”','k-continue'):
     btn(league?'leagueDesk':'locate:'+info.place,ico(league?'Trophy':'MapPin',17)+(league?'Enter the League':'View '+landmarks[info.place].name),'k-continue')
   }else if(info.q){
    follow='<div class="k-focus">'+label(c.focus===info.q.key?'Following':'My suggestion')+missionLink(c,info.q,true)+'</div>'
   }
  }
  const controls=subject?btn('oakReturn',ico('BookOpen',17)+'Back to '+species[id].name,'gold'):
   (topic?btn('oak','What next?','secondary'):'')+(lessonsOpen?btn('oakLessons','Replay lessons','secondary')+btn('reminder','Move Reminder','gold'):btn(own?'close':back,'Return','gold'))
  this.dialog('oak','Call Professor Oak',oakAnswer(info,title)+follow+(topic==='Moves'?moveAnswers():'')+(lessonsOpen&&!subject?labLink(c):'')+'<div class="k-chips oak-topics">'+buttons+'</div>',{
   label:subject?'Pokédex · '+species[id].name:'Oak’s laboratory · Pallet Town',width:665,back,foot:controls})
 },
 oakLessons(){
  if(!this.home||!worldOpen(this.c)||this.c.league)return
  const list=Object.entries(lessons).map(([k,[name,place,about]])=>
   btn('rehearse:'+k,`<i>${ico(lessonKnown(k)?'CircleCheck':'Play',19)}</i><span>${label(place+(lessonKnown('demo-'+k)?' · Skill demonstrated':lessonKnown(k)?' · Reviewed':''))}<b>${name}</b><small>${about}</small></span>${ico('ChevronRight',15)}`,'k-task')).join('')
  this.dialog('oakLessons','Replay a lesson',`<p>Use a practice team. Your own Pokémon, money, supplies and progress won’t change.</p>${labLink(this.c)}<div class="k-list">${list}</div>`,{label:'Professor Oak · Practice',width:695,back:'oak',foot:btn('riverLesson','Advanced terrain lesson','secondary')})
 },
 async oakAction(cmd,args){
  const [a]=args,c=this.c,b=this.b
  switch(cmd){
   case 'oak':this.oak(a,this.page==='oak'?this.oakSubject:undefined);break
   case 'oakPreview':{
    const plan=this.oakPlan
    if(this.page!=='oak'||!plan||this.home||this.editor||this.auto||!this.player())break
    const actor=active(b),next=adviceFor(c,'Types',{b,actor}).preview
    if(!next||Object.keys(next).some(k=>next[k]!==plan[k])){this.oak('Types');break}
    const m=actions(actor,b).find(move=>move.name===plan.move)
    this.oakPlan=null
    this.close()
    this.back='skills';this.select('aim',m)
    this.target=this.kbd=plan.aim;this.redraw()
    break
   }
   case 'oakMon':if(this.page==='dexEntry'&&species[this.entryId]){
    this.oak(this.dexTab==='family'?'Evolution':this.dexTab==='moves'?'Moves':'Types',{id:this.entryId,tab:this.dexTab,shiny:this.previewShiny})
   }break
   case 'oakReturn':if(this.page==='oak'&&this.oakSubject){
    const {id,tab,shiny}=this.oakSubject
    this.oakSubject=null
    this.entry(id,tab,shiny)
   }break
   case 'oakLessons':this.oakLessons();break
   case 'oakTrip':{
    const q=missedCatch(c)
    if(!this.home||!['world','oak','brief'].includes(this.page)||!q)break
    const back=this.page==='brief'?'returnBrief':this.page
    const options=(q.tracks||q.enemy).map(id=>btn('routeCatch:'+id,artFace(id,57)+'<b>'+species[id].name+'</b><small>'+species[id].types.join(' / ')+'</small>','k-gift')).join('')
    const ready=c.order.some(i=>c.box[i].condition!==0)
    this.dialog('oakTrip','Back to Route 1',oakLine(ready?'Let’s finish the catch we skipped. I’ll bring practice supplies. Watch where your target moves. This time the partner you catch will join your team.':'Visit the Pokémon Center first. Your team needs a rest before we go out together.')+
     (ready?'<div class="k-gifts">'+options+'</div><p class="note">Your supplies stay in your Bag. We’ll return to Viridian City together.</p>':''),
     {width:590,label:'Professor Oak · Field trip',back,foot:btn(back,'Back','secondary')+(ready?'':btn('centre','Visit the Center','gold'))})
    break
   }
   case 'routeCatch':{
    const q=missedCatch(c)
    if(this.page==='oakTrip'&&this.home&&(q?.tracks||q?.enemy)?.includes(+a))await this.deploy({...contextOf(q),routeCatch:+a})
    break
   }
   case 'oakBegin':{
    const q=goalOptions(c)[0]
    if(this.page==='lessonStart'&&q?.tutorial===a)await this.deploy(contextOf(q))
    break
   }
   case 'pickTracks':if(this.page==='lessonStart'&&[19,69].includes(+a)){c.grassPick=+a;this.save();this.introduction()}break
   case 'oakSkip':{
    const key=this.page==='lessonStart'?goalOptions(c)[0]?.tutorial:b?.tutorial
    if(!key||this.acting)break
    if(!this.home&&(this.ctx.replay||this.ctx.routeCatch)){this.world();break}
    if(key==='forest'){
     b.coach={...b.coach,quiet:true};this.save();this.paint();break
    }
    if(!this.home){this.auto=false;clearTimeout(this.autoTimer)}
    const last=key==='relay'
    const line=last?'You can replay this practice from Pokégear in Viridian City.':
     'Skip just this lesson or go straight to Viridian City. Skipped catches won’t add partners. Ask Oak in Pokégear to practice later.'
    this.dialog('confirm','Skip this lesson?','<p>'+line+'</p>',{width:530,back:this.home?'world':'game',
     foot:btn('back','Cancel','secondary')+(last?'':btn('skipToMap:'+key,'Skip remaining','secondary'))+
      btn('skipOakYes:'+key,last?'Skip lesson':'Skip one','gold')})
    break
   }
   case 'skipToMap':if(this.page==='confirm'&&!this.acting&&!worldOpen(c)&&goalOptions(c)[0]?.tutorial===a&&skipToViridian(c))this.world()
    break
   case 'skipOakYes':if(this.page==='confirm'&&skipLesson(c,a)){
    if(a==='relay')c.cityStep=0
    this.world()
   }break
   case 'cityCatch':if(this.page==='cityLesson'&&this.cityReview==null&&c.cityStep===0&&missedCatch(c)){
    c.cityStep=5;this.world()
    if(this.page==='world')await this.dispatch('oakTrip')
   }break
   case 'citySkip':if(this.page==='cityLesson'){
    if(this.cityReview!=null){this.cityReview=null;this.oakLessons();break}
    c.cityStep=5;this.world()
   }break
   case 'cityDo':if(this.page==='cityLesson'&&city[c.cityStep]){
    const cmd=city[c.cityStep++][4]
    if(c.cityStep===5)markLesson('city')
    this.save();await this.dispatch(cmd)
    if(cmd==='team'){this.teamBack='world';this.previous='world'}
    if(cmd==='shop'){this.previous='world'}
   }break
   case 'cityReview':if(this.page==='cityLesson'&&this.cityReview!=null){
    this.cityReview++
    if(this.cityReview>4){this.cityReview=null;markLesson('city');this.oakLessons()}
    else this.cityLesson(true)
   }break
   case 'reminder':this.moveReminder();break
   case 'recallMoves':if(this.page==='reminder'&&c.order.includes(+a)){
    this.teamBack='world';this.boxTab='party';this.partnerCard=false;this.profile(+a,'moves')
   }break
   case 'rehearse':if(this.home&&lessons[a]&&(this.page==='oakLessons'||this.page==='brief'&&a==='forest'&&this.preview?.side===catalogByKey.forestClinic.n)){
    if(a==='city'){this.cityReview=0;this.cityLesson(true);break}
    const {b,ctx}=replayLesson(c,a)
    if(this.page==='brief')ctx.fromForest=true
    this.resume=null;this.preview=null;await this.start(b,ctx)
   }break
   case 'finishPractice':if(this.ctx?.replay){
    const back=this.ctx.fromForest
    this.world()
    if(back)this.viewMission('forestClinic')
    else this.oakLessons()
   }break
   default:return false
  }
  return true
 }
}
