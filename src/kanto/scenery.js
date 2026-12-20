// Off-board models have their own coordinate frame. Build each on its
// shelf with the doors and signs looking inward, then batch its triangles
// into one mesh. Rotation never changes the battle's tiles or height map.
import {TAU,hue,tint} from '../sculpt.js'
import {beaconTower,crystals} from '../landmarks.js'

const navy='#233458',ink='#172237',white='#fcf3d8',gold='#f3bc41',light='#fff9ad'
const steel='#57738d',rim='#abcbdd',glass='#207eab',screen='#44ebf5',orange='#f48330'
const timber='#774733',brown='#442c2d',wood='#b87138',clay='#dcb267',pine='#257651',leaf='#86b935'

function kit(p,accent){
 const box=(c,x,y,z,w,h,d)=>p.box(c,x,y,z,w,h,d,0,false)
 const soft=(c,x,y,z,w,h,d)=>p.box(c,x,y,z,w,h,d)
 const ring=(c,y,r,h,top=1,x=0,z=0,n=16)=>p.cyl(c,x,y,z,r,h,top,n)
 const rod=(c,a,b,r,ratio=1)=>p.rod(c,a,b,r,ratio,8)
 const face=(c,x,y,z,r,d=.045)=>p.cyl(c,x,y,z,r,d,1,18,[Math.PI/2,0,0])
 const gem=(c,x,y,z,w,h,d,turn=0)=>p.add('rock',c,x,y,z,w,h,d,[.12,turn,.15],.45)
 // Lacquered, split-color field badge. The center button catches a rim
 // of light even on the small signs above the Gym doors.
 const badge=(x,y,z,r,tone=accent)=>{
  face(ink,x,y,z,r*1.06,.075)
  face(tone,x,y,z+.033,r,.052)
  for(let j=0;j<10;j++){
   const point=a=>[x+r*Math.cos(a*Math.PI/10),y-r*Math.sin(a*Math.PI/10),z+.063]
   p.tri([x,y,z+.063],point(j+1),point(j),white)
  }
  box(ink,x,y,z+.067,r*2.06,r*.2,.021)
  face(ink,x,y,z+.082,r*.38,.033)
  face(white,x,y,z+.105,r*.241,.025)
 }
 return {p,box,soft,ring,rod,face,gem,badge,accent}
}

