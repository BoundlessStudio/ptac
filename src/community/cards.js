import {playerName} from './access.js'
import {species} from '../roster.js'
import {crests} from '../story.js'
import {backgrounds,tiers,viewProfile} from './records.js'
import {goalTitle} from '../combat.js'
import {roundLimit} from '../objectives.js'
import {qrBox,drawQR} from './png.js'
import {previewField} from './field-preview.js'
import {surface,materials,ink,paper,gold,teal,mist,grad,rect,disk,text,rule,face,portrait,frame,flare,drawBadge,foil} from './art.js'
import {paints,fixedParty} from './design.js'
import {cardId} from './codec.js'

const nameOf=m=>species[m.id].name
const center=(ctx,name,x,y,sz,col,w,font)=>text(ctx,name,x,y,sz,col,w,'center',font)
function artwork(ctx,art,w,h){
 rect(ctx,0,0,w,h,0,ink)
 ctx.drawImage(art.sky,0,0,w,w*.563)
 rect(ctx,0,0,w,h,0,grad(ctx,0,0,0,h*.82,['#112d3722','#0d355177','#0b2840','#071a2d']))
}
const spread=(ctx,str,x,y,w,color=teal,n=23)=>text(ctx,str.toUpperCase(),x,y,n,color,w)
function stamp(ctx,x,y,txt,tint=gold){
 disk(ctx,x,y,26,tint)
 disk(ctx,x,y,19,ink)
 disk(ctx,x,y,13,tint)
 rect(ctx,x-23,y-3,46,6,0,ink)
 disk(ctx,x,y,7,paper,ink,4)
 text(ctx,txt,x+46,y+9,27,tint,770,'left','Cinzel')
}
function mon(ctx,a,m,x,y,r){
 if(m)face(ctx,a,m,x,y,r)
 else{disk(ctx,x,y,r+3,'#0c213b91','#9acad458',2);disk(ctx,x,y,r*.75,null,'#c9dbea20',2);disk(ctx,x,y,13,'#244966')}
}
const shade=(ctx,w,h)=>rect(ctx,0,0,w,h,0,grad(ctx,0,0,w,0,['#07192df7','#0a234ce6','#0a234c85','#0a234c04','#1a32551c']))
function nameRule(ctx,x,y,w,color){
 rule(ctx,x,y,w,color)
 flare(ctx,x+w,y,14,color)
}
export async function trainerPNG(c,book){
 const w=1680,h=1050
 const view=viewProfile(c,book),{p,featured,selected,tier,standing,counts}=view
 const accent=paints[p.border]
 const a=await materials(backgrounds[p.background],c.badges)
 const g=surface(w,h)
 artwork(g,a,w,h)
 shade(g,w,h)
 g.save()
 rect(g,0,0,w,437,0,null);g.clip()
 disk(g,1320,315,316,'#cfccff19','#ffedae68',2)
 disk(g,1320,315,290,null,'#ffedae88',4)
 portrait(g,a,p.portrait,1081,-8,506)
 g.restore()
 rect(g,0,315,w,143,0,grad(g,0,315,0,458,['#0f233400','#0b233a88','#0b233a']))
 rect(g,0,451,w,h-451,0,grad(g,0,451,0,h,['#0b233a','#112d45','#071a2e']))
 stamp(g,99,80,'Pokémon Tactics   ·   Trainer Card',accent)
 nameRule(g,75,119,691,accent)
 text(g,playerName(c),74,226,102,paper,850,'left','Lora')
 text(g,p.title,78,286,41,teal,751)
 text(g,'ID '+c.trainer.number+'    •    '+view.hours+' played    •    '+(c.ending&&p.title!=='Kanto Champion'?'Kanto Champion':c.badges.length+' of 8 Badges'),80,343,27,paper,951)
 if(p.ribbon!=='None'){
  rect(g,1463,12,133,151,[0,0,64,64],'#133351ec',accent,3)
  center(g,'✦',1529,96,60,accent,78)
  center(g,p.ribbon,1529,125,20,paper,116)
 }
 rect(g,77,379,294,47,23,accent)
 center(g,tiers[tier].toUpperCase(),224,412,25,ink,257)
 text(g,'First partner   ·   '+species[c.trainer.first].name,396,411,28,paper,741)
 const xs=[188,449,710,971,1232,1493]
 for(let i=0;i<6;i++){
  const m=featured[i],x=xs[i]
  mon(g,a,m,x,539,78)
  center(g,m?nameOf(m):'—',x,662,28,m?paper:'#85acc2',220)
 }
 rule(g,75,692,1530)
 const totals=[['POKÉDEX',c.caught.length+' / 151'],['SHINY',counts.shiny],['BATTLES',c.wins+'W  '+c.losses+'L'],['TOWER BEST',c.tower+' / 12'],['MILESTONES',view.achievements.length+' / 15'],['CLUB WINS',counts.wins]]
 totals.forEach(([k,v],i)=>{
  center(g,k,xs[i],739,22,teal,220)
  center(g,v,xs[i],789,36,paper,224,'Lora')
  if(i)rect(g,xs[i]-130,723,2,69,0,'#70899961')
 })
 rule(g,75,819,1530)
 spread(g,'Badge order',78,862,692,gold,22)
 for(let i=0;i<8;i++){
  const x=112+86*i
  if(a.medals[i])g.drawImage(a.medals[i],x-36,887,72,72)
  else disk(g,x,923,29,'#112b43','#567380',2)
  center(g,crests[c.badges[i]]||i+1,x,983,17,mist,78)
 }
 spread(g,'Recognition',824,862,405,gold,22)
 standing.forEach((s,i)=>text(g,s.rank||s.org+'  ·  '+s.score,824,902+i*37,25,s.rank?paper:mist,365))
 spread(g,'Community   ·   '+counts.community,1226,862,374,gold,22)
 for(let i=0;i<4;i++){
  const x=1265+95*i,b=selected[i]
  if(b)drawBadge(g,b.badge,x,931,77)
  else disk(g,x,931,33,'#112b43','#4a6e87',2)
 }
 foil(g,w,h,p.finish)
 if(tier>=4||p.finish!=='Satin')for(const [x,y,r] of [[968,107,18],[1003,136,8],[1534,279,19],[973,389,12],[143,474,10]])flare(g,x,y,r)
 frame(g,p.border)
 return g.canvas
}
export function goalText(c){
 if(c.objective==='boss')return c.blind?'Defeat the marked boss':'Defeat '+nameOf(c.team[0])+' through three phases'
 if(c.objective==='capture')return 'Catch the marked Pokémon · practice only'
 // A shared team is a trainer team. Catching is only a practice objective.
 return goalTitle({...c,wild:false})
}
export const rounds=roundLimit
export const countText=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
export const ruleText=c=>c.levels+'  ·  '+c.active+' active  ·  '+countText(rounds(c),'round')+'  ·  '+c.items
function fighters(ctx,a,row,x,y,w,blind=false){
 const step=Math.min(160,w/row.length)
 row.forEach((m,i)=>{
  const cx=x+step*(i+.5)
  if(!blind)face(ctx,a,m,cx,y,47)
  else{disk(ctx,cx,y,48,ink,teal);center(ctx,'?',cx,y+14,41,teal,50)}
  center(ctx,blind?'Hidden':nameOf(m),cx,y+86,23,paper,step-13)
 })
}
export async function challengePNG(c,url,chosen){
 const w=qrBox.w,h=qrBox.h,ctx=surface(w,h)
 const art=await materials('indigo')
 const map=await previewField(c,chosen)
 artwork(ctx,art,w,h);shade(ctx,w,h)
 rect(ctx,0,0,w,h,0,grad(ctx,0,0,w,0,['#091e3544','#091e35a2','#081e32de']))
 stamp(ctx,96,76,'Pokémon Tactics   ·   '+c.format+' challenge')
 text(ctx,c.name,70,165,73,paper,1032,'left','Lora')
 ctx.save()
 rect(ctx,70,208,1044,652,22,null);ctx.clip()
 ctx.drawImage(map,70,208,1044,652)
 rect(ctx,70,728,1044,132,0,grad(ctx,0,728,0,860,['#07172400','#081b2af4']))
 text(ctx,c.map.name,100,826,32,paper,609)
 text(ctx,c.weather+'  ·  '+(c.night?'Night':'Day'),1075,825,27,paper,320,'right')
 ctx.restore()
 rect(ctx,70,208,1044,652,22,null,'#ffda858f')
 text(ctx,goalText(c),76,930,40,paper,1030,'left','Lora')
 text(ctx,ruleText(c),77,985,32,teal,1024)
 text(ctx,(fixedParty(c)?c.format==='Mirror'?'Mirrored team':'Supplied team':'Bring your team')+'   ·   '+(c.blind?'Blind preview':'Open preview')+'   ·   '+c.strategy+' AI',77,1042,28,mist,1028)
 portrait(ctx,art,c.portrait,1175,44,143)
 spread(ctx,c.format==='Gym'?c.specialty+' Gym':'Defending Trainer',1348,82,369,teal,23)
 text(ctx,c.author,1346,133,42,paper,381,'left','Lora')
 text(ctx,'Edition '+c.revision+'  •  '+cardId(c).slice(0,8).toUpperCase(),1348,175,24,mist,372)
 if(url){
  drawQR(ctx,url,qrBox.x,qrBox.y,qrBox.size)
  center(ctx,'Scan or import this PNG to play',1454,821,31,gold,554)
 }else{
  rect(ctx,1172,212,564,564,23,'#173d53',teal,2)
  if(c.format==='Gym')drawBadge(ctx,c.badge,1454,445,247)
  else{portrait(ctx,art,c.portrait,1312,293,275)}
  center(ctx,'PREVIEW',1454,645,39,gold,524)
  center(ctx,'Test the field before sharing.',1454,705,26,paper,519)
 }
 if(c.format==='Gym'){
  drawBadge(ctx,c.badge,1250,961,150)
  text(ctx,c.badge.name+' Badge',1356,932,37,paper,371,'left','Lora')
  if(c.blind)text(ctx,'Hidden defenders',1358,1012,26,teal,351)
  else c.team.forEach((m,i)=>face(ctx,art,m,1370+i*64,1003,24))
 }else{
  const width=Math.min(c.team.length*155,581)
  fighters(ctx,art,c.team,1454-width/2,948,width,c.blind)
 }
 frame(ctx);return ctx.canvas
}
export async function resultPNG(c,r,trainer,award,reciprocal=''){
 const w=1680,h=962,ctx=surface(w,h),art=await materials('indigo')
 artwork(ctx,art,w,h);shade(ctx,w,h)
 stamp(ctx,98,80,'Pokémon Tactics   ·   Match result')
 const won=r.outcome==='win'
 text(ctx,won?'Victory':'Defeat',68,210,108,won?gold:'#ffb7a8',810,'left','Lora')
 text(ctx,c.name,76,280,43,paper,942)
 text(ctx,trainer+'   vs   '+c.author+'  ·  '+c.strategy+' AI',76,334,32,teal,941)
 text(ctx,countText(r.turns,'turn')+'    ·    Round '+r.round+'    ·    '+ruleText(c),75,391,25,paper,945)
 rect(ctx,69,431,943,186,26,'#1c415bcc','#77aabf')
 face(ctx,art,r.mvp,165,525,68)
 text(ctx,'MVP     '+nameOf(r.mvp),267,509,39,paper,718,'left','Lora')
 text(ctx,r.mvp.damage+' damage    ·    '+countText(r.mvp.kos,'knockout'),267,566,31,teal,680)
 text(ctx,countText(r.effective,'super-effective hit')+'     ·     '+countText(r.combos,'coordinated hit'),76,693,31,paper,943)
 const side=(row,y,title)=>{
  text(ctx,title,76,y+17,26,mist,184)
  row.forEach((m,i)=>{
   const x=319+121*i
   ctx.save();ctx.globalAlpha=m.hp?1:.4;face(ctx,art,m,x,y,30);ctx.restore()
   text(ctx,m.hp?m.hp+' HP':'Out',x,y+58,23,m.hp?teal:mist,112,'center')
  })
 }
 side(r.team,756,'Your team');side(r.enemy,866,'Defenders')
 if(reciprocal){
  drawQR(ctx,reciprocal,1066,202,538)
  center(ctx,'Challenge me back',1335,800,38,paper,519,'Lora')
  if(award){drawBadge(ctx,c.badge,1130,873,72);text(ctx,c.badge.name+' Badge',1191,883,28,gold,402)}
 }else{
  if(award)drawBadge(ctx,c.badge,1340,415,374)
  else portrait(ctx,art,c.portrait,1090,183,477)
  center(ctx,award?'BADGE EARNED':'DEFENDING TRAINER',1335,721,26,gold,495)
  center(ctx,award?c.badge.name+' Badge':c.author,1335,789,48,paper,536,'Lora')
  center(ctx,r.team.filter(v=>v.hp>0).length+' of '+r.team.length+' partners standing',1335,846,26,teal,523)
 }
 frame(ctx);return ctx.canvas
}
