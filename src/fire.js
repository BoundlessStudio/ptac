import * as T from 'three'

// A few imported material graphs animate a cutout stencil over a solid skinned
// volume. Use the original core and joint weights with a moving WebGL cutout.
function centerline(g){
 if(g.getAttribute('coreAxis'))return
 const p=g.attributes.position,uv=g.attributes.uv,loops=new Map(),indices=[]
 for(let i=0;i<p.count;i++){
  const t=Math.round(uv.getY(i)*100)
  const k=t>95?97:t
  if(!loops.has(k))loops.set(k,{c:new T.Vector3(),n:0})
  const ring=loops.get(k)
  ring.c.add(new T.Vector3().fromBufferAttribute(p,i))
  ring.n++
  indices.push(k)
 }
 for(const {c,n} of loops.values())c.divideScalar(n)
 const axis=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++)loops.get(indices[i]).c.toArray(axis,i*3)
 g.setAttribute('coreAxis',new T.BufferAttribute(axis,3))
}
export function fireMaterial(o,key,clock,shiny=false){
 const name=o.material.name
 // The translucent movement grid must be behind the flame or mist. Opaque
 // rocks and bodies still hide these materials through the depth buffer.
 if(/^fire/i.test(name)||name==='smoke')o.renderOrder=9
 if(key===92&&name==='smoke')return gas(o,clock,shiny)
 if([4,5,6,77,78,126,652].includes(key)&&/^fire/i.test(name)){
  o.castShadow=false
  if(/^FireMask/i.test(name))return new T.MeshBasicMaterial({visible:false,transparent:true})
  return ember(o,clock,key,shiny)
 }
 if(![651,10561].includes(key)||!/^Fire(Core|Mask)/i.test(name))return
 o.castShadow=false
 if(/^FireMask/i.test(name)){
  // GLTF material masks are separate meshes on these two rigs.
  return new T.MeshBasicMaterial({visible:false,transparent:true})
 }
 centerline(o.geometry)
 const blue=key===651,mouth=blue&&name!=='FireCoreC'
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.FrontSide})
 mat.customProgramCacheKey=()=>['soul',+blue,+mouth].join('.')
 mat.onBeforeCompile=s=>{
  s.uniforms.tFire=clock
  s.vertexShader=`attribute vec3 coreAxis;
   varying vec2 fireUV;
   uniform float tFire;
   `+s.vertexShader.replace('#include <begin_vertex>',`
    fireUV=uv;
    float wave=sin(tFire*7.+uv.y*13.+uv.x*12.566)*.095;
    vec3 transformed=mix(coreAxis,position,${mouth?'.47':'.88'}+wave);
   `)
  s.fragmentShader=`varying vec2 fireUV;
   uniform float tFire;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
    float x=fireUV.x*6.28318, y=clamp(fireUV.y,0.,1.);
    float wave=sin(3.*x+1.7*sin(y*6.+tFire*5.))*.18
               +sin(x*7.+4.*y+tFire*6.)*.131+sin(2.*x+16.*y+tFire*7.)*.095;
    float heat=smoothstep(.06,.77,y+.55*wave);
    float blade=smoothstep(-.09,.16,y+wave-.115);
    vec3 flame=mix(${blue?'vec3(.013,.065,1.)':'vec3(.0,.19,.27)'},${blue?'vec3(.04,.86,1.1)':'vec3(.0,1.02,.53)'},heat);
    flame+=vec3(.54,.65,.55)*smoothstep(.74,1.,y+wave*.65);
    gl_FragColor=vec4(flame,.15+.81*blade);
   `)
 }
 return mat
}