function town(k,name){
 const {p,box,soft,ring,rod,badge,accent}=k
 if(name==='trail'){
  for(const x of [-.24,.24])ring(timber,.57,.052,1.18,1,x,0,7)
  for(const [i,x] of [-1,1].entries()){
   const y=.76+i*.31
   soft(i?accent:pine,x*.06,y,.079,.98,.276,.111)
   for(const s of [-1,1])rod(white,[x*.46,y,.158],[x*.33,y+.076*s,.158],.022)
   for(let j=0;j<=2-i;j++)box(white,x*(.17-.149*j),y,.145,.11,.041,.02)
  }
  for(const x of [-.44,.5])k.gem(leaf,x,.177,-.18,.29,.24,.29)
  return
 }
 if(name==='museum'||name==='manor'){
  const ruin=name==='manor',tone=ruin?'#734854':'#988f7e'
  soft(tone,0,.68,0,1.55,1.42,.98)
  for(const x of [-.5,0,.5])for(const y of [.4,.97])box(ruin?ink:glass,x,y,.49,.32,.4,.058)
  for(const x of [-.72,-.24,.24,.72])box(ruin?steel:white,x,.67,.55,.119,1.34,.19)
  for(const x of [-1,1])p.add('slab',ruin?navy:accent,x*.405,1.53,0,.98,.16,1.21,[0,0,-x*.41])
  box(ruin?brown:white,0,1.32,0,1.8,.12,1.19)
  for(const z of [-.489,.489])p.tri([-.79,1.332,z],[.79,1.332,z],[0,1.655,z],tone)
  if(ruin){
   box(tone,-.49,1.64,-.27,.24,.72,.22)
   for(const s of [-1,1])p.add('cube',wood,.5,.42,.55+.022*s,.46,.083,.038,[0,0,s*.49])
   rod(ink,[-.8,1.49,-.37],[-.97,2.06,-.48],.026)
   box(ink,-.94,1.99,-.46,.4,.03,.045)
  }else badge(0,1.37,.6,.211)
  return
 }
 if(name==='home'){
  soft('#f5dca9',0,.49,0,1.33,1.06,.92)
  for(const x of [-1,1]){
   p.add('slab',accent,x*.379,1.19,0,.927,.123,1.154,[0,0,-x*.508])
   box(white,x*.42,.56,.501,.32,.391,.054)
   box(glass,x*.42,.56,.538,.27,.34,.02)
   box(white,x*.42,.56,.55,.027,.34,.023)
  }
  box(timber,0,.338,.48,.352,.688,.068)
  for(const x of [-1,1]){
   box(wood,x*.666,.092,0,.06,.176,.916)
   box(timber,x*.665,.531,0,.041,.411,.405)
   box(glass,x*.69,.531,0,.02,.32,.328)
   box(white,x*.709,.531,0,.019,.338,.027)
   box(white,x*.709,.541,0,.019,.028,.329)
   box(accent,x*.357,.872,-.47,.427,.07,.181)
   box(glass,x*.357,.574,-.474,.348,.37,.036)
   box(white,x*.357,.574,-.501,.028,.371,.051)
   for(let j=1;j<4;j++){
    const off=j*.182
    box(hue(accent,.819),x*off,1.416-off*.56,0,.041,.056,1.155)
   }
  }
  soft(white,0,.772,.55,.48,.076,.27)
  for(const z of [-.447,.447])p.tri([-.669,1.012,z],[.669,1.012,z],[0,1.377,z],white)
  box('#df9a63',.41,1.294,-.31,.19,.472,.158)
  soft(white,.41,1.534,-.31,.226,.088,.211)
  return
 }
 const lab=name==='lab',market=name==='market',gym=name==='gym'
 const roof=lab?'#328c9d':market?'#3670b1':gym?accent:'#e44133'
 const band=gym?navy:lab?steel:white
 soft(band,0,.565,0,1.61,1.16,1.04)
 soft(ink,0,.1,0,1.675,.2,1.08)
 soft(roof,0,1.167,0,1.83,.301,1.28)
 soft(band,0,1.354,-.039,1.48,.196,.883)
 for(const side of [-1,1]){
  box(glass,side*.498,.649,.528,.49,.398,.044)
  for(let j=0;j<3;j++)box(rim,side*(.354+.147*j),.649,.553,.019,.406,.027)
  box(roof,side*.79,.519,.05,.078,.172,1.022)
  box(steel,side*.131,.32,.54,.255,.692,.073)
  box(glass,side*.131,.367,.586,.195,.474,.024)
  if(gym){
   box(white,side*.722,.51,.582,.093,1.018,.109)
   soft(accent,side*.464,1.38,.06,.182,.31,.51)
  }
 }
 soft(roof,0,.737,.588,.75,.114,.345)
 for(const s of [-1,1]){
  box(glass,s*.467,.62,-.522,.529,.387,.036)
  for(const v of [-1,0,1])box(rim,s*.468+v*.149,.62,-.553,.021,.389,.035)
  box(steel,s*.817,.692,-.004,.041,.385,.742)
  for(let j=-1;j<=1;j++)box(rim,s*.841,.692,j*.206,.029,.383,.038)
 }
 if(lab){
  ring(ink,1.48,.229,.129,1,.325,0)
  ring(white,1.638,.144,.286,2.143,.325,0)
  rod(steel,[.325,1.592,0],[.325,1.957,0],.034)
  k.gem(orange,.325,1.939,0,.068,.068,.068)
  box(roof,-.354,1.537,-.05,.483,.255,.49)
 }else if(market){
  for(let j=-4;j<=4;j++)box(j%2?white:accent,.182*j,1,.627,.18,.18,.2)
  soft(navy,0,1.476,0,.693,.274,.54)
 }else badge(0,1.21,.666,gym?.326:.25,roof)
}

