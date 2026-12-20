import {hue,tint} from '../sculpt.js'

// First three tints are the board surface, road inlay and exposed wall.
// Only finished interiors have smooth fascia. Outdoor sandstone, tidal
// banks and natural shelves still use the terrain's irregular profile.
const finish={
 shore:['#f2d593','#eec479','#b18862'],
 moon:['#b797a2','#d8b4a6','#76526e'],
 mine:['#cf925e','#dfac70','#874829'],
 deep:['#887caa','#ac99c2','#584e79'],
 ice:['#c8ebf7','#c6d7e4','#6b89ae'],
 ring:['#dbb476','#d2c3a7','#8d6854'],
 promenade:['#b8c0bf','#d3d7c6','#627683'],
 pool:['#badae3','#fff1ca','#4382af'],
 basalt:['#a67560','#c89a86','#583744'],
 memorial:['#a2a0b6','#d5c7d4','#645873'],
 paved:['#95adbc','#cfdbd7','#546b80'],
 mat:['#cea767','#eec995','#734137'],
 stadium:['#98a8cb','#d7d6de','#344579'],
 office:['#98bdcd','#dfefed','#477392'],
 foundry:['#8596aa','#c9c8ad','#354866'],
 psychic:['#b0a2cb','#e0c7dc','#5e527f'],
 depot:['#8392a4','#b1a593','#424d5e']
}
const panels=new Set(['promenade','pool','memorial','paved','mat','stadium','office','foundry','psychic','depot'])
export function fieldMaterials(site,palettes,region){
 const surface=site?.surface,cache=finish[surface]
 let pal=palettes[site?.palette??region]||palettes[0]
 if(!cache)return {pal}
 const [base,lane,wall]=cache
 if(surface!=='ice'){
  pal=pal.slice()
  if(!['pool','stadium','promenade'].includes(surface)||site.palette===7)pal[0]=base
  pal[3]=tint(base,wall,.29);pal[4]=wall;pal[5]=tint(wall,'#111a32',.4)
  if(surface==='shore'){pal[1]='#fce5a8';pal[6]='#439c6c';pal[7]='#84c359';pal[8]='#216454'}
  if(surface==='memorial'){pal[6]='#285870';pal[7]='#689787';pal[8]='#19285a'}
  if(surface==='stadium'||surface==='promenade'){pal[6]='#366680';pal[7]='#65c3a2';pal[8]='#244670'}
  if(surface==='pool'){pal[0]='#74c897';pal[1]='#92e199'}
 }
 const panel=panels.has(surface)
 const colors=c=>[.86,.946,1.008,1.07,1.136].map(f=>hue(c,f))
 return {pal,panel,base,lane,wall,band:site.accent,mat:surface==='mat',
  tiles:colors(base),path:colors(lane),seam:tint(wall,base,.39)}
}

