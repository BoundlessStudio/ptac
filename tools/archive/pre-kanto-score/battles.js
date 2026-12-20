import {part,track} from './charts.js'

// Each encounter gets a one-time entrance before the repeat point.
// Wild battles spring out of the reeds. Phrases end with a restless pickup.
const reeds=part('rush','Am B-/A Am E7',
 'A2!rAE2rE AecBe2.A2 |B-2!rB-F2rF B-fdB-f2.B-2 | aece acBG EABc edcB | G+4^B4 edcB AG+FE',
 'A,2!rAE2rE A4!E2.A,2 |B-,2!rB-F2rF B-4!F2.B-,2| cAFA EAFD E2G+2A2B2| B,2E2G+2B2 e4r2E2',
 'A,,3!A,,E,2A,,2 A,2A,,2E,2A,,2 | A,,3!A,,F,2A,,2 A,2A,,2F,2A,,2 | A,,2E,2A,2E,2 C,2E,2A,,2C,2 | E,,2E,2E,,2E,2 E,,E,E,,E, E,,4',
 'K..kS..sKhkKS..s|K..kS..sKhkKS..s|K.hhS.hhKkKkStSt|K..kS..sK.ssSsss')
const ambush=part('wild','Am Am/G F E7 Am C/G B- E7',
 'A3!EA2B2 c4^B2A2 | G2.E2D2E2 G3AB2d2 | c4^A3G F2.G2ABcA | B6~r2 G+2.E2FG+AB | A3!EA2B2 c4^e2a2 | g3ed2c2 G4B2c2 | d2f2r2d2 B-3AF2D2 | E4^G+3A B2Bc dcBA',
 'E2r2A,2E2 A3GE2C2 | E2C2r2G2 B2G2D2B,2 | A,2C2F2A2 c3BA2G2 | E2BG+ E2BG+ E2BG+ E2G+2 | * | * | F4.A3B- d2.F2A2B-2 | B2G+2E2D2 B,2D2E2G+2')
const snare=part('race','Dm C/E F Gs:G Am F Bm:E7 Am:E',
 'd6~A2 F3EG2A2 | G4.E2G2 c3dB2G2 |A4~F2A2 c2.f2e2d2 | e2dcB2A2 G3AB2d2 |e4!A2Bc e4.A2Bc |f4!A2cd f2.e2d2c2 | B3dc2B2 G+2.E2FG+AB | A2.AE A2.E2 G+ABc BAG+E')
const meadow=part('fight','C G/B Am Em/G F C/E Dm G7',
 'G2.c3G e2. d4c2G2 | B3cd2G2 B6~r2 |e2.c3A c2. e4g2e2 |d2B3G E2 d6~r2 |c2.f3c A2. c2A2G2F2 |E2.G3E c2. G3AB2c2 | A2d4c2 A3GF2E2| D3!GG2A2 B2G2ABcd',
 'E2.r2G2E2 C3DE2C2| D2.G2B2G2 D2E2G2B2| c2A2E2A2 c3de2c2 |G2E2B,2D2 G2A2B2G2|A2c2A2F2 A2F2E2D2|G2E2C2G2 E3FG2A2 | F2A4G2 F3ED2C2 |B,3DD2E2 G2D2EFGA')
const wildReturn=part('wild','Am C/G F Es:E7 Am G/B C E7',
 'A3!EA2B2 c4^B2A2 | G2.E2D2E2 G3AB2d2 | c4^A3G F2.G2ABcA | B3eA4 G+3FE2D2 | C2.E2A2.B2 c3eA2B2 | d3BG2A2 B2.G2ABcd |e4^G4 c6~r2| B2.G+2E2G+2 B2.G+2ABcd')
const circle=part('rush','F G Am Am/G F D/F+ Es E7',
 'f3ec2A2 F2.A2c2e2|d3BG2D2 G2.B2d2f2| e2.a2e2c2 e4r2A2|c2.e2c2A2 B2.G2E2C2|F2.A2c2e2 f4!c2A2|F+2.A2d2e2 f+4!d2A2| B6A2 B4e2d2|G+3!E G+3B e2fedcBA')
