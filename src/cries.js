// Original short voices for the field and Pokédex. One voice per species,
// with related calls sharing a contour. No files to fetch or battle RNG.
export const voiceRate=32000

// Brightness, resonant band (Hz), lower voice, air, vibrato in semitones,
// pulses per second, pulse depth. Each note also opens and closes its vowel.
const timbres={
 sprout:[.67,1160,.14,.04,.40, 7,.15],
 chirp: [.45,2240,.01,.04,.76,12,.09],
 croak: [.78, 970,.26,.06,.41,38,.38],
 growl: [.83, 810,.46,.21,.59,34,.42],
 bark:  [.78,1200,.27,.11,.27,16,.22],
 purr:  [.62,1220,.08,.04,.48,23,.14],
 squeak:[.52,1840,.02,.04,.42,14,.13],
 sing:  [.36,1200,.03,.02,.55, 6,.06],
 bell:  [.31,2500,.00,.01,.24, 6,.10],
 splash:[.54,1350,.11,.08,.77,10,.13],
 horn:  [.74, 720,.18,.06,.24, 7,.21],
 flutter:[.63,2250,.06,.11,.33,49,.58],
 buzz:  [.88,1470,.17,.08,.47,83,.59],
 hiss:  [.68,2740,.07,.64,.41,17,.29],
 gravel:[.86, 670,.57,.25,.31,53,.54],
 metal: [.65,2830,.00,.00,.13,29,.15],
 mist:  [.39, 900,.14,.09,.64, 5,.19],
 wail:  [.55,1690,.16,.12,.92, 8,.14],
 zap:   [.74,2040,.06,.02,.21,61,.35],
 hollow:[.60, 570,.31,.05,.32,11,.13],
}

// Syllable length (ms), start, peak and end relative to the base pitch,
// then an optional rest in ms. Sharing the shape makes evolutions audible.
const calls=[]
function family(start,notes,...voices){
 voices.forEach(([tone,hz,pace=1],j)=>calls[start+j]={tone,hz,pace,notes})
}
family(1,[[137,-4,2,-5,41],[247,2,2,9]],['sprout',365],['croak',267,1.15],['croak',143,1.48])
family(4,[[91,-5,4,8,12],[351,9,11,-9]],['bark',441],['bark',296,1.17],['growl',157,1.61])
family(7,[[99,9,-1,-3,27],[83,12,4,3,15],[224,-3,3,10]],['splash',462],['splash',313,1.18],['horn',172,1.44])
family(10,[[72,0,6,1,44],[133,5,11,6]],['chirp',771])
family(11,[[219,-2,5,-4]],['hollow',377])
family(12,[[107,2,9,4,17],[166,1,8,2,12],[183,3,11,8]],['flutter',631])
family(13,[[68,7,13,8,18],[128,5,6,-3]],['squeak',702])
family(14,[[103,0,2,-1,41],[160,-1,4,1]],['hollow',332])
family(15,[[342,-5,7,4,31],[160,4,3,-5]],['buzz',265])
family(16,[[72,2,10,11,38],[69,11,7,2,19],[125,1,5,-5]],['chirp',802],['chirp',605,1.3],['wail',415,1.67])
family(19,[[62,-3,8,6,16],[64,0,8,3,25],[117,4,11,1]],['squeak',728],['bark',425,1.21])
family(21,[[165,3,7,-5,41],[147,5,11,-4]],['chirp',685],['wail',519,1.57])
family(23,[[287,-6,-3,6,20],[68,4,1,-2,26],[88,0,-2,-5]],['hiss',359],['hiss',228,1.62])
family(25,[[115,-6,4,9,78],[234,5,6,-3]],['squeak',693],['zap',438,1.21])
family(27,[[137,0,4,-3,25],[94,-2,2,0,14],[109,1,4,-5]],['purr',488],['bark',320,1.25])
family(29,[[199,-3,7,3,19],[112,4,6,-4]],['squeak',555],['purr',403,1.28],['horn',232,1.67])
family(32,[[125,0,4,-2,24],[223,-3,8,2]],['squeak',486],['bark',334,1.19],['growl',174,1.56])
family(35,[[104,-3,2,0,21],[112,3,7,5,30],[172,8,13,10]],['bell',614],['sing',478,1.21])
family(37,[[167,1,9,6,51],[204,7,11,-2]],['purr',542],['wail',391,1.51])
family(39,[[142,-3,0,1,12],[183,6,7,7,5],[332,5,4,1]],['sing',495],['sing',373,1.14])
family(41,[[61,12,7,1,32],[78,11,6,0,25],[107,15,9,-1]],['chirp',781],['flutter',481,1.64])
family(43,[[90,0,5,3,40],[152,2,6,-3]],['sprout',634],['croak',365,1.61],['sprout',322,1.83])
family(46,[[77,1,4,0,17],[109,3,8,2,29],[114,8,9,4]],['flutter',442],['buzz',241,1.3])
family(48,[[223,-4,5,2,25],[131,4,8,3]],['squeak',513],['flutter',452,1.36])
family(50,[[114,-6,5,1,32],[121,-5,3,-1]],['hollow',473])
family(51,[[110,-6,5,1,16],[126,-5,6,2,10],[145,-4,8,3]],['hollow',392])
family(52,[[394,-5,11,-4,10],[61,-4,-6,-9]],['purr',456],['purr',313,1.22])
family(54,[[187,-3,6,-2,73],[134,-2,3,-4]],['croak',371],['horn',270,1.32])
family(56,[[96,3,9,2,21],[99,4,10,3,23],[185,4,12,-5]],['bark',433],['growl',295,1.23])
family(58,[[121,-4,6,0,50],[248,1,9,-4]],['bark',358],['growl',191,1.56])
family(60,[[140,-7,2,-1,16],[148,-4,5,0]],['splash',530],['croak',327,1.33],['croak',169,1.75])
family(63,[[312,6,4,-3,3],[173,-3,-4,-8]],['mist',452],['mist',333,1.22],['bell',306,1.43])
family(66,[[128,-6,1,-2,25],[205,-3,7,-6]],['bark',306],['horn',224,1.28],['growl',146,1.62])
family(69,[[83,0,9,5,20],[221,3,8,-1]],['sprout',638],['hollow',403,1.24],['wail',338,1.5])
family(72,[[189,4,8,-5,17],[209,-5,4,2]],['splash',412],['mist',257,1.33])
family(74,[[135,-3,4,-2,14],[192,0,2,-7]],['gravel',277],['gravel',195,1.24],['gravel',138,1.53])
family(77,[[268,0,10,6,16],[110,6,8,0,6],[111,1,4,-4]],['wail',444],['wail',349,1.27])
family(79,[[403,1,4,-6,71],[141,-7,-1,-5]],['hollow',243],['hollow',185,1.21])

