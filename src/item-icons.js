import {ballIcon,balls} from './balls.js'
import {isBerry} from './berries.js'

// Rows of the 9 × 7 sprite sheet, in the item film’s display order.
// All nine balls use the existing vector art shared with the catch screens.
const art=[
 'Float Stone','Magic Balloon','Charging Charm','Buddy Barrier','Rescue Hood','Rocky Helmet','Focus Sash','Big Root','Heavy-Duty Boots',
 'Metronome','Eviolite','Muscle Band','Wise Glasses','Assault Vest','Catching Charm','Choice Scarf','Utility Umbrella','Leftovers',
 'Shell Bell','Expert Belt','Eject Button','Slow Smoke','Siren Song','Winged Boots','Fluffy Tail','Protein','Iron',
 'Calcium','Zinc','Carbos','Full Heal','Potion','Full Restore','Revive','Ether','Sitrus Berry',
 'Lum Berry','Leppa Berry','Charcoal','Mystic Water','Miracle Seed','Magnet','Sharp Beak','Soft Sand','Twisted Spoon',
 'Dragon Fang','Black Belt','Hard Stone','Metal Coat','Spell Tag','Silver Powder','Poison Barb','Never-Melt Ice','Silk Scarf',
 'Black Glasses','Fairy Feather','Linking Cord','Thunder Stone','Fire Stone','Water Stone','Leaf Stone','Moon Stone'
]
export function itemIcon(name,size=30){
 if(balls.includes(name))return ballIcon(name,size)
 const i=art.indexOf(name)
 if(i<0)return ''
 const kind=isBerry(name)?' berry-art':''
 const x=i%9/8*100,y=Math.floor(i/9)/6*100
 return `<span class="item-art${kind}" aria-hidden="true" style="--item-size:${size}px;background-position:${x}% ${y}%"></span>`
}