const chase=part('trial','Am G F E7 Dm Am/C B7 E7',
 'r2E!A r2EA c3BA2E2 |r2DG r2DG B3AG2D2 |r2CF r2CF A3GF2C2 |E2.G+2B3c d2.c2B2G+2 | A2.d2A2F2 A4G2F2 |E2.A2E2C2 E4^D2C2 |D+2.F+2B2A2 F+3ED+2F+2|E2.B,2E2.F2 G+3AB2G+2')
export const wild=track('Rustle in the Grass',172,0,[reeds],[ambush,snare,meadow,chase,wildReturn,circle],.955)

// A rival opens with a challenge across the field. The answer comes a
// sixteenth late in the second bar. The B section lets the bass walk.
const challenge=part('fight','Dm Dm/C B- A7',
 'd3!A d2.r2 d2!e2f2a2 | g2f2e3d cA c2 e4 | fdcA fdcA B-3AF2D2 | E3A c+3e a2ge c+B-AE',
 'F3!DF2.r2 F2G2A2d2 | e2d2c3A GE G2 c4 | dB-AF dB-AF F3ED2B-,2 |A,3EA3c+ e2c+A E4')
const rival=part('fight','Dm F/C B- A7 Dm Am/C G/B A7',
 'D2.A3F E2. D3EA2B-2 |c4^A3G F2A2c2e2 |d2.f3d c2. B-3Ac2d2|e6~r2 A2B-c+ edc+A|D2.A3F E2. D3EA2B-2 |c3AG2E2 A6^c2|B2.d3A G2 D3GA2B2 |c+2.e2g2e2 c+3B-A2G2',
 'r2D2r2F2 A2F2D4 |A3FE2D2 C2F2G2A2|F2B-2F2D2 F3ED2F2|A2E2C+2E2 A2G2E2C+2 |r2D2r2F2 A2F2D4|E2C2A,2C2 E2F2G2A2|G2B2D2G2 B2D2G2B2|A2E2C+2E2 A2G2E2C+2')
const rally=part('trial','B- C Dm Am B- Gm Es:E A7',
 'F4!r2B-2 d4~c2B-2 |G4!r2c2 e4~d2c2| A4!r2d2 f3Ae2d2|c2A2r2c2 e3dc2A2|B-3AF2D2 F4B-2d2|g3fd2B-2 G4^A2B-2|B3GE2A2 G+2AB d2c2|c+6~r2 A2EG A2c+2')
const dash=part('race','Dm C/E F A7/G Dm/F A/E B/D+ A7',
 'd2AD FAde f2dc A2F2|c2GE EGcd e2cB G2E2 |A2FE CFAc d2cA F2C2|E2C+A, C+EAc+ e2dc+ A2G2| F2.D2F2A2 d2.e2f2a2| e2.c+2A2G2 E2.c+2d2e2|f+3d+B2A2 F+3B A2F+2|E2.A2B-2c+2 e3dc+2A2',
 'D2F2A2d2 A2F2D2A,2 | E2G2c2e2 c2G2E2C2 | F2A2c2f2 c2A2F2C2 | E2G2A2c+2 A2G2E2C+2|*|*|*|*')
const rematch=part('wild','Dm Am/C B- A7 Dm F/C Gm A7',
 'D2.A3F E2. D3EA2B-2|c4^A3G E2G2A2c2| d2.f3d c2. B-3Ac2d2| e6~A2 e2.a2gec+A| d4!r2A2f3ed2c2|c3AG2F2 A2.c2d2e2| d2!B-3A G2 D3GA2B-2 |A3!EG2A2 c+2AB- c+edc+')
const hour=part('march','F B-/F Gm C7 Am Dm B- A7',
 'c8~ A3GF2A2 |B-6~A2 G2.B-2d4| d2.B-2G2A2 B-3AG2F2|E6~r2 G2A2B-2c2| e6~c2 A3GE2C2|D2.F2A3d f2.e2d2c2|B-3dF2A2 B-2d2f4| e4^c+2A2 E3A c+2e2',
 'A4!G2F2 C4E2F2| F4D2C2 B-,4D2F2| G2D2B-,2D2 G2F2E2D2|C2E2G2B-2 c2B-2A2G2| A2E2C4 E2G2A2c2| A3FE2D2 A2GF EDCD| D3FA2F2 D2F2B-4|A2E2C+2E2 A2G2E2C+2')