// Animated volumes use the supplied skin, normals and UVs. The mask meshes
// in the old engine are stencils and cannot be rendered as solid geometry.
function ember(o,clock,id,shiny){
 const {position,uv}=o.geometry.attributes
 let floor=Infinity,top=-Infinity,v0=Infinity
 for(let i=0;i<position.count;i++){
  floor=Math.min(floor,position.getY(i));top=Math.max(top,position.getY(i))
  v0=Math.min(v0,uv.getY(i))
 }
 const mane=(id===77||id===78)&&!!o.material.map
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 mat.name=o.material.name
 const colour=mane&&shiny?id:0
 mat.customProgramCacheKey=()=>mane?'mane3-'+colour:'ember2'
 mat.onBeforeCompile=s=>{
  s.uniforms.tFire=clock
  s.uniforms.span={value:Math.max(.001,top-floor)}
  s.uniforms.startV={value:Math.round(v0)}
  if(mane)s.uniforms.heatMap={value:o.material.map}
  s.vertexShader=`uniform float tFire;
   uniform float startV;
   uniform float span;
   varying vec2 coord;
   varying float sideGlow;
   `+s.vertexShader.replace('#include <begin_vertex>',`
    coord=vec2(uv.x,clamp(uv.y-startV,0.,1.));
    float f=1.-coord.y;
    float phase=tFire*5.-f*9.+position.z/span*1.45;
    vec3 transformed=position;
    transformed.x+=span*f*f*(sin(phase)+.3*sin(phase*2.73))*.074;
    transformed.z+=span*f*f*cos(phase*1.22)*.059;
    transformed.y+=span*f*(sin(phase+position.x/span*17.)*.048+.026*cos(phase*2.));
    sideGlow=abs(normalize(normalMatrix*normal).z);
  `)
  s.fragmentShader=`uniform float tFire;
   ${mane?'uniform sampler2D heatMap;':''}
   varying vec2 coord;
   varying float sideGlow;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
    float x=coord.x*6.2831853, y=coord.y;
    float t=tFire*3.6;
    float w=sin(4.*x+sin(12.*y+t)*.9+sin(t*.6))*.17
          +sin(8.*x+2.*y+t*.63)*.088
          +sin(3.*x+8.*y+t)*.109 + sin(16.*y+t*2.)*.053;
    float v=y*.82+w+sideGlow*.09;
    ${mane?`
    vec2 st=vec2(coord.x+.02*sin(4.*y+t*1.4),y+t*.104);
    float mask=max(texture2D(heatMap,st).r,.69*texture2D(heatMap,st*vec2(1.77,1.3)+vec2(-.31,t*.075)).r);
    float f=pow(mask,.27);
    v=.44*y+.37*f+.18*sideGlow+.74*w;
    float a=smoothstep(.11,.42,v)*smoothstep(.05,.34,y+.17*f+.47*w);
    `:'float a=smoothstep(-.18,.04,v);'}
    if(a<.025)discard;
    vec3 col=mix(vec3(1.,.026,.003),vec3(1.,.265,.006),smoothstep(-.16,.46,v));
    col=mix(col,vec3(1.,.845,.046),smoothstep(.35,.67,v));
    col=mix(col,vec3(1.,.98,.54),smoothstep(.76,1.2,v));
    ${colour===77?`
    col=mix(vec3(.009,.026,.64),vec3(.017,.4,1.),smoothstep(.05,.56,v));
    col=mix(col,vec3(.48,1.,1.),smoothstep(.42,.88,v));
    `:colour===78?`
    col=mix(vec3(.045,.038,.095),vec3(.34,.32,.4),smoothstep(.1,.55,v));
    col=mix(col,vec3(.95,.98,1.),smoothstep(.52,.97,v));
    `:''}
    gl_FragColor=vec4(col,a*.97);
   `)
 }
 return mat
}

function gas(o,clock,shiny){
 o.castShadow=false
 const mat=new T.MeshBasicMaterial({side:T.BackSide,transparent:true,depthWrite:false})
 mat.name='smoke'
 mat.customProgramCacheKey=()=>shiny?'gas4lit':'gas4'
 mat.onBeforeCompile=s=>{
  s.uniforms.tGas=clock
  s.vertexShader=`varying vec3 mist;
   uniform float tGas;
   `+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 p=(position-vec3(0.,.5,0.))*1.73;
    float d=sin(p.x*8.+p.y*5.+tGas*2.)*cos(p.z*7.-tGas*1.4);
    float e=cos(p.x*4.-p.z*3.+tGas*.8)*sin(p.y*9.-tGas*2.);
    vec3 transformed=position+normal*(.091*d+.072*e-.025);
    mist=p;
   `)
  s.fragmentShader=`varying vec3 mist;
   uniform float tGas;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=mist;
    float t=tGas*1.56;
    float w=sin(6.*p.z+4.*p.x+t)*cos(p.y*6.-t)*.35+
            sin(9.*p.x+4.*p.y-t+cos(p.z*8.+t))*.21+
            sin(18.*p.y+13.*p.z+t*1.6+sin(9.*p.x))*.11;
    float lum=smoothstep(-.52,.58,w+.11*p.y);
    vec3 col=mix(${shiny?'vec3(.025,.015,.18),vec3(.123,.45,.94)':'vec3(.12,.018,.225),vec3(.65,.285,.95)'},lum);
    gl_FragColor=vec4(col,.23+.65*smoothstep(-.41,.14,w));
   `)
 }
 return mat
}

