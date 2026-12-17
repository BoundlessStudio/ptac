import {beaconGuard,alive,unit,where,footprint,occupant,gap,fronts,timeline,goalTitle} from './combat.js'
import {valid,dist} from './boards.js'
import {encounter,contract,need,revealExpedition} from './campaign.js'
import {threatMap,incoming} from './planning.js'
import {ico,btn,ib,artFace,esc,label,weatherIcon,facingArrow} from './icons.js'
import {cameraBar,tileInfo} from './ui.js'

export const squad=b=>alive(b).filter(u=>!u.side&&!u.npc)
export const lineup=b=>squad(b).map(({uid,i,dir})=>({uid,i,dir}))
export const canArrange=app=>app.b&&app.ready&&!app.home&&!app.acting&&!app.b.end&&!app.b.actions&&!app.b.units.some(v=>v.moved)
 &&!!contract(app.c,app.ctx)&&app.b.round===1&&!app.b.practice

// Each unit may start in the home columns or on a designated initial
// anchor. A swap must be legal at both ends.
export function placement(b,u,t,initial){
 if(!u||!t||u.side||u.npc||u.reserve||!u.hp||t.i===u.i)return
 const partner=occupant(b,t,u)
 if(partner&&(partner.side||partner.npc||partner.i!==t.i))return
 const check=(actor,anchor)=>{
  if(anchor.x>3&&!initial.some(p=>p.i===anchor.i))return false
  if(!valid(anchor)||anchor.kind==='lava'||anchor.i===b.goal)return false
  if(['control','rescue'].includes(b.objective)&&dist(anchor,b.tiles[b.goal])<=1&&!initial.some(v=>v.uid===actor.uid&&v.i===anchor.i))return false
  return true
 }
 if(!check(u,t)||partner&&!check(partner,where(b,u)))return
 return partner?[{uid:u.uid,i:t.i},{uid:partner.uid,i:u.i}]:[{uid:u.uid,i:t.i}]
}
export function applyLineup(b,changes){
 for(const p of changes)Object.assign(unit(b,p.uid),p)
}

const formChoice=(u,id)=>btn('formPick:'+u.uid,artFace(u,50)+'<i></i>','form-partner'+(u.uid===id?' selected':''),'Place '+u.name,'aria-pressed="'+(u.uid===id)+'"')
const canUndo=f=>f.history.length?'':'disabled'
function drawTray(app){
 const b=app.b,f=app.formation,u=unit(b,f.id)
 const nearby=alive(b).filter(v=>v!==u&&!v.side&&gap(b,u,v)===1)
 const links=[]
 if(b.fieldLimit&&b.objective==='guard')links.push(beaconGuard(b)?'Beacon · ½ damage':'Beacon exposed')
 if(nearby.some(v=>v.passive==='Mender'))links.push('Mender')
 if(nearby.some(v=>v.passive==='Synchrony'))links.push('Synchrony')
 if(u.bond>=35&&nearby.some(v=>v.bond>=35))links.push('Friendship +10%')
 const threatened=f.enemies.filter(({reach})=>footprint(b,u).some(p=>reach.has(p.i))).length
 const initiative=timeline(b,Math.min(alive(b).length,6))
 return `<section class="formation-view" aria-label="Arrange your party">
 <div class="formation-head panel"><div>${label('Formation · '+b.weather)}<h2>${esc(b.name)}</h2></div>
 <div class="formation-rule">${ico('Flag',18)} ${esc(goalTitle(b))}</div>
 <p>Choose a portrait, then a blue tile. Tap a teammate to swap.</p></div>
 <div class="form-order panel">${label('First turns')}<div>${initiative.map(({uid,tick})=>{
  const v=unit(b,uid)
  return `<span class="${v.side?'rival':''}" title="${esc(v.name)}">${artFace(v,33)}<small>${tick?'+'+tick:'First'}</small></span>`
 }).join('')}</div></div>
 ${btn('formCancel',ico('ChevronLeft',18)+'Back','secondary form-back')}
 ${cameraBar(app)}
 <div class="formation-tray panel">
 <div class="form-selection"><b>${esc(u.name)}</b><small>${u.speed} Speed · ${u.hp} HP</small>
 <small class="form-risk ${threatened?'at-risk':''}">${ico(threatened?'Eye':'ShieldCheck',14)} ${threatened?'In reach of '+threatened+(threatened===1?' foe':' foes'):'Clear of direct attacks'}</small></div>
 <div class="form-middle"><div class="form-portraits">${squad(b).map(v=>formChoice(v,u.uid)).join('')}</div>
 <div class="form-contact">${links.length?links.join(' · '):'Choose a blue starting tile'}</div></div>
 <div class="form-tools">
 ${btn('formFace',facingArrow(u.dir)+fronts[u.dir],'mini','Change facing')}
 ${btn('formUndo',ico('Undo2',16)+'Undo','mini','Undo placement',canUndo(f))}
 ${btn('formStart',ico('Ball',19)+'Battle','gold')}</div>
 </div><div class="tile-info" id="formTerrain"></div></section>`
}

