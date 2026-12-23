import {btn,ico,ib,esc,artFace,pad,label} from '../icons.js'
import {species,getLearn} from '../roster.js'
import {smallMove} from '../ui.js'
import {person} from '../portraits.js'
import {helperNote} from './mission-guide.js'
import {passes} from '../story.js'
import {guideFor} from '../traversal.js'
import {pinTrail} from '../trails.js'
import {record} from '../campaign.js'
import {landmarks,whereabouts} from './atlas.js'
import {ferryWait,worldOpen} from './travel.js'
import {pendingChoice} from './progress.js'
import {storeTMs,buyTM,tmPrice,ownedTMs,tmFor} from './care.js'
import {discoveries,discoveriesAt,found,revisit,homeLetter,discoveryStory,discoveryLock,discoveryReward,claimDiscovery,galleries,quarryView,quarryMove,harborSpecies} from './discoveries.js'

const arrow=ico('ChevronRight',15)
const thumb=k=>({porch:'Heart',album:'Medal',hedge:'Trees',bugs:'Bug',bark:'TreePine',dance:'Moon',shaft:'Pickaxe',amber:'Gem',lantern:'Ball',pool:'Droplets',pier:'Waves',buoy:'Sailboat',vein:'Gem',memorial:'Flower2',chime:'Ghost',leaves:'Leaf',quick:'Clock',quiet:'PawPrint',channel:'Waves',tide:'Droplets',records:'FlaskRound',notes:'Book',relay:'Mountain',echo:'Orbit',log:'Book'}[k]||'Footprints')
export function discoveryLinks(c,p,links){
 const ids=discoveriesAt(p.id)
 if(!ids.length)return
 const ready=ids.filter(k=>!found(c,k)&&!discoveryLock(c,k)).length
 links.push(['discoveries',p.id==='pallet'?'Heart':'Compass',(p.id==='pallet'?'Visit home':'Discoveries')+(ready?' · '+ready+' ready':'')])
}
export function portLine(c,p){
 if(!['vermilion','islet','cinnabar'].includes(p.id))return ''
 return '<div class="port-time">'+ico('Sailboat',16)+'<span>Next ferry · '+pad((c.hour+ferryWait(c.hour))%24)+':00'+
  (p.id==='vermilion'?' · '+species[harborSpecies(c)].name+' tide':'')+'</span></div>'
}
function card(c,k,remote){
 const d=discoveries[k],p=landmarks[d.place],done=found(c,k)
 const lock=done?'':discoveryLock(c,k)
 const status=remote?p.name:done?'Collected':lock?d.move?passes[d.move]:'Field note':d.move?'Use '+passes[d.move]:'Ready'
 const detail=lock||discoveryReward(k)
 const body='<i>'+ico(done?'CircleCheck':thumb(k),20)+'</i><span>'+label(status)+'<b>'+d.title+'</b><small>'+esc(detail)+'</small></span>'
 const style='k-task'+(done?' cleared':lock?' unavailable':'')
 return btn(remote&&c.place!==d.place?'locate:'+d.place:'discovery:'+k,body+arrow,style)
}
export function revisitsPanel(c){
 const ready=revisit(c)
 const places=Object.keys(discoveries).filter(k=>c.visited.includes(discoveries[k].place))
 const blocked=places.filter(k=>!found(c,k)&&!ready.includes(k))
 const list=keys=>'<div class="k-list">'+keys.map(k=>card(c,k,true)).join('')+'</div>'
 return '<h3 class="k-block">Ready now · '+ready.length+'</h3>'+(ready.length?list(ready):'<p>Explore a new location or finish a field note to see more here.</p>')+
  (blocked.length?'<h3 class="k-block">Come back later</h3>'+list(blocked):'')+
  '<h3 class="k-block">Collected · '+(c.discoveries?.length||0)+' / '+Object.keys(discoveries).length+'</h3>'+list(c.discoveries||[])
}
function local(app){
 const c=app.c,p=whereabouts(c)
 const letter=homeLetter(c)
 const header=p.id==='pallet'?'<div class="post-letter">'+label('A note from Mom')+'<p>'+esc(letter.mom)+'</p></div><div class="region-title">'+person(0,62)+'<div>'+label('Professor Oak')+'<p>'+letter.oak+'</p></div></div>':''
 app.dialog('discoveries',p.id==='pallet'?'Welcome home':'Local discoveries',
  header+portLine(c,p)+discoveriesAt(p.id).map(k=>card(c,k,false)).join('')+
  '<p class="note">Wild catches count when you win or return safely. Pick up each reward once at its location.</p>',
  {label:p.name,width:535,back:'world',foot:btn('revisit',ico('MapPinned',18)+'Places to revisit','secondary')})
}
function detail(app,k){
 const c=app.c,d=discoveries[k],done=found(c,k),lock=done?'':discoveryLock(c,k)
 const action=k==='shaft'?'Enter mine':d.move?'Use '+passes[d.move]:k==='memorial'?'Lay a flower':'Collect'
 const note=k==='buoy'?'<p>Featured until '+pad((c.hour-c.hour%6+6)%24)+':00 · '+species[harborSpecies(c)].name+'</p>':
  k==='lantern'&&!done?'<p>The miners lend you one Dusk Ball per outing until you collect your reward.</p>':''
 const gates=k==='relay'?['strength','flash']:d.move?[d.move]:[]
 const missing=gates.filter(g=>!guideFor(c,g))
 const guide=done?'':gates.map(g=>helperNote(c,g,missing.includes(g))).join('')
 const prior=d.requires&&!found(c,d.requires)||k==='log'&&!found(c,'echo')
 const actionHint=!done&&!prior&&!missing.length&&d.goal?'<p class="note">'+(lock?
  (['chime','echo','relay'].includes(k)?'Win the expedition to earn the note.':'Keep the catch by winning or using Run to return safely.')+
   ' Then come back here and choose Collect.':'You earned this field note. Choose Collect to take the reward.')+'</p>':''
 const icon=d.trail?artFace(d.trail,67):'<i>'+ico(thumb(k),30)+'</i>'
 const reward='<div class="field-bounty">'+icon+'<span>'+label(done?'Collected':'One-time reward')+'<b>'+discoveryReward(k)+'</b></span></div>'
 const foot=done?btn('discoveries','Back to discoveries','secondary'):lock?(prior?btn('revisit','Places to revisit','secondary'):missing.length?btn('journal:moves','Field moves','secondary'):d.goal?btn('explore','Wild expedition','secondary'):btn('revisit','Places to revisit','secondary')):btn(k==='shaft'?'mine':'collectFind:'+k,action,'gold')
 app.discoveryKey=k
 app.dialog('discovery',d.title,reward+'<p>'+esc(lock||discoveryStory(c,k))+'</p>'+note+guide+actionHint,{label:whereabouts(c).name,width:485,back:'discoveries',foot})
}
function mine(app){
 const c=app.c,s=quarryView(c),g=galleries[s.stage]
 if(!g)return app.dialog('mine','Both plates are down','<p>The old cart rolls out into sunlight. From now on, you can take the tunnel to Route 5 from either side.</p>',{label:'Mt. Moon',back:'discoveries',width:445,foot:btn('collectFind:shaft','Open the passage','gold')})
 const tiles=Array.from(g.rows.join(''),(t,i)=>'<div class="k-square '+(t==='#'?'wall':'road')+'">'+
   (i===s.rock?ico('Pickaxe',24):i===g.plate?ico('Target',22):'')+'</div>').join('')
 const arrows=['left','up','down','right'].map(dir=>ib('quarry:'+dir,'Arrow'+dir[0].toUpperCase()+dir.slice(1),'Push '+dir,'mini')).join('')
 app.dialog('mine','The miners’ passage','<p>Use Strength to roll the boulder onto the marked plate. Your progress is saved after each push.</p><div class="k-board">'+tiles+'</div><div class="k-control">'+arrows+'</div>',
  {width:456,label:'Mt. Moon · Chamber '+(s.stage+1)+' of 2',back:'discoveries',foot:btn('quarry:reset','Reset both rooms','secondary')+btn('discoveries','Leave mine','secondary')})
}
function department(app,pick){
 const c=app.c
 const title='Celadon Department Store'
 const wallet='TM counter · '+c.coins.toLocaleString('en-CA')+' ₽'
 const known=k=>ownedTMs(c).includes(k)
 if(pick&&storeTMs.includes(pick)){
  const price=tmPrice(c,pick),can=m=>tmFor(m.id,pick)&&!getLearn(m).includes(pick)
  const able=c.order.map(i=>c.box[i]).filter(can),others=c.box.filter(can).length-able.length
  app.shopTM=pick
  app.dialog('departmentItem',pick,'<div class="move-row">'+smallMove(pick)+'</div><h3 class="k-block">Ready to learn</h3><div class="move-users">'+
   (able.map(m=>'<span>'+artFace(m,35)+esc(m.nickname||species[m.id].name)+'</span>').join('')||'No new learners in the party.')+
   '</div><p>'+others+' in PC Storage. You can teach this TM to future partners too.</p><p class="note">Teach from Party → Moves. Use the Move Reminder to choose which four moves to equip.</p>',
   {width:500,back:'department',label:wallet,foot:btn('department','Back','secondary')+btn('payTM:'+pick,known(pick)?'Owned':'Buy · '+price+' ₽','gold','',known(pick)||c.coins<price?'disabled':'')})
  return
 }
 const stock=storeTMs.map(k=>btn('reviewTM:'+k,'<span class="move-row">'+smallMove(k)+'</span><strong>'+(known(k)?'Owned':tmPrice(c,k)+' ₽')+'</strong>'+arrow,'tm-stock')).join('')
 app.dialog('department',title,'<p>Buy a TM once. You can use it again for any Pokémon that can learn the move.</p>'+stock,
  {label:wallet,back:'world',width:640,foot:btn('shop',ico('ShoppingBag',16)+'Regular supplies','secondary')+btn('team','Party','gold')})
}