family(81,[[114,0,0,0,23],[82,6,6,6,20],[258,12,12,11]],['metal',587],['metal',382,1.34])
family(83,[[140,-3,6,-2,62],[211,0,9,1]],['croak',407])
family(84,[[107,0,6,1,47],[139,5,11,6]],['bark',488])
family(85,[[115,0,6,1,37],[136,5,11,6,29],[163,8,14,-1]],['bark',361])
family(86,[[146,0,7,5,38],[279,4,10,-2]],['sing',537],['sing',419,1.37])
family(88,[[202,-8,1,-3,19],[149,-5,2,-4,23],[137,-3,2,-6]],['croak',216],['croak',158,1.29])
family(90,[[108,6,3,-2,38],[206,9,5,-5]],['splash',443],['metal',248,1.27])
family(92,[[286,1,9,4,46],[142,0,-1,-6]],['mist',392],['mist',278,1.36],['hollow',207,1.54])
family(95,[[562,-6,9,3,14],[97,4,1,-4,12],[130,1,-2,-9]],['gravel',125])
family(96,[[314,6,4,-4,33],[131,-5,2,-1]],['hollow',268],['mist',207,1.24])
family(98,[[75,-2,3,1,37],[84,1,5,0,42],[142,3,10,1]],['metal',421],['gravel',261,1.36])
family(100,[[174,8,11,2,24],[186,2,9,-1]],['zap',512],['zap',349,1.29])
family(102,[[81,0,3,1,19],[102,3,7,5,15],[129,6,10,7]],['sprout',501],['croak',246,1.42])
family(104,[[265,-4,7,0,39],[169,0,4,-5]],['hollow',398],['bark',269,1.25])
family(106,[[124,-3,7,3,27],[187,3,12,-4]],['wail',334])
family(107,[[138,1,5,-4,39],[132,4,6,-2,21],[151,6,11,2]],['bark',307])
family(108,[[101,-5,7,3,9],[92,2,7,2,13],[211,0,6,-6]],['splash',338])
family(109,[[129,0,3,-3,57],[251,-4,5,-6]],['hiss',267],['growl',188,1.32])
family(111,[[199,-3,6,2,15],[206,3,5,-7]],['gravel',195],['growl',141,1.31])
family(113,[[129,-3,3,1,25],[163,3,8,6,33],[210,5,10,4]],['sing',494])
family(114,[[77,-2,8,2,21],[92,0,7,1,18],[184,1,5,-3]],['sprout',405])
family(115,[[184,1,6,-4,46],[321,-5,5,-2]],['horn',224])
family(116,[[155,-5,10,4,30],[136,1,7,0]],['splash',663],['splash',384,1.38])
family(118,[[120,-2,8,4,32],[208,3,12,6]],['sing',612],['splash',391,1.3])
family(120,[[185,0,10,2,23],[143,2,7,4]],['bell',718],['bell',522,1.46])
family(122,[[142,0,2,0,17],[108,7,9,7,22],[250,5,9,0]],['bell',434])
family(123,[[107,8,4,-1,17],[343,1,7,-6]],['buzz',382])
family(124,[[165,-2,6,5,17],[189,6,13,10,16],[254,9,11,2]],['wail',382])
family(125,[[159,2,6,0,30],[116,0,5,-1,13],[194,2,10,-7]],['zap',268])
family(126,[[256,-3,7,2,34],[209,0,4,-6]],['growl',197])
family(127,[[191,-3,7,4,32],[244,1,6,-7]],['buzz',231])
family(128,[[126,1,3,-1,33],[391,-2,6,-3]],['horn',153])
family(129,[[92,5,11,1,73],[196,-3,5,-6]],['splash',388])
family(130,[[379,-6,9,4,5],[83,3,1,0,19],[221,-1,-3,-9]],['growl',128])
family(131,[[214,-5,2,5,5],[452,5,13,1,7],[141,1,1,-2]],['sing',357])
family(132,[[103,-6,8,5,45],[217,3,6,-2]],['hollow',532])
family(133,[[111,-5,2,6,23],[281,4,5,-6]],['purr',594],['splash',413,1.4],['zap',553,1.1],['bark',383,1.32])
family(137,[[98,0,0,0,28],[109,12,12,12,28],[117,7,7,7,13],[190,4,4,4]],['metal',491])
family(138,[[169,-2,7,3,34],[183,2,8,-3]],['hollow',367],['croak',268,1.54])
family(140,[[75,-5,2,-1,22],[123,-1,5,0,34],[171,4,8,-3]],['flutter',384],['hiss',267,1.41])
family(142,[[139,-6,4,2,13],[459,1,14,-6]],['wail',342])
family(143,[[258,-7,-4,1,42],[471,1,0,-6]],['hollow',136])
family(144,[[193,2,12,7,14],[178,7,14,9,17],[354,10,17,3]],['sing',489])
family(145,[[107,4,12,6,21],[145,5,13,7,21],[352,7,16,-4]],['zap',419])
family(146,[[176,-3,6,4,30],[405,3,16,3,11],[152,5,9,-4]],['wail',357])
family(147,[[169,-5,5,2,27],[288,1,11,4]],['bell',501],['sing',393,1.34],['horn',211,1.56])
family(150,[[233,10,7,-7,9],[526,-7,5,9]],['mist',248])
family(151,[[128,7,12,10,37],[311,10,14,1]],['purr',626])


