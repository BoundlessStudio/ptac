import {Pile,hue,tint,TAU} from './sculpt.js'

// Small architectural models along the rim of the battlefield. Every component
// is batched into the background mesh, apart from turning sails and orreries.
const timber='#65382a',copper='#b66636',sun='#ffe491',brass='#ddaa56',slate='#355264',glass='#2c5764'
// Support off-board landmarks with a level cap and a faceted skirt down
// to the mist. Keep the side against the board clear of playable tiles.
export function shelf(p,r,pal,b,x,y,z,rx,rz){
 const count=14,base=tint(pal[4],pal[5],.36)
 const nx=Math.abs(x)>b.w/2?Math.sign(x):0,nz=Math.abs(z)>b.h/2?Math.sign(z):0
 const clip=(a,d,n,edge)=>n?n*Math.max(edge,n*(a+d)):a+d
 const round=v=>Math.sign(v)*Math.abs(v)**.62
 const ring=(depth,spread,jitter)=>Array.from({length:count},(_,j)=>{
  const a=TAU*j/count,k=spread+jitter*(r()-.5)
  return [clip(x,rx*round(Math.cos(a))*k,nx,b.w/2),depth+(r()-.5)*jitter,clip(z,rz*round(Math.sin(a))*k,nz,b.h/2)]
 })
 const cap=ring(y,1,0)
 let last=cap
 const bands=Math.ceil((y+2.88)/.48)
 for(let i=0;i<=bands;i++){
  const v=i/bands,depth=y-.12-v*(y+2.76)
  const row=ring(depth,i===0?1.04:1.01-.15*v,i===0?.052:.22)
  for(let j=0;j<count;j++){
   const k=(j+1)%count
   if(!i)p.tri([x,y,z],cap[k],cap[j],pal[0],pal[6],pal[6])
   const c=hue(i?base:pal[6],(.84+r()*.25)*(1-.53*v))
   p.quad(last[j],last[k],row[k],row[j],c,hue(c,1.07),hue(c,.78),hue(c,.91))
  }
  last=row
 }
}

export function cottage(p,r,x,y,z,s,roof='#c9522a',frost=false){
 const wood=hue(timber,1.14)
 const block=(c,dx,dy,dz,w,h,d,bevel=false)=>p.box(c,x+s*dx,y+s*dy,z+s*dz,w*s,h*s,d*s,0,bevel)
 const rod=(c,a,b,t=.028)=>p.rod(c,[x+s*a[0],y+s*a[1],z+s*a[2]],[x+s*b[0],y+s*b[1],z+s*b[2]],t*s,1)
 block('#887465',0,.135,0,1.23,.37,.99,true)
 block('#f4d5a1',0,.64,0,1.11,.87,.89,true)
 for(const end of [-1,1]){
  const front=end*.455
  p.tri([x-s*.55,y+1.04*s,z+s*front],[x+s*.55,y+1.04*s,z+s*front],[x,y+1.62*s,z+s*front],'#ffdfa5')
  block(wood,0,1.01,front,1.17,.074,.065)
  block(wood,0,.26,front,1.19,.083,.072)
  block(wood,0,1.27,front,.06,.55,.084)
  for(const side of [-1,1]){
   block(wood,side*.533,.65,front,.07,.87,.08)
   rod(wood,[0,1.66,front],[side*.62,.99,front],.044)
   block(wood,side*.345,.694,front,.254,.336,.064,true)
   block(sun,side*.345,.694,front+end*.04,.194,.274,.031)
   block(wood,side*.345,.694,front+end*.06,.035,.307,.022)
   block(wood,side*.345,.694,front+end*.06,.218,.028,.025)
   block(wood,side*.345,.5,front+end*.072,.294,.046,.135,true)
   block('#65a033',side*.345,.54,front+end*.088,.26,.052,.098,true)
  }
  block('#562e25',0,.519,front,.31,.583,.12,true)
  block('#225068',0,.52,front+.066*end,.247,.529,.047,true)
  block(brass,.061,.504,front+end*.09,.047,.047,.059,true)
  block(slate,.572*end,.61,0,.071,.37,.42)
  block(sun,.585*end,.61,0,.077,.29,.36)
  block(wood,.59*end,.62,0,.09,.31,.04)
  p.add('cube',timber,x+end*s*.354,y+s*1.292,z,s*1.041,s*.08,s*1.145,[0,0,-end*.809])
  for(let i=0;i<6;i++){
   const dx=end*(.056+.121*i),h=1.69-.125*i
   for(let j=0;j<6;j++){
    const tone=hue(frost?'#ebf9ff':roof,.84+r()*.38)
    p.add('slab',tone,x+dx*s,y+h*s,z+s*(.192*j-.48),.221*s,.073*s,.192*s,[0,0,-end*.74],.07)
   }
  }
 }
 p.rod(copper,[x,y+s*1.695,z-s*.599],[x,y+s*1.695,z+s*.599],.072*s,1,8)
 block('#a1654c',.39,1.56,-.2,.17,.69,.156,true)
 block('#eed1a6',.39,1.88,-.2,.24,.068,.215,true)
 block(timber,.39,1.914,-.2,.13,.036,.127)
}
export function beaconTower(p,r,x,y,z,s){
 const ring=(c,h,rad,len,top=1,n=20)=>p.cyl(c,x,y+h*s,z,rad*s,len*s,top,n)
 ring('#61555a',.12,.63,.29,.92)
 ring('#958774',.3,.57,.16,.81)
 for(let i=0;i<6;i++){
  let radius=.458-i*.036
  ring(i%2?'#dd503d':'#ffedcd',.5+i*.243,radius,.25,(radius-.036)/radius)
  if(i%2===0)p.box('#20353d',x,y+s*(.51+i*.243),z+radius*s*.98,.087*s,.149*s,.045*s)
 }
 ring('#784b34',1.884,.31,.19,1.54)
 ring('#d2aa6d',2.004,.498,.112)
 ring(glass,2.117,.293,.133)
 ring('#fff3ab',2.33,.246,.323)
 ring('#ffc421',2.345,.25,.099)
 for(let i=0;i<8;i++){
  const a=TAU*i/8
  p.cyl(slate,x+s*.263*Math.sin(a),y+s*2.33,z+s*.263*Math.cos(a),.025*s,.4*s,1,8)
  p.cyl(slate,x+s*.45*Math.sin(a),y+s*2.15,z+s*.45*Math.cos(a),.017*s,.23*s,1,8)
 }
 ring(slate,2.54,.341,.1)
 ring('#ce3a2c',2.728,.389,.306,.09)
 ring(brass,2.962,.021,.25)
 p.add('round',sun,x,y+3.09*s,z,.052*s,.052*s,.052*s)
}
export function crystals(p,r,x,y,z,k,c='#54d8ef'){
 for(let i=0;i<11;i++){
  const a=i*2.399,dx=Math.sin(a),dz=Math.cos(a)
  const radial=i===0?0:(.18+.4*r())*k,h=i===0?1.73*k:k*(.41+r()),w=(.07+r()*.135)*k
  const bx=x+dx*radial,bz=z+dz*radial,tx=bx+dx*radial*.8,tz=bz+dz*radial*.8
  const base=tint(c,'#261745',.6),top=tint(c,'#efffff',r()*.68)
  for(let j=0;j<6;j++){
   const u=j*Math.PI/3+a,v=u+Math.PI/3
   const bottom=q=>[bx+w*Math.cos(q),y-.07,bz+w*Math.sin(q)]
   const mid=q=>[tx+w*.87*Math.cos(q),y+.76*h,tz+w*.87*Math.sin(q)]
   const tone=hue(top,.66+.92*r())
   p.quad(bottom(v),bottom(u),mid(u),mid(v),base,base,tone,top)
   p.tri(mid(u),mid(v),[tx+dx*w*.7,y+h,tz+dz*w*.7],tone,top,'#efffff')
  }
 }
}

