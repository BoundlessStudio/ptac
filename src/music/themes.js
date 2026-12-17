import {part,track} from './charts.js'

export {opening} from "./sunbrook.js"

const gates=part('tale','C G/B Am C/G',
 'G2c3de2 g4~r4|d3cB2G2 D6r2| E2A3Bc2 e4d2c2 |G8~r2E2G2c2',
 'E8~r2G2A2c2|B4r2D2 G2A2B2d2| c6E2 A4G4|E2C2D2E2 G2A2B2G2')
const boat=part('ripple','Fm C/E Dm E7',
 'f2c3BA-2 F2GA-c2f2|e4~d3c G4r4| d2A3GF2 D2EFA2c2 | B5AG+2 E4G+2B2')
const courier=part('breeze','Am Em/G F Dm:G',
 'c4.r2AB e3dc2A2| B2.d2e2g2 e6r2 | f2.c2A3G F2G2A2c2 | d3cA2F2 G4r2G2')
const invite=part('parade','C Dm Gs:G7 C:G',
 'G2!c3de2 g3fe2d2|f4~d2c2 A3Fd2f2|e4d2c2 B2.d2G2B2| c8~r2G2A2B2',
 'E2G3AB2 c3BA2G2|A2F2D2A2 F4A4|G4B2A2 G2.B2D2G2|E2G2c4 B2A2G2D2')
export const story=track('The River Runs Uphill',116,2,[],[gates,boat,courier,invite],.88)

const splash=part('ferry','C G/B Am Em/G F C/E Dm G7',
 'G2.c2r2e2 d3cG2E2 |D2.G2r2B2 A2G2D4 |E2.A2r2c2 B3Ac2e2 |d2e2g2e2 B4r2G2 |A3GA2c2 f3ec2A2|G2c3d e2 G4r2EG| F3EF2A2 d2A2F2A2 |B6~r2 GBdc BAGF',
 'r2G2E2C2 r2E2G2A2|B2G2D2B,2 r2D2F2G2|r2E2C2E2 G2A2G2E2|B2G2E2G2 B2d2e2d2|c3BA2F2 A3GE2F2|E2G3Ac2 C2G2E2C2|D3CD2F2 A2F2D2C2|D2F2G2B2 D2G2B2d2')
const wharf=part('ripple','Am G/B C C7 F D/F+ Gs G7',
 'E3A c2B2 A2E2C2E2 |D3G B2A2 G2D2B,2D2|E2G2c2d2 e4~r2G2|B-2G2E2C2 B-,2C2E2G2| F2.A2c3d c2A2f4 | d3A F+2D2 A2d2f+4 |g2.d2c3A G2c2d2e2 |d2BG B2AG D2.r2G2.B2')
const eddy=part('stroll','C G/B Am A7 Dm G C:G7 C:G7',
 'G2.c2r2e2 d3cG2E2 |D2.G2r2B2 d4B2G2 |A2.c2e3d c2A2E2A2 | c+4e2g2 a2.g2e2c+2 |d3ef2e2 d2A2F2A2|B3AG2D2 B2d2g4| e2.d2c2G2 B2.d2G2B2 |c6~r2 D2G2ABcd',
 'r2G2E2C2 r2E2G2A2|B2G2D2B,2 G4F2D2|E2.A2c3B A2E2C2E2|G2A2G2E2 E2.G2A2G2|F3GA2G2 F2E2D2C2 |D3CB,2D2 G2B2d4|G2.A2G2E2 D2.G2D2G2|E2G2c4 B2G2D2G2')
export const lesson=track('Ferry for Two',138,5,[],[splash,wharf,eddy],.91)

