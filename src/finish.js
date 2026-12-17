import * as T from 'three'
// Reconstruct orthographic depth for short-range ambient occlusion, color grading
// and a layer of mist around the lower cliff, before compositing over the sky.
export class Finish{
 constructor(){
  this.target=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),type:T.HalfFloatType})
  this.scene=new T.Scene()
  this.camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  this.camera.position.z=1
  this.mat=new T.ShaderMaterial({
   uniforms:{diff:{value:this.target.texture},depth:{value:this.target.depthTexture},span:{value:new T.Vector2()},orient:{value:new T.Vector3()},mistColor:{value:new T.Color(0x50819c)}},
   vertexShader:`varying vec2 tc;
   void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D diff; uniform sampler2D depth;uniform vec2 span;
   varying vec2 tc;uniform vec3 orient;uniform vec3 mistColor;
   float depthOf(vec2 uv){return textureLod(depth,uv,0.).r*134.9+.1;}
   void main(){
    float z=depthOf(tc);
    vec4 rgba=texture2D(diff,tc);
    if(rgba.a<.001){gl_FragColor=vec4(.0);return;}
    // At a multisampled silhouette the color may contain a rock while
    // its depth sample resolves to the sky. Borrow the nearest adjacent
    // depth so that the last pixels of the cliff also fade into mist.
    if(z>=130.&&rgba.a<.8){
     vec2 px=1./vec2(textureSize(depth,0));
     float a=min(depthOf(tc+vec2(px.x,0.)),depthOf(tc-vec2(px.x,0.)));
     float b=min(depthOf(tc+vec2(0.,px.y)),depthOf(tc-vec2(0.,px.y)));
     z=min(a,b);
    }
    vec3 c=rgba.rgb/rgba.a;
    float y=orient.x-z*orient.y+(tc.y-.5)*span.y*orient.z;
    float dark=0.;
    float r=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 v=vec2(cos(r*3.14),sin(r*3.14));
    mat2 stepRot=mat2(-.7374,.6755,-.6755,-.7374);
    for(int i=0;i<12;i++){
     v=stepRot*v;
     float f=(float(i)+.72+r*.4)/12.;
     float radius=.024+.34*f*f;
     vec2 delta=v*radius/span;
     float a=z-depthOf(tc+delta),b=z-depthOf(tc-delta);
     float slope=clamp(min(abs(a),abs(b)),0.,radius*1.75);
     float ab=max(a,b);
     float edge=smoothstep(.0,.19,max(a+b-.009,0.));
     float w=1.-smoothstep(.26,.78,abs(ab));
     dark+=edge*w*smoothstep(.0,.11,ab-slope*.54);
    }
    c*=1.-.96*clamp(dark/12.,0.,.68);
    vec3 luma=vec3(dot(c,vec3(.299,.587,.114)));
    c=mix(luma,c,1.055);
    c=pow(max(c,vec3(.0)),vec3(1.07));
    c+=vec3(.003,.006,.022)*(1.-smoothstep(.01,.26,luma.r));
    float low=1.-smoothstep(-3.4,.06,y);
    if(z<130.){c=mix(c,mistColor,.85*low*low);rgba.a*=smoothstep(-2.63,-1.1,y);}else if(rgba.a<.8){rgba.a*=.15;}
    gl_FragColor=vec4(c,rgba.a);
    #include <colorspace_fragment>
    gl_FragColor.rgb*=gl_FragColor.a;
   }`
  })
  this.scene.add(new T.Mesh(new T.PlaneGeometry(2,2),this.mat))
 }
 draw(gfx,field,camera,pitch){
  const size=gfx.getDrawingBufferSize(new T.Vector2())
  if(this.target.width!==size.x||this.target.height!==size.y)this.target.setSize(size.x,size.y)
  this.mat.uniforms.span.value.set(camera.right*2,camera.top*2)
  this.mat.uniforms.orient.value.set(camera.position.y,Math.sin(pitch),Math.cos(pitch))
  gfx.setRenderTarget(this.target);gfx.render(field,camera)
  this.stats={...gfx.info.render}
  gfx.setRenderTarget(null);gfx.render(this.scene,this.camera)
 }
}
