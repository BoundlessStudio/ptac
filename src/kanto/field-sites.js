// A layout is the battle grid. The place visiting that grid supplies its
// scenery. A Research entrance, a rematch and an expedition can all share
// one grid without moving a blocker, a deployment or a target.
import {battlefields} from '../boards.js'
export const kantoSkies={
 'sky-greenway':0x5294ad,'sky-headland':0x267d9d,'sky-ridge':0xb17d69,
 'sky-burrow':0x87452d,'sky-saffron':0x486e97,'sky-silph':0x557593,
 'sky-turbine':0x283e62,'sky-lantern':0x534971,'sky-indigo':0x5d76b1
}
export const regionalSkies=['sky-greenway','coast','sky-ridge','fen','cinder','winter','sky-indigo','sky-saffron']
export const fieldSkies=[...new Set([...Object.keys(kantoSkies),...regionalSkies,'cave'])]
const profiles={}
function site(key,sky,palette,props,accent,surface='outdoor',block='rock'){
 const sheltered=['sky-lantern','sky-burrow','sky-silph','sky-turbine','cave'].includes(sky)
 profiles[key]={key,sky,palette,props:props.split(' '),accent,surface,block,sheltered}
}
// Props are ordered west, north and east. Their fronts face the field.
site('pallet','sky-greenway',0,'home lab home','#cf3b35')
site('meadow','sky-greenway',0,'trail grove home','#d5513b')
site('roadblock','sky-greenway',0,'truck trail truck','#d3313c')
site('orchard','sky-greenway',0,'tree trail grove','#d99928')
site('forest','fen',0,'grove hive tree','#f2bb41')
site('viridian','sky-greenway',0,'home center tree','#44ad74')
site('garden','sky-greenway',0,'grove blossom grove','#ee7ea6')
site('celadon','sky-saffron',0,'blossom market blossom','#e75a89')
site('pewter','sky-ridge',2,'ore museum ore','#66819b')
site('ridge','sky-ridge',2,'ore trail outcrop','#d67438')
site('moon','cave',2,'crystals mine ore','#f490cf','moon')
site('rock','sky-burrow',2,'ore tunnel outcrop','#ffad42','mine')
site('diglett','sky-burrow',2,'cart mine tunnel','#f4ad52','mine')
site('cave','cave',7,'crystals hollow crystals','#45edff','deep','geode')
site('cerulean','coast',1,'home center boat','#35bce1')
site('cape','sky-headland',1,'boat trail lab','#30a8bd')
site('delta','sky-headland',1,'boat tree trail','#eda23c')
site('vermilion','coast',1,'beacon crane boat','#bd353c')
site('ship','coast',1,'boat funnel beacon','#e5453d')
site('shallows','sky-headland',1,'beacon boat shoal','#e64237','shore')
site('ocean','sky-headland',1,'shoal buoy shoal','#f69838','shore')
site('seafoam','winter',5,'crystals hollow ice','#55d8f1','ice')
site('marsh','fen',3,'grove hide boat','#ffa345')
site('safari','fen',3,'hide trail grove','#ed812f')
site('fuchsia','fen',3,'tree dojo hide','#d471ac')
site('lavender','sky-greenway',3,'home pagoda tree','#9c76df')
site('tower','sky-lantern',3,'incense shrine incense','#c584e2','memorial','tablet')
site('shore','cinder',4,'outcrop beacon boat','#ef5833')
site('crater','cinder',4,'ore vent outcrop','#ff6a23')
site('mansion','cinder',4,'capsule manor vent','#d85f89','basalt','cargo')
site('lab','cinder',4,'capsule lab capsule','#00bbb8','basalt','cargo')
site('pass','sky-ridge',6,'tree trail outcrop','#cf5e39')
site('summit','sky-ridge',6,'ore tunnel torch','#ffb442')
site('cycle','sky-headland',6,'tree gantry trail','#f34845','promenade')
site('saffron','sky-saffron',7,'office center office','#1fa5af','paved','bollard')
site('silph','sky-silph',7,'office lift server','#39ecd8','office','cargo')
site('plant','sky-turbine',7,'coil generator coil','#ffd943','foundry','cell')
site('hideout','sky-turbine',7,'freight shutter crane','#ee4645','depot','cargo')
site('dojo','sky-greenway',7,'torch dojo tree','#bc4430','mat','stone')
// The League shares one stadium and its badge boards. The leaders keep
// distinct floor treatments, colors and silhouettes on the two sidelines.
site('indigo','sky-indigo',6,'flags cup lights','#2c9fce','stadium')
site('lorelei','sky-indigo',5,'ice flags lights','#45cbff','ice','geode')
site('bruno','sky-indigo',2,'torch flags lights','#ee8032','ring','stone')
site('agatha','sky-indigo',3,'incense flags lights','#b066d9','memorial','tablet')
site('lance','sky-indigo',6,'torch flags lights','#dc4c4c','stadium')
site('champion','sky-indigo',7,'lights cup lights','#eab64c','stadium','stone')
site('boulder','sky-ridge',2,'ore gym outcrop','#a49173','ring')
site('cascade','sky-headland',1,'buoy gym lights','#268fe8','pool')
site('thunder','sky-turbine',7,'coil gym generator','#ffce37','foundry','cell')
site('rainbow','sky-greenway',0,'blossom gym blossom','#dd67a3')
site('soul','fen',3,'tree gym dojo','#af5db5')
site('marshBadge','sky-silph',7,'prism gym prism','#e156b1','psychic','geode')
site('volcano','cinder',4,'vent gym capsule','#ff6a2d','basalt')
site('earth','sky-ridge',2,'outcrop gym torch','#49955d','ring','stone')

