// An independent Route 1 tableau. The scene borrows field geometry, the
// seven standard rigs and their normal tile scale. It never owns a save.
import {starters} from './trainer.js'
import {battle} from './combat.js'
import {clamp} from './rules.js'

const blocking={
 25:[37,1.04], 4:[15,1.09], 1:[24,1.16], 7:[60,.94],
 133:[51,-.58], 16:[18,-.67], 19:[41,-.75]
}
export function titleField(){
 const b=battle({team:[25,4,1,7],enemy:[133,16,19],map:0,wild:false,seed:1908})
 b.fieldLimit=0
 for(const u of b.units){delete u.reserve;delete u.restAt;u.i=blocking[u.id][0]}
 return b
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
  }else if(scene===2){
   const v=cast.get(4).root.position
   frame(field,v.x+.5,v.y+.36,v.z,.19+.11*beat,.29+.035*beat,Math.max(4.94,4.47*wide)*(1-.095*beat),.5,portrait?.298:.323)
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
    const line=starters.indexOf(species)
    a.root.visible=n===2?line>=0:n!==-2||species===hero
    a.root.position.copy(seats.get(n===-2&&species===hero?25:species))
    // All four partners are level with the bridge, on the approach to Route 1.
    if(n===2&&line>=0){
     a.root.position.copy(seats.get(25))
     a.root.position.x-=2-line
     a.root.position.z+=line===1||line===2?.22:0
    }else if(species===hero&&n===-2)a.root.position.x-=1
    a.stance.yaw=n===2?.61-line*.24:n===-2&&species===hero?.36:blocking[species][1]
   }
   scene=n;clock=0;start=performance.now();greeting=1.9
   if(!field.settings.reduced){
    if(n===2)for(const id of starters)cast.get(id).play('victory',1.6)
    if(n===-2)cast.get(hero).play('victory',1.6)
   }
   position(start,true)
  },
  time(seconds){clock=seconds},
  dispose(){
   field.openingCamera=null
   field.endScene()
   sun.intensity=light.sun;fill.intensity=light.fill;fill.color.copy(light.color)
  }
 }
}

