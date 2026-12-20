// Render inputs come from the real encounter generator. Visiting a location
// is simulated. A complete playthrough independently checks the path to it.
import {catalogByKey,contextOf} from '../src/story.js'
import {fieldSite} from '../src/kanto/field-sites.js'
import {setPlace} from '../src/kanto/travel.js'
import {encounter,prepareExpedition,contract,party} from '../src/campaign.js'
import {battlefields} from '../src/boards.js'
import {battle} from '../src/combat.js'
import {leagueKit} from '../src/kanto/league.js'
import {postgame,habitats,fieldParty} from './kanto-fixtures.mjs'
import {fresh} from './kanto-path.mjs'

export function kantoFields(){
 const rows=[]
 function add(c,ctx,tag){
  const q=contract(c,ctx),b=encounter(c,ctx)
  rows.push({tag,q,b,site:fieldSite(b)})
 }
 for(const q of Object.values(catalogByKey)){
  const c=q.tutorial==='duel'?fresh():q.tutorial?fieldParty():postgame()
  setPlace(c,q.place)
  add(c,contextOf(q),q.key)
 }
 for(const org of ['Research','Rescue','League']){
  for(const key of ['raid','signal','silphTest']){
   const q=catalogByKey[key],c=postgame()
   c.flags[catalogByKey.fossils.n]=org
   c.lateMoon=key==='signal'
   if(key==='silphTest')c.commitment=org
   setPlace(c,q.place)
   add(c,contextOf(q),key+'-'+org)
  }
 }
 for(const {id} of habitats){
  const c=postgame(349)
  setPlace(c,id)
  add(c,{expedition:prepareExpedition(c)},'wild-'+id)
 }
 for(const rematch of [false,true])for(let n=0;n<5;n++){
  const c=postgame()
  setPlace(c,'indigo')
  c.league={n,rematch,order:c.order.slice(),squad:structuredClone(party(c)),pack:{...leagueKit}}
  add(c,{league:n,rematch},'league'+n+(rematch?'-return':''))
 }
 return rows
}
export function fieldSamples(){
 const all=kantoFields(),out=new Map()
 const put=row=>{
  const key=row.b.id+'-'+row.site.key+(row.q?.rematch!=null?'-again':'')
  if(!out.has(key))out.set(key,{key,...row})
 }
 for(const row of all)put(row)
 for(const {id,region} of battlefields){
  const b=battle({map:id,level:32,team:[25,6,9],enemy:[143,94,95],manual:true,wild:false})
  put({tag:'practice-'+id,b,site:fieldSite(b)})
 }
 return [...out.values()].sort((a,b)=>a.b.id-b.b.id)
}