const tau=2*Math.PI
const ease=x=>x*x*(3-2*x)
const samples=ms=>Math.round(voiceRate*ms/1000)

// An additive reed, a softer lower voice and a little breath. The explicit
// partial limit keeps even the highest bird calls below the Nyquist limit.
export function synthCry(id){
 if(!Number.isInteger(id)||!calls[id])return null
 const voice=calls[id]
 const {tone,hz,pace,notes}=voice,[brightness,band,low,air,vibrato,rate,depth]=timbres[tone]
 const lengths=notes.map(([ms,,,,rest=0])=>[samples(ms*pace),samples(rest*pace)])
 const result=new Float32Array(lengths.reduce((n,[len,gap])=>n+len+gap,0))
 const canine=tone==='bark',rough=tone==='growl'||tone==='gravel',dry=tone==='hiss'
 const bell=tone==='bell'||tone==='metal',electric=tone==='zap'||tone==='metal'
 const soft=tone==='sing'||tone==='mist',wet=tone==='splash'
 const voiceHz=tone==='mist'?1.498:tone==='sing'?1.014:.5
 const accent=rough?.12:canine?.06:soft?.25:wet?.07:.15
 let start=0,seed=id+12907
 for(let j=0;j<notes.length;j++){
  const [,first,mid,end]=notes[j],[n,gap]=lengths[j],knee=first>mid?.48:.35
  let phase=0,breath=0,prev=0,rumble=0
  const attack=Math.min(samples(bell?4:soft?56:canine?7:27),n*accent)
  const release=Math.min(samples(soft?130:81),n*.49)
  const trill=rate*(1+.14*Math.sin(id+j))
  for(let i=0;i<n;i++){
   const x=i/(n-1),t=i/voiceRate,y=x<knee?x/knee:(x-knee)/(1-knee)
   const glide=x<knee?first+(mid-first)*ease(y):mid+(end-mid)*ease(y)
   const trem=Math.sin(tau*t*trill+j)
   const pitch=electric?Math.round(glide):glide+vibrato*Math.sin(tau*(5+id%4)*t+.7*j)+depth*trem
   const freq=hz*2**(pitch/12)
   phase+=tau*freq/voiceRate
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   breath+=.51*(seed/2147483648-1-breath)
   prev+=.23*(breath-prev)
   rumble+=.056*(prev-rumble)
   const vowel=band*(.74+.56*Math.sin(x*Math.PI))
   const fundamental=Math.sin(phase),twiceCos=2*Math.cos(phase)
   let a=0,b=fundamental,signal=0,amp=1
   for(let h=1;h<=9&&h*freq<voiceRate*.45;h++){
    const z=(h*freq-vowel)/(vowel*.39)
    signal+=amp*b*(.56+1.12/(1+z*z))
    amp*=brightness
    const next=b*twiceCos-a;a=b;b=next
   }
   // Resonant tails for crystals, valves and droplets. Different species
   // can wind up, rattle or flutter even when their note lengths match.
   if(bell)signal=(.76*fundamental+.68*Math.sin(phase*2.69)*Math.exp(-6*t)+
    .32*Math.sin(phase*4.21)*Math.exp(-17*t))*Math.exp(-2.7*x)
   if(soft)signal=.67*fundamental+.44*Math.sin(phase*voiceHz)+.14*Math.sin(phase*2.005)
   if(wet)signal=.77*fundamental+.43*Math.sin(phase*.5)+.26*Math.sin(phase*(2.23-x*.5))
   if(tone==='hollow')signal=.73*fundamental+.48*Math.sin(phase*1.99)+.25*Math.sin(phase*3)
   if(tone==='chirp')signal=.82*fundamental+.51*Math.sin(phase*2+.93*trem)
   if(tone==='purr')signal=.68*signal+.33*Math.sin(phase*.5+.61*trem)
   if(tone==='sprout')signal=.57*signal+.51*Math.sin(phase+1.3*Math.sin(phase*.5))
   if(tone==='squeak')signal+=.51*Math.sin(phase*2+1.17*trem)*Math.exp(-3*x)
   if(tone==='buzz')signal=.72*Math.tanh(2.1*signal)+.67*Math.sin(phase*.98)
   if(tone==='zap')signal=Math.tanh(signal*2.6+Math.sin(phase*3.15))
   if(tone==='croak')signal+=.61*Math.sin(phase*.5+.8*trem)+.29*Math.sin(phase*2)
   if(canine)signal=(.5*signal+.23*prev)*(.25+.81*Math.exp(-3*x))+.23*Math.sin(phase*.5)+.27*fundamental
   if(rough)signal=signal*.42+.8*Math.sin(.5*phase+2*rumble+trem)+2.95*rumble
   if(tone==='gravel')signal+=.87*Math.sin(.72*phase)+4.2*rumble
   if(dry)signal=.24*fundamental+.35*Math.sin(phase*3+.8*trem)+.48*(prev-rumble)
   signal+=low*Math.sin(phase*.5)
   signal+=air*(breath-prev)*(dry?1.25:rough?1.75:1.51)
   const envelope=ease(Math.min(1,i/attack))*ease(Math.min(1,(n-1-i)/release))
   const pulse=1-depth*(1+trem)*.5
   const strength=j===0&&notes.length>1?.84:1
   const value=envelope*pulse*signal*strength
   result[start+i]=value
  }
  start+=n+gap
 }
 if(soft||bell||wet){
  const delay=samples(wet?53:81)
  for(let i=delay;i<result.length;i++){
   result[i]+=.29*result[i-delay]*Math.min(1,(result.length-i-1)/delay)
  }
 }
 // Keep a mouse, a rock snake and a bird at comparable listening levels.
 // Remove DC and tame the extreme top end on the more metallic calls.
 let peak=0,power=0,dc=0,lowpass=0
 for(let i=0;i<result.length;i++){
  dc+=.0039*(result[i]-dc)
  lowpass+=.61*(result[i]-dc-lowpass)
  const value=lowpass*ease(Math.min(1,(result.length-1-i)/samples(11)))
  result[i]=value
  peak=Math.max(peak,Math.abs(value));power+=value*value
 }
 const gain=Math.min(.76/peak,.19/Math.sqrt(power/result.length))
 for(let i=0;i<result.length;i++)result[i]*=gain
 return result
}

