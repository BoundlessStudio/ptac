import {btn,ico,label,esc,artFace} from '../icons.js'
import {person} from '../portraits.js'
import {guilds,complete} from '../story.js'
import {record} from '../campaign.js'
import {party,fit,needsCare} from './care.js'
import {pendingChoice,worldOpen} from './progress.js'
import {signals} from './silph.js'
import {claimFeat,fieldCallAvailable,fieldCall,fieldMedicine,milestoneStates} from './milestones.js'

export function fieldServices(c,p,links){
 if(p.id==='forest'&&!c.feats?.includes('medic'))links.push(['fieldMedicine','HandHeart','Injured Nidoran'])
 if(fieldCallAvailable(c))links.push(['rescueCall','HeartPulse','Call Rescue'])
}
const title=m=>m.claimed?'Collected':m.available?'+1 '+m.org:m.done?'At rank limit':'In progress'
export function featPanel(c,interactive){
 const list=milestoneStates(c)
 const ready=list.filter(m=>m.available).length
 const total=list.filter(m=>m.done).length
 const groups=Object.keys(guilds).map(org=>{
  const feats=list.filter(m=>m.org===org).sort((a,b)=>b.available-a.available||a.claimed-b.claimed)
  const rows=feats.map(m=>{
   const action=m.available&&interactive?btn('claimFeat:'+m.key,'Claim +1','mini','Claim '+org+' reputation'):''
   return '<div class="feat-row'+(m.done?' met':'')+'">'+ico(m.done?'CircleCheck':guilds[org][0],17)+
    '<div>'+label(title(m))+'<p>'+esc(m.label)+'</p></div>'+action+'</div>'
  }).join('')
  return '<section><h3>'+org+'</h3>'+rows+'</section>'
 }).join('')
 const status=signals[c.commitment]
 const signal=status?'<div class="k-recognition">'+label('Silph network · '+c.commitment)+'<p>'+esc(status.benefit)+'</p>'+
  (complete(c,'silphTest')?'<small>'+ico('Check',14)+status.title+' complete</small>':btn('mission:silphTest',status.title,'mini'))+'</div>':''
 return signal+'<div class="k-block feat-head"><h3>Milestones · '+total+' / '+list.length+'</h3><small>'+
  (ready?(interactive?'Ready to claim · '+ready:'Return to the map and open Journal → Reputation to claim '+ready):'One reputation point each')+'</small></div>'+
  '<div class="feat-grid">'+groups+'</div>'
}
export function featCount(c){
 if(!worldOpen(c)||c.league)return 0
 return milestoneStates(c).filter(m=>m.available).length
}
export function milestoneAction(app,cmd,key){
 const c=app.c
 if(!app.home||!worldOpen(c)||c.league||c.puzzle||pendingChoice(c))return false
 switch(cmd){
  case 'milestoneList':{
   if(app.page!=='journal'||app.jtab!=='groups')break
   const button=app.modal.querySelector('[data-act^="claimFeat:"]')
   button?.scrollIntoView({block:'center'});button?.focus({preventScroll:true})
   break
  }
  case 'claimFeat':{
   if(app.page!=='journal'||app.jtab!=='groups')break
   const taken=claimFeat(c,key)
   if(!taken)break
   const message=taken.join(' · ')
   record(c,message);app.save()
   const y=app.modal.querySelector('.dialog-body').scrollTop
   app.journal('groups')
   app.modal.querySelector('.dialog-body').scrollTop=y
   app.toast(message)
   break
  }
  case 'fieldMedicine':{
   if(c.place!=='forest'||c.feats?.includes('medic'))break
   app.dialog('fieldMedicine','A thorn in the grass',
    '<div class="region-title">'+artFace(29,60)+'<p>A small Nidoran has caught her paw on a thorn. Joy can free her if you spare a Potion. She’ll return to her family.</p></div><p>Potions in your Bag · '+(c.bag.Potion||0)+'</p>',
    {back:'world',label:'Viridian Forest · Rescue',width:480,foot:btn('world','Later','secondary')+btn('helpNidoran','Give one Potion','gold','',c.bag.Potion?'':'disabled')})
   break
  }
  case 'helpNidoran':{
   if(app.page!=='fieldMedicine'||!fieldMedicine(c))break
   record(c,'Nidoran is back with her family in Viridian Forest.');app.save();app.audio.fx('heal')
   app.dialog('reunited','Back with her family','<div class="region-title">'+person(2,66)+'<p>She hopped straight into the grass! Look, her brother has been waiting under that leaf the whole time.</p></div>',
    {width:445,label:'Rescue milestone',back:'world',foot:btn('journal:groups','View reputation','gold')})
   break
  }
  case 'rescueCall':{
   if(!fieldCallAvailable(c))break
   const back=app.page==='brief'&&app.preview?'returnBrief':'world'
   const team=party(c),hurt=team.filter(needsCare).length,fainted=team.filter(m=>!fit(m)).length
   const detail=!fainted?'':fainted===hurt?' after fainting':', including '+fainted+' who fainted'
   const summary=hurt?hurt+' of '+team.length+(hurt===1?' needs':' need')+' care'+detail+'.':'Your whole party is healthy.'
   app.dialog('rescueCall','Call for field care?', '<div class="region-title">'+person(2,68)+'<p>My team can heal your party here for free, including fainted partners. The Silph line is available once a day. Time will stay the same.</p></div><p>'+summary+'</p>',
    {back,label:'Nurse Joy · Rescue line',width:460,foot:btn(back,'Cancel','secondary')+btn('callJoy','Heal party','gold','',hurt?'':'disabled')})
   break
  }
  case 'callJoy':{
   if(app.page!=='rescueCall'||!fieldCall(c))break
   record(c,'Nurse Joy healed your party over the Silph line.')
   app.audio.fx('heal')
   if(app.previous==='returnBrief'&&app.preview){app.save();app.brief(app.preview)}
   else app.world()
   app.toast('Party healed. Rescue line available tomorrow.')
   break
  }
  default:return false
 }
 return true
}
