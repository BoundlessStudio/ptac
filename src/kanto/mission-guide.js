// The speaker can tell a story. The instructions below it come from the
// actual encounter, including its active branch, objective and rewards.
import {btn,ico,label,esc,artFace} from '../icons.js'
import {species} from '../roster.js'
import {complete,catalogByKey,passes} from '../story.js'
import {fieldTask} from './battle-advice.js'
import {goalTitle} from '../combat.js'
import {taskRules} from '../task-rules.js'
import {roundLimit} from '../objectives.js'
import {freeSpaces,rewardSpace,canBringBalls} from '../capacity.js'
import {compatible,findHelper,teachers} from '../traversal.js'
import {companionInfo} from '../field-cues.js'
import {landmarks,atPlace,flyRule} from './atlas.js'
import {gyms,honors,rocketLeads,leadProgress} from './progress.js'
import {localFor} from './requests.js'
import {requiredMove} from './travel.js'
import {giftId} from './rewards.js'

export function questTitle(c,q){
 if(q.objective==='defeat'&&q.wild){
  if(q.key==='flute')return canBringBalls(c,q)?'Catch or defeat Snorlax':'Defeat Snorlax'
  return canBringBalls(c,q)?'Catch or defeat every wild Pokémon':'Defeat all wild Pokémon'
 }
 if(q.objective==='rescue'&&q.traveler)return 'Free '+species[q.traveler].name+' and guide it to safety'
 if(q.objective==='capture')return taskRules(q).action.replace(/\.$/,'')
 if(q.objective==='control')return 'Hold the flag for 3 rounds'
 if(q.objective==='block')return 'Guard the blue gate for 5 rounds'
 if(q.objective==='siege'&&q.barrier)return 'Break the '+q.barrier+' barrier and the red beacon'
 if(q.objective==='boss'&&q.trial)return 'Defeat '+species[q.enemy[0]].name
 if(q.objective==='escape')return 'Reach the exit by the end of round '+roundLimit(q)
 if(q.objective==='duel'&&!q.tutorial&&!q.pairDrill)return 'Defeat the other team'
 return goalTitle(q)
}

export function firstTrialReward(c,q){
 const id=q.enemy[0],locked=!c.ending&&!q.post&&catalogByKey['legend'+id+'b']?.post
 return 'First win · '+q.trial.gift+'. '+(locked?'Become Champion, then win':'Win')+' the second trial to recruit '+species[id].name+'.'
}
export function questReward(c,q){
 if(!q.key||q.league!=null||complete(c,q)||q.tutorial&&!q.side)return ''
 const perks=[]
 // Story battles also pay off by opening the next stop. Call out the
 // second requirement where the Silph investigation and rival routes meet.
 if(q.coach!=null)perks.push('Challenge '+gyms[q.coach].name+' for the '+gyms[q.coach].badge+' Badge')
 if(q.key==='west')perks.push('Meet your rival in Cerulean City')
 if(q.key==='riverside')perks.push('Battle your rival aboard the S.S. Anne')
 if(q.key==='farewell')perks.push(rocketLeads.every(k=>complete(c,k))?'Meet your rival at Silph Co.':'Meet your rival at Silph Co. once Jenny has all three reports')
 if(q.key==='lift')perks.push('Open the way to the employees at Silph Co.')
 if(q.key==='gate')perks.push('Challenge your rival on Victory Road')
 if(q.key==='summit')perks.push('Enter the Pokémon League at Indigo Plateau')
 if(q.key==='fossils')perks.push('Try fossil restoration at Cinnabar Lab')
 if(q.gymId!=null){
  const g=gyms[q.gymId]
  perks.push(g.badge+' Badge','TM · '+g.tm)
 }
 if(q.partner)perks.push(species[giftId(c,q)].name+' can join your team.')
 if(q.pick)perks.push('Choose '+(q.key==='fossilLab'?'the Helix or Dome Fossil':q.pick.map(id=>species[id].name).join(' or '))+'.')
 if(q.trial&&!q.trial.joined)perks.push(q.trial.previous?species[q.enemy[0]].name+' can join without a Poké Ball.':firstTrialReward(c,q))
 if(q.tech)perks.push('Learn '+passes[q.tech]+' for travel.')
 if(q.keyItem)perks.push(q.keyItem)
 if(q.key==='flute')perks.push('Open both shortcuts on Routes 12 and 16.')
 if(q.gift)perks.push(q.gift)
 if(q.side&&!q.edict&&!q.gift&&!q.partner&&!q.pick)perks.push('Great Ball')
 const org=q.gymId!=null?'League':q.org
 if(org){
  const points=Math.min(q.points||2,(c.commitment===org?40:39)-c.bond[org])
  if(points>0)perks.push(org+' +'+points)
 }
 return perks.map((v,i)=>i<perks.length-1&&!v.endsWith(' Co.')?v.replace(/\.$/,''):v).join(' · ')
}