function timberHall(k,name){
 const {p,box,soft,ring,rod,accent}=k
 if(name==='hide'){
  for(const x of [-.37,.37])for(const z of [-.36,.36])box(timber,x,.827,z,.099,1.705,.112)
  for(const d of [-1,1])rod(wood,[-.364,.03,.355*d],[.36,.982,.355*d],.035)
  for(const z of [-1,1])rod(wood,[.362,.03,.355*z],[-.36,.982,.355*z],.035)
  soft(wood,0,1.052,0,1.22,.155,1.12)
  soft(timber,0,1.328,0,1.05,.48,1.015)
  ring(pine,1.953,.931,.559,.145,0,0,6)
  ring(gold,2.272,.082,.225,.2)
  return
 }
 const count=name==='pagoda'?3:1
 for(let i=0;i<count;i++){
  const w=i===0&&count===1?1.62:1.346-i*.215,h=.719*i
  soft(timber,0,h+.351,0,w,.775,w*.67)
  for(const x of [-1,0,1]){
   box(x?white:ink,x*w*.319,h+.35,w*.342,w*.267,.607,.057)
   if(x)box(timber,x*w*.319,h+.35,w*.365,.036,.608,.044)
  }
  for(const x of [-1,1]){
   box(accent,x*.51*w,h+.385,0,.087,.83,w*.751)
   p.add('slab',navy,x*.28*w,h+.815,0,w*.641,.096,w*.85,[0,0,-x*.357])
   box(gold,x*.576*w,h+.646,0,.071,.054,w*.853)
  }
  soft(navy,0,h+.943,0,.166,.121,w*.88)
  if(!i)for(const d of [-1,1]){
   ring(accent,.44,.099,.272,1,d*w*.455,w*.444,10)
   ring(gold,.57,.102,.044,1,d*w*.455,w*.444,10)
  }
 }
 if(count>1)ring(gold,2.47,.062,.641,.14)
}

function trees(k,name,r){
 const {box,rod,ring,gem,accent}=k
 const bloom=name==='blossom'
 const cluster=(x,z,s)=>{
  ring(timber,.507*s,.135*s,1.051*s,.67,x,z,7)
  for(let j=0;j<6;j++){
   const a=TAU*j/6,l=j%2?.28:.38
   const X=x+l*s*Math.cos(a),Z=z+l*s*Math.sin(a)
   rod(timber,[x,.431*s,z],[X,1.162*s,Z],.071*s,.54)
   const tone=bloom?tint(accent,'#ffdcc0',r()*.59):tint(pine,leaf,r()*.91)
   gem(tone,X,(1.1+r()*.278)*s,Z,.398*s,.488*s,.419*s,a)
   if(bloom)for(const side of [-1,1])gem('#ffe9ca',X+.242*s*side,1.38*s,Z+.09*s,.09*s,.1*s,.098*s,a)
  }
  gem(bloom?'#ffbfcc':leaf,x,1.555*s,z,.427*s,.504*s,.457*s)
 }
 if(name==='grove'){cluster(-.312,.01,.731);cluster(.285,-.121,.935)}
 else cluster(0,-.048,name==='hive'?.858:1)
 if(name==='hive'){
  box(wood,0,.556,.51,.673,.87,.435)
  for(let j=0;j<4;j++)box(j%2?gold:white,0,.284+.167*j,.514,.715,.15,.457)
  box(brown,0,.259,.751,.231,.05,.031)
  box(timber,0,.94,.525,.79,.141,.541)
 }
}

