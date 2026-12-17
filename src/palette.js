// Palette swaps retain the baked albedo detail, shadows and neutral parts of a model.
// Each band holds source hue, tolerance, new hue, chroma multiplier and value multiplier.
const palettes=new Map()
function assign(ids,...bands){for(const id of ids)palettes.set(id,bands)}
assign([1,2,3],[166,58,100,1.04,1.07],[111,36,74,1.1,1.1],[350,45,35,1,1.16])
assign([4,5],[24,45,49,1.03,1.18])
assign([6],[23,20,224,.22,.285],[194,55,355,1.34,1.22])
assign([7,8],[192,60,226,.85,1.02],[23,35,103,1.05,1.27])
assign([9],[207,57,267,.78,1.03],[27,34,92,1.11,1.25])
assign([10,11,13,14,16,17,18,20,21,22,23,27,28,48,49,70,71,84,85,106,107,115,139],
 [99,77,51,1.25,1.13],[25,47,52,.92,1.22],[260,61,116,1,1.19])
assign([12,43,44,45,80,102,103,104,105,109,110,113,114,138,140,141],
 [222,60,135,.91,1.05],[338,60,77,.96,1.03],[34,30,95,1.01,1.05])
assign([24,26,55,61,62,65,69,72,73,83,88,89,96,97,112,116,117,120,121,124,125,136],
 [57,40,27,1.1,1],[213,53,135,1.1,1.13],[283,45,160,1.03,1.13],[358,21,205,1.13,1])
assign([29,30,31,32,33,34,56,57,90,91,108,122,123,126,132,134,142,146,147,148],
 [213,47,296,.9,1.04],[294,70,196,1.35,1.12],[33,49,342,1.3,1.13],[112,43,65,.84,1.03])
assign([54,100,101],[35,65,204,.91,1.13])
// Narrow bands keep warm highlights, facial markings and neutral surfaces
// separate, even when both live on a single material.
assign([15],[46,24,97,.85,1.05],[350,22,205,.95,1.1])
assign([19],[285,60,83,1.16,1.03])
assign([25],[50,23,33,1,.97])
assign([35,36,39,40],[342,63,343,1.52,.97],[254,26,133,1.24,1])
assign([37],[20,47,49,.84,1.12])
assign([38],[53,34,212,.28,1.14])
assign([41,42],[193,45,114,1,.91],[315,62,35,1,1.04])
assign([46,47],[37,26,12,1,.97],[336,50,2,1.3,.91])
assign([50,51],[331,43,216,1.25,1.05],[30,28,23,1.08,.86])
assign([52,53],[48,28,32,1.24,1],[14,14,345,.9,1.1])
assign([58,59],[31,21,52,.94,1.15])
assign([60],[210,57,193,.8,1.23])
assign([63,64],[48,16,50,.68,1.15],[19,16,338,1,1.28])
assign([66],[191,61,70,2.85,.79])
assign([67,68],[225,51,109,3.4,1])
assign([74],[45,50,44,4.3,1.39])
// Gravel and rock shades use luminance below, since their hue is unstable.
assign([77,78],[49,24,46,.83,1.05])
assign([79,133],[24,91,27,.22,1.2])
assign([86,87,137,144],[207,54,196,.53,1.13],[340,44,228,.86,1])
assign([92,93,94],[261,60,241,.82,.76],[341,42,193,.98,1.24])
assign([95,111],[201,105,50,3.7,1.08],[17,80,50,3.1,1.08])
assign([81,82],[193,30,44,1.7,1.01],[6,43,28,.1,.44])
assign([98,99,118,119],[26,34,46,.88,1.11])
assign([127],[23,46,239,3.6,.85])
assign([128],[33,40,77,.94,1.12])
assign([129],[25,50,50,.95,1.21])
assign([130],[206,70,355,1,1.11])
assign([131],[201,36,274,.67,1.03])
assign([135],[49,35,77,.93,.94])
assign([143],[197,45,226,1.23,1.12])
assign([145],[47,22,43,1.04,.91])
assign([149],[29,40,130,.79,.81],[184,37,281,.9,1.1])
assign([150],[293,78,98,1.01,1.06])
assign([151],[337,84,199,1.23,1.09])
const neutral=new Set([86,87,95,111])
const eyes=new Set([12,39,40,92,93,94,150])
// GLSL is compiled only for a visible shiny variant. Leave eye whites and flame cores intact.
export function paletteShader(id,eye,flame){
 if(!id||eye&&!eyes.has(id))return ''
 const bands=eye?[[195,100,139,1,.96],[349,60,203,1,1]]:palettes.get(id)||[]
 const stone=(id===75||id===76)&&!eye
 const grey=neutral.has(id)&&!eye
 // Blend in RGB across band edges. A hard hue cut leaves flecks on the
 // cheek and forehead where compression shifts the source by one colour.
 const convert=bands.map(([from,spread,to,chroma,value])=>`{
  float d=mod(hue-${from}.+540.,360.)-180.;
  float w=unpainted*(1.-smoothstep(${Math.max(1,spread-10)}.,${spread+9}.,abs(d)));
  vec3 swatch=clamp(abs(mod((${to}.+.38*d)/60.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
  tone+=w*mix(vec3(1.),swatch,clamp(sat*${chroma.toFixed(3)},0.,1.))*min(hi*${value.toFixed(3)},1.);
  unpainted-=w;
 }`).join('')
 return `{
 vec3 paint=sqrt(clamp(diffuseColor.rgb,vec3(0.),vec3(1.)));
 float hi=max(paint.r,max(paint.g,paint.b));
 float lo=min(paint.r,min(paint.g,paint.b));
 float rangeColor=hi-lo;
 float sat=rangeColor/max(hi,.001);
 vec3 ratio=(paint.gbr-paint.brg)/max(rangeColor,.001);
 float hue=mod(60.*(paint.r==hi?ratio.x:paint.g==hi?ratio.y+2.:ratio.z+4.)+360.,360.);
 float unpainted=1.;
 vec3 tone=vec3(0.);
 ${convert}
 tone+=paint*unpainted;
 ${grey?`tone=mix(${[86,87].includes(id)?'vec3(.82,.91,1.)':'vec3(1.,.89,.41)'}*min(hi*1.12,1.),tone,smoothstep(.11,.28,sat));`:''}
 ${stone?`tone=mix(vec3(1.),vec3(1.,.50+.11*hi,0.),${id===75?'.68':'.49'}*smoothstep(.01,.08,sat))*min(hi*1.15,1.);`:''}
 diffuseColor.rgb=mix(diffuseColor.rgb,tone*tone,smoothstep(.06,.24,hi)*${grey||stone?'1.':'smoothstep(.04,.165,sat)'});
 }`
}

