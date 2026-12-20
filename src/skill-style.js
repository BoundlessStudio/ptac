import {moves} from './rules.js'

// Choreography is independent of damage and timing in the initiative queue.
// Input names also cover items, weather strikes and the guardians' field moves.
const motifs={
 hop:'Splash',
 beam:'Flash Cannon|Solar Beam|Ice Beam|Hyper Beam',
 crest:'Surf|Ferry|Waterfall',
 swirl:'Whirlpool|Cyclone|Fire Spin|Sand Tomb',
 jet:'Acid Spray|Chilling Water|Hydro Pump|Water Gun|Flamethrower|Flame Burst|Dragon Breath',
 seeds:'Water Pulse|Seed Bomb|Energy Ball|Bubble Beam|Bubble',
 twine:'Electroweb|Vine Whip|Vine Wall|String Shot|Grass Knot|Power Whip|Leech Seed',
 stars:'Dazzling Gleam|Power Gem|Swift|Future Sight',
 sleep:'Hypnosis|Spore|Sleep Powder|Sing',
 cuts:'Night Slash|Air Slash|Dragon Claw|Steel Wing|Breaking Swipe|Skitter Smack|Low Sweep|False Swipe|Slash|X-Scissor|Low Kick|Karate Chop|Iron Tail|Metal Claw|Wing Attack|Feint|Razor Leaf|Scratch|Poison Tail|Dragon Tail',
 rush:'Lunge|Play Rough|Rock Smash|Pounce|Fire Punch|Ice Punch|Thunder Punch|Body Slam|Horn Attack|Stomp|Peck|Tackle|Pursuit|Seismic Toss|Circle Throw|Submission|Brick Break|Flail',
 dash:'U-turn',
 jaw:'Psychic Fangs|Bite|Fire Fang|Poison Fang|Bug Bite|Crunch',
 lash:'Tail Whip|Tri Attack|Wrap|Lick|Thunder Wave|Bind',
 breach:'Bulldoze|Earthquake|Fault line|Dig',
 falling:'Rock Slide|Sky Attack',
 warp:'Transpose|Teleport|Transform|Substitute',
 wind:'Growl|Snarl|Metal Sound|Bug Buzz|Disarming Voice|Icy Wind|Heat Wave|Gust|Tailwind|Air lift|Whirlwind|Roar',
 shield:'Bulk Up|Amnesia|Calm Mind|Harden|Protect|Detect|Reflect|Light Screen|Withdraw',
 hymn:'Charm|Swords Dance|Dragon Dance',
 drain:'Draining Kiss|Absorb|Mega Drain|Leech Life',
 thorn:'Poison Sting|Bonemerang',
 rock:'Ancient Power|Rock Wall',
 bloom:'Infestation',
 glow:'Life Dew|Synthesis|Growth|Wish|Baton Pass|Helping Hand|Ingrain|Aqua Ring|Revive|Potion|Full Restore|Ether',
 arc:'Thunderbolt|Thunder|Thunder Shock|Lightning|Shock Wave|Volt Switch',
 mind:'Aura Sphere|Psybeam|Psychic|Confusion',
 wisp:'Will-O-Wisp|Confuse Ray|Glare'
}
const names=Object.fromEntries(Object.entries(motifs).flatMap(([style,names])=>names.split('|').map(n=>[n,style])))
const elements={
 Fire:'cinder',Water:'seeds',Grass:'bloom',Electric:'arc',Ice:'frost',Fighting:'rush',Normal:'rush',
 Flying:'wind',Ground:'stone',Rock:'stone',Poison:'venom',Psychic:'mind',Dark:'shade',
 Ghost:'wisp',Dragon:'jet',Fairy:'stars',Steel:'thorn',Bug:'twine'
}
export function choreography(ev){
 const m=moves[ev.name],style=names[ev.name]||
  (m?.effect==='weather'?'weather':m?.effect==='dash'?'dash':
   m?.target==='ally'?'glow':elements[ev.element]||'stars')
 if(style==='hop')return {style,impact:.73,reaction:.14,duration:978,heavy:false,support:true}
 const heavy=!!(m?.delay||m?.recharge)||ev.cells?.length>6
 const support=m?.target==='field'||m?.target==='ally'||m?.effect==='copy'||m?.p<0||style==='glow'
 const quick=['cuts','rush','jaw','dash','thorn'].includes(style)
 const impact=style==='falling'?.49:style==='arc'?.28:quick?.32:style==='crest'?.52:style==='warp'?.43:.41
 const duration=heavy?1110:quick?628:style==='crest'?995:style==='arc'?830:support?895:828
 // Wait for secondary filaments and the last of the three streams
 // before showing their hit reactions or damage numbers.
 const reaction=style==='arc'&&ev.cells?.length>1?.54:ev.name==='Tri Attack'?.58:impact
 return {style,impact,reaction,duration,heavy,support}
}

