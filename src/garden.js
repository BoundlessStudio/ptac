import * as T from 'three'
import {capsule} from './capsule.js'
import {fieldEffects} from './fx-ground.js'
import {occluder,makeWindow} from './sightline.js'
import {Pile,hue,tint,TAU,shade,foliageMaterial,waterMaterial,disposeGroup} from './sculpt.js'
import {Meadow} from './grass.js'
import {barrierUp} from './barriers.js'
import {color,rng} from './rules.js'
import {cottage,beaconTower,crystals,stair,shelf} from './landmarks.js'
import {at,dirs,wet} from './boards.js'
import {fieldSite} from './kanto/field-sites.js'
import {fieldLandmark} from './kanto/scenery.js'
import {fieldMaterials,siteBlock,floorPlate,fascia,deck,gallery} from './kanto/field-materials.js'
import {rise,surfaceY,crossing,bed,stream,open,Falls,rim,waterSurface,waterStep,waterfall} from './shore.js'
export {rise}
export const yAt=t=>t?.kind==='void'?-.18:t.h*rise+(wet(t)||t.kind==='lava'?-.045:t.kind==='bridge'||t.kind==='road'||t.kind==='wood'?.024:0)
export const coord=(b,t,height=0)=>new T.Vector3(t.x-(b.w-1)/2,yAt(t)+height,t.z-(b.h-1)/2)
const palettes=[
 ['#93be48','#c5df62','#5da530','#c0ad86','#9c8e72','#647348','#498e29','#82b22d','#165a37'],
 ['#70bd52','#b5e970','#52a545','#dbcbc2','#af937f','#657e63','#309454','#76c64b','#156a5c'],
 ['#e1b666','#ffd586','#b28c40','#d2a775','#ad7245','#6d4b39','#a05724','#cc893e','#62422e'],
 ['#608e62','#9ecb68','#4b8940','#aaab93','#706e68','#444e54','#347f52','#82a348','#215052'],
 ['#ad794c','#e7ab5d','#7b4d30','#987262','#725554','#453442','#9f3822','#ed7923','#5e2730'],
 ['#c5e0e7','#fcfcff','#8fbbca','#b2c4ce','#72879e','#59668c','#297883','#acc6d1','#1c495c'],
 ['#8fc449','#e0e677','#53b55f','#e3d5b6','#afa893','#627476','#bd5280','#fa8c9b','#872558'],
 ['#759955','#c2c764','#4b7757','#b8b0b1','#898694','#4d506d','#664c88','#b2688d','#323c5e']
]
const pick=(r,arr)=>arr[Math.floor(r()*arr.length)]
const stone=['#e4d4b3','#dcc9a3','#c2b392','#c8b698','#d9ccaf']
const road=['#dac090','#cbaf81','#e7cb96','#c7b381','#d4c093']
const baseStone=['#68604d','#90846d','#aa977a','#baaa90','#7d7a68']
const up=new T.Vector3(0,1,0)
const sideColor=new T.Color(.68,.78,.91)
function petals(p,x,y,z,cl,k,root){
 // Stem and blossom use the same wind material, including on cliff shrubs.
 p.rod('#538436',root,[x,y+.014*k,z],.011*k,.76,4)
 for(let j=0;j<5;j++){
  const dx=.027*k*Math.sin(j*TAU/5),dz=.027*k*Math.cos(j*TAU/5)
  p.add('flat',cl,x+dx,y+.012*k,z+dz,.023*k,.017*k,.023*k,null,.21)
 }
 p.add('flat','#ffe03c',x,y+.021*k,z,.02*k,.022*k,.02*k)
}
function bushes(p,r,x,y,z,k,pal,bloom=false){
 for(let j=0;j<8;j++){
  const a=j*2.41,v=.6+r()*.52,dx=Math.sin(a),dz=Math.cos(a),s=k*v
  const c=tint(pal[8],pal[7],r()*.73)
  p.add('leaf',c,x+dx*k*.32,y+s*.35,z+dz*k*.32,s*.28,s*.57,s*.28,[dz*.65,0,-dx*.65],.54)
  if(bloom&&j%2)petals(p,x+dx*s*.56,y+s*.76,z+dz*s*.56,j%3?'#ffe886':'#fe8253',.99,[x+dx*k*.32,y+s*.35,z+dz*k*.32])
 }
}
function leafyCluster(p,r,x,y,z,size,c){
 p.add('pebble',c,x,y,z,size,size*.77,size,[.08,r()*TAU,.1],.52)
 for(let i=0;i<52;i++){
  const a=i*2.399,v=r()*1.72-.77,w=Math.sqrt(1-v*v),dx=Math.sin(a)*w, dz=Math.cos(a)*w
  const k=size*(r()*.19+.126),t=hue(c,(.83+v*.44)*(r()*.68+.77))
  const ox=x+dx*size*.89,oz=z+dz*size*.89,oy=y+v*size*.7
  p.add('flat',t,ox,oy,oz,k*1.25,k*.86,k*1.32,[r(),a,r()],.3)
 }
}
// The upper tree, its contact shadow and its solid base have independent
// materials. Scenery at the edge follows the same rule as a blocked tile.
function tree(group,r,x,y,z,k,pal,kind,t){
 const p=new Pile(),stump=new Pile()
 const bark='#755036'
 const end=[x-.045*k,y+1.4*k,z+.04*k]
 // Keep the cut below the first branch. A slight overlap hides the
 // join when the upper trunk sways and the rooted part stays still.
 const mid=[x-.011*k,y+.345*k,z+.01*k]
 stump.rod(bark,[x,y-.06,z],mid,.143*k,.83)
 stump.cyl('#c58a52',mid[0],mid[1],mid[2],.098*k,.012*k,1,7)
 stump.cyl('#975d39',mid[0],mid[1]+.008*k,mid[2],.054*k,.005*k,1,7)
 p.rod(bark,[mid[0],mid[1]-.035*k,mid[2]],end,.118*k,.425)
 for(let i=0;i<5;i++){
  let a=i*TAU/5,dx=Math.sin(a),dz=Math.cos(a)
  stump.rod(bark,[x,y+.26*k,z],[x+.29*k*dx,y+.01,z+.29*k*dz],.094*k,.24)
 }
 if(kind==='pine'){
  for(let layer=0;layer<6;layer++){
   let h=(.63+layer*.255)*k,w=(.659-layer*.078)*k
   const c=tint(pal[8],pal[6],.3+layer*.13)
   for(let n=0;n<13;n++){
    let a=n*TAU/13+layer*2.1,dx=Math.sin(a),dz=Math.cos(a),len=w*(r()*.22+.78)
    let col=hue(c,r()*.35+.85)
    p.rod(col,[x+dx*len*.72,y+h+.06*k,z+dz*len*.72],[x+dx*len*.08,y+h+.59*k,z+dz*len*.08],w*.29,.05,7)
    p.rod(hue(col,1.2),[x+dx*len*.81,y+h,z+dz*len*.81],[x+dx*len*.52,y+h+.30*k,z+dz*len*.52],w*.198,0,5)
    if(pal===palettes[5])p.rod('#e3f6ff',[x+dx*len*.76,y+h+.189*k,z+dz*len*.76],[x+dx*len*.14,y+h+.62*k,z+dz*len*.14],w*.205,0,6)
   }
   p.cyl(hue(c,.9),x,y+h+.36*k,z,w*.78,.87*k,.025,10)
  }
 }else{
  for(let i=0;i<8;i++){
   const a=i*2.4,dx=Math.sin(a)*k,dz=Math.cos(a)*k,v=i<5?.47:.25,h=(i<5?1.16:1.65)+r()*.18
   const c=tint(pal[6],pal[7],i*.071+r()*.24)
   p.rod(bark,[x,y+.56*k,z],[x+dx*v,y+h*k,z+dz*v],.1*k,.43)
   leafyCluster(p,r,x+dx*v,y+h*k,z+dz*v,(.47+r()*.19)*k,c)
  }
  leafyCluster(p,r,x,y+2*k,z,.43*k,pal[7])
 }
 bushes(p,r,x,y,z,.36*k,pal)
 const shadow=shade(group,x,y,z,t?.62:.51*k,t?.57:.47*k,.54)
 const obj=p.mesh(group,{mat:foliageMaterial()})
 canopyShadow(obj)
 const radius=t?.45:.49*k
 const block=occluder(t?'prop-'+t.i+'-tree':'pine-'+x+'-'+z,[obj,shadow,stump.mesh(group)],
  {t,x,y,z,h:t?1.63:1.9*k,rx:radius,rz:radius,min:0,tree:true})
 block.parts[1].contact=true
 block.parts[1].hidden=.2
 block.parts[2].hidden=1
 return block
}
function boulder(p,r,x,y,z,k,pal){
 for(let j=0;j<7;j++){
  const a=j*2.4,size=(j?.12+r()*.165:.435)*k
  const d=j?Math.min(.29*k,.485-size*1.12):0
  let c=tint(pal[5],pal[3],r()*.72)
  p.add('rock',c,x+d*Math.sin(a),y+size*.48,z+d*Math.cos(a),size,size*1.12,size*.83,[r()*.6,a,r()*.7],.47)
 }
}
function stones(p,r,x,y,z,w,d,pattern,scale=1,style){
 const nx=pattern?2:3,nz=pattern?3:2
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  let c=pick(r,pattern?(style?.tiles||stone):(style?.path||road))
  p.box(hue(c,scale*(.85+.22*r())),x-w/2+(i+.5)*w/nx,y-.031+r()*.009,z-d/2+(j+.5)*d/nz,w/nx-.012,.081,d/nz-.014,(r()-.5)*.023)
 }
}
function bridge(p,r,x,y,z,b,t,style){
 if(style.panel&&t.kind==='bridge')return deck(p,r,x,y,z,b,t,style)
 const wood=t.kind==='wood'
 const joined=(dx,dz)=>{
  const next=at(b,t.x+dx,t.z+dz)
  return next&&crossing(next)&&next.h===t.h
 }
 if(wood){
  for(let n=0;n<6;n++)p.box(hue('#b57746',.86+r()*.36),x-.419+n/6,y-.035,z,.159,.108,.96+r()*.04)
  for(let s of [-1,1])p.box('#7f452b',x,y-.13,z+.355*s,1,.14,.1)
 }else{
  p.box('#a29278',x,y-.165,z,1,.27,1,0,false)
  stones(p,r,x,y,z,1,.97,true,1,style)
 }
 for(let s of [-1,1]){
  // No rail or pair of posts through the middle of a dock. Keep the
  // outer trim inside the planks so it doesn't cut into the next bank.
  if(joined(0,s))continue
  if(!wood)for(let k=-1;k<=1;k++)p.box(pick(r,stone),x+k*.33,y+.041,z+s*.445,.324,.15,.1)
  for(let l of [-1,1])if(!joined(l,0)){
   const a=x+l*.398,d=z+s*.398
   const top=y+(wood?.335:.296),foot=Math.min(y-(wood?.595:.644),-.18)
   if(wood)p.cyl('#88542f',a,(top+foot)/2,d,.079,top-foot,1,8)
   else{
    p.box('#93866a',a,(top+foot)/2,d,.16,top-foot,.18)
    p.box('#eadcbb',a,y+.284,d,.204,.081,.205)
    p.add('round','#bda364',a,y+.359,d,.074,.083,.074)
    for(let i=0;i<4;i++){
     let ang=(i+.5)/4*Math.PI*.42
     p.add('cube',pick(r,stone),a-l*(.42-.4*Math.cos(ang)),y-.64+.41*Math.sin(ang),d,.165,.148,.15,[0,0,l*ang])
    }
   }
  }
 }
}
function crenel(p,r,x,y,z,width=1.07){
 for(let j=0;j<2;j++){
  let h=y+.07+j*.14
  p.box(j?'#ad9875':'#e7cfa3',x,h,z,width+(1-j)*.08,.15,width+(1-j)*.08)
 }
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(Math.abs(i-1)===Math.abs(j-1)&&i!==1)p.box(pick(r,stone),x+(i-1)*width*.38,y+.374,z+(j-1)*width*.38,.27,.28,.27)
}
// A sealed Poké Ball in a brass cradle, sized to the same one-tile
// footprint as a flag. The whole fixture fades behind a rescuer.
function sealedBall(group,register,b,x,y,z){
 const p=new Pile(),rim='#956026',gold='#ffce59'
 p.cyl(rim,x,y+.06,z,.42,.105,1,12)
 p.cyl(gold,x,y+.13,z,.42,.052,.85,12)
 p.cyl('#23325b',x,y+.18,z,.295,.08,1,16)
 const center=y+.43
 const point=t=>[x+.334*Math.cos(t),center+.334*Math.sin(t),z]
 for(let j=0;j<16;j++){
  const a=point(j*Math.PI/16),d=point((j+1)*Math.PI/16)
  p.rod(gold,a,d,.032,1,8)
  if(j%4===0)p.add('flat','#fff8ad',...a,.052,.052,.052)
 }
 for(const dir of [-1,1]){
  p.cyl(rim,x+dir*.325,y+.274,z,.063,.32,.8,8)
  p.add('pebble',gold,x+dir*.325,center,z,.08,.075,.08)
 }
 const {orb,gem}=capsule('Poké Ball')
 orb.position.set(x,center,z);orb.rotation.set(-.37,.39,0);orb.scale.setScalar(1.26)
 gem.material.emissiveIntensity=1.7
 group.add(orb)
 register(occluder('seal-'+b.goal,[p.mesh(group),...orb.children],{x,z,rx:.37,rz:.32,min:.06}))
}
function banner(p,x,y,z,s,color='#19668a'){
 const gold='#f7c567'
 p.cyl('#624128',x,y+.3*s,z,.022*s,1.53*s,1,8)
 p.add('round',gold,x,y+1.08*s,z,.057*s,.067*s,.057*s)
 let a=[x,y+s,z],b=[x,y+.58*s,z]
 for(let i=1;i<=8;i++){
  let t=i/8,c=[x+s*t*.77,y+s*(1-.2*t+Math.sin(t*6.3)*.052),z+s*Math.sin(t*7.7)*.114],d=[c[0],c[1]-.42*s*(1-t),c[2]]
  p.quad(a,b,d,c,i===1?gold:hue(color,.86+Math.cos(t*6.3)*.3))
  a=c;b=d
 }
}
function ruin(p,r,x,y,z,s,pal,full=true){
 const w=.98*s,H=full?14:7
 p.box('#ae996f',x,y+.24*s,z,1.4*s,.48*s,1.28*s)
 for(let j=0;j<H;j++){
  let a=y+s*(.55+j*.147)
  const count=j%2?2:3
  let height=.151*s
  for(let i=0;i<count;i++){
   const b1=-.5+(i+.5)/count,c=pick(r,stone)
   p.box(hue(c,.78+r()*.21),x+b1*w,a,z+w*.45,w/count-.004,height,s*.145)
   p.box(hue(pick(r,stone),.85),x+w*.45,a,z+b1*w,s*.15,height,w/count-.004)
  }
  p.box('#ac9a75',x,a,z,w*.979,height,w*.98,0,false)
  if(j%5===0)p.box('#d7c59d',x,a,z,w*1.1,height*.7,w*1.1)
 }
 const top=y+(.49+H*.147)*s
 if(full){
  for(const rot of [0,1]){
   for(let i=0;i<2;i++){
    let a=x+(rot?.53:(i-.5)*.48)*s,d=z+(rot?(i-.5)*.48:.53)*s
    p.box('#313747',a,top-.558*s,d,(rot?.024:.176)*s,.36*s,(rot?.176:.024)*s)
    p.add('round','#313747',a,top-.382*s,d,(rot?.022:.089)*s,.096*s,(rot?.089:.022)*s)
    p.box('#e0c49a',a,top-.74*s,d,.285*s,.06*s,.285*s)
    p.add('round','#e18e41',a+(rot?.022:0)*s,top-.49*s,d+(rot?0:.022)*s,.024*s,.06*s,.024*s)
   }
  }
  p.box('#9c8b6c',x,top,z,1.12*s,.2*s,1.12*s)
  p.box('#d6c9ab',x,top+.12*s,z,1.2*s,.088*s,1.2*s)
  for(let j=0;j<11;j++){
   let h=top+(.24+j*.106)*s,w=(.94-.08*j)*s
   p.cyl(hue('#276984',.76+j*.035),x,h,z,w,.184*s,(w-.134*s)/w,4,[0,Math.PI/4,0])
   p.cyl(hue('#4b91aa',.84),x,h-.059*s,z,w*1.015,.035*s,.98,4,[0,Math.PI/4,0])
  }
  banner(p,x,top+1.5*s,z,s*.84)
 }else crenel(p,r,x,top,z,w)
 for(let i=0;i<7;i++){
  let a=x+(r()-.5)*w,d=z+.54*s
  for(let j=0;j<2+i%5;j++)p.add('leaf',hue(pal[6],r()*.6+.65),a+.05*Math.sin(j*3.3)*s,top-j*.104*s,d,.109*s,.094*s,.066*s,null,.37)
 }
}
function arch(p,r,x,y,z,k){
 const width=1.4*k
 for(const s of [-1,1]){
  let a=x+s*width*.5
  p.box('#917859',a,y+.09*k,z,.63*k,.25*k,.62*k)
  for(let i=0;i<6;i++)p.box(hue(pick(r,stone),.92),a,y+(.32+i*.17)*k,z,.41*k,.17*k,.43*k)
  p.box('#f2dbb2',a,y+1.28*k,z,.56*k,.175*k,.56*k)
 }
 for(let i=0;i<15;i++){
  const q=(i+.5)*Math.PI/15
  p.add('slab',i===7?'#ffcb62':pick(r,stone),x+Math.cos(q)*width*.5,y+(1.34+Math.sin(q)*.7)*k,z,(i===7?.43:.335)*k,.187*k,.44*k,[0,0,q])
 }
}

