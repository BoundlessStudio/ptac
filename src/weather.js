import {artPath} from './art-path.js'
import * as T from 'three'
import {rng} from './rules.js'
import {fieldSite,kantoSkies,regionalSkies} from './kanto/field-sites.js'
export function skyKey(b){return fieldSite(b)?.sky||(b.feature==='cave'?'cave':regionalSkies[b.region]||'sky-greenway')}
const haze={...kantoSkies,coast:0x4a9db4,fen:0x184467,cinder:0x643957,winter:0x7499c3,cave:0x2d3067}
// The weather field is anchored to the board in world space, not the viewport.
// Deterministic spawn points keep drops in place as the camera orbits.
export class WeatherLayer{
 constructor(scene){
  const random=rng(1919)
  const coords=[],keys=[],lines=[],slope=[]
  for(let j=0;j<820;j++){
   let x=random()*16-8,y=random()*11,z=random()*15-7.5,seed=random()
   coords.push(x,y,z);keys.push(seed)
   lines.push(x,y,z,x,y,z);slope.push(0,seed,1,seed)
  }
  const u=this.uniforms={time:{value:0},pixels:{value:72},mode:{value:0},hue:{value:new T.Color(0xffdf9a)}}
  function geo(position,name,extras,count){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(position,3))
   g.setAttribute(name,new T.Float32BufferAttribute(extras,count))
   return g
  }
  const weatherShader={uniforms:u,transparent:true,depthWrite:false}
  const particles=new T.Points(geo(coords,'phase',keys,1),new T.ShaderMaterial({...weatherShader,
   vertexShader:`attribute float phase;
   uniform float time,pixels,mode;
   varying float opacity,spin;
   void main(){
    vec3 p=position;
    float s=phase;
    float size=.048;
    float wind=sin(s*125.0+time*.87);
    float life=0.;
    spin=s*117.0+time*(.5+s);
    if(mode==1.){
     life=mod(p.y-time*(.67+s*.48),11.);
     size=.028+.031*s;
     p.x+=wind*.49+life*.19;
     p.z+=cos(spin)*.42;
    }else if(mode==2.){
     life=mod(p.y+sin(time*.74+phase*100.)*.43,11.);
     size=.048+.11*s;
     p.x=mod(p.x+time*(2.45+phase*2.45),16.)-8.;
     p.z+=wind*.49;
    }else if(mode==3.){
     life=mod(p.y-time*(.45+s*.32),11.);
     size=.092;
     p.x+=wind*.69+life*.24;
     p.z+=cos(spin)*.24;
    }else{
     life=mod(p.y+time*(.094+.22*s),11.);
     p.x+=wind*.26;p.z+=cos(spin)*.19;
     size=.058+.063*s;
    }
    p.y=life-2.5;
    opacity=smoothstep(0.,1.9,life)*(1.-smoothstep(5.,9.,life))*(.74+.24*sin(2.*spin));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=max(1.,size*pixels);
   }`,
   fragmentShader:`uniform float mode;
   uniform vec3 hue;
   varying float opacity,spin;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float a=length(q),alpha;
    if(mode==3.){
     float c=cos(spin),s=sin(spin);
     q=mat2(c,s,-s,c)*q;
     a=length(vec2(q.x*(1.3+.8*s*s),q.y));
     alpha=1.-smoothstep(.22,.47,a);
    }else if(mode==1.)alpha=1.-smoothstep(.18,.49,a);
    else if(mode==2.)alpha=.43*(1.-smoothstep(.04,.5,length(q*vec2(1.,1.64))));
    else alpha=pow(max(1.-a*2.,0.),2.)+.43*(1.-smoothstep(0.,.032,min(abs(q.x),abs(q.y))))*(1.-smoothstep(.1,.45,a));
    if(alpha<.015)discard;
    gl_FragColor=vec4(hue,alpha*opacity);
    #include <colorspace_fragment>
   }`
  }))
  const rain=new T.LineSegments(geo(lines,'tail',slope,2),new T.ShaderMaterial({...weatherShader,
   vertexShader:`attribute vec2 tail;
   uniform float time;
   varying float opacity;
   void main(){
    vec3 p=position;
    float life=mod(p.y-time*(7.2+tail.y*3.2),11.);
    p.y=life-2.32+tail.x*(.16+tail.y*.24);
    p.x-=p.y*.29;
    p.z+=p.y*.10;
    opacity=(.1+.33*tail.y)*(1.-tail.x*.94)*smoothstep(1.,2.3,life)*(1.-smoothstep(5.,9.,life));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying float opacity;
   void main(){
    gl_FragColor=vec4(.65,.86,1.,opacity);
    #include <colorspace_fragment>
   }`
  }))
  rain.frustumCulled=particles.frustumCulled=false
  this.rain=rain;this.dust=particles;scene.add(particles,rain)
 }
 set(field){
  const b=field.b,weather=b.weather,key=skyKey(b)
  document.getElementById('sky').style.backgroundImage='url("'+artPath(key+'.webp')+'")'
  const fog=field.post.mat.uniforms.mistColor.value
  fog.setHex(haze[key]).multiplyScalar(b.night?.32:['Rain','Thunder'].includes(weather)?.6:1)
  // Weather remains a tactical effect under a roof. Show the charge in
  // the air or a cool suspended mist instead of rain across the ceiling.
  const inside=fieldSite(b)?.sheltered,wet=weather==='Rain'||weather==='Thunder'
  const indoorStorm=wet&&inside
  this.showRain=wet&&!inside
  const snow=weather==='Snow',sand=weather==='Sandstorm',petals=fieldSite(b)?.key==='rainbow'
  this.uniforms.mode.value=snow?1:sand?2:indoorStorm?0:petals?3:0
  this.uniforms.hue.value.setHex(snow?0xf6feff:sand?0xffce71:indoorStorm?(weather==='Thunder'?0x81e3ff:0xa2cafa):petals?0xffcbdc:key==='cinder'?0xff9832:b.night?0x86eaff:0xfffcac)
  this.dust.geometry.setDrawRange(0,snow?584:sand?820:indoorStorm?216:petals?220:104)
 }
 draw(field,time){
  this.uniforms.time.value=time
  this.uniforms.pixels.value=field.pix*field.gfx.getPixelRatio()
  this.rain.visible=this.showRain&&!field.settings.reduced
  this.dust.visible=!this.showRain&&!field.settings.reduced
 }
}

