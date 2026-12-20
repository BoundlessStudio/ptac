import {part,track} from './charts.js'

const place=part('camp','Am F C G Am Em F E7',
 'A2.E2r2A2 c3BA2E2 | F2.C2r2F2 A4G2F2 |E2.G2r2c2 G3EG2c2|B4D4 r2D2G2B2|A2.E2r2A2 c2.e2d2c2| B2.G2r2E2 B4G2E2 | F2.A2c2e2 A3GF2D2| E4^r2B,2 E3G+B2E2',
 'r2C2E2r2 A2E2C4 | r2A,2C2r2 F4E2D2| r2E2G2r2 E2C2E4|G2D2B,2D2 G2F2E2D2|r2C2E2r2 E2G2F2E2| r2D2G2r2 E2G2E2B,2| C2.F2A2c2 F3ED2B,2| B,2.E2G+2B2 E2D2B,4')
const plan=part('bridge','Dm C/E F G Dm E7 Am G',
 'd6~r2 A3GF2D2|c6~r2 G3FE2C2| A2c2e2g2 f3ec2A2|G4r4 B2d2B2G2|F3DA2F2 d6A2|G+3EB2G+2 e4d2B2|c4A4 E3AB2c2| d6~r2 B2G2D2G2')
const move=part('stroll','C G/B Am G F Dm Bm E7',
 'G2.E2r2G2 c2.e2r2c2 | D2.G2r2B2 d4B2G2 | A3Bc2A2 E4~D2C2 | D4.G2B2 G6r2 | F2.A2c2A2 F2.C2r2A,2|D3F A2d2 c2.d2A2F2 | B3A F+2D2 B,4D2F+2|G+2.B2G+2E2 B,4r2E2')
export const prep=track('Six on the Field',121,2,[],[place,plan,move],.849)

const won=part('call','C:G/B F:G C C:G7',
 'G2!ce g2!e2 d2!Bd g2!d2| c3Ad2c2 B2.G2A2B2|c8!r4 G2.AB|c2.e2g2e2 d2.B2G4',
 'E2!Gc e2!c2 B2!GB d2!B2 |A3FB2A2 G2.D2F2G2|E2.G2c4 G2.E2C4|G2.c2e2c2 B2.G2D4',
 'C,,4G,,2C,2 B,,4G,,2D,2|F,,4A,,2C,2 G,,2D,2G,,2B,,2| C,,2G,,2C,4 C,,4G,,4| C,,4E,,2G,,2 G,,2F,,2E,,2D,,2',
 'K.ttS..hK.ttS..h|K.ssS..tK.kSSsss|K..H....k...t.tt|K.h.S.hhK.k.S.ts')
const medals=part('stroll','C G/B F/A C/G F D7 Gs G7',
 'c4G3A E2.G2r2E2| D3B, D2G2 B4~r4|c4A3B F2.A2r2F2|E3C E2G2 c4~r4| A2c2e2g2 f4e2c2 | d2A2F+2D2 d6A2 | B2G2c2A2 G4A2B2 | d6~r2 B2G2D2G2')
const gifts=part('ferry','C E7 Am F Dm C/E F:G7 C:G7',
 'c4G2E2 C2.E2G2c2|B4G+2E2 B,4.r4|A3B c2e2 A6G2|F2.A2f2e2 c3AG2F2|D3A F2D2 A4d2f2|e3c G2E2 G4c2e2 | f3ec2A2 B2d2G2B2 |c8~r4 E2G2')
export const victory=track('A Ribbon for the Road',152,3,[won],[medals,gifts],.916)

const tumble=part('sunset','Am Em/G F E7',
 'e3d c2A2 E6r2 | B3A G2E2 B,6r2 |F4A2G2 F4D4| E10~ r6',
 'c3BA2E2 C6r2|G3FE2B,2 G,6r2|D4F2E2 D4A,4| B,6 E4r6','','................|................|................|................')
const regroup=part('tale','Am C/G F C/E Dm Am/C F E7',
 'C4E2G2 A6r2|G4E4 C6r2| A,2C2F4 A3GF2E2|G8~ r4 E2G2| F4A2c2 d4A4| E4G2A2 c6r2| A3GF2C2 D4C2D2|E8~r8')
