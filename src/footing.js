import * as T from 'three'
import {shade} from './sculpt.js'
import {coord} from './garden.js'
import {floatsAtRest} from './framing.js'

// In a hollow narrower than a grounded Pokémon, extend the colour of
// its marker up to the feet. The actual ring and arrow stay on the floor.
function support(color){
 const geo=new T.CylinderGeometry(.39,.38,1,40).translate(0,.5,0)
 const {position,normal}=geo.attributes,rgba=[]
 for(let i=0;i<position.count;i++){
  const top=normal.getY(i)>.5
  const value=top&&!position.getX(i)&&!position.getZ(i)?.32:1
  // The bright lip remains visible even against the sky at a board edge.
  rgba.push(value,value,value,top?.84:position.getY(i)*.22)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 const slab=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,vertexColors:true,depthWrite:false}))
 slab.renderOrder=4
 return slab
}

// Each Pokémon gets one fixed marker, including Onix and the guardians.
// Only the contact shadow follows the size of the feet and body.
export const groundPoint=(board,u,t=board.tiles[u.i])=>coord(board,t)
export function makeFooting(scene,a,u){
 const mat=new T.MeshBasicMaterial({color:u.npc&&!u.side?0x65ff95:u.side?0xff5442:0x39cbff,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false})
 const ring=a.ring=new T.Group(),shadow=a.shadow=new T.Group()
 scene.add(ring,shadow)
 const arc=new T.Mesh(new T.RingGeometry(.38,.421,56),mat)
 arc.rotation.x=-Math.PI/2;arc.position.y=.039;arc.renderOrder=5;ring.add(arc)
 const radius=Math.min(.5,Math.max(.23,.08+a.foot*.63+a.radius*.4))
 const blob=shade(shadow,0,0,0,radius,radius*.82,.62)
 blob.position.y=.016
 const base=!floatsAtRest(u,a.model)&&support(mat.color)
 if(base)ring.add(base)
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute([-.092,0,.424,.092,0,.424,0,0,.5],3))
 const arrow=new T.Mesh(shape,mat)
 arrow.position.y=.041;arrow.renderOrder=6;ring.add(arrow)
 a.placeMarker=(pos,angle,lift=a.stance.lift)=>{
  ring.position.copy(pos);shadow.position.copy(pos)
  arrow.rotation.y=angle
  if(base){
   base.visible=lift>.08
   base.scale.y=lift
   base.material.opacity=Math.min(1,Math.max(0,(lift-.08)*6))
  }
 }
}