export const battle=track('Across the Line',162,2,[challenge],[rival,rally,dash,hour,rematch,rally],.961)

// A rising chromatic line opens each Gym. One pulse holds the high notes
// while the other climbs up from the floor to take over the rhythm.
const steps=part('call','Fm Gm A- B-:C7',
 'C2.F!GA-2C2 F4~r2C2 |D2.G!AB-2D2 G4~r2D2 | E-2.A-!B-c2E-2 A-2B-2c2e-2 | f3de3c dB-AG EGc2',
 'A-,2.C!DE-2A-,2 C4~r2A-,2|B-,2.D!E-F2B-,2 D4~r2B-,2| C2.E-!FG2C2 E-2F2G2B-2 |d3B-c3A B-GFE CEG2')
const stands=part('trial','F Gm C7 F/A B- C Dm C/E',
 'A4!c3A G2F2C2F2| B-4!d3B- A2G2D2G2 |e4!g3e B-3Gc2e2 |f6~r2 C2FA c2FA|d4!r2B-2 f3dc2B-2| c2.e2r2c2 g3ed2c2| A3d f3a g2f2e2d2 |e4^c2G2 B-2A2G2C2',
 'F2.C2F2A2 C4E2D2|G2.D2G2B-2 D4F2E2|G2.E2G2B-2 E4G2B-2|A2F2C2F2 A4G2F2|F2.B-2d3B- A2.B-2F2D2| G2.c2e3c B-2.c2G2E2|F2A2d2f2 e2d2c2B-2 | G3FE2D2 C2D2E2G2')
const referee=part('tower','Dm Dm/C B- A7 G/B Gm/B- Dm/A A7',
 'D2D2r2AD FAGF EDCD| F2F2r2cF AcdA GFED| B-2B-2r2fB- dfdc B-AGF | E2GE A2c+A e2c+A E2A2| d3BG2B2 G3BD2G2| d3B-G2B-2 G3B-D2G2|D4^F4 A4d2e2| c+2e2a4~ gfed c+AGF')
const standFast=part('march','B- C/B- Am Dm B- C A7 Dm:C7',
 'f8~ d3cB-2A2| G3cG2c2 e4d2c2| c6~A2 G4A2c2 |d3ef2g2 a4~r4 | f2d2r2B-2 A3FB-2d2 |e2c2r2G2 B-3Gc2e2 | g3ec+2A2 E4G2A2|d6r2 c2GB- AGEG',
 'd2.B-2F2D2 F2.G2F2D2|E2.G2A2B-2 c2.B-2A2G2| E2A2c2e2 c2A2G2E2|F3GA2c2 d3ec2A2|d4F4 C4F2A2|c4G4 E4G2B-2|E2G2A2c+2 e2c+2A2G2|F3AD2F2 E2EG FEGC')
const decide=part('race','F G- F/A B- Gm Dm/F Eo A7',
 'F4!r2C2 FAcd c2A2|G-4!r2D-2 G-B-D-e- d-2B-2|A4!r2F2 Acfg f2c2| d6~c2 B-AGF DCB-,C | D2.G2B-3d g2.d2B-2G2| A2.d2f3a f2.d2A2F2| G2.B-2d3e B-2.G2D2E2| c+4^A4 GFED C+A,GA')
const keys=part('fight','F C/E Dm F/C B- Am Dm C7',
 'A4!c3A G2F2C2F2 | G2.E3C G2 e3dc2G2| f3ed2c2 A2F2D2A2| c6~r2 AFAc f2e2| d4!B-3A G2.F2B-2d2|c2.e2G2A2 c2.G2A2c2| d2f3e d2 A4D2F2| E2.G2B-2c2 e3dc2B-2')
