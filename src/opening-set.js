// An independent Sunbrook tableau. The scene borrows field geometry, the
// seven standard rigs and their normal tile scale. It never owns a save.
import * as T from 'three'
import {Pile,disposeGroup,shade} from './sculpt.js'
import {newCampaign,openField} from './campaign.js'
import {clamp} from './rules.js'

const blocking={
 25:[37,1.04], 4:[15,1.09], 1:[24,1.16], 7:[60,.94],
 133:[51,-.58], 16:[18,-.67], 19:[41,-.75]
}
export function titleField(){
 const b=openField(newCampaign(1908),'Standard')
 b.fieldLimit=0
 for(const u of b.units){delete u.reserve;delete u.restAt;u.i=blocking[u.id][0]}
 return b
}

// The bow points along local -Z, upstream on the opening river.
// Keep the hull, pennant and wake together as the boat rocks.
function millboat(parent){
 const boat=new T.Group(),hull=new T.Group(),p=new Pile()
 parent.add(boat);boat.add(hull)
 for(const side of [-1,1]){
  const wood=['#532d28','#9b4730','#c5733a','#ffcd68']
  for(let i=0;i<4;i++){
   const r=.178+i*.028,y=.003+i*.05
   const pt=(x,z,h=0)=>[side*x,y+h,z]
   const sidewall=(x1,z1,x2,z2,dy=0)=>p.quad(pt(x1,z1),pt(x2,z2,dy),pt(x2+.013,z2,.054+dy),pt(x1+.013,z1,.054),wood[i])
   sidewall(r,.40,r,-.21)
   sidewall(r,-.21,0,-.57,.10)
   if(side===1)p.quad([-r,y,.40],[r,y,.40],[r+.012,y+.056,.4],[-r-.012,y+.056,.4],wood[i])
  }
  p.rod('#ffe59a',[side*.27,.20,.4],[side*.27,.20,-.21],.021,1)
  p.rod('#ffe59a',[side*.27,.20,-.21],[0,.30,-.57],.021,1)
  for(let i=0;i<3;i++)p.add('pebble','#f5b03f',side*.239,.127,i*.215-.13,.018,.025,.025)
 }
 p.tri([-.24,.142,-.2],[.24,.142,-.2],[0,.23,-.56],'#eab460')
 p.box('#d99448',0,.11,.09,.48,.063,.58)
 for(const [x,z,col] of [[-.10,.17,'#fae1a5'],[.092,.21,'#e89b56'],[.05,-.16,'#ebc38a']]){
  p.box(col,x,.236,z,.18,.18,.21)
  p.box('#9d4b32',x,.24,z,.03,.19,.22)
  p.box('#9d4b32',x,.24,z,.19,.19,.028)
  p.add('pebble','#ee4846',x,.347,z,.033,.015,.033)
 }
 p.rod('#824828',[0,.14,-.018],[0,1.12,-.018],.027,.7)
 p.rod('#784126',[-.31,.94,0],[.31,.94,0],.018,1)
 p.add('round','#f9b83b',0,1.132,-.018,.047,.047,.047)
 p.tri([.009,1.12,0],[.011,1.00,0],[.115,1.046,.264],'#ed4430')
 for(let j=0;j<10;j++){
  const edge=(k,s)=>[s*(.233+k*.006),.937-k*.049,-.035-.135*Math.sin(k*.303)]
  p.quad(edge(j,1),edge(j,-1),edge(j+1,-1),edge(j+1,1),j===1||j===8?'#128097':'#fff4cd')
 }
 p.cyl('#164b65',0,.704,-.19,.115,.02,1,24,[Math.PI/2,0,0])
 p.cyl('#ffca61',0,.704,-.209,.082,.02,1,4,[Math.PI/2,0,0])
 p.cyl('#164b65',0,.704,-.228,.04,.02,1,12,[Math.PI/2,0,0])
 p.mesh(hull)
 shade(boat,0,.002,-.05,.36,.59,.56)
 const wake=new Pile()
 for(const s of [-1,1]){
  for(let i=0;i<17;i++){
   const t=i/16
   wake.add('pebble',i%3?'#fffef6':'#a2fbff',s*(.095+.225*Math.sin(Math.min(t*3.8,1.6))+.08*t),.012,-.526+t*1.16,.018+.018*Math.sin(i*2)**2,.018,.065,[0,s*.23,0])
  }
 }
 const foam=wake.mesh(boat,{castShadow:false})
 return {boat,update(t,move){
  const a=move?Math.sin(t*2.3):0
  boat.position.set(-1.003+.038*a,-.045,3.59-1.99*clamp(t/8,0,1))
  boat.rotation.y=move?.025*Math.sin(t*2):0
  hull.rotation.set(.036*a,0,move?.06*Math.sin(t*1.75):0)
  hull.position.y=.013*a
  foam.scale.set(1+a*.048,1,1-a*.071)
  foam.position.z=.056*a
 }}
}