export const defeat=track('Back to the Bank',93,-1,[tumble],[regroup],.76)

const welcome=part('stroll','C Dm G C C F Dm:G7 C',
 'E2.G2c4 G4r2E2|F2.A2d4 A4r2F2|B2.G2D2G2 B3dG2B2| c6G2 E4r4| G2.e2c2G2 E4.r2C2|F2.A2c2A2 F4r4|D3FA2D2 G3BD2G2| E2G2c4 r4 G2.E2',
 'C2.E2G4 E2C2G,4|D2.F2A4 F2D2A,4|D2.B,2G,2B,2 D3GB,2D2| E2C2G,2C2 E2G2c2G2|E2.c2G2E2 C2.D2E4 | C2.F2A2F2 C2A,2C2F2| A,3DF2A,2 B,3DG,2B,2 | C2E2G4 E2C2r4')
const centerB=part('breeze','Am Em F C/E Dm Am/C Gs G7',
 'c8~ r2A2c2e2 | B6G2 E2G2B4| A4~c2A2 F3A G2F2| G6E2 C4r4|F3DA2F2 d6r2| E3CA2E2 c4B2A2| G2c2G2c2 d6c2| B4G2D2 G4r4')
export const centre=track('Room for One More',126,4,[],[welcome,centerB],.824)

const quiet=part('tale','F C/E Dm G C Am F Gs:G7',
 'A4c3d e6c2| G4E2G2 c8~| A6F2 D3F A2d2 | G8~r2D2E2F2| G2c3de2 g4~e2G2| A4r2B2 c3de2c2| f4e2c2 A4F2A2| G8~ B4r4')
const gate=part('wings','C G/B Am E/G+ F C/E Dm G7',
 'G2!c3de2 g3fe2d2| B2!d3ef2 e2d2B2G2| c6~A2 E4c2e2| B6~r2 G+4B2e2| f3ec2A2 F2A2c2f2| e3cG2E2 C2E2G2c2|d4~A2F2 D4A2c2| B8~r2G2A2B2',
 'E2G3AB2 c3BA2G2|G2B3cd2 c2B2G2D2|E3AG2E2 C4G2A2| E3G+B2E2 B,4E2G+2| A4c2F2 A4F2A2| G4E2C2 G4E2G2|F4D2A,2 F4D2F2| G4F2D2 G2.A2B2G2')
const downstream=part('bridge','Am G/B C C7 F Fm C C7',
 'c6~B2 E4G2A2| d6~c2 B2G2D4| e4c2G2 c4~r4| B-2c2e2g2 e4c4| f6e2 c4A2F2| A-6G2 F4D4| E4G4 c8~|r4E2G2 B-4r4')
export const ending=track('Downstream Again',111,2,[],[quiet,gate,downstream],.861)

// Short success cues use both melodic channels. Their last beat breathes
// before the field score returns. They follow the effects volume control.
export const cues={
 catch:track('A New Friend',158,4,[],[part('ferry','C:G C',
  'G2!ce g2.e2 d2.GB d2.f2| e2!g2c6~r6',
  'E2!Gc e2.c2 B2.DG B2.d2|c2!e2G6~r6','','K..tS.tkK..tS.tt|K.t.H...........')],.92),
 heal:track('Ready to Go',149,4,[],[part('tale','F:G C',
  'A2F2c2A2 B2G2d2B2 |c2e2g6~r6',
  'F2C2A2F2 G2D2B2G2|G2c2e6~r6','F,,4C,4 G,,4D,4|C,8r8','................|................')],.78),
 evolve:track('A Bigger Shadow',151,2,[],[part('parade','C D7:G7 C',
  'E2GA c2.A2 G2.EG c2.e2|d3A F+2A2 B2.d2g2B2|c4!e4!g6~r2',
  'C2EG A2.F2 E2.CE G2.c2|A3FD2F+2 G2.B2d2G2|G4!c4!e6~r2','','K..tS.tkK..tS.tt|K..kS..sK.ssSsss|K...k...H.......')],.87)
}

