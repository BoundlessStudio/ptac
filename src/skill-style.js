import {moves} from './rules.js'

// Choreography is independent of damage and timing in the initiative queue.
// Input names also cover items, weather strikes and the guardians' field moves.
const motifs={
 hop:'Splash',
 beam:'Flash Cannon|Solar Beam|Ice Beam|Hyper Beam',
 crest:'Surf|Seaquake|Ferry|Waterfall',
 swirl:'Whirlpool|Dust devil|Cyclone|Fire Spin|Midnight|Abyss',
 jet:'Acid Spray|Chilling Water|Hydro Pump|Water Gun|Flamethrower|Dragon Stream|Flame Burst',
 seeds:'Water Pulse|Seed Bomb|Energy Ball|Bubble Beam|Bubble|Dewdrop|Nectar sip',
 twine:'Electroweb|Vine Whip|Nettle net|Bramble cage|Vine Wall|Web trap|String Shot',
 stars:'Dazzling Gleam|Power Gem|Swift|Starfall|Astral storm|Stardust|Glimmer|Iron star|Moonbeam',
 sleep:'Hypnosis|Spore|Sleep Powder|Sing|Sweet pollen|Winter hush',
 cuts:'Night Slash|Air Slash|Dragon Claw|Steel Wing|Breaking Swipe|Skitter Smack|Low Sweep|False Swipe|Slash|X-Scissor|Low Kick|Karate Chop|Iron Tail|Claw|Metal Claw|Rend|Swipe|Wind shear|Wing Attack|Feint|Razor Leaf|Leg sweep|Pinion|Bladesleet',
 rush:'Lunge|Play Rough|Rock Smash|Pounce|Fire Punch|Ice Punch|Thunder Punch|Body Slam|Horn Attack|Stomp|Peck|Tackle|Shoulder roll|Drive|Pursuit|Palm strike|Guard crush|Seismic drop',
 jaw:'Psychic Fangs|Bite|Fire Fang|Sun fang|Poison Fang|Nip',
 lash:'Tail Whip|Tri Attack|Wrap|Lick|Magnetic Tug|Anchor|Triplet|Thunder Wave',
 breach:'Bulldoze|Rupture|Earthquake|Furrow|Fault line|Sinkhole|Dig',
 falling:'Meteor|Falling sun|Rock Slide|Toxic rain|Skyfall|Sky Attack',
 warp:'Transpose|Possession|Shadow Step|Teleport|Transform|Fade',
 wind:'Growl|Snarl|Metal Sound|Bug Buzz|Disarming Voice|Icy Wind|Heat Wave|Gust|Feather|Tailwind|Air lift|Echo burst|Riptail|Shockwave|Royal roar',
 shield:'Bulk Up|Amnesia|Calm Mind|Vigil|Fortify|Harden|Grit|Bastion|Pixie ring',
 hymn:'Charm|Swords Dance|Dragon Dance|Chorus|Dawn chorus|Hearthsong|Wyrm song',
 drain:'Draining Kiss|Absorb|Mega Drain|Elder grove|Lantern|Fever|Afterworld',
 thorn:'Poison Sting|Rivet|Flint|Sting|Venom pin|Shrapnel|Bonemerang|Slate chip',
 rock:'Ancient Power|Rock Wall|Forge|Monolith|Crystal spike',
 bloom:'Growth|Synthesis|Colony|Swarm|Call wisp',
 glow:'Life Dew|Revive|Potion|Full Restore|Ether',
 arc:'Thunderbolt|Thunder|Thunder Shock|Storm Bolt|Lightning'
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
 const support=m?.target==='ally'||m?.effect==='copy'||m?.p<0||style==='glow'
 const quick=['cuts','rush','jaw','dash','thorn'].includes(style)
 const impact=style==='falling'?.49:style==='arc'?.28:quick?.32:style==='crest'?.52:style==='warp'?.43:.41
 const duration=heavy?1110:quick?628:style==='crest'?995:style==='arc'?830:support?895:828
 // Wait for secondary filaments and the last of the three streams
 // before showing their hit reactions or damage numbers.
 const reaction=style==='arc'&&ev.cells?.length>1?.54:(ev.name==='Triplet'||ev.name==='Tri Attack')?.58:impact
 return {style,impact,reaction,duration,heavy,support}
}