// Four panels sit inside the playable square. A fine recessed seam defines
// a tile even with movement highlights off. No decoration protrudes above
// the original paving stones, so the Pokémon's feet still meet the ground.
export function floorPlate(p,r,x,y,z,style,road){
 const c=road?style.lane:style.base
 if(style.mat){
  for(let j=-2;j<=2;j++)p.box(hue(c,.89+r()*.174),x+.196*j,y-.029,z,.189,.084,.982,0,false)
  return
 }
 for(const s of [-1,1])for(const d of [-1,1]){
  p.box(hue(c,.96+r()*.073),x+s*.246,y-.03,z+d*.246,.483,.08,.483,0,false)
 }
 if(road)for(const x2 of [-.424,.424])p.box(tint(c,style.wall,.45),x+x2,y+.012,z,.018,.006,.875,0,false)
}
export function fascia(p,x,y,z,dx,dz,bottom,edge,style){
 const height=y-bottom
 const depth=(a,Y)=>[x+dx*.5-dz*a,Y,z+dz*.5+dx*a]
 const tile=tint(style.wall,style.base,.49)
 const low=hue(style.wall,edge?.28:.77)
 for(let i=0;i<6;i++){
  const a=i/6-.5,b=(i+1)/6-.5
  p.quad(depth(a,y),depth(b,y),depth(b,bottom),depth(a,bottom),tile,tile,low,low)
 }
 // A tall outside wall can meet a shorter perpendicular bank halfway
 // along its edge. Wrap the seam with a corner trim, including the join
 // at the lower floor, to keep its silhouette closed at grazing angles.
 if(edge)for(const sign of [-1,1]){
  const [a,mid,c]=depth(sign*.488,y-height/2)
  p.box(style.wall,a,mid,c,.04,height,.04,0,false)
 }
 if(height<.15)return
 const strip=(color,h,w)=>p.box(color,x+dx*.51,h,z+dz*.51,dx?.033:.996,w,dz?.033:.996,0,false)
 strip(style.wall,y-.047,.089)
 strip(tint(style.wall,style.band,.69),y-.109,.031)
}
export function deck(p,r,x,y,z,b,t,style){
 const trim=style.wall
 p.box(trim,x,y-.14,z,1,.27,1,0,false)
 for(let j=0;j<4;j++)p.box(hue(style.lane,.93+.12*r()),x+(.25*j-.375),y-.019,z,.239,.079,.992,0,false)
 for(const s of [-1,1]){
  const neighbor=b.tiles[t.i+s*b.w]
  if(neighbor?.kind==='bridge'&&neighbor.h===t.h)continue
  p.box(trim,x,y+.044,z+s*.455,.991,.107,.085)
  p.box(style.band,x,y+.103,z+s*.455,.992,.018,.089,0,false)
  for(const d of [-1,1]){
   const base=-.184
   p.box(trim,x+.407*d,(base+y+.18)/2,z+.413*s,.141,y+.18-base,.144)
   p.box(style.lane,x+.407*d,y+.185,z+.413*s,.161,.082,.167)
  }
 }
}
// Finished stages continue into the venue's service galleries. The cap
// stays on the scenic side of the board, clear of the targetable squares.
export function gallery(p,x,y,z,style){
 const wall=style.wall,band=style.band,base=-2.88
 const low=hue(wall,.49)
 p.box(low,x,(base+y)/2,z,2.183,y-base,2.081,0,false)
 for(let h=y-.3;h>base+.584;h-=.715){
  p.box(wall,x,h-.224,z,2.243,.527,2.136)
  for(const s of [-1,1])for(let j=-2;j<=2;j++){
   const color=hue(style.base,j%2?.79:.514)
   p.box(color,x+.354*j,h-.189,z+s*1.063,.248,.168,.026,0,false)
   p.box(color,x+s*1.125,h-.189,z+.351*j,.024,.168,.241,0,false)
  }
 }
 p.box(style.seam,x,y-.167,z,2.287,.225,2.191)
 p.box(tint(style.lane,band,.612),x,y-.071,z,2.305,.076,2.23)
 p.box(style.lane,x,y-.03,z,2.342,.059,2.259)
}
export function siteBlock(p,r,x,y,z,site){
 const block=site?.block
 if(!block||block==='rock')return false
 const accent=site.accent,dark='#364159',pale='#d2dce2'
 const box=(c,h,w,a,d)=>p.box(c,x,y+h,z,w,a,d)
 if(block==='geode'){
  for(let j=-1;j<=1;j++){
   const h=j?.396:.789
   p.cyl(tint(accent,dark,.4),x+j*.224,y+h*.333,z+j*.084,.15,h*.77,.779,5)
   p.cyl(tint(accent,pale,.422),x+j*.224,y+h*.83,z+j*.084,.117,h*.358,.039,5)
  }
 }else if(block==='cell'||block==='bollard'){
  for(const [h,w,a,c] of [[.114,.365,.23,dark],[.398,.266,.424,block==='cell'?'#667894':pale],[.633,.31,.079,dark],[.707,.247,.068,accent]])
   p.cyl(c,x,y+h,z,w,a,1,10)
  p.cyl(accent,x,y+.439,z,.271,.083,1,10)
 }else if(block==='tablet'){
  box('#635f79',.104,.748,.208,.499)
  box('#a7a3b6',.413,.486,.557,.214)
  box('#c1bac9',.708,.519,.097,.25)
  for(const s of [-1,1]){
   p.box('#726281',x,y+.475,z+s*.112,.093,.261,.033)
   for(let i=0;i<4;i++)p.add('flat',i%2?accent:'#fff7d5',x+s*(.197+.036*i),y+.195,z+s*.145,.051,.064,.067,[0,r(),0])
  }
 }else if(block==='cargo'){
  box('#8293a3',.335,.641,.663,.64)
  for(const h of [.108,.598])box(dark,h,.696,.109,.697)
  box(accent,.424,.658,.075,.656)
  for(const d of [-1,1])p.box(pale,x+d*.253,y+.343,z,.076,.698,.694)
 }else{
  box('#675862',.113,.716,.223,.682)
  box(tint(site.accent,'#676563',.636),.412,.58,.464,.546)
  box('#dcc3a3',.683,.709,.143,.683)
  box(accent,.564,.613,.046,.59)
 }
 return true
}