function cave(k,name,r){
 const {p,rod,ring,box,soft,gem,accent}=k
 const cold=name==='ice',igneous=name==='vent',tunnel=['mine','tunnel','hollow'].includes(name)
 const base=cold?'#a8d6f9':igneous?'#614344':name==='hollow'?'#4c5076':'#96634b'
 if(name==='crystals')return crystals(p,r,0,0,0,.785,accent)
 if(name==='cart'){
  for(const x of [-.281,.281]){
   box(steel,x,.077,0,.094,.104,1.3)
   for(const z of [-.293,.293])p.cyl(ink,x,.21,z,.169,.099,1,9,[0,0,Math.PI*.5])
  }
  for(let j=0;j<3;j++)box(j===1?wood:timber,0,.41+.157*j,0,.734+.082*j,.15,.881+.048*j)
  for(const x of [-1,1])for(const z of [-1,1])box(steel,x*.349,.602,z*.494,.097,.543,.084)
  for(let i=0;i<20;i++)gem(i%4?base:accent,r()*.548-.274,.858+.098*r(),r()*.68-.34,.184,.161,.143,r())
  return
 }
 if(tunnel){
  // The opening is a shaded, recessed face. No hidden holes in the board.
  gem(base,0,.708,-.12,.902,.958,.592,.05)
  for(const side of [-1,1])for(let j=0;j<5;j++){
   gem(hue(base,1+.12*j),side*(.168+.282*(j%2)),.254*j+.224,-.536,.382,.331,.298,.74*j)
   if(j%2)gem(name==='hollow'?accent:clay,side*.243,.257*j+.228,-.77,.087,.139,.074,.72*j)
  }
  soft('#251f32',0,.594,.157,1.168,1.242,.385)
  for(const x of [-1,1]){
   for(let j=0;j<4;j++)gem(hue(base,.83+r()*.376),x*(.645+.06*r()),j*.353+.147,.101,.378,.389,.444,j*x)
   gem(base,x*.362,1.405,.133,.476,.358,.489,.73)
   if(name==='mine'){
    box(timber,x*.514,.613,.484,.157,1.311,.199)
    for(const y of [.269,.977])box('#5c5053',x*.514,y,.486,.171,.084,.218)
    box(steel,x*.26,.047,.487,.067,.087,.465)
   }else{
    rod('#554052',[x*.462,0,.403],[x*.462,1.03,.403],.103,.776)
    ring(accent,.935,.108,.27,1,x*.481,.53,7)
   }
  }
  if(name==='mine'){
   box(wood,0,1.214,.498,1.375,.211,.174)
   box(steel,0,1.113,.596,.21,.11,.122)
   ring(light,1.004,.097,.166,.76,0,.599,9)
  }
  return
 }
 const high=name==='outcrop'||cold
 for(let j=0;j<8;j++){
  const a=TAU*j/8,x=.474*Math.cos(a),z=.473*Math.sin(a)
  const h=high?.869+.973*r():.359+.477*r()
  ring(hue(base,.824+r()*.369),h*.46,.314,h,.633,x,z,6)
  ring(cold?white:base,h,.193,.239,.05,x,z,6)
  if(!high&&!igneous)gem(j%2?accent:gold,x,h+.068,z,.128,.13,.104,a)
 }
 if(igneous){
  ring('#392b41',.616,.527,.924,.829,0,0,8)
  ring(accent,1.104,.354,.119,1,0,0,8)
  for(const x of [-.145,.032,.225])ring(hue(accent,1.085),1.111,.1,.8+r()*.58,.253,x,r()*.16,6)
 }else ring(high?base:clay,high?.894:.456,.486,high?1.908:.994,.61,0,0,6)
}
function harbor(k,name,r){
 const {p,box,soft,rod,ring,gem,accent}=k
 if(name==='beacon')return beaconTower(p,r,0,0,0,.756)
 if(name==='shoal'){
  for(let j=0;j<13;j++)gem(hue('#657885',.618+.519*r()),.958*r()-.479,.139,.873*r()-.437,.299,.309+r()*.11,.243,r())
  const sled=[-.063,.088,.204]
  for(const x of sled){
   rod(orange,[x,.168,.21],[x,.746,.243],.044,.577)
   for(const s of [-1,1])rod(orange,[x,.446,.209],[x+s*.113,.598,.198],.037,.592)
  }
  for(const s of [-1,1]){
   rod(pine,[.29,.2,-.12],[.4+s*.203,.674,-.285],.071,.26)
   rod(leaf,[.25,.209,-.14],[.358+s*.13,.759,-.075],.051,.197)
  }
  return
 }
 if(name==='boat'){
  // Broad faceted hull and deckhouse on a small tidal shelf.
  soft(navy,0,.185,0,1.433,.362,.722)
  soft(white,0,.364,0,1.605,.226,.753)
  soft(accent,0,.415,0,1.614,.091,.763)
  soft(white,-.044,.663,-.064,.848,.456,.572)
  for(let j=-1;j<=1;j++)box(glass,j*.228-.044,.75,.224,.189,.158,.025)
  soft(navy,-.042,.946,-.059,.969,.126,.713)
  ring(steel,1.334,.029,.847,1,.135,0,7)
  box(white,.12,1.329,0,.634,.045,.054)
  box(accent,.293,1.631,0,.311,.174,.038)
  for(const x of [-.596,.546])k.face(ink,x,.33,.374,.112,.103)
  return
 }
 if(name==='funnel'){
  soft(white,0,.228,0,1.5,.461,.945)
  for(let i=-2;i<=2;i++)box(glass,i*.271,.298,.491,.175,.135,.058)
  for(const x of [-.369,.369]){
   ring(accent,1,.293,1.119,1,x)
   ring(white,1.266,.299,.179,1,x)
   ring(navy,1.617,.313,.255,1,x)
   ring(ink,1.767,.216,.073,1,x)
  }
  return
 }
 ring(navy,.113,.574,.227)
 ring(accent,.366,.445,.316,.79)
 ring(white,.618,.328,.223,.782)
 ring(accent,.84,.251,.274,.618)
 for(let j=0;j<4;j++){
  const a=TAU*j/4
  rod(navy,[Math.cos(a)*.267,.704,Math.sin(a)*.267],[Math.cos(a)*.115,1.332,Math.sin(a)*.115],.039)
 }
 ring(navy,1.366,.23,.093)
 ring(light,1.495,.122,.187)
 ring(accent,1.619,.154,.092,.62)
}
function shrine(k,name){
 const {p,box,soft,rod,ring,gem,accent}=k
 soft('#665876',0,.143,0,1.576,.289,1.169)
 soft('#c1b9c6',0,.307,0,1.342,.14,1.046)
 if(name==='shrine'){
  soft('#796d91',0,.943,-.192,.865,1.305,.386)
  soft('#cdc3d7',0,1.571,-.179,1.014,.18,.486)
  ring(gold,1.688,.184,.166,.481,0,-.201)
  k.badge(0,1.179,.015,.179,'#a18bae')
  for(const y of [.689,.81])box('#5c4e69',0,y,.029,.32,.037,.024)
 }
 for(const s of [-1,1]){
  const x=s*.506
  ring('#804a56',.714,.089,.684,.69,x,.135)
  ring(gold,1.036,.151,.102,1,x,.135)
  ring('#ffc995',1.267,.129,.389,.941,x,.135,8)
  ring('#684157',1.488,.204,.147,.435,x,.135,8)
  ring(gold,1.601,.046,.123,.33,x,.135,8)
 }
 ring('#63768a',.527,.132,.32,1.149,0,.294)
 for(let j=0;j<9;j++){
  const a=j*2.4,x=.224*Math.cos(a),z=.306+.151*Math.sin(a)
  rod(pine,[0,.626,.294],[x,.807,z],.023)
  gem(j%2?accent:white,x,.856,z,.096,.09,.094,a)
 }
}
function torch(k){
 const {p,box,ring,accent}=k
 ring(navy,.127,.356,.247,.849)
 ring(gold,.263,.24,.074)
 ring(steel,.763,.172,1.04,.689)
 ring(navy,1.376,.119,.302,3.026)
 ring(gold,1.553,.377,.083)
 for(const [x,c,h] of [[-.12,accent,.541],[.129,orange,.536],[0,light,.756]])
  p.add('flat',c,x,1.591+.358*h,.017,.167,h*.564,.158,[.18,.6,x*1.159],.326)
}