// Sample the two triangles in the middle of a wall row. U runs along
// the rock and V runs down it, in rows from the grass lip.
function facePoint(rows,u,v){
 const i=Math.floor(v),f=v-i
 const [,a,b]=rows[i],[,d,c]=rows[i+1]
 return a.map((x,k)=>u+f<=1?x*(1-u-f)+b[k]*u+d[k]*f:c[k]*(u+f-1)+d[k]*(1-u)+b[k]*(1-f))
}
function cliff(p,plants,r,x,y,z,dx,dz,bottom,pal,edge,kind,stairs,style){
 const side=(a,d,h)=>[x+dx*(.5+d)-dz*a,h,z+dz*(.5+d)+dx*a]
 const h=y-bottom
 const cliffHue=tint(pal[4],pal[5],.32)
 const lip=kind==='sand'?pal[0]:kind==='stone'&&style.base?style.base:kind==='road'&&style.lane?style.lane:groundTones[kind]||pal[0]
 if(h<.08){
  // Even the tiny step from grass to water or from ice to a stream
  // exposes the sky when the camera looks across the surface.
  for(let i=1;i<rim.length;i++){
   const a=rim[i-1],b=rim[i]
   p.quad(side(a,0,y),side(b,0,y),side(b,0,bottom),side(a,0,bottom),lip,lip,cliffHue,cliffHue)
  }
  return
 }
 const topY=y-.074
 const layers=Math.max(1,Math.round(h/.33))
 const rows=edge?[]:null
 let last
 for(let j=0;j<=layers;j++){
  const t=j/layers,v=topY-t*(topY-bottom),dip=.037+Math.sin(j*1.34)*.037
  const points=[]
  for(let i=0;i<=3;i++){
   // Adjacent walls share a vertical line. Only the interior vertices
   // project out from the bank. The last row meets the lower surface.
   const corner=i===0||i===3
   const jitter=corner?0:(r()-.5)*.19
   const a=rim[i*2]+(j===layers?0:jitter)
   const bulge=dip+r()*.083
   const height=v+(j===0||j===layers?0:(r()-.5)*.18)
   const d=corner||j===layers?0:j===0?bulge*.25:stairs?bulge*.18:bulge
   points.push(side(a,d,corner&&edge&&j===layers?-2.88:height))
  }
  for(let i=0;i<3;i++){
   if(!j){
    // Keep the broad rock facets but split both contact edges at the
    // same six intervals as the surface on the other side of the join.
    const mid=side(rim[i*2+1],0,y)
    p.quad(side(rim[i*2],0,y),mid,points[i+1],points[i],lip,lip,cliffHue,cliffHue)
    p.tri(points[i+1],mid,side(rim[i*2+2],0,y),cliffHue,lip,lip)
   }else{
    const color=tint(pick(r,baseStone),cliffHue,.45),c=hue(color,(j===1?.74:.87+.3*r())*(edge?1-t*.57:1))
    const split=j===layers&&!edge
    const right=split?side(rim[i*2+1],0,bottom):points[i+1]
    p.quad(last[i],last[i+1],right,points[i],hue(c,1.07),c,hue(c,.92),hue(c,.68))
    if(split)p.tri(right,last[i+1],points[i+1],hue(c,.92),c,hue(c,.87))
   }
  }
  if(rows)rows.push(points)
  last=points
 }
 for(let j=0;j<6;j++){
  const along=(j+.5)/6-.5
  const [a,b,c]=side(along,-.023,y-.053)
  const size=Math.min(.093+r()*.051,j===0||j===5?.094:.14)
  const tile=kind==='grass'||kind==='sand'||kind==='snow'
  const tone=r()>.65&&tile?pal[6]:lip
  const light=.83+r()*.18,height=.064+r()*.041,spin=r()*TAU
  if(!stairs)p.add('rock',hue(tone,light),a,b,c,size,height,size,[0,spin,0],.49)
  if(r()<.39&&kind==='grass'&&!stairs){
   const [tx,,tz]=side(along,-.048,y)
   plants.tuft(r,tx,y,tz,pal[7],r()*.67+.53)
  }
 }
 if(edge){
  // Follow the triangles on the cliff, including their irregular relief.
  // A fixed offset either buries the leaves or leaves a chain in mid-air.
  const along=.1+.8*r()
  const root=facePoint(rows,along,0)
  let prev=root
  if(r()<.67)for(let j=0;j<2+r()*9;j++){
   const contact=facePoint(rows,along+Math.sin(j*.82)*.09,.12+j*.23)
   const leaf=[contact[0]+dx*.038,contact[1],contact[2]+dz*.038]
   plants.rod(pal[6],prev,leaf,.019,.86,4)
   plants.add('flat',hue(pal[r()>.68?6:8],1.03+r()*.44),...leaf,.084,.098,.083,[.2,j,.38],.45)
   prev=leaf
  }
  if(r()<.72)bushes(plants,r,...root,r()*.25+.16,pal,r()<.32)
  if(r()<.79)for(let i=0;i<3;i++){
   const [a,b,c]=side((r()-.5)*.67,.015,y-.49-r()*.94)
   p.add('rock',hue(pal[4],.48+r()*.55),a,b,c,.124+r()*.17,.195+r()*.24,.15+r()*.1,[r()*.4,r(),.3*r()],.26)
  }
 }
}
const groundTones={ice:'#a6f2ff',water:'#48ded1',wood:'#835c36',bridge:'#8c806e',marsh:'#5a967f',lava:'#ff5520',road:'#af996b',stone:'#a9a3a0',snow:'#d1e3ee',sand:'#d9ae72'}
function ground(p,plants,water,fall,r,b,t,pal,style){
 const {x,z}=coord(b,t),y=surfaceY(t)
 const kind=bed(b,t),lava=kind==='lava',ice=kind==='ice',stony=['road','stone'].includes(kind)
 let color=kind==='grass'?tint(pal[0],pal[1],r()*.27):groundTones[kind]||pal[0]
 if(kind==='sand')color=pal[0]
 if(stony&&style.seam)color=style.seam
 if(crossing(t))bridge(p,r,x,yAt(t),z,b,t,style)
 const brook=stream(b,t)
 if(brook)waterSurface(water,x,y,z,Array.from({length:4},()=>kind==='marsh'?new T.Color(.55,.69,.4):hue(sideColor,.7+r()*.48)))
 else{
  const div=rim.length-1
  const vv=[]
  for(let i=0;i<=div;i++){
   let row=[]
   for(let j=0;j<=div;j++){
    const a=rim[i],c=rim[j]
    const ox=(i===0||i===div)?0:.10*(r()-.5),oz=(j===0||j===div)?0:.1*(r()-.5)
    const shade=dirs.reduce((s,[dx,dz])=>{
     const neigh=at(b,t.x+dx,t.z+dz)
     if(neigh&&neigh.kind!=='void'&&(neigh.h>t.h||neigh.prop)&&dx*a+dz*c>.25)return s*(dx*a+dz*c>.49?.64:.94)
     return s
    },1)
    let co=hue(color,(.85+r()*.27)*shade)
    if(lava)co=tint('#b3280a','#ffcf27',r())
    const border=i===0||i===div||j===0||j===div
    row.push([[x+a+(border?0:ox),y,z+c+(border?0:oz)],co])
   }
   vv.push(row)
  }
  for(let i=0;i<div;i++)for(let j=0;j<div;j++){
   const c=[vv[i][j],vv[i][j+1],vv[i+1][j+1],vv[i+1][j]]
   p.quad(...c.map(n=>n[0]),...c.map(n=>n[1]),up)
  }
  if(stony&&style.panel)floorPlate(p,r,x,yAt(t),z,style,t.kind==='road')
  else if(stony)stones(p,r,x,yAt(t),z,.993,.993,t.kind==='stone',t.kind==='road'?1:.87,style)
  if(!stony&&!lava&&!ice){
   const isGrass=t.kind==='grass'
   for(let j=0;j<43;j++){
    const sx=r()-.5,sz=r()-.5,w=.009+r()*.057
    const u=x+sx*(1-2*w),f=z+sz*(1-2*w)
    const c=hue(isGrass?pick(r,[pal[6],pal[0],pal[1],pal[7]]):pal[0],.8+r()*.45)
    p.tri([u-w,y+.003,f],[u,y+.003,f+w*.81],[u+w,y+.003,f-w*.31],c,c,c,up)
   }
   for(let j=0;j<(isGrass?7:3);j++){
    const a=r()*TAU,rr=.323+.127*r(),dx=Math.sin(a),dz=Math.cos(a)
    if(isGrass)plants.tuft(r,x+dx*rr,y,z+dz*rr,pick(r,[pal[0],pal[1],pal[6]]),.39+r()*.52)
    if(r()>.75){
     const tone=hue(pal[3],.7+r()*.6),s=.042+r()*.055,reach=Math.min(rr,.49-Math.max(s,.072))
     p.add('flat',tone,x+dx*reach,y+.013,z+dz*reach,s,.04,.072,[r()*.43,a,0],.28)
    }
   }
   if(isGrass&&r()>.5){
    let a=r()*TAU,col=pick(r,['#fffae4','#ffb623','#ffe9ab','#ff7173','#fffde4'])
    for(let q=0;q<5;q++){
     const dx=x+.34*Math.cos(a)+r()*.18-.09,dz=z+.34*Math.sin(a)+r()*.18-.09
     petals(plants,dx,y+.032+r()*.045,dz,col,.5+r()*.67,[dx,y-.013,dz])
    }
   }
  }
 }
 for(const [dx,dz] of dirs){
  const adj=at(b,t.x+dx,t.z+dz)
  const edge=open(adj)
  const bank=edge?-2.7-r()*.3:surfaceY(adj)
  const paved=stony&&!edge&&['road','stone'].includes(adj.kind)&&!t.prop&&!adj.prop
  if(!brook&&y>bank){
   if(stony&&style.panel)fascia(p,x,y,z,dx,dz,edge?-2.88:bank,edge,style)
   else cliff(p,plants,r,x,y,z,dx,dz,bank,pal,edge,kind,paved&&t.h===adj.h+1,style)
  }
  if(paved&&adj.h===t.h+1)stair(p,r,x,yAt(t),z,dx,dz,yAt(adj)-yAt(t),style.path)
  if(brook){
   if(edge)waterfall(p,fall,r,b,t,x,y,z,dx,dz)
   else if(y>bank)waterStep(fall,x,y,z,dx,dz,bank)
   if(!edge&&!stream(b,adj)&&bank>y){
    for(let j=0;j<10;j++){
     const v=(r()-.5)*.87
     const sx=x+dx*(.395+r()*.061)-v*dz,sz=z+dz*(.395+r()*.061)+v*dx
     p.add('flat',r()>.32?'#cdfef4':'#66e8e6',sx,y+.004,sz,.018+r()*.055,.012,.02+r()*.045,[0,r(),0],.1)
    }
   }
  }
 }
}
function architecture(g,b,r,pal,register,mask,site,style){
 const rocks=rng(33413+b.id),grove=new T.Group()
 // A pine in front of a partner can fade without hiding the entire island
 // or another tree next to it. Keep scenery out of the combat blockers.
 const pine=(x,y,z,k)=>register(tree(grove,r,x,y,z,k,pal,'pine'))
 let detail
 // A windmill and its blades form one solid. A separate house behind
 // another partner must respond independently of the windmill.
 function place(t,fn,size=.95,dx=0,dz=0,rx=.86,rz=.81){
  const p=new Pile(),start=g.children.length
  const startTrees=grove.children.length
  detail=new Pile()
  let {x,y,z}=coord(b,t)
  x+=dx;z+=dz
  const support=(x,y,z,rx,rz)=>{
   if(site&&style.panel)return gallery(p,x,y,z,style)
   shelf(p,rocks,pal,b,x,y,z,rx,rz)
   if(!site)return
   // Low growth and broken stone tie the isolated shelves to the field.
   // Keep an apron in front of doors and the center free of loose rocks.
   for(let j=0;j<22;j++){
    const a=(j+.28*rocks())*TAU/22,xx=x+rx*.863*Math.cos(a),zz=z+rz*.846*Math.sin(a)
    const bush=site.surface==='outdoor'&&[0,1,3,6].includes(site.palette)
    const tone=hue(pal[bush?(j%3?6:7):3],.65+rocks()*.63)
    const size=.075+rocks()*(bush?.105:.084)
    p.add('rock',tone,xx,y+.009,zz,size,(bush?1:.43)*size,size,[0,a,.12],.32)
    if(bush&&j%4===1)petals(p,xx,y+size*.875,zz,j%3?'#fffda6':'#ff8980',.818,[xx,y+.009,zz])
   }
  }
  support(x,y,z,rx,rz)
  fn(x,y,z,size,support)
  p.mesh(g);detail.mesh(g)
  const parts=g.children.slice(start)
  for(const m of parts)m.userData.background=true
  if(parts.length)register(occluder('view-'+x+'-'+z,parts,{landmark:true,min:.055,mask:grove.children.length>startTrees?mask:null}))
 }
 const f=b.feature,back=b.tiles.filter(t=>t.z<1&&t.kind!=='void'&&!wet(t)&&t.kind!=='lava')
 if(back.length&&f!=='none'){
  const left=b.tiles.filter(t=>t.kind!=='void'&&!wet(t)&&t.kind!=='lava'&&!t.prop)
    .sort((a,b)=>(a.x*4+Math.abs(a.z-3))-(b.x*4+Math.abs(b.z-3)))[0]||back[0]
  const right=b.tiles.filter(t=>t.kind!=='void'&&!wet(t)&&t.kind!=='lava'&&!t.prop)
    .sort((a,b)=>(b.x*4-Math.abs(b.z-3))-(a.x*4-Math.abs(a.z-3)))[0]||back.at(-1)
  const ledge=(t,side,fn)=>place(t,fn,1,side<0?-t.x-1.22:b.w-t.x+.22,0)
  if(site){
   // All three shelves are outside the bounding rectangle, including
   // the upper floors of the Earth Gym and the bends of Victory Road.
   const north=back.reduce((a,t)=>Math.abs(t.x-(b.w-1)/2)<Math.abs(a.x-(b.w-1)/2)?t:a)
   const build=slot=>(x,y,z)=>fieldLandmark(detail,r,site,slot,x,y,z)
   place(left,build(0),1,-left.x-1.75,0,1.17,1.22)
   place(north,build(1),1,0,-1.75,1.26,1.169)
   place(right,build(2),1,b.w-right.x+.75,0,1.17,1.22)
   return
  }
  // The workshop retains the scenery selected by the map's author.
  if(f==='port'||f==='village'){
   ledge(left,-1,(x,y,z)=>{
    if(f==='port')beaconTower(detail,r,x,y,z,.82)
    else cottage(detail,r,x,y,z,1.08)
   })
   ledge(right,1,(x,y,z)=>cottage(detail,r,x,y,z,.91,f==='port'?'#00848e':'#2f6d8d',b.region===5))
   place(back[0],(x,y,z)=>cottage(detail,r,x,y,z,.78,'#c05633',b.region===5),1,-.26,-1.13)
  }else if(f==='cave'){
   const glow=['#70ecfb','#958aff','#5ed2de','#ca5fff','#ffa534','#6fe4ff','#bc8aff','#f285ff'][b.region]
   for(let i of [-1,1])ledge(i===1?right:left,i,(x,y,z)=>crystals(detail,r,x,y,z,1.16,glow))
   place(back.at(-2)||back.at(-1),(x,y,z)=>arch(detail,r,x,y,z,1.11),1,0,-1.13,1.24)
  }else if(['gate','ruins'].includes(f)){
   const t=back[Math.floor(back.length/2)]
   place(t,(x,y,z,s,support)=>{
    arch(detail,r,x,y,z+.04,s)
    for(const d of [-1,1]){
     const a=x+d*1.46
     support(a,y-.14,z-.05,.75,.71)
     ruin(detail,r,a,y-.14,z-.05,.7,pal,f!=='ruins')
    }
   },1,0,-1.17,1.12)
  }else if(f==='watch'||f==='mill'){
   // Along the left rim the second tower must follow the bank.
   // An offset across the bank puts its base in a playable square.
   const flank=b.id===0||f==='mill'
   place(b.id===0?at(b,0,3):f==='mill'?left:back[0],(x,y,z,s,support)=>{
    ruin(detail,r,x,y,z,s,pal)
    const a=flank?x:x+1.14,d=flank?z+(b.id===0?1.12:-1.12):z
    support(a,y-.09,d,.69,.67)
    ruin(detail,r,a,y-.09,d,s*.74,pal,false)
    banner(detail,a,y+.25+1.519*s*.74,d,.66,'#bd3233')
    if(f==='mill'){
     detail.rod('#874e2b',[x,y+1.9,z+.29],[x,y+1.9,z+.74],.072,1)
     const blades=new Pile()
     for(let j=0;j<4;j++){
      const a=j*Math.PI*.5+.42
      blades.add('slab','#fee5ad',x+Math.cos(a)*.65,y+1.9+Math.sin(a)*.65,z+.72,.84,.14,.06,[0,0,a])
      blades.rod('#874e2b',[x,y+1.9,z+.72],[x+Math.cos(a),y+1.9+Math.sin(a),z+.72],.046,1)
     }
     blades.add('round','#b98d4c',x,y+1.9,z+.76,.14,.14,.12)
     const m=blades.mesh(g);m.geometry.translate(-x,-(y+1.9),-(z+.72));m.position.set(x,y+1.9,z+.72);m.userData.mill=true;m.userData.background=true
    }
   },b.id===0?.81:f==='watch'?1.03:.86,b.id===0?-1.22:f==='mill'?-left.x-1.22:-.31,flank?0:-1.24)

  }else{
   place(back[0],(x,y,z)=>pine(x,y,z,1.18),1,0,-1.07)

  }
  const end=back.at(-1)
  if(f==='watch'||f==='grove'){
   // Set the branches behind the arch, clear of both stone piers.
   place(end,(x,y,z)=>{
    arch(detail,r,x-.08,y,z+.24,.81)
    pine(x+.64,y,z-.61,.91)
    pine(x-.77,y,z-.58,.62)
   },1,.12,-1.18,1.14,1.05)
  }else if(f==='gate'||f==='ruins'||f==='mill'){
   // On narrow ridges the eastern tower can be almost at the last tile.
   const offset=f==='mill'?.12:Math.max(.12,back[Math.floor(back.length/2)].x+3.1-end.x)
   place(end,(x,y,z)=>{
    pine(x+.49,y,z-.12,.96)
    pine(x-.52,y,z,.62)
   },1,offset,-1.13,.96)
  }
  if(b.id===0){
   place(at(b,0,1),(x,y,z)=>{pine(x,y,z,.94);pine(x+.2,y,z+.63,.65)},1,-1.13,.11)
   place(at(b,10,4),(x,y,z)=>{ruin(detail,r,x,y,z,.73,pal,false);banner(detail,x,y+1.38,z,.75,'#cf3f2c')},1,1.17,-.38)
  }
 }
 for(const mesh of grove.children)mesh.userData.background=true
 if(grove.children.length)g.add(grove)
}
function barrier(p,t,r,x,y,z,pal){
 if(t.prop==='vines'){
  for(let n=0;n<4;n++){
   let prev=[x+(n-1.5)*.19,y,z]
   for(let i=1;i<=11;i++){
    const a=i*.54+n*1.57,h=i*.089
    const b=[x+(n-1.5)*.19+.139*Math.cos(a),y+h,z+.23*Math.sin(a)]
    p.rod(n%2?'#3e872a':'#5da62e',prev,b,.071,.86,7)
    if(i%2){
     p.add('leaf',i%3?'#98cd34':'#c0e231',b[0]+.066*Math.sin(a),b[1],b[2],.17,.061,.088,[.28,a,.55],.42)
     if(i===9)petals(p,b[0],b[1]+.15,b[2],'#fff6bc',1.36,b)
    }
    prev=b
   }
  }
  return
 }
 if(t.wallType==='Ice'){
  for(let i=0;i<7;i++){
   const h=.52+.38*(i%2)+r()*.23
   const a=x+(i-3)*.127,b=z+.13*Math.sin(8*i)
   p.cyl(i%2?'#67d8ff':'#52bce9',a,y+h*.41,b,.195,h*.82,.73,6)
   p.cyl('#caefff',a,y+h*.96,b,.142,h*.28,.025,6)
   p.rod('#edffff',[a-.073,y+h*.33,b+.135],[a-.047,y+h*.77,b+.104],.013,.72)
  }
  return
 }
 if(t.wallType==='Steel'){
  for(let k=0;k<3;k++){
   p.box(k===1?'#51627f':'#8396b1',x,y+k*.33+.18,z,.91,.31,.53)
   for(const sign of [-1,1]){
    p.box('#324160',x+sign*.38,y+k*.33+.18,z,.112,.34,.64)
    for(const face of [-1,1])p.add('round','#ffd885',x+sign*.38,y+k*.33+.18,z+.321*face,.044,.044,.02)
   }
  }
  p.box('#d2dae7',x,y+1.028,z,.95,.073,.64)
  return
 }
 for(let j=0;j<4;j++)for(let l=0;l<2;l++)p.box(pick(r,stone),x+(l-.5)*.45,y+.14+j*.286,z,.453,.297,.59)
}