// Project a point in the scene to the chosen fraction of the screen.
// Aspect changes recompose the shot without stretching models or the map.
function frame(field,x,y,z,angle,pitch,width,sx,sy){
 const aspect=field.w/field.h,h=width/aspect
 const p={angle,pitch,zoom:1}
 p.zoom=field.widthAt(p)/width
 p.x=(x*Math.cos(angle)-z*Math.sin(angle))/width+.5-sx
 p.y=((y-.69)*Math.cos(pitch)-(x*Math.sin(angle)+z*Math.cos(angle))*Math.sin(pitch))/h+sy-.5+(aspect<1?.02:.017)
 field.view=p
}
export function openingSet(field){
 const fleet=new T.Group()
 field.scene.add(fleet)
 const barge=millboat(fleet)
 const {sun,fill}=field
 const light={sun:sun.intensity,fill:fill.intensity,color:fill.color.clone()}
 sun.intensity=2.37;fill.color.setHex(0xffe7b1);fill.intensity=1.86
 const cast=new Map()
 for(const a of field.models.values()){
  cast.set(a.u.id,a)
  a.stance.yaw=blocking[a.u.id][1]
  a.root.rotation.order='YXZ'
  a.root.rotation.x=({7:-.19,25:-.126,1:-.146,4:-.14,133:-.12,16:-.1,19:-.12})[a.u.id]
  a.ring.visible=false
  if(a.u.id===7)a.root.position.y-=.07
 }
 field.shot={returnTo:{...field.view}}
 field.layer.clear();field.over.clear()
 const seats=new Map([...cast].map(([id,a])=>[id,a.root.position.clone()]))
 let hero=25
 let scene=-1,clock=0,start=performance.now(),greeting=0
 function position(ts,jump=false){
  const wide=field.w/field.h,portrait=wide<=.98
  const moving=!field.settings.reduced
  const t=scene<0?(moving?(ts-start)*.001:0):clock
  const slow=moving?Math.sin(t*.21):0
  const beat=moving?clamp(t/8,0,1):.52
  if(scene===-2){
   const v=cast.get(hero).root.position
   const portrait=wide<.95&&field.w<=920
   frame(field,v.x,v.y+.42,v.z,.58+.058*slow,.335+.024*slow,
    portrait?Math.max(2.38,wide*3.85):Math.max(2.6,wide*2.76),
    portrait?.5:.735,portrait?.185:.403)
  }else if(scene===1){
   barge.update(moving?t:4,moving)
   const v=barge.boat.position
   frame(field,v.x,.38,v.z,.64-.38*beat,.365+.14*beat,Math.max(3.35,4.65*wide)*(1-.21*beat),.5,portrait?.29:.36)
  }else if(scene===2){
   const v=cast.get(hero).root.position
   frame(field,v.x,v.y+.4,v.z,.68+.33*beat,.37-.135*beat,Math.max(3.1,3.75*wide)*(1-.225*beat),.48,portrait?.3:.365)
  }else if(scene===3){
   frame(field,.1,.57,-.14,.28+.23*beat,.355+.17*beat,Math.max(7.35,6.55*wide),.52,portrait?.295:.358)
  }else{
   const a=.51+.071*slow
   const w=portrait?7.8:Math.max(11.77,6.5*wide)
   frame(field,-.05,.51,-.38,a,.546+.024*slow,w,portrait?.51:.692,portrait?.255:.503)
   if(scene<0&&moving&&t>greeting){
    const a=cast.get(25)
    a.play('victory',1.54)
    greeting=t+16
   }
  }
  if(jump){field.pose={...field.view};field.layout()}
 }
 field.openingCamera=position
 return {
  show(n,id=25){
   hero=cast.has(id)?id:25
   for(const [species,a] of cast){
    a.root.visible=n!==-2||species===hero
    const seat=species===hero?25:species===25?hero:species
    a.root.position.copy(seats.get(seat))
    // The next road tile clears the foreground bridge post for both close-ups.
    if(species===hero&&(n===-2||n===2))a.root.position.x-=1
    a.stance.yaw=n===-2&&species===hero?.36:blocking[species][1]
   }
   scene=n;clock=0;start=performance.now();greeting=1.9
   fleet.visible=n===1
   field.reverseWater=n>=1
   if((n===2||n===-2)&&!field.settings.reduced)cast.get(hero).play('victory',1.6)
   position(start,true)
  },
  time(seconds){clock=seconds},
  dispose(){
   field.openingCamera=null;field.reverseWater=false
   field.endScene();disposeGroup(fleet)
   sun.intensity=light.sun;fill.intensity=light.fill;fill.color.copy(light.color)
  }
 }
}

