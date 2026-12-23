// Match the hosted Worker's D1 statements in the loopback preview without
// touching live data. All local transfers disappear when the server stops.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {saveLinkRequest} from '../server/save-links.js'

export function previewDatabase(){
 const sqlite=new DatabaseSync(':memory:')
 sqlite.exec(readFileSync(new URL('../server/drizzle/0000_save_links.sql',import.meta.url),'utf8'))
 return {
  prepare:sql=>({bind(...args){
   const stmt=sqlite.prepare(sql)
   return {first:()=>stmt.get(...args),run:()=>stmt.run(...args),all:()=>({results:stmt.all(...args)})}
  }}),
  batch(statements){
   sqlite.exec('BEGIN')
   try{
    const results=statements.map(stmt=>stmt.all())
    sqlite.exec('COMMIT')
    return results
   }catch(error){sqlite.exec('ROLLBACK');throw error}
  },
  close:()=>sqlite.close()
 }
}

export function linkPreview(server){
 const db=previewDatabase()
 server.once('close',()=>db.close())
 return async (req,res)=>{
  const headers=new Headers(req.headers)
  headers.delete('cf-connecting-ip')
  const request=new Request('http://'+req.headers.host+req.url,{
   method:req.method,headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})
  })
  const response=await saveLinkRequest(request,db)
  res.writeHead(response.status,Object.fromEntries(response.headers))
  res.end(await response.text())
 }
}
