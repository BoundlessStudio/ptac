import {gymBoards} from './kanto/arenas.js'
import {gyms} from './kanto/leaders.js'
// Each row paints both the terrain and its elevation. The two deployment zones
// are mirrored unless an encounter specifies a formation.
export const regions=[
 ['Kanto Meadows','Pallet Town','Grass','Clear'],['Vermilion Coast','Vermilion City','Water','Rain'],['Mt. Moon Foothills','Pewter City','Rock','Sandstorm'],['Lavender Wetlands','Fuchsia City','Poison','Clear'],['Cinnabar Volcano','Cinnabar Island','Fire','Sun'],['Seafoam Islands','Seafoam Islands','Ice','Snow'],['Indigo Highlands','Indigo Plateau','Dragon','Clear'],['Central Kanto','Saffron City','Psychic','Thunder']
].map(([name,town,type,weather],id)=>({id,name,town,type,weather}))
export const battlefields=[]
function chart(name,rows,feature='ruins'){
 const id=battlefields.length
 const data=rows.trim().split(/\s+/)
 const w=data[0].length,h=data.length
 if(data.some(a=>a.length!==w))throw Error('Uneven row in '+name+' '+data.map(a=>a.length))
 battlefields.push({id,name,rows:data,w,h,region:Math.floor(id/5),feature})
}
// . is sky. ~ is a river. = stone bridge. + wooden bridge. 0..5 uplands.
// a..f stone road at each height. T/t/Y trees. R/r/X rocks. v marsh. ^ lava.
// Lowercase t and r sit on a height 2 shelf. When the cover breaks,
// a traveler with Jump 1 can climb back to the adjacent height 3 bank.
chart('Route 1 Bridge',`
.33T2~.34Y.
32221~~23R3
2T211~~1222
211bb==b112
11bb1~~1b11
1b11~~11b12
1111~0122T2
.T21~~1233.
`,'watch')
chart('Oak’s Training Field',`
.23Y345Y33.
T222d34d221
21T1c33c1T1
1b1bccccc11
1bbbbbb11bb
1111RT1111T
1T100001211
.11T00012T.
`,'village')
chart('Viridian Rise',`
.12T0~01T2.
11110~01121
11~++~++~11
1~~11~11~~1
b++bb=bb++b
12~10~01~21
1T~00~00~T2
.1~~~0~~~1.
`,'mill')
chart('Viridian Forest',`
.T2Y2334Y3t
2222T33R333
1T2122c22T2
111bbc2c112
T11b111b11T
11T0~0T0b11
1T0~~~01121
.T11~T11T2.
`,'grove')
chart('Celadon Gardens',`
..33dd3Y3..
.32dc2cd23.
222ccRcc222
cc2cb1bc2cc
2ccbbbbbcc2
12T1b1b1T21
.111bbb111.
..T11b11T..
`,'gate')
chart('Cerulean Inlet',`
..T32~~~22.
33221~01R22
2R11~~00112
2110~011001
110++11++11
10~~0T0~~00
000~~~~~000
.~~00000~~.
`,'port')
chart('Vermilion Harbor',`
.22~~~~~2T.
21b+~++~b12
1bb~+bb+~b1
1+b~+bb+~+1
11++++~++11
1T1~~+~~1R1
11b++b++b11
.0~~~~~~~0.
`,'port')
chart('Sea Route',`
.T120000T2.
1112R11T222
1T11~~~~~21
11++1211+11
00~1cRc1~00
10~1ccc1~01
11~0~~~0~11
.T0000000T.
`,'grove')
chart('Nugget Bridge',`
.r33~~~34R.
2321~0~2222
2110~0~0T11
11++~b~++11
11~++b++~11
1T~11~11~01
1~~01~0T~~1
.0T00~0011.
`,'mill')
chart('Cape Pools',`
..3TdddT3..
.2cc2c2cc2.
2c22~~~22c2
2c1b=1=b1c2
cbbb===bbbc
2T11~~~11T2
.1bb1b1bb1.
..1T0~0T1..
`,'gate')
chart('Route 10 Pass',`
.43R3433R4.
32223332223
2R1cccc1R22
1b1bR11bb12
1bbb000bb11
21R1b11R122
32cbbcc2223
.3R33434R4.
`,'watch')
chart('Route 3 Ridge',`
..34R..r33.
.2332..3222
22R1b==b21R
21122..2112
1bbb1..1bb1
11R1b++b1R1
22223..3212
.R33...r32.
`,'gate')
chart('Mt. Moon',`
.344X55X44.
33223343323
2X21R2R22X2
21cbbbbb1c2
1b11000bbb1
1b1R0X0R1b1
12c11111c21
.R322R223R.
`,'cave')
chart('Diglett’s Cave',`
.r3445443r.
33dddeddd33
2dcRcdcRcd2
2ccbc2cbcc2
1b1bbbbbb11
11bR1b1Rb11
1Rbbbbb11R1
.1100R0011.
`,'village')
chart('Pewter Quarry',`
..X44444X..
.33ddRdd33.
23dc2c2cd32
2cccbRbccc2
1bbb0b0bbb1
12R11b11R21
.221bbb122.
..22cRc22..
`,'gate')
chart('Safari Marsh',`
.T22vv1vT2.
1211v~vv221
1Tvv~~v1111
11b+++bb1T1
1vbv1T1bvv1
1v1v11vv1v1
1T1vv~v11T1
.11Tvv11v1.
`,'grove')
chart('Fuchsia Wetlands',`
..32T2Y23..
.221v1v122.
11v~v1v~v11
1v~T+++T~v1
1+~vvbvv~+1
11++bbbbb11
.1Tv1b1vT1.
..1vv~vv1..
`,'cave')
chart('Lavender Walk',`
.Y2T3d3T2Y.
2222RcR2222
2111ccc1112
1Tv+bTb+vT1
1b++bbb++b1
1vv1v~v1vv1
1T11v~v11T1
.111vvv111.
`,'village')
chart('Pokémon Tower',`
.33R3d3R33.
32c2cdcc223
2cT1bbb1Tc2
1bb1R1R1bb1
1v1bbvbb1v1
1T1vv~vv1T1
1211bbb1121
.2R2ccc2R2.
`,'lab')
chart('Warden’s Retreat',`
..3Y4e4Y3..
.3d3ddd3d3.
22cRc2cRc22
2cc2b1b2cc2
1bbv+++vbb1
1T1vvbvv1T1
.1211b1121.
..2Tv~vT2..
`,'gate')
chart('Cinnabar Shore',`
.r321^^234.
332R1^12223
2211b=b1R22
111b1^1b112
11b0^^01b11
1R1b==bb1R1
2111^^R1122
.2R1^12R22.
`,'watch')
chart('Cinnabar Lab',`
.43R^55^R4.
3332^44^333
22R1b33b122
21^^bcbb^12
1bbb1b1bbb1
1^^1R1R1^^1
21111^11112
.R232^232R.
`,'village')
chart('Pokémon Mansion',`
..r4eee4r..
.33ddddd33.
2ccc^^^ccc2
1bR1=c=1Rb1
1b1^bcb^1b1
1bbb^b^bbb1
.1R1bbb1R1.
..11b^b11..
`,'lab')
chart('Volcanic Crags',`
.33^3R3^33.
32R^222^R23
221^1b1^122
11b=b1b=b11
1R1^212^1R1
11112R21111
21^^111^^12
.R3223223R.
`,'cave')
chart('Cinnabar Caldera',`
..443r344..
.43d333d34.
3d2b^^^b2d3
2c1=cRc=1c2
1bbbcccbbb1
2cR1^^^1Rc2
.2cbbbbb c2.
..222R222..
`.replace('b c','bc'),'gate')
chart('Route 19 · Breakwater',`
.Y32Y~2Y32.
33221~12R22
2Y111~~1212
11bb1~~1b11
1bbbb==bb11
1Y11~01Y111
221~~0112R2
.32Y~1223Y.
`,'port')
chart('Route 20 · Outer Shoals',`
.3r45.54Y3.
33344.44333
2Ycc3.3ccR2
22b1b=b1b22
1b1b1.1b1b1
1Y1b==bb1Y1
2112R.22112
.232..2Y32.
`,'watch')
// These two coastal layouts share grid plans with the approach to
// Seafoam. Their own climate and shore material belong to the coast.
battlefields[25].region=battlefields[26].region=1
chart('Seafoam Cavern',`
.R3r443r33.
3223d33d223
2R122~222R2
211b~~~b112
11b1~=~1b11
1R1bb1bb1R1
12110R01121
.R2222222R.
`,'cave')
chart('Seafoam Falls',`
.4r4ede4r4.
33dddcddd33
2cc~~c~~cc2
1b1~1c1~1b1
1b1==b==1b1
1Y1~RbR~1Y1
21111b11112
.3R2ccc2R3.
`,'lab')
chart('Frozen Crossing',`
..Y4dde4Y..
.33d3d3d33.
22cR2c2Rc22
2c1b~~~b1c2
1b1b===b1b1
1bYb~~~bYb1
.211bbb112.
..Y2ccc2Y..
`,'gate')
chart('Route 22',`
.3Y3...33Y.
3322...3223
2R22c=c21T2
2111...1112
1bb1b=b1bb1
11T22.22T11
.1233.3321.
..2Y...Y2..
`,'grove')
chart('Route 23',`
..34YeY43..
.333ddd333.
22R2.c.2R22
21c==b==c12
1bb.1T1.bb1
11b++b++b11
.1T11b11T1.
..122c221..
`,'mill')
chart('Victory Road',`
.33Y...Y33.
3322.3.2233
2112=d=2112
11R1.c.1R11
1b1b=b=b1b1
1T11.b.11T1
.121+b+121.
..23...32..
`,'watch')
chart('Cycling Road',`
..Y3...3Y..
.322=d=223.
22R1.2.1R22
211b=c=b112
1bb1.c.1bb1
1T1b=b=b1T1
.111.b.111.
..2T+++T2..
`,'port')
chart('Indigo Plateau',`
..34e5e43..
.3d3ded3d3.
22c..d..c22
2cc==c==cc2
1bb..b..bb1
1T1++b++1T1
.2111b1112.
..Y22c22Y..
`,'gate')
chart('Fighting Dojo',`
.r43.5.34r.
33d3.d.3d33
2ccR2c2Rcc2
2b221b122b2
1bb1bbb1bb1
1R1b.~.b1R1
211b===b112
.R22...22R.
`,'ruins')
chart('Rocket Hideout',`
..4X454X4..
.33ddddd33.
22cR2c2Rc22
2cc2~c~2cc2
1bb==b==bb1
1bR1~b~1Rb1
.1bbbRbbb1.
..22ccc22..
`,'lab')
chart('Silph Co.',`
.X44eee44X.
333d3d3d333
2R2c2c2c2R2
2ccc1b1ccc2
1b1R1b1R1b1
1bb1bbb1bb1
211b1R1b112
.R22ccc22R.
`,'watch')
chart('Cerulean Cave',`
..X4e.e4X..
.33ddedd33.
2ccR3d3Rcc2
21b1.c.1b12
1bbb=b=bbb1
12R1.b.1R21
.22ccbcc22.
..2R...R2..
`,'gate')
chart('Champion’s Court',`
..r3ded3r..
.33d3d3d33.
2Rc22c22cR2
2cc1~b~1cc2
1bb=bcb=bb1
1bR1~b~1Rb1
.221bbb122.
..3R.c.R3..
`,'heart')
for(const [i,[region,feature,rows]] of gymBoards.entries()){
 chart(gyms[i].venue,rows.join(' '),feature)
 battlefields.at(-1).region=region
}
export function board(source){
 const def=typeof source==='number'?battlefields[source]:source
 if(def.tiles)return structuredClone(def)
 const {id,name,w,h,region,feature,rows}=def
 const tiles=rows.flatMap((row,z)=>[...row].map((ch,x)=>{
  let kind=region===5?'snow':[2,4].includes(region)?'sand':region===7?'stone':'grass'
  const level='abcdef'.indexOf(ch)
  let height=level>=0?level:(+ch||0),prop=''
  if(level>=0)kind='road'
  if('TtYRrX'.includes(ch)){
   prop='TtY'.includes(ch)?'tree':'rock'
   height='YX'.includes(ch)?3:'tr'.includes(ch)?2:1
  }
  if(ch==='.')kind='void'
  if(ch==='~')kind='water'
  if(ch==='v')kind='marsh'
  if(ch==='^')kind='lava'
  if('=+'.includes(ch)){kind=ch==='='?'bridge':'wood';height=1}
  // Keep the exact height and footprint of each shelf. In Route 19
  // the higher banks remain accessible by road. On Route 20 the tide
  // covers one more terrace, leaving two narrow crossings on the piers.
  if((id===25||id===26)&&kind==='grass'){
   const tide=id===25?1:2
   kind=!prop&&height<=tide?'water':'sand'
  }
  // A stone memorial with a reflecting pool. Both marsh and water have
  // the same movement cost, conduction and ice rules.
  if(id===18){
   if(kind==='grass')kind='stone'
   if(kind==='marsh')kind='water'
  }
  return {x,z,i:z*w+x,h:height,kind,prop}
 }))
 return {id,name,w,h,region,feature,tiles}
}
export const at=(b,x,z)=>x<0||z<0||x>=b.w||z>=b.h?undefined:b.tiles[z*b.w+x]
export const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
export const near=(b,t)=>dirs.map(([x,z])=>at(b,t.x+x,t.z+z)).filter(t=>t&&t.kind!=='void')
export const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)
export const valid=t=>t&&t.kind!=='void'&&!t.prop
export const wet=t=>t&&['water','marsh'].includes(t.kind)
export function closest(b,x,z,fn=valid){
 let v=Infinity,c
 for(const t of b.tiles)if(fn(t)){
  const d=dist(t,{x,z})
  if(d<v){c=t;v=d}
 }
 return c
}