export const formationScreens={
 async formOpen(){
  const home=this.home,ctx=home?this.preview:this.ctx
  if(home){
   if(this.page!=='brief'||!ctx)return
   const q=contract(this.c,ctx)
   if(!q||q.region!==this.c.region||need(this.c,q))return
   if(ctx.expedition){
    revealExpedition(this.c,q)
    this.save()
   }
  }else if(!canArrange(this))return
  const b=home?encounter(this.c,ctx,this.settings.difficulty):structuredClone(this.b)
  const f=this.formation={home,ctx,from:this.b,original:lineup(b),id:squad(b)[0].uid,history:[]}
  this.seq++;this.auto=false;clearTimeout(this.autoTimer)
  this.acting=true;this.ready=false;this.hover=null;this.target=null;this.page=''
  this.modalState(false);this.hideViewer?.();this.b=b
  this.modal.replaceChildren();this.hud.replaceChildren();this.float.replaceChildren()
  this.audio.setScene('prep',this.c.region)
  await this.stage.bind(b)
  if(this.formation!==f)return
  this.ready=true;this.acting=false
  this.formPaint()
 },
 formPaint(){
  const f=this.formation,b=this.b,u=unit(b,f.id)
  this.kbd=u.i
  f.choices=new Map()
  for(const t of b.tiles){
   const step=placement(b,u,t,f.original)
   if(step)f.choices.set(t.i,step)
  }
  f.enemies=alive(b).filter(v=>v.side).map(v=>({v,reach:threatMap(b,v,false)}))
  f.orders=incoming(b)
  this.stage.selected=u.uid
  for(const a of this.stage.models.values())this.stage.hp(a)
  this.hud.innerHTML=drawTray(this)
  this.formRedraw()
 },
 formRedraw(){
  const b=this.b,f=this.formation,u=unit(b,f.id)
  if(!f.choices||!this.ready)return
  const t=b.tiles[this.hover]||where(b,u),pick=f.choices.get(t.i)
  const marks=pick?footprint(b,u,t).map(q=>q.i):[]
  this.stage.cells('move',[...f.choices.keys()],this.hover,marks,{orders:f.orders})
  const tooltip=document.getElementById('formTerrain')
  if(tooltip)tooltip.innerHTML=(pick?.length===2?'<span>'+ico('ArrowLeftRight',15)+'Swap</span>':'')+tileInfo(b,t)
 },
 async formPlace(t){
  const f=this.formation,b=this.b
  if(!t||!f.choices||this.acting)return
  const change=f.choices.get(t.i)
  if(!change){
   if(!footprint(b,unit(b,f.id)).includes(t))this.toast('Choose a blue starting tile or a partner to swap with.')
   return
  }
  f.history.push({id:f.id,entries:lineup(b)})
  applyLineup(b,change)
  await this.formSync()
 },
 async formSync(){
  this.acting=true;this.hover=null
  await this.stage.sync()
  this.acting=false;this.formPaint();this.audio.fx('tick')
 },
 async formCommand(cmd,value){
  const f=this.formation,b=this.b
  if(!f||!this.ready||this.acting)return
  if(cmd==='formPick'&&squad(b).some(v=>v.uid===value)){f.id=value;this.hover=null;this.formPaint()}
  if(cmd==='formUndo'&&f.history.length){
   const undo=f.history.pop()
   f.id=undo.id;applyLineup(b,undo.entries)
   await this.formSync()
  }
  if(cmd==='formFace'){
   f.history.push({id:f.id,entries:lineup(b)})
   const u=unit(b,f.id);u.dir=(u.dir+1)%4
   await this.formSync()
  }
  if(cmd==='formStart'||cmd==='formCancel'||cmd==='back'||cmd==='menu'){
   const deploy=cmd==='formStart'
   this.formation=null;this.stage.selected=null
   this.hud.replaceChildren();this.float.replaceChildren()
   if(!deploy&&f.home){
    this.b=f.from;this.brief(f.ctx);return
   }
   if(f.home){this.resume=null;this.preview=null}
   await this.start(deploy?b:f.from,f.home?{...f.ctx,intro:f.ctx.main!=null&&f.ctx.main!==0}:f.ctx,f.home&&deploy)
  }
 }
}

