export const portraits=[[768,1024],[810,1080],[820,1180],[834,1194],[1024,1366]]
export const landscapes=portraits.map(([width,height])=>[height,width])
export const reduced=[[1024,680],[1080,710],[768,910],[820,1060]]
export const tablets=[...portraits,...landscapes]
export const view=([width,height])=>({width,height})
export const orientations=([width,height])=>width>height?'landscape':'portrait'
export const tabletSizes=tablets.map(d=>d.join('x'))

// On Windows, WebKit's GPU process retains graphics allocations across
// closed, isolated page contexts. Bound its lifetime without skipping,
// reordering or retrying any cases. A single journey keeps its browser
// throughout, including rotations, reloads and returning from a hidden tab.
export async function withTabletBrowsers(engine,cases,visit){
 const kind=engine.name()
 const limit=kind==='webkit'&&process.platform==='win32'?4:cases.length
 const options=kind==='chromium'?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{}
 for(let at=0;at<cases.length;at+=limit){
  const batch=cases.slice(at,at+limit)
  const browser=await engine.launch(options)
  try{
   for(const job of batch)await visit(browser,job)
  }finally{await browser.close()}
 }
}
