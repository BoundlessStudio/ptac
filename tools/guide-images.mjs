// Package the unmodified game frames captured by the Chrome regression tests.
// Run npm run test:browser first. The guide command also replays the final catch.
import sharp from 'sharp'
import {readFileSync,existsSync,mkdirSync,statSync,copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const images={
 "indigo-plan": "kanto/indigo-390",
 "rival-reserves": "rival-trail-1440",
 "rocket-investigation": "kanto/investigation/leads-1440",
 "team-switcher": "trainer/switch-portraits/switcher",
 "team-switcher-phone": "trainer/switch-portraits/320",
 "team-switcher-landscape": "trainer/switch-portraits/568",
 "grass-poison": "party/dual-training",
 "electric-balance": "party/training-before",
 "fire-flying": "party/charizard-training",
 "pokedex": "party/guide",
 "pokedex-moves": "party/guide-moves",
 "team-matchups": "trainer/gym-matchups-1500",
 "move-reminder": "learn/reminder-list-1512",
 "party-switch": "party/switch",
 "party-victory": "growth/victory-1440",
 "move-comparison": "growth/compare-1366",
 "caught-partner": "growth/caught-phone",
 "trainer-card": "trainer/card-1500",
 "hall-of-fame": "trainer/hall-1500",
 "choose-next": "reserves/list-390",
 "entry-risk": "reserves/incoming-390",
 "aim-revive": "reserves/aim-revive-390",
 "medicine": "reserves/medicine-390",
 "river-step": "guidance/hold",
 "battle-matchup": "guidance/type-table",
 "attack-area": "guidance/area-1440-0.59",
 "attack-area-phone": "guidance/area-390-0.59",
 "weak-lead": "closing/hint-390",
 "guest-growlithe": "guidance/Guest-1440",
 "escort-chansey": "guidance/Escort-1440",
 "escort-preview": "guidance/guard-step",
 "beacon-pin": "trainer/beacon-390",
 "beacon-defense": "trainer/beacon-1440",
 "last-round": "closing/late-390",
 "fort-forge": "fort/forge",
 "timing-fort": "fort/moves-390",
 "fort-open-1440": "fort/open-1440",
 "fort-defended": "fort/defended",
 "fort-protected-hit": "fort/protected-hit",
 "charge-charizard": "moves/menu-412",
 "charge-ember": "moves/facts-412-0",
 "partner-surf": "teamwork/surf",
 "partner-order-390": "teamwork/order-390",
 "partner-bolt": "teamwork/bolt",
 "partner-deck": "teamwork/deck",
 "partner-Noonday": "teamwork/Sunny-Day",
 "partner-Raincall": "teamwork/Rain-Dance",
 "partner-Helping-Hand": "teamwork/Helping-Hand",
 "partner-threat": "teamwork/threat",
 "partner-dodge": "teamwork/dodge",
 "turn-order": "initiative/panel-390",
 "timing-recharge": "recharge/aim-390",
 "timing-interrupt": "replies/order",
 "timing-stump": "walk-occluded",
 "timing-counter-walk": "replies/walk",
 "timing-counter-position": "replies/position",
 "timing-counter-confirm": "replies/confirm",
 "berries": "mart/berries-1440",
 "berry-forecast": "mart/projection-390",
 "berry-eaten": "mart/berry-eaten-390",
 "ball-odds": "trainer/ball-odds-1500",
 "wild-return": "trainer/run-review-390",
 "false-swipe": "mart/swipe-hit",
 "catch-guide-odds": "trainer/odds-guide-390",
 "mart-order": "mart/order-390",
 "shiny-rates": "collection/controls/shiny-odds-390",
 "shiny-arrival": "collection/shiny/arrival",
 "shiny-warning": "collection/shiny/warning",
 "dex-complete": "collection/complete",
 "diploma": "collection/controls/diploma",
 "ditto-transform": "ditto/preview-1440",
 "ditto-charizard": "ditto/copied-1440",
 "mew-transform": "ditto/mew",
 "tower-draft": "tower/draft-390",
 "tower-prep": "tower/prep-1440",
 "status-inspect": "status/inspect-390",
 "wild-call": "calls/shiny",
 "ball-entry": "calls/arrive",
 "timing-order": "initiative/panel-1440"
}
// The main text also links three original-resolution captures directly.
const linked={care:'kanto/alerts/care-390',counter:'kanto/story/misty-clock-320x568',home:'kanto/bring-home/390'}
const folder='preview/kanto/guide/'
const expected=new Set(['TACTICS.md','COMBAT.md'].flatMap(doc=>Array.from(
 readFileSync(doc,'utf8').matchAll(/\]\(preview\/kanto\/guide\/([\w-]+)\.webp\)/g),m=>m[1])))
assert.deepEqual(new Set(Object.keys(images)),expected,'Keep the image list in step with the guide')
for(const key of Object.values({...images,...linked})){
 const path='.work/'+key+'.png'
 assert.ok(existsSync(path),'Missing '+path+' · run the browser checks first')
}
mkdirSync(folder,{recursive:true})
for(const [key,frame] of Object.entries(linked)){
 assert.ok(readFileSync('TACTICS.md','utf8').includes('](preview/kanto/'+key+'.png)'))
 copyFileSync('.work/'+frame+'.png','preview/kanto/'+key+'.png')
}
let bytes=0
for(const [id,frame] of Object.entries(images)){
 const source=sharp('.work/'+frame+'.png')
 const {width,height}=await source.metadata()
 const out=folder+id+'.webp'
 const info=await source.webp({quality:93,effort:4,smartSubsample:true}).toFile(out)
 assert.equal(info.width,width)
 assert.equal(info.height,height)
 bytes+=statSync(out).size
}
console.log(expected.size+' Kanto guide screenshots · '+bytes+' bytes')