export const gym=track('A Key on the Line',168,1,[steps],[stands,referee,standFast,decide,keys,standFast],.976)

const gatesOpen=part('cavern','Am/A B-/A Am E7',
 'A3!r2E A3!r2E| B-3!r2F d4^r2 | e3!A2B c3!d2e|f3edc B2G+2E2',
 'E3!r2C E3!r2C | F3!r2D B-4^r2 |c3!E2G A3!B2c|d3cBA G+2E2B,2')
const storm=part('tempest','Am Am/G F Dm B- Am/C B7 E7',
 'e4!Ac e2a2g2|e3dcB A2c2e2| f6~ d3cA2|B2A2F2 D3E2F|B-4!DF B-2d2f2|e3dcA E2A2c2| d+4B2 F+3B2A|G+6^r2ABcd',
 'A3EA2 C2A,2E2|G3EC2 E3A2G|F3CA2 C2D2E2|F3ED2 A,2C2D2|F3DF2 B-,2D2F2|E3CE2 A,2C2E2| F+3D+F+2 B,2D+2F+2|B,3E2G+ E2B,2E2')
const summons=part('talon','Am F Dm E7 Am/C F Dm E7',
 'acAe cA Bcde cA| fcAc FA cAFA CF| dAFD FA d2c2A2| B4^E2 E2FG+AB | acAe cA Bcde cA|f2a3g f2e2c2| A3d2e f3d2e | G+4^B2 d3cBA')
const tide=part('salt','C G/B Am G C/E G7 Am E7',
 'G3c2d e4c2 |d6~ B3G2D|E3A2B c3d2e|d6~r2DBAG| c3G2c e3c2e |g4~f2 B3d2f | e2c2A2 c3d2e|B4~G+2 E3G+AB',
 'E2G2c2 G2E2G2|G3DB,2 D2G2B2| C3E2A E2G2A2|B3G2D G2B2d2 |G3C2G c3G2c | d3B2G B3G2B| c2A2E2 A3B2c| G+3E2B, B,2E2G+2')
const edict=part('cavern','Fm D- E- Cm Am F/A Es E7',
 'f4!c2 A-4F2| D-2.F2A-2 f4e-2|B-4G2 E-3GB-2 | c6~r2c2d2| e4!A2 C4E2| A2c2f2 e4d2| B6~r2ABcd|e4^B2 G+2B2E2')
const mirror=part('tempest','Am G/B C E7 F Am/E Dm E7',
 'A2ceac e3c2A|G2Bdgd B3G2D| E2Gceg e3d2c| B4^G+2 E3G+2B|c2efaf e2c2A2 |A2ceae c2A2E2| D2FAdf d3c2A |B4~G+2 E2B,E G+B')
export const boss=track('Keeper of the Gates',124,-2,[gatesOpen],[storm,summons,tide,edict,storm,mirror],.97)

// At critical health the high pulse leaves room for decisions. The warning
// resolves back into the current encounter when the team recovers.
const warning=part('alarm','Am F E7 Am:E7',
 'A2!r2E2A2 c4~r4| A2!r2F2A2 c4~r4| B2!r2E2G+2 B3G+E2B2| c4A2E2 B6~r2')
const last=part('lamp','Am F/A Dm/A E7 Am F B- E7',
 'E3AE2B2 c2A2r2E2 | F3AF2c2 A2.F2r4 |D3AF2A2 d4c2A2| B6^r2 E2G+2B2d2|c3BA2E2 A4~r2G2| F3ED2C2 F4~r2A2|B-4D4 F4A2B-2| B6G+2 E3G+ABcd')
const lastB=part('wild','F G Am Am/C Dm Am/E F E7',
 'c4A3G F4A2c2 |d4B3A G4B2d2 | e6c2 A4E2A2|C2.E2A2Bc e6~r2|d4A3F D4F2A2 |c4A3E C4E2A2| F2A2c2e2 f3ec2A2|G+4B2G+2 E4r2G+2')
export const danger=track('Hold the Crossing',161,3,[warning],[last,lastB,last,warning],.91)