function localPrize(c,q){
 if(!q.local||complete(c,q))return ''
 const count=localFor(q.local).filter(job=>complete(c,job)).length
 const goal=count===2?'Last local job!':'After all three local jobs'
 return '<p class="task-local"><b>'+goal+'</b> '+esc(honors[q.local])+'</p>'
}
// The return battle may already be available by the time a player makes
// their first pick. Count requests and Badges in the same way as the lock.
export function choiceHint(c,q){
 const fossil=q.key==='fossilLab'
 const next=catalogByKey[fossil?'fossilB':'spar2']
 const left=fossil?localFor(next.honor).filter(job=>!complete(c,job)).length:next.min-c.badges.length
 const quest='“'+next.title+'”'
 const reason=fossil?'restore the second fossil':'recruit the second partner'
 if(left<=0)return 'After you choose, try '+quest+' here to '+reason+'.'
 const need=fossil?'Complete '+left+' more request'+(left===1?'':'s')+' in Pewter City':
  'Earn '+left+' more Badge'+(left===1?'':'s')
 return need+'. Then win '+quest+' '+atPlace(landmarks[next.place])+' to '+reason+'.'
}
// Use the player's task as the heading. A navigation label above the
// same instruction made simple goals look like two separate steps.
export function questHeading(c,q,plan=taskRules(q,canBringBalls(c,q))){
 if(q.traveler||q.tutorial==='duel'||q.tutorial==='relay'||q.pairDrill)return questTitle(c,q)
 const end=plan.action.indexOf('. ')
 return end<0?plan.action:plan.action.slice(0,end+1)
}
export function questGuide(c,q,brief=false,icon='Flag'){
 const canCatch=canBringBalls(c,q),plan=taskRules(q,canCatch)
 const title=questHeading(c,q,plan),gift=brief&&q.trial?'':questReward(c,q)
 const issue=rewardSpace(q)>freeSpaces(c)&&!complete(c,q)?'Make room in PC Storage before you start.':
  !canCatch&&!brief?(freeSpaces(c)?'No Poké Balls left. Visit a Poké Mart before you go.':'PC Storage is full. Make room for a catch before leaving.'):''
 const line=(kind,text,tag)=>text?'<p class="task-'+kind+'">'+(tag?'<b>'+tag+'</b> ':'')+esc(text)+'</p>':''
 const action=q.traveler?companionInfo({npc:true,id:q.traveler,escort:true},esc(plan.action)):
  line('action',title.endsWith('.')&&plan.action.startsWith(title)?plan.action.slice(title.length).trim():plan.action)
 const header='<h3>'+ico(icon,17)+esc(title)+'</h3> '
 const tip=brief&&q.league!=null?(c.ending?'Your League kit must last all five rematches.':
  'Use items from your Bag in battle and heal between matches. You can’t restock during the run.'):canCatch&&plan.tip
 return '<section class="task-guide" data-goal="'+q.objective+'">'+header+
  action+line('tip',tip,'Tip')+line('loss',plan.loss)+line('gift',gift,'Reward')+localPrize(c,q)+line('issue',issue)+'</section>'
}

// The story and invitation are snapshots. During a battle the marker,
// HP, turns left and rescue stage come from the current field instead.
export function activeGuide(b){
 const {title,progress,next,help,loss}=fieldTask(b)
 return '<section class="task-guide" data-live-goal="'+esc(b.objective)+'">'+label('In battle'+(progress?' · '+progress:''))+
  '<h3>'+ico('Flag',17)+esc(title)+'</h3>'+
  [next===title+'.'?'':next,help,loss].filter(Boolean).map(text=>'<p>'+esc(text)+'</p>').join('')+'</section>'
}

export function reportChips(c,back=''){
 return '<div class="k-case-leads">'+rocketLeads.map(k=>{
  const q=catalogByKey[k],place=landmarks[q.place].name
  if(complete(c,q))return '<span class="cleared">'+ico('CircleCheck',16)+'<span class="task-access">Done · </span>'+esc(place)+'</span>'
  return btn('mission:'+k+(back?':'+back:''),ico('Search',16)+esc(place)+ico('ChevronRight',14),'mini','Investigate · '+place)
 }).join('')+'</div>'
}
export function caseStatus(c,q,back='world'){
 if(q.key!=='raid'&&q.key!=='lift')return ''
 return '<section class="task-check">'+label('Team Rocket investigation')+'<p>'+esc(leadProgress(c,q.key==='lift'))+'</p>'+reportChips(c,'mission:'+q.key+':'+back)+'</section>'
}

export function missingMove(c,p){
 if(p.id==='indigo'&&c.badges.length===8&&!complete(c,'summit'))p=landmarks.victory
 if(p.id==='victory'&&c.badges.length<8)return ''
 const k=requiredMove(c,p)
 return passes[k]&&(!c.opened.includes(p.id)||k==='swim')?k:''
}
// Can live inside a button. The player can have a helper before earning
// the field move, or have earned the move without owning a helper.
export function helperNote(c,k,showSource=false,inList=false){
 if(!passes[k])return ''
 const helper=compatible(c,k),inPC=helper&&!c.order.some(i=>c.box[i]===helper)
 const ready=c.techniques.includes(k)
 const q=catalogByKey[teachers[k]]
 const source=showSource&&!ready?'<small>Finish “'+esc(q.title)+'” · '+landmarks[q.place].name+'</small>':''
 const row=helper?artFace(helper,36)+'<span>'+ico('CircleCheck',15)+' '+esc(helper.nickname||species[helper.id].name)+(inPC?' (PC)':'')+
  ' can help with '+passes[k]+'.</span>':'<span>'+ico('Search',15)+' '+esc(findHelper(k))+'</span>'
 const help=(k==='fly'?'<small>'+flyRule+'</small>':'')+(inList?'':'<small>Pokémon in your PC can help. No battle move slot needed.</small>')
 return '<span class="task-helper">'+source+'<span>'+row+'</span>'+help+'</span>'
}