// Terrain-changing attacks resolve during animation. Rebuild only the
// affected sections and their shared edges, leaving distant cliffs and
// trees (including their current transparency) on the GPU.
function plotGarden(b){
 const plots=new Map()
 for(const t of b.tiles){
  if(t.kind==='void')continue
  const key=Math.floor(t.x/3)+','+Math.floor(t.z/3)
  if(!plots.has(key))plots.set(key,{key,tiles:[],signature:''})
  const plot=plots.get(key)
  const ledge=t.h>=2&&!wet(t)&&b.tiles.some(p=>p.kind!=='void'&&p.h<=t.h-2&&Math.max(Math.abs(p.x-t.x),Math.abs(p.z-t.z))<=3)
  plot.tiles.push({t,ledge})
  // Bank heights, bridge posts, stairs and the shade cast by neighbouring
  // props all depend on the four adjoining tiles.
  plot.signature+='|'+[t.i,t.kind,t.h,t.prop,t.wallType,ledge].join(',')
  for(const [dx,dz] of dirs){
   const p=at(b,t.x+dx,t.z+dz)
   plot.signature+=p?'/'+p.kind+','+p.h+','+Number(!!p.prop):'/'
   if(p&&crossing(p))plot.signature+=':'+bed(b,p)
   // The ends of a fall depend on the openings diagonally beside it.
   if(stream(b,t))plot.signature+=open(at(b,t.x+dx-dz,t.z+dz+dx))?'o':'x'
  }
 }
 return plots
}

