// Setting a canvas dimension clears its image even when the values match.
export class RenderSurface{
 constructor(renderer){
  this.renderer=renderer
  // Windows WebKit loses the composited image when an already presented
  // WebGL buffer is resized, even with a readback on every frame in 27.2.
  // Only that port keeps its first buffer. CSS, the camera and hit testing
  // still follow the live viewport. Safari on iPad can resize normally.
  this.keepBuffer=navigator.platform==='Win32'&&navigator.vendor==='Apple Computer, Inc.'
 }
 size(width,height,scale){
  if(this.presented&&this.keepBuffer||width===this.width&&height===this.height&&scale===this.scale)return
  this.width=width;this.height=height;this.scale=scale
  this.renderer.setDrawingBufferSize(width,height,scale)
 }
 present(){
  this.presented=true
 }
}
