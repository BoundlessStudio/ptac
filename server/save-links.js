import {digest,linkLifetime,maxEnvelope,maxRequest,saveLinkPath} from '../src/save-link-format.js'

const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(status,body={})=>new Response(JSON.stringify(body),{status,headers})
const validDigest=s=>typeof s==='string'&&/^[A-Za-z0-9+/]{43}=$/.test(s)
const validEnvelope=s=>typeof s==='string'&&s.length>=40&&s.length<=maxEnvelope&&s.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(s)

// Bound chunked requests as well as requests with a declared length.
async function readBody(request,limit){
 if(Number(request.headers.get('content-length'))>limit)return
 const reader=request.body?.getReader()
 if(!reader)return null
 const decoder=new TextDecoder()
 let text=''
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  limit-=value.byteLength
  if(limit<0){await reader.cancel();return}
  text+=decoder.decode(value,{stream:true})
 }
 try{return JSON.parse(text+decoder.decode())}catch{return null}
}

async function createLink(db,request,id,verifier,payload,now){
 if(!validEnvelope(payload))return reply(400)
 // No address is stored. Rotate the upload budget every 15 minutes.
 const window=15*60*1000,period=Math.floor(now/window)
 const client=await digest(period+':'+(request.headers.get('CF-Connecting-IP')||'local'))
 const statement=(sql,...args)=>db.prepare(sql).bind(...args)
 const [, ,quota]=await db.batch([
  statement('DELETE FROM save_links WHERE id IN (SELECT id FROM save_links WHERE expires<=? ORDER BY expires LIMIT 16)',now),
  statement('DELETE FROM save_link_uploads WHERE client IN (SELECT client FROM save_link_uploads WHERE expires<=? LIMIT 32)',now),
  statement(`INSERT INTO save_link_uploads(client,expires,uploads) VALUES(?,?,1)
    ON CONFLICT(client) DO UPDATE SET uploads=uploads+1 WHERE uploads<24 RETURNING uploads`,client,(period+1)*window)
 ])
 if(!quota.results.length)return reply(429)
 const expires=now+linkLifetime
 const result=await statement(`INSERT OR IGNORE INTO save_links(id,verifier,payload,expires)
   SELECT ?,?,?,? WHERE (SELECT count(*) FROM save_links)<4096 RETURNING expires`,id,verifier,payload,expires).first()
 return result?reply(201,{expires}):reply(503)
}

export async function saveLinkRequest(request,db){
 const url=new URL(request.url),action=url.pathname.slice(saveLinkPath.length)
 if(!['','/open','/remove'].includes(action)||url.search)return reply(404)
 if(request.method!=='POST')return reply(405)
 const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site')
 if(origin&&origin!==url.origin||site&&site!=='same-origin')return reply(403)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415)
 try{
  const body=await readBody(request,action?256:maxRequest)
  if(body===undefined)return reply(413)
  if(!validDigest(body?.id)||!validDigest(body?.proof))return reply(400)
  const {id,proof,payload}=body,verifier=await digest(proof),now=Date.now()
  if(!action)return await createLink(db,request,id,verifier,payload,now)
  if(action==='/remove'){
   // Revoke only with the same proof. Do not disclose whether the row existed.
   await db.prepare('DELETE FROM save_links WHERE id=? AND verifier=?').bind(id,verifier).run()
   return reply(200)
  }
  // Check and spend attempts in one atomic statement, including concurrent
  // guesses. Never return the blob to a caller without the matching proof.
  const row=await db.prepare(`UPDATE save_links SET attempts=attempts-(verifier<>?1)
    WHERE id=?2 AND expires>?3 AND attempts>0
    RETURNING attempts, CASE WHEN verifier=?1 THEN payload END AS payload`).bind(verifier,id,now).first()
  if(!row||!row.attempts){
   await db.prepare('DELETE FROM save_links WHERE id=? AND (expires<=? OR attempts=0)').bind(id,now).run()
   return reply(410)
  }
  if(!row.payload)return reply(403,{remaining:row.attempts})
  return reply(200,{payload:row.payload})
 }catch{
  // Do not echo exception details, request contents or binding configuration.
  return reply(503)
 }
}

export default {
 fetch(request,env){
  const path=new URL(request.url).pathname
  if(path===saveLinkPath||path.startsWith(saveLinkPath+'/'))return saveLinkRequest(request,env.DB)
  return env.ASSETS.fetch(request)
 }
}
