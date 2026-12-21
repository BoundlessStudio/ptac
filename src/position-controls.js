import {active,move,occupant,unit,validTarget} from './combat.js'
import {planPositions,comparePositions} from './positions.js'
import {positionHUD} from './tactical-ui.js'
import {supportArea} from './move-reading.js'
import {tileInfo} from './ui.js'

// The player can lock a subject (including indirect attacks) or a specific
// target tile. Walking and spending the skill are separate confirmations.
export const positionControls={
 compare(t,explicit=false,preferred=null){
  const b=this.b,p=planPositions(b,this.skill,this.passenger)
  if(!p||!p.tiles.size){
   if(explicit)this.toast('No position allows this move this turn.')
   return false
  }
  const fort=preferred==='fort'||!explicit&&b.barrier&&t?.i===b.goal&&p.fort?.size
  if(fort&&!comparePositions(p,'fort')){
   if(explicit)this.toast('No position can hit the objective this turn.')
   return false
  }
  const tracked=!t&&p.m.target==='wild'&&unit(b,b.trailUid)
  // A damaging ring always aims at the caster's feet. Locking that tile
  // would only allow Stay, even if a walk could spare an adjacent ally.
  const ring=explicit&&t?.i===p.from&&!p.m.r&&p.m.shape==='ring'&&p.m.p>0
  const v=fort?null:preferred!=null?unit(b,preferred):tracked?.hp?tracked:ring&&p.picks.length?p.picks[0]:occupant(b,t)
  const subject=fort?'fort':v&&p.byUnit.has(v.uid)?v.uid:null
  const tile=subject==null&&p.tiles.has(t?.i)?t.i:null
  if(t&&!explicit&&tile==null&&subject==null)return false
  p.before=this.target;p.beforeHover=this.hover
  this.positions=p
  this.target=this.hover=null
  if((preferred!=null||tracked?.hp)&&subject==null){
   p.unavailable=v
   this.compareTarget()
  }else this.compareTarget(subject??(tile==null?p.picks[0]?.uid:null),tile)
  return true
 },
 compareTarget(uid,tile){
  const p=this.positions
  if(!p)return
  const options=comparePositions(p,uid,tile)
  if(!options&&(uid!=null||tile!=null)){
   this.toast('Choose a highlighted tile or a target portrait.')
   return
  }
  p.options=options
  if(options)p.unavailable=null
  this.selectPosition(options?.featured[0].i)
 },
 selectPosition(i){
  const p=this.positions
  if(!p)return
  p.selected=p.options?.byCell.get(i)
  p.cells=[...(p.options?.byCell||p.tiles).keys()]
  this.kbd=i??p.from
  this.hover=null
  this.redraw()
 },
 positionTile(t){
  const p=this.positions
  if(!t)return this.closePositions()
  if(p.options?.byCell.has(t.i))return this.selectPosition(t.i)
  const v=occupant(this.b,t)
  if(v&&p.byUnit.has(v.uid))return this.compareTarget(v.uid)
  if(!p.options&&p.tiles.has(t.i))return this.compareTarget(null,t.i)
  this.toast(p.options?'Pick a blue position, a portrait or Change target.':'Choose a target in the highlighted area.')
 },
 drawPositions(){
  const p=this.positions,choice=p.selected
  const origin=choice?.i??p.from
  const info=this.b.tiles[this.hover??origin]
  document.getElementById('terrain').innerHTML=tileInfo(this.b,info)
  this.projection=choice?.impact
  if(p.rendered!==choice||!this.float.querySelector('.position-panel')){
   this.float.innerHTML=positionHUD(this)
   p.rendered=choice
  }
  this.stage.cells(choice?'move':'attack',p.cells,this.hover,[],{compare:true,projection:this.projection,
   orders:this.orders,support:supportArea(p.m),focus:p.options?.uid,walk:choice?.position.path,aim:choice?.aim,source:choice?.i})
 },
 closePositions(){
  const p=this.positions
  if(!p)return
  if(p.fromMatch&&this.versus)return this.returnOpponent()
  this.target=p.before;this.hover=p.beforeHover;this.positions=null
  this.kbd=this.target??p.from
  this.redraw()
 },
 async takePosition(){
  const p=this.positions,c=p?.selected,b=this.b,match=this.versus
  if(!c||!this.player()||active(b)?.uid!==p.actor||active(b).i!==p.from||active(b).moved)return
  this.positions=null
  if(c.i!==p.from)await this.execute(()=>move(b,c.i),'move',c.i)
  const u=active(b)
  if(this.b!==b||!this.player()||this.page||b.end||u.uid!==p.actor||u.i!==c.i)return
  if(!validTarget(b,u,p.m,b.tiles[c.aim])){this.toast('Check your destination and aim again.');return}
  this.select('aim',p.m,p.options.fort?'fort':p.options.uid)
  this.versus=match
  this.passenger=p.passenger
  this.kbd=this.target=c.aim
  this.redraw()
 }
}