function cargo(k,x,y,z,s){
 const {box,soft,accent}=k
 soft(steel,x,y+s*.5,z,s,s,s)
 box(navy,x,y+s*.5,z+s*.495,.858*s,.718*s,.024*s)
 for(const d of [-1,1]){
  box(rim,x+d*s*.404,y+s*.5,z,.067*s,1.029*s,1.031*s)
  box(accent,x,y+s*(.5+d*.298),z,1.041*s,.072*s,1.038*s)
 }
 box(white,x+.144*s,y+.537*s,z+s*.517,.181*s,.084*s,.033*s)
}
// The two Grunt trucks face into Route 11 from the outer shelves. Their
// silhouettes stay behind the grid so every escape lane remains readable.
function truck({p,box,soft,rod,accent}){
 const paint='#344263',tire='#161925'
 box(ink,0,.30,0,1,.19,1.84)
 soft(paint,0,.858,-.342,1.046,1.018,1.205)
 box(rim,0,1.38,-.342,1.065,.05,1.228)
 // Cab, windscreen, sun visor and headlamps.
 soft(accent,0,.604,.596,.99,.555,.629)
 box(ink,0,.96,.565,.941,.339,.49)
 box(glass,0,.958,.812,.863,.26,.033)
 box(rim,0,1.044,.836,.846,.033,.02)
 box(ink,0,.959,.838,.041,.28,.026)
 soft(accent,0,1.143,.584,1.01,.087,.635)
 box(ink,0,.625,.909,.515,.237,.034)
 for(let j=0;j<3;j++)box(steel,0,.548+j*.074,.931,.429,.022,.017)
 box(rim,0,.369,.921,1.032,.118,.09)
 box(gold,0,.38,.972,.224,.078,.018)
 // Cargo doors and paired wheels. Put an R on either side of the box.
 for(const s of [-1,1]){
  box(steel,s*.235,.901,-.952,.432,.843,.033)
  box(rim,s*.11,.854,-.978,.036,.729,.028)
  box(accent,s*.412,.438,-.986,.106,.068,.026)
  box(light,s*.376,.651,.919,.179,.11,.032)
  box(orange,s*.376,.546,.921,.178,.046,.032)
  box(glass,s*.475,.969,.57,.027,.23,.335)
  box(steel,s*.557,.941,.755,.112,.169,.076)
  box(accent,s*.529,.556,-.34,.023,.081,1.177)
  box(white,s*.53,.479,-.34,.025,.032,1.177)
  for(const z of [-.617,.58]){
   const wheel=(c,x,r,d)=>p.cyl(c,s*x,.211,z,r,d,1,12,[0,0,Math.PI*.5])
   wheel(tire,.463,.212,.165)
   wheel(rim,.55,.117,.025)
   wheel(ink,.57,.06,.022)
  }
  const stripe=(y,z,h,d)=>box(accent,s*.529,y,-.345+s*z,.029,h,d)
  stripe(.979,.135,.484,.096)
  stripe(1.178,0,.086,.313)
  stripe(1.08,-.134,.215,.097)
  stripe(.978,0,.081,.287)
  rod(accent,[s*.527,.988,-.345+s*.034],[s*.527,.754,-.345-s*.157],.051)
 }
}
function industry(k,name){
 const {p,box,soft,rod,face,ring,accent}=k
 if(name==='freight'){
  for(const x of [-1,1])cargo(k,x*.375,0,.082,.714)
  cargo(k,-.212,.717,-.024,.557)
  return
 }
 if(name==='crane'){
  soft(navy,-.247,.178,0,.758,.376,.835)
  ring(orange,1.043,.229,1.377,.728,-.227,0,8)
  for(let i=0;i<4;i++)ring(ink,.518+i*.239,.215-i*.01,.091,1,-.227,0,8)
  box(gold,-.34,1.376,0,.485,.486,.64)
  box(navy,-.341,1.424,0,.511,.223,.658)
  soft(orange,0,1.766,0,1.511,.179,.313)
  rod(navy,[.568,1.698,0],[.568,.909,0],.027)
  k.gem(ink,.568,.922,0,.092,.131,.076)
  cargo(k,.511,0,0,.562)
  return
 }
 if(name==='shutter'||name==='lift'){
  const lift=name==='lift',casework=lift?white:steel
  soft(casework,0,1,0,1.759,2.071,.804)
  soft(ink,0,.841,.389,1.443,1.691,.126)
  if(lift){
   for(const x of [-1,1]){
    box(rim,x*.327,.782,.451,.64,1.52,.065)
    box(glass,x*.327,.991,.492,.492,.569,.033)
    box(accent,x*.327,.583,.495,.622,.071,.026)
   }
   box(navy,0,1.792,.433,.472,.173,.081)
   p.tri([-.115,1.733,.479],[.123,1.733,.479],[0,1.847,.479],screen)
   soft(navy,.785,.832,.44,.11,.248,.112)
   face(accent,.789,.846,.496,.048)
  }else{
   for(let j=0;j<9;j++)box(hue(steel,1.26-j*.049),0,.115+.169*j,.45,1.284,.142,.054)
   box(ink,0,.862,.483,.568,.634,.068)
   // Painted depot sign and warning lamps.
   for(const [x,y,w,h] of [[-.139,.856,.076,.474],[.008,1.055,.321,.081],[.16,.968,.073,.217],[0,.879,.341,.071]])
    box(accent,x,y,.525,w,h,.03)
   rod(accent,[.017,.879,.538],[.172,.633,.538],.054)
   for(const s of [-1,1])ring(accent,2.071,.085,.199,1,s*.657,.13)
   for(let j=-4;j<=4;j++)p.add('cube',j%2?ink:gold,j*.151,1.663,.448,.14,.149,.074,[0,0,.33])
  }
  for(const x of [-1,1])box(accent,.864*x,.957,0,.066,1.955,.823)
  soft(navy,0,2.019,0,1.891,.112,.926)
  return
 }
 if(name==='office'||name==='server'){
  const workstation=name==='office'
  const ht=workstation?1.918:1.709
  soft(workstation?white:steel,0,ht/2,-.068,1.366,ht,.928)
  for(let j=0;j<4;j++){
   const y=(j+.535)*ht*.238
   soft(workstation?glass:ink,0,y,-.075,1.389,ht*.172,.972)
   if(!workstation)for(const x of [-.357,.357])box(steel,x,y,-.563,.536,.137,.045)
   for(const s of [-1,0,1]){
    if(workstation)box(rim,s*.387,y,.409,.037,.356,.035)
    else for(let i=0;i<4;i++)box(i===3?screen:steel,s*.385-.117+i*.08,y,.43,.042,.151,.051)
   }
  }
  soft(white,0,ht,-.068,1.512,.189,1.087)
  box(accent,0,ht+.127,-.063,.868,.09,.761)
  for(const x of [-1,1])for(let j=-1;j<=1;j++)box(rim,x*.691,ht*.5,j*.237,.057,ht,.049)
  if(workstation){
   soft(steel,0,.254,.524,1.07,.463,.428)
   box(white,0,.532,.525,1.251,.113,.478)
   soft(navy,0,.797,.527,.611,.4,.102)
   box(screen,0,.797,.584,.545,.35,.016)
   for(let j=0;j<3;j++)box(white,-.119,.889-j*.063,.604,.186+j*.031,.02,.024)
  }
  return
 }
 if(name==='generator'){
  soft(steel,0,.347,0,1.558,.725,.914)
  for(const x of [-1,1]){
   ring(navy,.902,.155,1.737,1,.664*x,0,12)
   for(const y of [.528,1.277,1.664])ring(orange,y,.179,.153,1,.664*x,0,12)
  }
  face(navy,0,1,.05,.632,.75)
  face(accent,0,1,.426,.548,.062)
  face(ink,0,1,.471,.488,.054)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   p.add('slab',steel,.293*Math.cos(a),1+.293*Math.sin(a),.531,.369,.132,.071,[.21,0,a+.348])
  }
  face(rim,0,1,.581,.156,.116)
  face(screen,0,1,.654,.066,.044)
  rod(orange,[-.661,1.797,0],[.661,1.797,0],.106)
  return
 }
 // Banks of insulators below the live overhead bus.
 soft(navy,0,.36,0,1.39,.761,.958)
 for(const s of [-1,1]){
  const x=s*.42
  ring(steel,1.276,.128,1.212,.776,x,0,12)
  for(let j=0;j<6;j++)ring(j%2?rim:accent,.803+j*.164,.212,.115,1,x,0,12)
  ring(orange,1.855,.164,.179,1,x,0,10)
 }
 rod(orange,[-.43,1.884,0],[.43,1.884,0],.071)
 for(let j=-3;j<=3;j++)box(j%2?gold:ink,.164*j,.482,.492,.147,.121,.06)
 box(steel,0,.232,.501,1.058,.139,.081)
}

