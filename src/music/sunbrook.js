import {part,track} from './charts.js'

// The short breath before the high pickup comes from clipping the
// preceding note. Both bands play the same notes at the same tempo in D.
export const tempo=150
export const call='C2!EG c3!G A2.g3^e3~'
export const response='D2!GB d3!A B2.f3^d3~'
const harmony='G,2!CE G3!E F2.e3^c3~'
const answer='B,2!DG B3!F G2.d3^B3~'
const salute=part('call','C G/B Am F:G7',
 [call,response,'E2!Ac e3!B c2.a3^g3~','f2!ed c2.A2. G3!r GBdf'].join('|'),
 [harmony,answer,'C2!EA c3!G A2.f3^e3~','d2!cB A2.F2. D3!r DGBd'].join('|'),
 'C,,3!G,,C,2.G,,2 C,,3!G,,C,2E,2|B,,3!D,B,,2.G,,2 G,,2D,2G,2D,2|A,,3!E,A,2.E,2 A,,3!E,A,2E,2|F,,2F,2C,2F,,2 G,,3D,G,2G,,2',
 'K..kS..hK..KS.ht|K..kS..hK.kKS.ht|K..kS..hK..KS.sh|K.hsK.hsK..KssSS')

// Lead on the downbeat, answer on the offbeat. Let the bass walk into
// each new harmony. The two halves have different turnarounds.
export const hook='e3!dc2.G2 A2.c4~r2'
const verse=part('parade','C G/B Am C/G F C/E Dm G7',
 [hook,'d3!cB2.G2 A4~r2GA','c3!BA2.E2 G2.A3ce2','d4~B2c2 G3r E2G2',
  'A3!Gc2.A2 f4~e2c2','G3!Ec2.G2 e4~d2c2','d2cdf2e2 d3cA2F2','G3!r GBdc B4r2GA'].join('|'),
 'G2.c2E3G F2.E2G2c2|G3DB,2D2 E2F2D2G2|E2.A2C3E D2.C2A,2C2|B,2D2G2E2 D2GB c2B2|C2.F2A3C A2G2F2A2|E2.G2C3E G2A2G2E2|F2FGA2G2 F3ED2A,2|B,3rDGFED4G2B2',
 'C,,3G,,C,2.G,,2 C,,2G,,2C,2G,,2|B,,2.D,G,2.D,B,,2. G,,2D,2G,,2B,,2|A,,3E,A,2.E,2 A,,2E,2A,2E,2|G,,2.C,E,2.C,G,,2. G,,2B,,2C,2E,2|F,,3C,F,2.C,2 F,,2C,2F,2C,2|E,,2.G,,C,2.G,,E,,2. E,,2G,,2C,2E,2|D,,3A,,D,2.A,,2 D,,2A,,2D,2F,2|G,,2D,2G,2.D,2 G,,2F,,2E,,2D,,2')
const reply=part('call','C G/B Am Fm C/G D7 Gs G7',
 [hook,'d3!cB2.G2 d4~r2Bd','e2.e2g2e2 a3^ge2c2','a-4~g2f2 c3dA-2F2',
 'E4!G3A c2.d2e2g2','f+3ed2A2 D4F+2A2','d2.c2G2c2. d2.g2c2d2','B4~ABcd d3cB2G2'].join('|'),
 'G2!r2G3E C2.E2G2c2|G3DB,2D2 B2G2D2G2|A2.A2c2A2 e3dc2A2|f4~e-2c2 A-3BF2D2|C4E3F G2.B2c2e2|d3cA2F+2 A4D2F+2|B2.A2E2A2. B2.e2A2B2|G4~FGAB B3AG2D2')