export function discoveryAction(app,cmd,key){
 const c=app.c
 if(!app.home||!worldOpen(c)||c.league||pendingChoice(c)||c.puzzle)return false
 switch(cmd){
  case 'revisit':app.dialog('revisit','Places to revisit',revisitsPanel(c),{label:'Field journal · Discoveries',back:'world',width:760});break
  case 'discoveries':local(app);break
  case 'discovery':if(landmarks[discoveries[key]?.place]?.id===c.place)detail(app,key);break
  case 'mine':case 'quarry':{
   if(c.place!=='moon'||!guideFor(c,'strength')||found(c,'shaft'))break
   if(cmd==='quarry'&&(app.page!=='mine'||!quarryMove(c,key))){app.toast('The wall blocks that push.');break}
   app.save();mine(app);break
  }
  case 'collectFind':{
   if(app.discoveryKey!==key||app.page!==(key==='shaft'?'mine':'discovery'))break
   if(!claimDiscovery(c,key)){app.toast('Check your Bag and return to this discovery.');break}
   const d=discoveries[key]
   record(c,d.title+' · '+discoveryReward(key));app.save();app.audio.fx('heal')
   const target=d.trail
   if(target&&target!==c.trail){
    const prior=c.trail?'This will replace your '+species[c.trail].name+' pin. Your clues will be kept.':'Follow this trail from the Pokédex at any time.'
    app.dialog('fieldTrail',d.title,artFace(target,72)+'<p>All clues found. Track '+species[target].name+' to find it on the next unscouted outing in its habitat.</p><p>'+prior+'</p>',
     {label:discoveryReward(key),width:450,back:'discoveries',foot:btn('discoveries','Later','secondary')+btn('fieldPin:'+key,'Track '+species[target].name,'gold')})
   }else{local(app);app.toast(discoveryReward(key))}
   break
  }
  case 'fieldPin':{
   const target=discoveries[key]?.trail
   if(app.page==='fieldTrail'&&key===app.discoveryKey&&target&&found(c,key)&&target!==c.trail&&pinTrail(c,target))app.world()
   break
  }
  case 'department':case 'reviewTM':case 'payTM':{
   if(c.place!=='celadon')break
   if(cmd==='payTM'){
    if(app.page!=='departmentItem'||app.shopTM!==key||!buyTM(c,key))break
    record(c,'Celadon · Bought TM '+key+'.');app.save();app.toast('TM '+key+' added to Party → Moves.')
   }
   department(app,cmd==='reviewTM'?key:null);break
  }
  default:return false
 }
 return true
}