function tube(k,name,r){
 const {p,ring,box,rod,gem,accent}=k
 if(name==='prism'){
  ring(navy,.147,.523,.313)
  ring(gold,.329,.394,.104)
  ring(accent,.558,.098,.391,3.814,0,0,6)
  ring('#dc99ec',1.246,.371,.99,.069,0,0,6)
  for(let j=0;j<4;j++)gem(light,.416*Math.sin(j*1.57),.435,.416*Math.cos(j*1.57),.067,.137,.081)
  return
 }
 ring(navy,.208,.543,.42,1)
 for(const y of [.363,.502,1.689,1.777])ring(y>1.72?white:steel,y,.575,.095,.976)
 ring(tint(accent,glass,.57),1.095,.434,1.138)
 for(let j=0;j<8;j++){
  const a=TAU*j/8,x=.44*Math.cos(a),z=.44*Math.sin(a)
  if(j%2)rod(white,[x,.524,z],[x,1.642,z],.056)
  else for(let i=0;i<3;i++)gem(screen,x,.723+r()*.84,z,.061,.071,.058)
 }
 ring(navy,1.879,.412,.15,.704)
 ring(accent,2.011,.212,.176,.85)
 k.badge(0,.219,.544,.161)
}
function stadium(k,name){
 const {box,p,soft,rod,ring,accent,badge}=k
 if(name==='gantry'){
  for(const x of [-.706,.706])ring(steel,1,.079,2,1,x)
  soft(navy,0,1.696,0,1.741,.56,.292)
  for(let i=-3;i<=3;i++)for(let j=0;j<2;j++)
   box((i+j)%2?white:ink,.203*i,1.58+.211*j,.151,.201,.205,.036)
  return
 }
 if(name==='lights'){
  ring(navy,.145,.427,.286,.71)
  for(const s of [-1,1]){
   box(steel,s*.179,.958,0,.11,1.803,.11)
   for(let j=0;j<3;j++)rod(rim,[-.174*s,.362+j*.4,0],[.174*s,.76+j*.4,0],.028)
  }
  soft(navy,0,1.888,0,1.613,.86,.251)
  for(let j=-2;j<=2;j++)for(const y of [1.706,2.048]){
   k.face(gold,j*.289,y,.119,.136,.093)
   k.face('#fff9cd',j*.289,y,.171,.106,.046)
  }
  box(accent,0,1.376,0,1.465,.149,.233)
  for(const y of [1.713,2.08])box(steel,0,y,-.142,1.396,.072,.058)
  badge(0,1.912,-.178,.186,accent)
  return
 }
 for(const s of [-1,1]){
  ring(navy,.165,.217,.358,1,s*.726)
  ring(rim,1.166,.048,2.338,1,s*.725)
  ring(gold,2.277,.091,.145,1,s*.725)
  box(accent,.725*s,1.713,0,.258,.906,.065)
  box(gold,.725*s,1.394,0,.267,.078,.084)
  p.tri([s*.725-.13,1.277,.018],[s*.725,1.109,.018],[s*.725+.13,1.277,.018],accent)
 }
 soft(navy,0,.305,0,1.607,.624,.697)
 for(let j=0;j<8;j++){
  const c=['#bfac8a','#57cee8','#fad047','#6cca58','#b289c4','#e58bac','#ef643e','#47b2ac'][j]
  p.add('cube',c,(j-3.5)*.18,.356,.36,.122,.122,.049,[0,0,Math.PI*.25])
 }
 if(name==='cup'){
  ring(gold,.685,.432,.11)
  ring(gold,.889,.201,.346,.74)
  ring(gold,1.268,.268,.586,1.722)
  ring('#ffe88e',1.592,.485,.083)
  for(const s of [-1,1]){
   rod(gold,[s*.398,1.497,0],[s*.577,1.528,0],.049)
   rod(gold,[s*.577,1.528,0],[s*.529,1.23,0],.049)
   rod(gold,[s*.529,1.23,0],[s*.298,1.119,0],.049)
  }
  badge(0,1.317,.411,.181,navy)
 }else{
  soft(navy,0,1.329,-.096,.969,1.488,.241)
  box(gold,0,1.97,-.092,1.074,.097,.258)
  badge(0,1.431,.129,.36)
  box(accent,0,.802,.058,.834,.097,.138)
 }
}

