// Some Flying types stand at rest. Levitation here is purely visual.
const hoverIds=new Set([12,15,22,41,42,49,63,73,74,81,82,92,93,109,110,116,117,118,119,130,137,142,146,151])
import {modelId} from './forms.js'
export const floatsAtRest=(u,rig=modelId(u))=>hoverIds.has(rig)
// Standing heights, in hundredths of a tile, measured from the lowest
// contact to the crown of the idle animation. Tune against each posed rig.
// A Pokédex length can include a curled tail, a neck or a horizontal body.
// Different shapes can cover a similar area at very different heights.
const heights=[
 0, // National Pokédex numbers start at 1
 // Bulbasaur – Caterpie
 64,82,109, 61,93,147, 60,89,113, 49,
 // Metapod – Raticate
 65,107,44,66,105, 51,93,127,58,80,
 // Spearow – Nidorina
 47,115,63,104,65, 95,59,89,54,79,
 // Nidoqueen – Wigglytuff
 119,55,74,110,61, 101,63,102,61,93,
 // Zubat – Diglett
 65,119,55,75,84, 42,82,89,96,51,
 // Dugtrio – Poliwag
 85,61,69,83,131, 64,91,76,134,48,
 // Poliwhirl – Weepinbell
 74,113,75,100,126, 87,125,140,68,76,
 // Victreebel – Slowbro
 103,90,136,36,80, 118,99,123,92,110,
 // Magnemite – Shellder
 43,87,83,117,139, 66,49,75,88,36,
 // Cloyster – Voltorb
 122,91,102,115,212, 88,123,46,110,58,
 // Electrode – Weezing
 101,30,126,62,98, 125,121,92,66,93,
 // Rhyhorn – Staryu
 87,138,92,90,146, 63,105,53,94,84,
 // Starmie – Gyarados
 106,117,127,113,104, 111,120,102,71,143,
 // Lapras – Kabuto
 140,48,54,72,86, 94,79,51,91,44,
 // Kabutops – Mewtwo
 111,143,154,90,107, 112,71,120,157,148,
 67 // Mew
]
export function fieldSetup(u){
 const height=heights[modelId(u)]/100
 const size=u.wisp?Math.min(height,.52):u.boss?Math.min(2.16,height*1.18):height
 return {field:true,size,shiny:u.luminous,airborne:floatsAtRest(u)}
}

// Apply one uniform scale to the entire rig. A long tail, spread wing or
// outstretched arm can cross a tile edge without moving the tactical anchor.
export function tileFit(fit,{size}){
 const [cx,ground,cz,top,foot,core,tip]=fit.field
 const s=size/(top-ground)
 return {factor:fit.factor*s,height:size,x:-cx*s,y:-ground*s+.006,z:-cz*s,
  foot:foot*s,radius:core*s,reach:tip*s}
}

export function viewerSetup(id){
 const angle=({22:.85,41:.22,42:.23,87:.89,119:.83,150:-.19,981:4.29,14431:-.46,651:.28,4101:.22,4201:.23})[id]??.46
 const pitch=({14381:.98,381:-.16,651:.012})[id]??.152
 return {size:1.47,center:.94,angle,pitch}
}

// Project a precomputed 26-direction motion envelope onto the camera axes.
// Each axis is the sum of one corner, one edge and one face direction.
function support(h,x,y,z){
 let a=Math.abs(x),b=Math.abs(y),c=Math.abs(z)
 let i=x<0?-1:1,j=y<0?-3:3,k=z<0?-9:9
 if(a<b){[a,b]=[b,a];[i,j]=[j,i]}
 if(b<c){[b,c]=[c,b];[j,k]=[k,j]}
 if(a<b){[a,b]=[b,a];[i,j]=[j,i]}
 return (a-b)*h[13+i]+(b-c)*h[13+i+j]+c*h[13+i+j+k]
}
// In the field the camera is orbiting the model. Keep the health bar
// above the projected idle silhouette, including horns, wings and tails.
export function fieldCrown(a,camera){
 if(!a.fit)return a.height*Math.cos(camera.pitch)
 const yaw=a.root.rotation.y-camera.angle,tilt=Math.sin(camera.pitch)
 const x=Math.sin(yaw)*tilt,y=Math.cos(camera.pitch),z=-Math.cos(yaw)*tilt
 const fit=a.standingFit||a.fit,show=a.show,p=show.position
 return support(fit.motion.idle,x,y,z)*show.scale.x/fit.factor+x*p.x+y*p.y+z*p.z
}
// Preserve the link to each unit's tile. A shorter unit on a higher step
// can project to the same row as a tall neighbour. Lift the upper bar by
// just enough pixels to clear the lower bar and its status text.
export function stackLabels(labels){
 labels.sort((a,b)=>b.y-a.y||a.id-b.id)
 for(let i=1;i<labels.length;i++){
  const label=labels[i]
  for(let j=0;j<i;j++){
   const placed=labels[j],gap=Math.abs(placed.x-label.x)
   if(gap<(label.width+placed.width)/2+2)label.y=Math.min(label.y,placed.y-placed.height-3)
  }
 }
 return labels
}
export function viewerFrame(a,angle,pitch,aspect=1,clip=a.motion){
 const {fit,show,scale}=a
 if(!fit)return {x:0,y:a.height/2,half:Math.max(1,1/aspect)}
 const idle=fit.motion.idle,pose=fit.motion[clip]||idle
 const cos=Math.cos(angle),sin=Math.sin(angle),up=Math.sin(pitch),p=show.position
 const bound=(x,y,z)=>Math.max(support(idle,x,y,z),support(pose,x,y,z))*scale/fit.factor
 const axis=(x,y,z)=>{
  const lo=-bound(-x,-y,-z),hi=bound(x,y,z)
  return [(hi+lo)/2+x*p.x+y*p.y+z*p.z,(hi-lo)/2]
 }
 const [x,w]=axis(cos,0,sin),[y,h]=axis(up*sin,Math.cos(pitch),-up*cos)
 // A margin on all sides leaves room for the highlight and between-key motion.
 return {x,y,half:Math.max(w/aspect,h)*1.15}
}
export function viewerLens(c,frame,aspect,zoom,prev,dt){
 // Ease back gently after a big attack. Expand as soon as a larger
 // silhouette needs space. Manual zoom always belongs to the player.
 let {x,y,half}=frame
 if(prev&&dt){
  const t=1-Math.exp(-dt*16)
  x=prev.x+(x-prev.x)*t;y=prev.y+(y-prev.y)*t
  half=Math.max(half+Math.max(Math.abs(frame.x-x)/aspect,Math.abs(frame.y-y)),prev.half+(half-prev.half)*t)
 }
 const z=half/zoom
 c.top=y+z;c.bottom=y-z;c.left=x-aspect*z;c.right=x+aspect*z
 c.updateProjectionMatrix()
 return {x,y,half}
}