const layouts=[
 'meadow','pallet','orchard','forest','celadon','cape','vermilion','delta','delta','cerulean',
 'ridge','ridge','moon','diglett','pewter','safari','marsh','lavender','tower','fuchsia',
 'shore','lab','mansion','crater','crater','shallows','ocean','seafoam','seafoam','seafoam',
 'pass','pass','summit','cycle','indigo','dojo','hideout','silph','cave','champion',
 'boulder','cascade','thunder','rainbow','soul','marshBadge','volcano','earth'
]
const settings={
 pallet:'pallet',r1:'meadow',meadow:'meadow',viridian:'viridian',r2:'orchard',forest:'forest',pewter:'pewter',
 r3:'ridge',moon:'moon',r4:'ridge',cerulean:'cerulean',r24:'delta',r25:'cape',bill:'cape',cave:'cave',
 r5:'orchard',saffron:'saffron',silph:'silph',dojo:'dojo',r6:'meadow',vermilion:'vermilion',anne:'ship',
 diglett:'diglett',r7:'orchard',celadon:'celadon',hideout:'hideout',r8:'meadow',lavender:'lavender',
 tower:'tower',r9:'ridge',rock:'rock',r10:'ridge',plant:'plant',r11:'meadow',r12:'delta',r13:'delta',
 r14:'cape',r15:'marsh',fuchsia:'fuchsia',safari:'safari',r16:'forest',r17:'cycle',r18:'marsh',
 r19:'shallows',seafoam:'seafoam',r20:'ocean',cinnabar:'crater',mansion:'mansion',lab:'lab',r21:'shallows',
 r22:'pass',r23:'pass',victory:'summit',indigo:'indigo',fishing:'delta',islet:'ocean',
 grove:'forest',reserve:'safari',garden:'garden'
}
const stadium={29:'lorelei',14:'bruno',18:'agatha',33:'lance',39:'champion'}
// These keys are part of the existing field and Challenge Card formats.
// Keep a template's own scenery when only the starting positions change.
const workshopLabels={mill:'Windmill',village:'Cottages',grove:'Grove',watch:'Lookout',gate:'Stone arch',
 port:'Harbor',cave:'Crystal cave',ruins:'Stone ruins',lab:'Research lab',heart:'League stadium'}
export function architectureLabel(id,key){
 const original=battlefields[id]
 return key===original.feature?original.name:workshopLabels[key]
}
export function fieldSite(b){
 if(b.feature==='none'||!layouts[b.id])return null
 if(b.starts&&!b.community?.stock){
  const original=battlefields[b.id]
  const key=b.feature===original.feature?layouts[b.id]:b.feature==='lab'?'lab':b.feature==='heart'?'champion':null
  if(!key)return null // An explicitly chosen windmill, grove, cave, etc.
  const site=profiles[key]
  if(b.region===original.region&&key===layouts[b.id])return site
  return {...site,palette:b.region,sky:regionalSkies[b.region],sheltered:false}
 }
 if(b.id>=40||!b.place)return profiles[layouts[b.id]]
 if(b.place==='r11'&&b.objective==='survive')return profiles.roadblock
 if(b.place==='indigo')return profiles[stadium[b.id]||'indigo']
 if(b.place==='lavender'&&b.id===18)return profiles.tower
 if(b.place==='cinnabar'&&b.id===20)return profiles.shore
 if(b.place==='victory'&&b.id===23)return profiles.crater
 return profiles[settings[b.place]||layouts[b.id]]
}