// A transparent mesh still casts an opaque directional shadow. Thin the
// shadow by texel so overlapping leaves don't deepen it during a fade.
function canopyShadow(obj){
 const depth=obj.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=s=>{
  s.uniforms.canopy={get value(){return obj.material.opacity}}
  s.fragmentShader='uniform float canopy;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if (noise >= canopy) discard;
  `)
 }
 obj.material.addEventListener('dispose',()=>depth.dispose())
}
function buildPlot(b,plot,pal,mask,style,site){
 const group=new T.Group(),occluders=[],blockers=[],streams=[],grass=[]
 const land=new Pile(),plants=new Meadow(),water=new Pile(),fall=new Falls()
 for(const {t,ledge} of plot.tiles){
  const r=rng(176523+t.i*19931+b.id*331)
  const {x,y,z}=coord(b,t)
  if(ledge){
   const solid=new Pile(),flora=new Meadow()
   ground(solid,flora,water,fall,r,b,t,pal,style)
   const surface=solid.mesh(group),leaves=flora.p.length?flora.leaves(group,{mat:foliageMaterial(),castShadow:false},grass):null
   occluders.push(occluder('ledge-'+t.i,[surface,leaves],{t,x,z,rx:.5,rz:.5,top:y+.04,ground:true,mask,min:.075}))
  }else ground(land,plants,water,fall,r,b,t,pal,style)
  if(t.prop){
   let block
   if(t.prop==='tree')block=tree(group,r,x,y,z,.74+r()*.18,pal,((site?.palette??b.region)===5||site?.surface==='memorial'||r()>.53)?'pine':'oak',t)
   else{
    const p=new Pile()
    if(t.prop==='rock'){
     if(!siteBlock(p,r,x,y,z,site))boulder(p,r,x,y,z,1.08,pal)
    }
    else barrier(p,t,r,x,y,z,pal)
    const shadow=shade(group,x,y,z,.62,.57,.54)
    const obj=p.mesh(group,t.prop==='vines'?{mat:foliageMaterial()}:{})
    block=occluder('prop-'+t.i+'-'+t.prop,[obj,shadow],{t,x,y,z,h:.81,rx:.39,rz:.39,min:.075})
    block.parts[1].contact=true
   }
   blockers.push(block);occluders.push(block)
  }
 }
 land.mesh(group)
 if(plants.p.length)plants.leaves(group,{mat:foliageMaterial(),castShadow:false},grass)
 if(water.p.length)streams.push(water.mesh(group,{mat:waterMaterial(),castShadow:false}))
 if(fall.p.length)streams.push(fall.mesh(group,{mat:waterMaterial(true),castShadow:false}))
 return {group,occluders,blockers,streams,grass}
}

export function createGarden(scene,b,old){
 const group=new T.Group();scene.add(group)
 const site=fieldSite(b),style=fieldMaterials(site,palettes,b.region),{pal}=style,plots=plotGarden(b)
 const board=[b.id,b.region,b.w,b.h,site?.key||b.feature].join('/')
 const mask=old?.mask||makeWindow(),previous=new Map(old?.occluders.map(o=>[o.key,o.fade]))
 const blockers=[],winds=[],occluders=[],streams=[],grass=[]
 const register=o=>{
  if(!o)return
  o.fade=previous.get(o.key)||0
  occluders.push(o)
 }
 for(const plot of plots.values()){
  const cached=old?.board===board&&old.plots.get(plot.key)
  const reuse=cached&&cached.signature===plot.signature&&cached.tiles.every(({t},i)=>t===plot.tiles[i].t)
  const part=plot.part=reuse?cached.part:buildPlot(b,plot,pal,mask,style,site)
  group.add(part.group)
  blockers.push(...part.blockers)
  streams.push(...part.streams)
  grass.push(...part.grass)
  part.occluders.forEach(register)
 }
 // Keep prop selection and sightline order independent of batching.
 occluders.sort((a,b)=>a.t.i-b.t.i)
 blockers.sort((a,b)=>a.t.i-b.t.i)
 const effects=b.tiles.filter(t=>t.kind!=='void'&&(t.burn||t.cloud)).map(t=>({t,...coord(b,t)}))
 const paintEffects=fieldEffects(group,effects)
 const random=rng(8734+b.id)
 architecture(group,b,random,pal,register,mask,site,style)
 if(b.rescue&&!b.rescue.uid){
  const {x,y,z}=coord(b,b.tiles[b.goal])
  sealedBall(group,register,b,x,y,z)
 }else if(b.goal!=null){
  const {x,y,z}=coord(b,b.tiles[b.goal]),p=new Pile()
  p.cyl('#cf9a39',x,y+.04,z,.34,.12,1,12)
  if(b.goalHP)p.cyl('#e9c997',x,y+.29,z,.234,.48,.68,8)
  if(barrierUp(b)){
   const hue=color(b.barrier)
   p.cyl('#593825',x,y+.19,z,.395,.18,1,8)
   p.cyl('#f8cc68',x,y+.30,z,.424,.07,1,8)
   p.cyl('#273349',x,y+.36,z,.38,.08,.92,8)
   for(let j=0;j<6;j++){
    const a=j*TAU/6,vx=x+.324*Math.cos(a),vz=z+.324*Math.sin(a)
    p.cyl(hue,vx,y+.48,vz,.103,.29,.87,5)
    p.cyl('#fff2ba',vx,y+.672,vz,.092,.114,0,5)
   }
   p.add('flat',hue,x,y+.82,z,.314,.453,.314)
   p.add('flat','#fff4b9',x,y+1.34,z,.079,.10,.079)
  }else banner(p,x,y+(b.goalHP?.77:.39),z,.84,b.goalSide?'#cf403d':'#156a9e')
  const radius=barrierUp(b)?.4:.23
  register(occluder('flag-'+b.goal,[p.mesh(group)],{x,z,rx:radius,rz:radius,min:.25}))
 }
 const mills=[],back=[],spheres=[]
 group.traverse(o=>{
  if(o.material?.userData.time)winds.push(o.material.userData.time)
  if(o.userData.mill)mills.push(o)
  if(o.userData.clockwork)spheres.push(o)
  if(o.userData.background)back.push(o)
 })
 function animate(time,waterTime=time){
  for(const m of streams)m.material.uniforms.clock.value=waterTime
  for(const t of winds)t.value=time
  for(const o of mills)o.rotation.z=time*.58
  for(const o of spheres)o.rotation.set(.21*Math.sin(time*.53),time*.71,.3*Math.cos(time*.7))
  paintEffects?.(time)
 }
 return {group,site,blockers,back,occluders,mask,animate,board,plots,grass,dispose(){disposeGroup(group)}}
}

