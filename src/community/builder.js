import {btn,ico,esc,label} from '../icons.js'
import {person} from '../portraits.js'
import {battlefields,board,valid} from '../boards.js'
import {objectives,goalHelp} from '../combat.js'
import {validateMap,needsMark} from '../workshop.js'
import {badgeOptions,newChallenge,requireRule,requireWin,fromTemplate,formats,supplies,strategies,resetGoal,applyFormat,validate,loaners} from './design.js'
import {goals,specialties,weather} from './tables.js'
import {getBook} from './records.js'
import {cardId} from './codec.js'
import {publishable} from './match.js'
import {editTeamLink,keepDraft} from './teams.js'
import {sheet,group,section,button,band,note,intro,grid,cap,range,pick,input,portrait,tabs,badgeArt,toggle,mount,placeholder,saveImage} from './shell.js'
import {previewField} from './field-preview.js'
import {challengePNG,goalText,ruleText} from './cards.js'

const formatNotes={
 Duel:'Challenge a friend to defeat your defending team.',
 Gym:'Choose a specialty, design a Badge and defend your Gym with a custom team.',
 Puzzle:'Set both teams and win your own puzzle before sharing.',
 Scenario:'Choose a mission. Visitors can bring their own team or play a supplied lineup.',
 Rental:'Provide both teams and prove the match is winnable.',
 Boss:'Your first defender becomes a three-phase boss.',
 Mirror:'The challenger receives an exact copy of the defending lineup.'
}
const tactics={
 Balanced:'Weigh attacks, safety and the objective together.',
 Aggressive:'Push forward and prioritize damage and knockouts.',
 Defensive:'Favor protection, healing and safer positions.',
 Control:'Disrupt the other team with status and displacement.',
 Combination:'Look for coordinated strikes and elemental combinations.',
 Adaptive:'Change approach as health and team numbers shift.'
}
const objectiveNames=goals.map(k=>({escape:'Reach the exit flag',boss:'Defeat the marked boss',defeat:'Defeat all defenders',sneak:'Stealth · avoid three alarms',capture:'Practice a capture'})[k]||objectives[k])
const tabItems=c=>({about:'Identity',teams:'Teams',field:'Field',rules:'Rules',...(c.format==='Gym'?{badge:'Badge'}:{}),lines:'Dialogue'})
const stock=c=>{
 const b=board(c.map.id)
 return c.map.name===b.name&&c.map.region===b.region&&b.feature===c.map.feature&&b.tiles.every((t,i)=>['kind','h','prop'].every(k=>t[k]===c.map.tiles[i][k]))
}
const goalLimit=c=>{
 if(['survive','guard','block','escape'].includes(c.objective))c.limit=5
 else if(c.objective==='control')c.limit=Math.max(3,c.limit)
}
function about(c){
 return section(band(person(c.portrait,74)+'<div>'+label(c.author)+'<h3>'+esc(c.name)+'</h3>'+note(formatNotes[c.format])+'</div>'),'cl-id')+
  grid(pick('card:format','Challenge format',formats,c.format)+input('card:name',c.format==='Gym'?'Gym name':'Challenge name',c.name)+
   input('card:author','Trainer name',c.author,14)+portrait('card:portrait',c.portrait)+
   pick('card:specialty','Specialty',specialties,c.specialty)+pick('card:revision','Edition',range(1,255),c.revision))+
  note('Your name and the battle configuration will be public on your card. Changing the card creates a new challenge identity.')
}
function teams(c){
 const optional=!['Puzzle','Mirror','Rental'].includes(c.format)
 return grid(pick('card:active','Active per side',[2,3],c.active,['Two','Three'])+pick('card:strategy','Defending AI',strategies,c.strategy))+
  note(tactics[c.strategy])+editTeamLink('team',c,'Defenders · AI')+
  (optional?toggle('card:fixed','Supply the challenger’s team',!!c.allies):'')+
  (c.allies?editTeamLink('allies',c,'Challenger · supplied team'):section(
   c.format==='Mirror'?intro('Mirror match','The visiting team copies your defenders.'):intro('Open team','Visitors can prepare their party or choose rentals.')))+
  note('Tap a team to edit moves, stats and held items, choose rentals, or reorder the starting lineup. Place leads on the Field tab.')
}
export function objectiveDetail(c){
 const text=({boss:'Break through two phase changes and knock out the marked boss. You don’t need to defeat the other defenders.',
  defeat:'Knock out the entire defending team.',capture:'Weaken and catch the marked Pokémon with the supplied Ultra Balls. Knocking it out loses the match.'})[c.objective]||goalHelp(c)
 return section(intro(goalText(c),text)+note('Lose if your team falls or time runs out. '+ruleText(c)))
}
function rules(c){
 const fixed=['guard','survive','block'].includes(c.objective)
 return grid((c.format==='Boss'?intro('Boss encounter','The lead defender is marked.'):pick('card:objective','Objective',goals,c.objective,objectiveNames))+
   (fixed?intro('Five rounds','Hold until the end of round five.'):pick('card:limit','Round limit',range(c.objective==='control'?3:1,c.objective==='escape'?5:48),c.limit))+
   pick('card:levels','Partner levels',['Level 50','Original'],c.levels)+pick('card:items','Items',supplies,c.items))+
   toggle('card:blind','Blind format · hide both lineups until battle',c.blind)+
   (c.items.startsWith('Medicine')?note('The challenger receives three Potions, a Revive and an Ether for this match.'):'')+
   objectiveDetail(c)
}
function designBadge(c){
 return section(band(badgeArt(c.badge,114)+intro(c.badge.name+' Badge','Each challenger can win this community Badge once per card.')))+
 grid(input('badge:name','Badge name',c.badge.name,20)+Object.entries(badgeOptions).map(([key,opts])=>pick('badge:'+key,cap(key),opts,c.badge[key])).join(''))
}
function lines(c){
 return band(person(c.portrait,62)+intro('In your words','Speak to the challenger before the battle and after the result.'))+
  input('card:opening','Before the match',c.opening,100)+input('card:victory','When the challenger wins',c.victory,100)+
  input('card:loss','When the challenger loses',c.loss,100)
}
function tiles(c,tool){
 const b=c.map
 const controls=tabs({0:'Challenger',1:'Defender',...(needsMark(c.objective)?{goal:'Goal'}:{}),erase:'Erase'},String(tool),'marker')
 const buttons=b.tiles.map(t=>{
  const side=b.starts.findIndex(r=>r.includes(t.i))
  const mark=side!==-1?(side?'D':'C')+(b.starts[side].indexOf(t.i)+1):b.goal===t.i?'★':''
  const disabled=!valid(t)||t.kind==='lava'
  const name=['Column '+(t.x+1)+', row '+(t.z+1),t.kind,'height '+t.h,t.prop,mark,disabled&&'Unavailable for placement'].filter(Boolean).join(' · ')
  return btn('club:tile:'+t.i,mark||(disabled?'×':t.h),('cl-cell '+t.kind+(mark?' placed side'+side:'')),name,disabled?'disabled':'')
 }).join('')
 return group('Deployment & objective',controls+'<div class="cl-board">'+buttons+'</div>'+
  note('C marks challengers and D marks defenders, in starting order. '+(needsMark(c.objective)?'★ marks the goal. ':'')+'× marks blocked tiles and lava. Choose a numbered tile to place a marker. Numbers show elevation. Unplaced leads use automatic deployment.')+
  button('clearStarts','Clear starting tiles','Eraser'))
}
function field(app,c){
 const isStock=stock(c)
 const values=battlefields.map((_,i)=>i)
 const names=battlefields.map(m=>m.name)
 if(!isStock){values.unshift('');names.unshift(c.map.name+' · Editor')}
 return grid(pick('card:map','Battlefield',values,isStock?c.map.id:'',names)+
  pick('card:weather','Weather',weather,c.weather)+pick('card:night','Time of day',[false,true],c.night,['Day','Night']),3)+
  band(button('useMap','Use editor draft','Brush')+note('Open Game modes → Battlefield editor to paint terrain. The draft stays intact.'))+
  placeholder('field','Battlefield','cl-terrain')+tiles(c,app.club.marker)
}
export function editChallenge(app,tab='about',keep=false){
 const s=app.club,c=s.draft
 s.editTab=tab
 const parts={about,teams,rules,field:()=>field(app,c),badge:designBadge,lines}
 const text=parts[tab](c)
 const needs=requireWin(c)
 let solved=false
 try{solved=needs&&getBook(s.owner).solution?.id===cardId(c)}catch{}
 const caption=needs?(solved?'Test win recorded for this edition.':'Win this version in Test battle to enable sharing.'):'Open team · Playtest any time.'
 sheet(app,'edit',s.backCard?'Challenge me back':'Create Challenge',tabs(tabItems(c),tab,'edit')+text+
  '<div class="cl-save">'+ico(solved?'CircleCheck':needs?'Lock':'Save',16)+esc(caption)+'</div>',
  {width:810,eyebrow:c.format+' · Local draft',keep,foot:button('test','Test battle','Play')+button('share','Preview & share','Download','gold')})
 if(tab==='field')mount(app,'field',()=>previewField(c))
}
export function applyMap(c,raw,teams=false){
 const def=validateMap(raw)
 c.map=def.map
 c.night=def.night;c.weather=def.weather;c.objective=def.objective
 if(teams){
  c.format=def.objective==='boss'?'Boss':'Scenario'
  c.team=loaners(def.teams[1]);c.allies=loaners(def.teams[0])
  c.name=Array.from(c.map.name).slice(0,28).join('')
 }
 if(c.format==='Boss')c.objective='boss'
 if(!needsMark(c.objective))delete c.map.goal
 else if(c.map.goal==null)resetGoal(c)
 goalLimit(c)
}
export function useDraftMap(app,teams=false){
 let raw=app.editor
 if(!raw)try{raw=JSON.parse(localStorage.getItem('pwt-field-v1'))}catch{}
 requireRule(raw,'Paint a field in the Battlefield editor first. Use File → Create Challenge to bring it here.')
 applyMap(app.club.draft,raw,teams)
 keepDraft(app)
 editChallenge(app,'field')
}
export function create(app,source,confirmed=false){
 const s=app.club,b=getBook(s.owner)
 if(!confirmed&&b.draft){
  sheet(app,'replace','Start a new challenge?',note('This replaces your local challenge draft. Exported Challenge Cards, saved matches and the ordinary field editor are unaffected.'),
   {width:500,back:source==='back'?'outcome':source==='editor'?'exit':'home',foot:button('draft','Open draft','Pencil')+button('replace:'+source,'Start new','PlusCircle','gold')})
  return
 }
 s.backCard=source==='back'
 s.draft=newChallenge(s.owner,b.profile.portrait)
 s.marker='0'
 if(source==='editor')return useDraftMap(app,true)
 keepDraft(app)
 editChallenge(app)
}
export function builderChanged(app,root,key,value,typing=false){
 const c=app.club.draft
 if(root==='badge'){
  if(Object.hasOwn(c.badge,key))c.badge[key]=value
 }else switch(key){
  case 'format':applyFormat(c,value);break
  case 'map':if(value!==''){c.map=fromTemplate(+value);resetGoal(c)}break
  case 'objective':
   c.objective=value;goalLimit(c);resetGoal(c);app.club.marker='0';break
  case 'fixed':c.allies=value?loaners([25,6,9]):null;break
  case 'active':case 'revision':case 'portrait':case 'limit':c[key]=+value;break
  case 'night':c.night=value==='true';break
  case 'strategy':case 'author':case 'name':case 'opening':case 'victory':case 'loss':
  case 'items':case 'levels':case 'specialty':case 'blind':case 'weather':c[key]=value;break
  default:return
 }
 keepDraft(app)
 if(typing){
  const heading=app.modal.querySelector('.cl-id h3')
  if(heading&&key==='name')heading.textContent=value
  return
 }
 editChallenge(app,app.club.editTab,true)
}
function mark(app,what,i){
 const c=app.club.draft,b=c.map
 if(what==='marker')app.club.marker=i
 else if(what==='clearStarts')b.starts=[[],[]]
 else{
  const pick=app.club.marker,t=b.tiles[+i]
  if(!valid(t)||t.kind==='lava')return
  const row=b.starts.find(r=>r.includes(t.i))
  if(pick!=='erase'&&pick!=='goal'&&row!==b.starts[+pick]&&b.starts[+pick].length>=6)throw Error('Choose at most six tiles per team.')
  if(row)row.splice(row.indexOf(t.i),1)
  if(b.goal===t.i)delete b.goal
  if(pick==='goal')b.goal=t.i
  else if(pick!=='erase')b.starts[+pick].push(t.i)
 }
 keepDraft(app)
 editChallenge(app,'field',true)
}
export function challengeLink(app){
 const {draft,owner}=app.club
 const proof=getBook(owner).solution
 return publishable(draft,requireWin(draft)&&proof?.id===cardId(draft)?proof.tape:[])
}
function share(app){
 const s=app.club,c=s.draft
 const link=challengeLink(app)
 s.share=link
 sheet(app,'share','Your Challenge Card',placeholder('challenge','Challenge Card')+
  note('Share the PNG or link. Friends can play after finishing or skipping Oak’s opening lessons. The QR contains the whole challenge, including hidden teams.')+
  '<label class="cl-field"><span>Direct link</span><input readonly data-club="link" value="'+esc(link)+'"></label>',
  {width:790,back:'edit:'+s.editTab,eyebrow:c.name,foot:button('copy','Copy link','Book')+
   (s.backCard&&s.recent?button('attach','Add QR to result','PlusCircle'):'')+button('saveChallenge','Save PNG','Download','gold')})
 mount(app,'challenge',()=>challengePNG(c,link))
}
export async function buildAction(app,action,arg){
 const s=app.club
 switch(action){
  case 'new':return create(app,arg||'fresh')
  case 'replace':return create(app,arg,true)
  case 'draft':{
   s.draft=getBook(s.owner).draft;s.marker='0'
   requireRule(s.draft,'No saved draft found.')
   return editChallenge(app)
  }
  case 'edit':return editChallenge(app,arg)
  case 'useMap':return useDraftMap(app)
  case 'marker':case 'clearStarts':case 'tile':return mark(app,action,arg)
  case 'test':{
   validate(s.draft)
   s.open={card:structuredClone(s.draft),trial:true}
   return app.dispatch('club:visitor')
  }
  case 'share':return share(app)
  case 'copy':{
   const input=app.modal.querySelector('[data-club="link"]')
   input.focus();input.select()
   try{await navigator.clipboard.writeText(s.share);app.toast('Challenge link copied.')}
   catch{app.toast('Link selected. Choose Copy to share it.')}
   return
  }
  case 'saveChallenge':return saveImage(app,'challenge','Challenge-Card',s.share)
 }
}
