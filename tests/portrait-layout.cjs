// Executed in the browser. Keep the parent controls and text in the
// overflow check while measuring the visible tile of each clipped sheet.
module.exports=options=>{
 const {selector,tolerance=2}=typeof options==='string'?{selector:options}:options
 const a=[]
 for(const el of document.querySelectorAll(selector)){
  if(!el.offsetWidth)continue
  if(el.matches?.('.face')){
   // A portrait intentionally crops a 13 × 12 sheet. scrollWidth here
   // includes hidden species. Verify both axes and the exact crop. The
   // containing controls still undergo the normal overflow test.
   const img=el.querySelector(':scope > img.sheet-image'),style=getComputedStyle(el)
   if(el.offsetHeight!==el.offsetWidth||!['clip','hidden'].includes(style.overflow)||
    !img||!img.complete||!img.naturalWidth||img.offsetParent!==el||
    Math.abs(img.offsetWidth-13*el.clientWidth)>7||Math.abs(img.offsetHeight-12*el.clientHeight)>6){
    a.push(['portrait',el.offsetWidth,el.offsetHeight,style.overflow,img?.naturalWidth])
    continue
   }
   const col=Math.round(-13*img.offsetLeft/img.offsetWidth),row=Math.round(-12*img.offsetTop/img.offsetHeight)
   if(col<0||col>=13||row<0||row*13+col>=151||
     Math.abs(img.offsetLeft+col*img.offsetWidth/13)>1||Math.abs(img.offsetTop+row*img.offsetHeight/12)>1){
    a.push(['crop',img.offsetLeft,img.offsetTop,col,row])
   }
  }else if(el.scrollWidth>el.clientWidth+tolerance)a.push([el.className,el.scrollWidth,el.clientWidth])
 }
 for(const el of document.querySelectorAll('.foot button,.dialog-head button')){
  const r=el.getBoundingClientRect()
  if(r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1)a.push(['offscreen',el.dataset.act])
 }
 return a
}
