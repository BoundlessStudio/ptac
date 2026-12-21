import {oakResponse} from './kanto/counters.js'
import {person} from './portraits.js'
import {btn,ico,esc,label,artFace} from './icons.js'
import {unit} from './combat.js'

function attacks(b,side){
 const r=b.report[side],highlights=[]
 const same=(a,d)=>a.target===d.target&&a.user===d.user&&a.round===d.round&&a.move===d.move&&a.hp===d.hp
 for(const [hit,title] of [[r.best,'Hardest hit'],[r.last,'Last knockout'],[r.combo,'Team play']]){
  if(!hit)continue
  const prev=highlights.find(v=>same(v.hit,hit))
  if(prev)prev.tags.push(title)
  else highlights.push({hit,tags:[title]})
 }
 const names=id=>esc(unit(b,id).name)
 return highlights.map(({hit,tags})=>{
  const helper=hit.ally?'<p class="strike-help">'+ico('Users',15)+names(hit.ally)+' set it up with '+esc(hit.setup)+'.</p>':''
  return '<article>'+label(tags.join(' · '))+'<div class="strike">'+
   artFace(unit(b,hit.user),42)+'<span><b>'+names(hit.user)+'</b><small>'+esc(hit.move)+' → '+names(hit.target)+'</small></span>'+
   '<div><b>−'+hit.hp+' HP</b><small>Round '+hit.round+'</small></div></div>'+helper+'</article>'
 }).join('')
}

export function oakDebrief(c,b,formation){
 const text=formation||oakResponse(c,b)
 const link=formation?btn('retryFormation',ico('Grid2x2',17)+'Formation','mini'):''
 return text?'<aside class="retry-oak">'+person(0,56)+'<div>'+label('Professor Oak')+'<p>'+esc(text)+'</p>'+link+'</div></aside>':''
}

export function reportLink(b){
 if(!b.report)return ''
 const last=b.report[b.end==='loss'?1:0].last
 return btn('breakdown',ico('NotebookTabs',17)+'<span>Battle breakdown'+(last?'<small>'+esc(unit(b,last.user).name)+' · '+esc(last.move)+'</small>':'')+'</span>'+ico('ChevronRight',16),'report-link')
}
export function showBreakdown(app){
 const b=app.b
 if(!b?.end||!b.report)return
 const rows=[['damage','Damage dealt'],['prevented','Damage prevented'],['assists','Assisted hits'],['kos','Direct knockouts'],['faints','Faints']]
 const [ours,theirs]=b.report
 const comparison=rows.map(([k,name])=>'<tr><td>'+ours[k]+'</td><th scope="row">'+name+'</th><td>'+theirs[k]+'</td></tr>').join('')
 const teams=['Your side','Opponents'].map((name,i)=>{
  const hits=attacks(b,i)
  return hits?'<section class="team-'+i+'"><h3>'+name+'</h3>'+hits+'</section>':''
 }).join('')
 const contents='<table class="report-totals"><thead><tr><th scope="col">Your side</th><th scope="col">Battle totals</th><th scope="col">Opponents</th></tr></thead><tbody>'+comparison+'</tbody></table>'+
  '<div class="report-strikes">'+teams+'</div>'+
  '<p class="note">Damage counts HP lost to direct attacks on opposing Pokémon. Protection counts HP saved by Guard, shields, defensive abilities and items, including protection for travelers and beacons. Each target hit with a partner’s help counts once. Reviving a Pokémon keeps the original faint on record.</p>'
 app.dialog('breakdown','Battle breakdown',contents,{back:'result',label:b.label,width:742,foot:btn('resultLog','Battle history','secondary')+btn('result','Back to results','gold')})
}
