import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

const root=path.resolve('.work/review',process.argv[2]||'renders')
const {series}=JSON.parse(fs.readFileSync(path.join(root,'report.json')))
const views=process.argv.slice(3)
const kinds=views.length?views:['idle','field','shiny','reverse','melee','cast','run','hit','faint','rest','victory','selected']
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1344,height:996}})
 const html=path.join(root,'contact.html')
 fs.writeFileSync(html,`<!doctype html><meta charset="utf-8"><style>
  body{margin:0;color:#f5f5f5;font:15px system-ui;background:#0b1928}#sheet{display:grid;grid-template-columns:repeat(6,224px)}
  figure{position:relative;margin:0;height:249px;box-shadow:inset -1px 0 0 #23384c;background:radial-gradient(ellipse at 50% 50%,#adbfcb,#8196aa 65%,#486179)}
  img{display:block}figcaption{display:flex;align-items:center;gap:7px;padding:0 7px;height:25px;white-space:nowrap;overflow:hidden;background:#172a3a}
  b{color:#8acfde;font-size:12px}i{font:12px system-ui;color:#fed89a}
 </style><div id="sheet"></div>`)
 await page.goto(pathToFileURL(html).href)
 for(const view of kinds){
  let selected=series.filter(m=>fs.existsSync(path.join(root,''+m.key,view+'.png')))
  for(let i=0;i<selected.length;i+=24){
   const batch=selected.slice(i,i+24).map(({key,id,name,kind})=>({key,id,name,kind}))
   await page.evaluate(async ({batch,view})=>{
    sheet.replaceChildren()
    for(const {key,id,name,kind} of batch){
     const figure=document.createElement('figure')
     const image=new Image()
     image.src=key+'/'+view+'.png'
     const label=document.createElement('figcaption')
     label.innerHTML=`<b>${key}</b>${name}<i>${key===id?'':kind}</i>`
     figure.append(image,label)
     sheet.append(figure)
    }
    await Promise.all([...document.images].map(i=>i.decode()))
   },{batch,view})
   const file=path.join(root,view+'-'+String(1+i/24).padStart(2,'0')+'.jpg')
   await page.screenshot({path:file,type:'jpeg',quality:94})
  }
  console.log(view,selected.length)
 }
}finally{await browser.close()}

