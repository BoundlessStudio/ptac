// Setting a canvas dimension clears its image even when the values match.
export class RenderSurface{
 constructor(renderer){
  this.renderer=renderer
  // On the Windows WebKit port an already-presented WebGL surface can
  // stop compositing after a resize. GL readback still shows a moving
  // scene. Limit the workaround to the affected port. Neither the UA
  // string (which reports macOS) nor WebGL errors identify this failure.
  if(navigator.platform==='Win32'&&navigator.vendor==='Apple Computer, Inc.'){
   const sample=document.createElement('canvas')
   sample.width=sample.height=1
   this.copy=sample.getContext('2d')
  }
 }
 size(width,height,scale){
  if(width===this.width&&height===this.height&&scale===this.scale)return
  this.width=width;this.height=height;this.scale=scale
  this.renderer.setDrawingBufferSize(width,height,scale)
 }
 present(){
  // WebKit needs a dirty canvas each frame, even after just the first
  // resize. Copy a single pixel before it clears the framebuffer.
  this.copy?.drawImage(this.renderer.domElement,0,0,1,1,0,0,1,1)
 }
}
