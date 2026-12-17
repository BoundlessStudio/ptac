// Verify the actual HTML bytes sent to a link crawler, without running JS.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {preview} from '../tools/server.mjs'
const domain = 'https://ptac.rgbknights.com/'
const image = 'assets/pokemon-tactics.jpg'
const jpeg = readFileSync(image)
const endpoints = process.argv.slice(2)
let server
if(!endpoints.length){
 server=await preview(resolve('sites/legends-of-the-wild/dist'))
 endpoints.push('http://127.0.0.1:'+server.address().port+'/')
}
const title='Pokémon Tactics: Legends of the Wild'
async function get(url,agent='Twitterbot/1.0'){
 const res=await fetch(url,{redirect:'manual',headers:{'user-agent':agent}})
 assert.equal(res.status,200,url)
 assert.doesNotMatch(res.headers.get('x-robots-tag')||'',/noindex|noimageindex|nosnippet/i)
 return res
}
try{
 for(const root of endpoints){
  for(const agent of ['facebookexternalhit/1.1','Twitterbot/1.0']){
   const html=await (await get(root,agent)).text()
   const head=html.split('</head>')[0]
   assert.equal(head.match(/<title>([^<]+)<\/title>/)?.[1],title)
   assert.equal(head.match(/<link rel="canonical" href="([^"]+)"/)?.[1],domain)
   const m={}
   for(const [,key,val] of head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)){
    assert.equal(m[key],undefined,'duplicate tag '+key);m[key]=val
   }
   assert.equal(m['og:url'],domain)
   assert.equal(m['og:type'],'website')
   assert.match(m.robots,/max-image-preview:large/)
   assert.equal(m['twitter:card'],'summary_large_image')
   assert.ok(m.description.length>75 && m.description.length<=160)
   for(const tag of ['og','twitter']){
    assert.equal(m[tag+':title'],title)
    assert.equal(m[tag+':description'],m.description)
    assert.equal(m[tag+':image'],domain+image)
    assert.match(m[tag+':image:alt'],/Sunbrook Bridge/)
   }
   const obj=JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
   assert.equal(obj['@type'],'VideoGame')
   assert.equal(obj.name,title);assert.equal(obj.url,domain)
   assert.equal(obj.image,m['og:image']);assert.equal(obj.description,m.description)
   const art=await get(server?root+image:m['og:image'],agent)
   assert.equal(art.headers.get('content-type').split(';')[0],m['og:image:type'])
   assert.equal(m['og:image:type'],'image/jpeg')
   const data=Buffer.from(await art.arrayBuffer())
   assert.ok(jpeg.equals(data),'Card differs from the verified local render')
   const {width,height,format}=await sharp(data).metadata()
   assert.deepEqual([width,height,format],[1200,630,'jpeg'])
   assert.equal(+m['og:image:width'],width);assert.equal(+m['og:image:height'],height)
   console.log(root,agent,title,width+'×'+height,data.length,'bytes match')
  }
  assert.ok((await (await get(root+'robots.txt')).text()).includes('Sitemap: '+domain+'sitemap.xml'))
  assert.ok((await (await get(root+'sitemap.xml')).text()).includes('<loc>'+domain+'</loc>'))
  console.log(root,'robots.txt and sitemap passed')
 }
}finally{server?.close()}