// Let the march recede into a pair of much softer pulse voices. The music
// never consults a page index, story timer or lesson step.
const bank={...part('breeze','C C/B Am Em/G F C/E Dm G7',
 'G2c3de2 G6~r2 | E2G3Ac2 E6~r2 | C2E3GA2 B3cA2E2 | G6E2 B,2E2G2B2 | c6~A2 F2C2F2A2 | G6~E2 C2E2G2c2 |F4A3c d3cA2F2 | G8~ r2G2A2B2',
 'E4~G4 C2E2G2A2 |G4E2D2 C2D2E2G2| A,2C2E2G2 A3GE2C2|E3DC2B,2 G,2B,2E2G2 |A4F2E2 D2C2A,2C2|E4C2D2 E4G4|D4F3A B3AF2D2| B,2D2G2B2 G4F2D2'),gain:.84}
const water={...part('tale','F G Am C/E Dm Em F G7',
 'A6G2 A2B2c2e2 | d4~BGAB d4e2d2 | c6~B2 A4E2G2 | c8~r2EGABcd | f4e2d2 c2A2F2D2 | G6A2 B4G2B2 | c3dA2F2 A2c2e2a2 | g6~r2 d2B2G4',
 'C2F2A2G2 F2E2C2A,2|D2G2B2A2 G2GAB2G2|C2E2A2B2 c4~A2G2|G3EC2G2 E6~r2|A,2D2F2A2 F2G2A2c2|B,2E2G2B2 G3ED2B,2|C2F2A2G2 F2A2c2e2|d4~B2G2 F2D2B,4'),gain:.81}
const crossing={...part('ripple','C G/B Am Em F C/E Dm G7',
 'E3DC2G,2 A,2.C4~r2 | D3CB,2G,2 D6~r2 | E2G2A3B c4A2E2|G8~ r2 B2c2d2 | c3AF2A2 d3cA2F2 | G3EG2c2 e4~d2c2 | A3BA2G2 F4D2F2 | G4~r4 D2G2ABcd',
 'r4 G2A2 c3GE2C2|r4 D2G2 B2G2D2B,2|A,2C2E2G2 A2B2c2G2|E3DC2D2 E2G2A2B2 |F3DC2F2 A2G2F2D2|E3CC2E2 G4F2E2|F3GF2E2 D4A,2D2 | D2.B,2G,2B,2 D2.F2G4',
 '','k...t...k..t.tt.|k..t..t.k..t..t.|k..t..t.k..t..t.|k..t..t.k..t..t.|K.t.s.thK.t.s.th|K.t.s.thK.t.s.th|K.t.s.thK.t.s.th|K.t.s.thK..tssSS'),gain:.91}
const reprise=part('call','C G/B Am Em/G F C/E Dm:G7 C:G7',
 [call,response,'E2!Ac e3!B c2.a3^g3~','d2e3dg2 B6~r2','c3Ad2e2 f4e2d2','c3GE2G2 e4d2c2','A2.d2f2A2. B2.d2g2B2','c7!r G2.A2Bcde'].join('|'),
 'E2!Gc e3!B c2.e3^c3~|G2!Bd f3!c d2.B3^G3~|C2!EA c3!G A2.f3^e3~|B2c3Be2 G4ABcd|A3FB2c2 d4c2B2|G3EC2E2 c4B2A2|F2.A2d2F2. G2.B2d2G2|G4!E2.C2. D2.F2G4')
const summit=part('parade','F G Am Em F C/E Dm:G7 C:G7',
 'a3!gf2.c2 d2.f4~r2|g3!fd2.B2 e4~d2B2| c3!BA2.E2 A2.c3de2|B6~r2 G2.A2B2G2| A3!Gc2.A2 f4~e2c2|G3!Ec2.G2 e4~d2c2|f3ed2A2 d4~B2G2|c6!r2 G2.A2B2d2',
 'f3!ed2.A2 A2.d4~r2|d3!cB2.G2 c4~B2G2| A3!GE2.C2 E2.A3Bc2|G4~E3D B,2.D2E2D2|C2.F2A3C A2G2F2A2|E2.G2C3E G2A2G2E2|d3cA2F2 B4G2D2|E2.G2c4 D2.G2B2G2')

export const opening=track('The Sunbrook Call',tempo,2,[salute],[verse,reply,bank,water,crossing,reprise,summit],.895)