const groups=[
 ['lab home market gym center museum manor trail',town],
 ['pagoda dojo hide',timberHall],['tree grove blossom hive',trees],
 ['crystals tunnel mine cart hollow vent ice ore outcrop',cave],
 ['boat buoy shoal beacon funnel',harbor],['shrine incense',shrine],['torch',torch],
 ['coil generator crane shutter lift office server freight',industry],['truck',truck],
 ['prism capsule',tube],['cup flags lights gantry',stadium]
]
const parts=new Map(groups.flatMap(([names,fn])=>names.split(' ').map(name=>[name,fn])))

export function fieldLandmark(p,r,site,slot,x,y,z){
 const name=site.props[slot]
 // Facing diagonally across the corner shows the front and the short
 // return on the usual view. Keep the deeper cave mouths square.
 const angle=['mine','tunnel','hollow','crystals'].includes(name)?[Math.PI/2,0,-Math.PI/2][slot]:[.98,0,-.84][slot]
 const co=Math.cos(angle),si=Math.sin(angle),start=p.p.length
 const build=parts.get(name)
 if(!build)throw Error('Unknown landmark '+name)
 build(kit(p,site.accent),name,r)
 // A half-cell of headroom on the approach side is kept clear of play.
 for(let i=start;i<p.p.length;i+=3){
  const a=p.p[i],d=p.p[i+2],nx=p.n[i],nz=p.n[i+2]
  p.p[i]=x+co*a+si*d;p.p[i+1]+=y;p.p[i+2]=z+co*d-si*a
  p.n[i]=co*nx+si*nz;p.n[i+2]=co*nz-si*nx
 }
}