export function armillary(g,p,x,y,z,k,heart){
 for(const [h,rad,len,top,colour] of [[.12,.69,.28,.98,slate],[.28,.66,.15,.81,brass],[.54,.45,.4,1.12,'#ddd4ae'],[.76,.59,.12,1.03,copper],[.88,.5,.12,.72,brass]])p.cyl(colour,x,y+h*k,z,rad*k,len*k,top,12)
 const glass=heart?'#e2aaff':'#8ef7fd'
 for(let i=0;i<8;i++){
  const a=TAU*i/8
  p.cyl(slate,x+Math.sin(a)*k*.48,y+.51*k,z+Math.cos(a)*k*.48,.048*k,.435*k,1,6)
 }
 const c=new Pile()
 c.add('pebble',glass,0,0,0,.278*k,.38*k,.278*k,[.26,0,.34],.5)
 for(let n=0;n<3;n++){
  const arc=a=>{
   const d=k*(.51+.081*n)
   const b=a+.58*n
   return [d*(n===1?Math.sin(a)*.69:Math.cos(b)),d*(n===1?Math.cos(a):Math.sin(b)),d*(n===1?Math.sin(a):n===0?Math.cos(b)*.54:-Math.cos(b)*.46)]
  }
  for(let i=0;i<32;i++){
   const a=TAU*i/32
   c.rod(n===0?'#d19151':brass,arc(a),arc(a+TAU/32),.026*k,1,6)
   if(i%8===1)c.add('round',i===1?glass:sun,...arc(a),.061*k,.061*k,.061*k)
  }
 }
 const m=c.mesh(g);m.position.set(x,y+1.59*k,z);m.userData.clockwork=true;m.userData.background=true
}
export function stair(p,r,x,y,z,dx,dz,h,palette){
 const stones=palette||['#b69574','#bfa57e','#d4b88c','#ccb795','#e2cea6']
 const n=4
 for(let j=0;j<n;j++){
  const u=.5-.087*(n-1-j)
  const a=x+u*dx,f=z+u*dz
  const level=y+h*(j+1)/(n+1)
  p.box(stones[j],a,level-.063,f,dx?.121:.758,.119,dz?.121:.758)
  for(const side of [-1,1]){
   let b=a+side*.36*dz,c=f-side*.36*dx
   p.box(hue(stones[j+1],.8+r()*.24),b,(y+level)/2,c,dx?.132:.117,level-y+.099,dz?.132:.117)
  }
 }
}

