// Distinguish names and sentences from game mechanics. A loading gate at
// Vermilion Harbor, the Safari warden and the Crown badge symbol are valid.
import assert from 'node:assert/strict'

const forbidden=[
 /\b(?:Tamsin|Ren|Oren|Dame Vey|Aster|Maris|Tor|Yara|Sol|Neve|Iris|Cael)\b/i,
 /\b(?:Larkspur Vale|Greenwake|Azure Strand|Saltglass|Redspire|Redoubt|Lantern Fen|Mothlight|Cinder Isles|Kilnhaven|Glasswinter|Whitehall|Aerie Reach|Highwatch|Hollow Crown|Crownfall)\b/i,
 /\b(?:River courier|Keeper of the weirs|Chancellor of the Crown|the (?:Commons|Crown|Keepers|regency|old river guild)|regent badge|the parliament of boats|the empty throne|the wandering shore|royal property|court merchants|the eight towns|millboats|tollmen|legends of the wild|the river lesson|sunbrook|worldheart)\b/i,
 /\b(?:Orchard Steps|The Weir|Harebell Wood|The First Hall|Whelk Bay|Pearl Fleet|Brine Gardens|Court of Tides|Saffron Cut|Crane Pass|Understone|Copper Ladder|Bastion Ring|Glimmermire|Ink Pools|Bellmakers’ Walk|Silent Archive|Vesper Abbey|Ember Ford|Ash Lofts|Glass Foundry|Pyre Teeth|Drift Landing|Cloudbreak|Crystal Mine|Frostworks|Winter Crown|Songbird Roost|Windmill Crown|Isle of Bells|Seven Bridges|Temple of Air|The Lost Road|Signal Vault|Ivory Ramparts|Broken Throne)\b/i,
 /\b(?:a river in reverse|orchard toll|the sluice key|the right of water|a salt-stained order|small things adrift|a ship without a wake|trial of the tide|dust in the gears|the missing shift|under a copper sky|a debt in stone|the drowned index|names in the rain|the courier’s copy|a light kept burning|orders from home|ash for bread|the first engine|a city of embers|the white fleet|the thaw ledger|what the ice keeps|the unseasonable queen|the birds fly low|a bargain with the wind|the seventh bell|the feather court|letters never sent|a city built on glass|the last regent|the river remembers)\b/i,
 /\b(?:the tide gate opened|the gate opened and the dust settled|the lake freezes in rings|Mirror lake|calls an ice guard|conjures a guardian|wakes its forest guard|draws in ghosts|the gates close|the eighth gate|badge gates|reach the prisoner|the traveler|escort to gate|gold seal|guardian challenge|guardian awaits|guardians stay|keeper of the gates|up to redspire|the keeper wakes)\b/i
]
export function assertKanto(text,source){
 const words=text.normalize('NFC').replace(/['‘]/g,'’').replace(/\s+/g,' ')
 for(const pattern of forbidden){
  const hit=pattern.exec(words)
  if(hit)assert.fail(source+' contains '+JSON.stringify(words.slice(Math.max(0,hit.index-34),hit.index+hit[0].length+40)))
 }
}

// Check the former district jobs only as titles. Lightning Rod is still
// a valid ability and other phrases can occur in everyday conversation.
const districtJobs=new Set([
 'honey thief','a fine catch','the drowsy sentry','a cup of cold tea',
 'the ferrymen’s wager','across the millpond','beneath the old oak','blue glass',
 'the sleeping pier','salt tax','pearl divers','bait and switch',
 'one gull’s treasure','a sea of mirrors','the long way up','an honest dig',
 'stone lottery','buried bells','quarry games','the sealed shaft',
 'lightning rod','moonlit medicine','ghost story','the sealed wing',
 'no more candles','the second witness','rooms without doors','the book that reads',
 'black sand race','out of the kiln','the second furnace','firebreak',
 'kiln master','the glass garden','a red dawn','the ice ferry',
 'snowblind','a fossil stirs','singing glass','trial by sleet',
 'a hollow in the ice','the long winter','a leap of faith','the spark flock',
 'seven small bells','the windward side','up and under','ship of the sky',
 'a storm unbound','the last delivery','a forgotten name','gatehouse debt',
 'above the fault','the charter','the scorched road','the mind below'
])
export function assertKantoTitle(title,source){
 const key=title.normalize('NFC').toLowerCase().replace(/['‘]/g,'’').replace(/\s+/g,' ').trim()
 assert.ok(key&&!districtJobs.has(key),source+' · '+title)
}
