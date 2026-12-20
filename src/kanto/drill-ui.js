import {drills,drillKeys,practiceField,practiceChoice,exercise} from './drills.js'
import {markLesson,lessonKnown} from './preferences.js'
import {btn,label,esc,ico,artFace} from '../icons.js'
import {person} from '../portraits.js'
import {active} from '../combat.js'

const firstLab=c=>drillKeys.find(k=>!lessonKnown('lab-'+k))||drillKeys[Math.min(c.badges.length,4)]
export const labLink=c=>btn('labList',ico('FlaskConical',17)+'Practice with Oak · '+drills[firstLab(c)].title+ico('ChevronRight',16),'k-continue')
export function labList(app){
 const first=firstLab(app.c)
 const list=drillKeys.map((k,i)=>{
  const d=drills[k],seen=lessonKnown('lab-'+k)
  return btn('labOpen:'+k,artFace(d.team[0],47)+'<span>'+label((i+1)+' / 5'+(seen?' · Practiced':k===first?' · Try this next':''))+
   '<b>'+d.title+'</b><small>'+d.lesson+'</small></span>'+ico(seen?'CircleCheck':'ChevronRight',18),'k-task')
 }).join('')
 app.dialog('labList','Try it on the field','<p>Try one move at a time with my Pokémon. You can repeat a turn, leave or save your progress here. Your party and Bag stay as they are.</p><div class="k-list">'+list+'</div>',
  {label:'Professor Oak · Optional practice',width:610,back:'oak',foot:btn('world','Back to Kanto','gold')})
}

export function showDrill(app){
 const {lab}=app.ctx,b=app.b,e=exercise(b,lab)
 const i=drillKeys.indexOf(e.key)
 if(e.done)markLesson('lab-'+e.key)
 app.auto=false;app.mode='none'
 app.hud.innerHTML='';app.float.innerHTML=''
 app.battleMusic()
 const choices=e.choices.map(k=>btn('labUse:'+k.action,'<b>'+k.label+'</b><small>'+k.detail+'</small>','lab-choice')).join('')
 const result=e.done?btn('labOpen:'+lab.key,ico('RotateCcw',15)+'Try again','secondary')+
   (e.next?btn('labOpen:'+e.next,'Next exercise'+ico('ArrowRight',15),'gold'):btn('labExit','Finish practice','gold')):''
 const speaker='<div class="lab-voice">'+person(0,64)+'<p>'+esc(e.message)+'</p></div>'
 const current=b.units.map(u=>'<span class="'+(active(b)===u?'current':'')+'">'+artFace(u,34)+'<span><b>'+esc(u.name)+'</b><small>'+u.hp+' / '+u.max+' HP</small></span></span>').join('')
 const status=b.casts.length?'Solar Beam · '+(b.casts[0].at-b.time)+' ticks':b.units[0].status.recharge?'Recharge':e.done?'Result':'Your choice'
 const header='<div class="lab-board">'+current+'<span class="lab-clock">'+ico('Clock',16)+'<span><b>'+status+'</b><small>Tick '+e.time+'</small></span></span></div>'
 app.dialog('drill',e.title,header+speaker+'<div class="lab-choices">'+(choices||result)+'</div>',{
  cls:'oak-practice',back:'labExit',label:'Professor Oak · '+(i+1)+' / '+drillKeys.length,width:674})
 app.stage.covered=false
 app.stage.cells('none',[],-1,[],{lessonCell:e.done||b.casts.length?undefined:b.units[1-active(b).side].i})
 app.stage.layout()
}

export async function labAction(app,cmd,key){
 if(cmd==='labList'&&app.home&&!app.c.league&&['oak','oakLessons'].includes(app.page))return labList(app)
 if(cmd==='labOpen'&&drillKeys.includes(key)&&(app.home&&app.page==='labList'||app.page==='drill'&&app.ctx.lab)){
  const {b,ctx}=practiceField(key)
  app.preview=null;app.resume=null
  return app.start(b,ctx)
 }
 if(app.page!=='drill'||app.home||app.acting||!app.ctx.lab)return
 if(cmd==='labExit'){
  app.stage.rehearsal=false
  app.world()
  return labList(app)
 }
 if(cmd==='labUse'&&exercise(app.b,app.ctx.lab).choices.some(opt=>opt.action===key)){
  app.modalState(false);app.modal.innerHTML='';app.page=''
  await app.execute(()=>practiceChoice(app.b,app.ctx.lab,key))
  if(!app.page&&!app.acting&&!app.home)showDrill(app)
 }
}
