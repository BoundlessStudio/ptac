import * as T from 'three'
import {rng} from './rules.js'
import {batch,pulse,TAU} from './fx-parts.js'

// World-space accents left by an attack. Keep the centre clear for the
// occupant and let both effects show when a burning tile is contaminated.
function pool(color){
 const geo=new T.CircleGeometry(1,24),tint=new T.Color(color),colors=[]
 for(let i=0;i<geo.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b,i?0:1)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 return geo.rotateX(-Math.PI/2)
}
function flame(){
 const shape=new T.LatheGeometry([[.03,0],[.67,.03],[.92,.19],[.79,.34],[.51,.55],[.27,.71],[.08,.89],[.001,1]].map(p=>new T.Vector2(...p)),10)
 const v=shape.attributes.position,colors=[]
 for(let i=0;i<v.count;i++){
  const y=v.getY(i)
  v.setX(i,v.getX(i)+Math.sin(y*6.9)*y*.89)
  v.setZ(i,v.getZ(i)+.64*y*y)
  const c=new T.Color(0xfffee2).lerp(new T.Color(0xffae12),Math.min(1,y*4)).lerp(new T.Color(0xfc310a),Math.min(1,Math.max(0,y-.24)*1.4))
  colors.push(c.r,c.g,c.b)
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.computeVertexNormals()
 return shape
}
function bead(){
 const shape=new T.SphereGeometry(1,11,9)
 const verts=shape.attributes.position,colors=[]
 for(let i=0;i<verts.count;i++){
  const c=new T.Color(0x7a228f).lerp(new T.Color(0xf58bff),.49+.48*verts.getY(i))
  if(verts.getY(i)>.59&&verts.getX(i)>.05)c.lerp(new T.Color(0xffecfe),.84)
  colors.push(c.r,c.g,c.b)
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return shape
}
export function fieldEffects(group,tiles){
 if(!tiles.length)return
 const layers=[]
 const add=(name,geo,items,alpha,pose,order=4)=>{
  const draw=batch(group,geo,items,()=>0xffffff,pose)
  const obj=group.children.at(-1)
  obj.name=name;obj.renderOrder=order;obj.material.vertexColors=true
  layers.push(t=>draw(t,alpha))
  return obj
 }
 for(const fire of [true,false]){
  const sites=tiles.filter(q=>fire?q.t.burn:q.t.cloud)
  if(!sites.length)continue
  const color=fire?0xff4604:0x9721dd
  add(fire?'Scorched grass':'Toxic mist',pool(color),sites,.83,(o,q,t)=>{
   o.position.set(q.x,q.y+(fire?.036:.031),q.z)
   o.scale.setScalar(.59+.04*Math.sin(t*3+q.t.i))
  },2)
  const dots=sites.flatMap(q=>{
   const r=rng(q.t.i*13+37)
   return Array.from({length:fire?8:6},(_,n)=>{
    const a=n*2.4+r()*.48,rad=.22+r()*.22
    return {x:q.x+rad*Math.sin(a),y:q.y+.023,z:q.z+rad*Math.cos(a),a,k:r(),lag:r()}
   })
  })
  if(fire){
   add('Grass fire',flame(),dots,.95,(o,e,t)=>{
    const p=(t*1.45+e.lag)*TAU,h=.34+.19*e.k+.094*Math.sin(p)
    const w=.103+.041*e.k+.02*Math.cos(p)
    o.position.set(e.x,e.y,e.z);o.rotation.set(.16*Math.sin(p*.7),e.a+t*1.52,-.12*Math.cos(p*.8));o.scale.set(w,h,w)
   })
   const sparks=new T.OctahedronGeometry(1)
   sparks.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:sparks.attributes.position.count},()=>[1,.74,.065]).flat(),3))
   add('Cinders',sparks,dots,.94,(o,e,t)=>{
    const p=(t*(.67+e.k*.39)+e.lag)%1
    o.position.set(e.x+.15*p*Math.sin(5*p+e.a),e.y+.18+.7*p,e.z-.11*p)
    o.scale.setScalar(.033*pulse(p));o.scale.y*=1.69
   })
  }else{
   const bubbles=add('Venom bubbles',bead(),dots,.73,(o,e,t)=>{
    const p=(t*(.46+e.k*.16)+e.lag)%1
    o.position.set(e.x+.06*Math.sin(8*p+e.a),e.y+.041+p*(.39+e.k*.23),e.z+.071*Math.sin(5*p))
    o.rotation.y=e.a; o.scale.setScalar((.059+e.k*.079)*pulse(p)**.47);o.scale.y*=1+.11*Math.sin(11*p)
   })
   // A camera-facing crescent keeps the tiny bubbles readable even from
   // above, where a fixed highlight would disappear behind the surface.
   bubbles.material.side=T.FrontSide
   bubbles.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 bubbleNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     bubbleNormal=normalMatrix*mat3(instanceMatrix)*normal;
    `)
    shader.fragmentShader='varying vec3 bubbleNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 unitSphere=normalize(bubbleNormal);
     float edge=pow(1.0-max(unitSphere.z,0.0),1.03);
     float glint=dot(unitSphere,normalize(vec3(-.44,.5,.76)));
     float lightSpot=smoothstep(.875,.979,glint);
     outgoingLight=mix(outgoingLight,vec3(1.0,.72,1.0),.79*edge+.92*lightSpot);
     diffuseColor.a=clamp(diffuseColor.a*(.75+.64*edge+.72*lightSpot),0.,1.);
     #include <opaque_fragment>
    `)
   }
   add('Miasma',pool(0xdd80ff),dots,.48,(o,e,t)=>{
    const p=(t*.38+e.lag)%1
    o.position.set(e.x,e.y+.043+.17*p,e.z)
    o.rotation.set(.33*Math.sin(e.a),e.a,.49)
    o.scale.setScalar(.34*pulse(p))
   },3)
  }
 }
 return t=>{for(const paint of layers)paint(t)}
}

