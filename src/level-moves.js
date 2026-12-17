// The first four entries are starting moves. Ditto knows only Transform.
// Compatibility for named moves includes earlier evolutionary stages. Levels,
// power, positioning and original field techniques belong to this campaign.
export const levelMoves={
 1:'Vine Whip/Vine Wall/Synthesis/Razor Leaf/Antidote/Ambush/Venom pin/Sleep Powder/Acid pool/Sting/Sludge Bomb/Nettle net/Venom Jet/Sweet pollen/Bramble cage/Solar Beam/Toxic rain/Mega Drain/Caustic mist/Elder grove/Fever/Vault/Black bloom', // Bulbasaur
 2:'Mega Drain/Nettle net/Synthesis/Razor Leaf/Toxic rain/Vine Wall/Ambush/Vine Whip/Venom pin/Sleep Powder/Sludge Bomb/Acid pool/Sting/Venom Jet/Sweet pollen/Solar Beam/Antidote/Bramble cage/Caustic mist/Elder grove/Fever/Vault/Black bloom', // Ivysaur
 3:'Elder grove/Vine Wall/Acid pool/Razor Leaf/Caustic mist/Ambush/Vine Whip/Venom pin/Solar Beam/Synthesis/Sludge Bomb/Sting/Nettle net/Venom Jet/Sweet pollen/Body Slam/Antidote/Bramble cage/Toxic rain/Mega Drain/Fever/Vault/Black bloom', // Venusaur
 4:'Ember/Fire Spin/Sunstride/Fire Fang/Swift Rush/Flame Burst/Hearthsong/Sunny Day/Flamethrower/Falling sun/Slash/Vault/Iron Tail', // Charmander
 5:'Flame Burst/Claw/Ember/Fire Fang/Swift Rush/Fire Spin/Sunstride/Hearthsong/Sunny Day/Flamethrower/Slash/Falling sun/Fire Punch/Vault', // Charmeleon
 6:'Flamethrower/Fly/Falling sun/Fire Fang/Tailwind/Swift Rush/Ember/Dragon Breath/Fire Spin/Sunstride/Solar Beam/Flame Burst/Feather/Hearthsong/Air lift/Slash/Sunny Day/Wind shear/Pinion/Cyclone/Skyfall/Vault', // Charizard
 7:'Water Gun/Surf/Ripple cure/Bubble/Ferry/Fortify/Rain Dance/Whirlpool/Hydro Pump/Seaquake/Ice Beam/Vault/Waterfall', // Squirtle
 8:'Surf/Hydro Pump/Whirlpool/Bubble/Ripple cure/Fortify/Water Gun/Ferry/Rain Dance/Seaquake/Ice Beam/Vault/Bubble Beam', // Wartortle
 9:'Hydro Pump/Surf/Water Gun/Bubble/Rain Dance/Fortify/Ferry/Ripple cure/Whirlpool/Seaquake/Ice Beam/Vault/Waterfall/Body Slam', // Blastoise
 10:'String Shot/Web trap/Nip/Tackle/Vault/Fortify', // Caterpie
 11:'Harden/Tackle/String Shot/Fortify/Grit/Web trap', // Metapod
 12:'Sleep Powder/Gust/Psybeam/Nip/Cyclone/Psychic/Tailwind/String Shot/Harden/Solar Beam/Colony/Feather/Nectar sip/Air lift/Web trap/Wind shear/Pinion/Chitin charge/Swarm/Skyfall/Vault', // Butterfree
 13:'String Shot/Poison Sting/Venom Jet/Nip/Web trap/Fortify', // Weedle
 14:'Harden/Poison Sting/String Shot/Nip/Chitin charge', // Kakuna
 15:'Poison Sting/Swarm/Sting/Nectar sip/Black bloom/X-Scissor/Ambush/String Shot/Harden/Sludge Bomb/Nip/Acid pool/Colony/Venom Jet/Web trap/Antidote/Toxic rain/Chitin charge/Caustic mist/Fever/Vault', // Beedrill
 16:'Gust/Tailwind/Feather/Vault/Fly/Quick Attack/Tackle/Wing Attack/Rest/Air lift/Wind shear/Echo burst/Pinion/Riptail/Cyclone/Comet tackle/Skyfall/Drive/Swift Rush/Fortify', // Pidgey
 17:'Fly/Tailwind/Gust/Feather/Wing Attack/Tackle/Vault/Quick Attack/Rest/Air lift/Wind shear/Echo burst/Pinion/Riptail/Cyclone/Comet tackle/Skyfall/Drive/Swift Rush/Fortify', // Pidgeotto
 18:'Cyclone/Skyfall/Tailwind/Feather/Air lift/Wing Attack/Tackle/Gust/Vault/Fly/Hyper Beam/Rest/Wind shear/Echo burst/Pinion/Riptail/Comet tackle/Drive/Swift Rush/Fortify', // Pidgeot
 19:'Tackle/Vault/Quick Attack/Swipe/Fortify/Bite/Pursuit/Rest/Echo burst/Riptail/Iron Tail/Comet tackle/Drive/Swift Rush', // Rattata
 20:'Bite/Swift Rush/Swipe/Drive/Tackle/Quick Attack/Vault/Pursuit/Rest/Hyper Beam/Echo burst/Riptail/Comet tackle/Fortify', // Raticate
 21:'Peck/Wing Attack/Leg sweep/Quick Attack/Cyclone/Drill Peck/Tailwind/Vault/Fly/Rest/Air lift/Wind shear/Echo burst/Pinion/Riptail/Comet tackle/Skyfall/Drive/Swift Rush/Fortify', // Spearow
 22:'Drill Peck/Wind shear/Peck/Wing Attack/Skyfall/Tailwind/Pursuit/Fly/Feather/Rest/Air lift/Echo burst/Pinion/Riptail/Cyclone/Comet tackle/Drive/Swift Rush/Fortify', // Fearow
 23:'Venom pin/Wrap/Venom Jet/Sting/Caustic mist/Ambush/Poison Fang/Acid pool/Toxic rain/Fever/Poison Sting/Black bloom/Bite/Vault/Sludge Bomb', // Ekans
 24:'Venom pin/Venom Jet/Bite/Sting/Fever/Ambush/Midnight/Eclipse/Poison Fang/Acid pool/Wrap/Antidote/Toxic rain/Caustic mist/Black bloom/Iron Tail/Vault/Sludge Bomb', // Arbok
 25:'Thunderbolt/Thunder Wave/Quick Attack/Thunder Shock/Iron Tail/Static Boost/Storm Call/Storm Bolt/Thunder/Magnetic Tug/Swift/Feint/Vault', // Pikachu
 26:'Storm Bolt/Thunder/Thunderbolt/Thunder Shock/Static Boost/Thunder Punch/Thunder Wave/Storm Call/Quick Attack/Magnetic Tug/Swift/Feint/Vault/Iron Tail', // Raichu
 27:'Furrow/Earthquake/Fault line/Mudball/Slash/Rupture/Sinkhole/Dig/Dust devil/Dune wind/Metal Claw/Sand rush/Vault', // Sandshrew
 28:'Furrow/Earthquake/Mudball/Slash/Rupture/Sinkhole/Dig/Dust devil/Dune wind/Sand rush/Rock Slide/Fault line/Metal Claw/Vault', // Sandslash
 29:'Venom pin/Poison Fang/Sting/Acid pool/Ambush/Venom Jet/Antidote/Toxic rain/Caustic mist/Fever/Poison Sting/Black bloom/Body Slam/Vault', // Nidoran♀
 30:'Venom pin/Acid pool/Poison Fang/Iron Tail/Venom Jet/Ambush/Antidote/Toxic rain/Caustic mist/Fever/Poison Sting/Black bloom/Sting/Vault', // Nidorina
 31:'Venom pin/Palm strike/Furrow/Rock Wall/Dust devil/Ambush/Rupture/Poison Fang/Body Slam/Acid pool/Ice Beam/Mudball/Sting/Sinkhole/Venom Jet/Sludge Bomb/Dig/Antidote/Toxic rain/Dune wind/Caustic mist/Sand rush/Fever/Fault line/Black bloom/Earthquake/Vault', // Nidoqueen
 32:'Venom pin/Venom Jet/Sting/Horn Attack/Toxic rain/Ambush/Acid pool/Antidote/Caustic mist/Fever/Poison Sting/Black bloom/Peck/Vault', // Nidoran♂
 33:'Poison Sting/Horn Attack/Venom Jet/Sting/Caustic mist/Ambush/Iron Tail/Acid pool/Toxic rain/Fever/Sludge Bomb/Black bloom/Vault', // Nidorino
 34:'Earthquake/Acid pool/Palm strike/Rupture/Fault line/Ambush/Venom pin/Furrow/Horn Attack/Sludge Bomb/Thunder Punch/Mudball/Sting/Sinkhole/Venom Jet/Dig/Antidote/Dust devil/Toxic rain/Dune wind/Caustic mist/Sand rush/Fever/Black bloom/Vault', // Nidoking
 35:'Soft-Boiled/Glimmer/Chorus/Dewdrop/Charm/Pixie ring/Moonbeam/Stardust/Dawn chorus/Sing/Swift/Vault/Body Slam', // Clefairy
 36:'Moonbeam/Dawn chorus/Pixie ring/Dewdrop/Chorus/Glimmer/Wish/Charm/Stardust/Soft-Boiled/Psychic/Vault/Ice Beam', // Clefable
 37:'Ember/Dread/Fade/Quick Attack/Sunny Day/Swift Rush/Fire Spin/Sunstride/Flame Burst/Hearthsong/Flame Wheel/Flamethrower/Falling sun/Hypnosis/Vault', // Vulpix
 38:'Fire Spin/Sunny Day/Hypnosis/Ember/Flamethrower/Swift Rush/Solar Beam/Sunstride/Flame Burst/Hearthsong/Quick Attack/Falling sun/Vault', // Ninetales
 39:'Sing/Echo burst/Chorus/Tackle/Stardust/Helping Hand/Glimmer/Vault/Wish/Charm/Body Slam/Dewdrop/Rest/Swift/Pixie ring/Moonbeam/Riptail/Comet tackle/Dawn chorus/Drive/Swift Rush/Fortify', // Jigglypuff
 40:'Starfall/Sing/Chorus/Tackle/Dawn chorus/Helping Hand/Glimmer/Vault/Wish/Charm/Body Slam/Dewdrop/Rest/Hyper Beam/Pixie ring/Echo burst/Moonbeam/Riptail/Stardust/Comet tackle/Drive/Swift Rush/Fortify', // Wigglytuff
 41:'Venom pin/Nectar sip/Feather/Wing Attack/Gust/Ambush/Tailwind/Poison Fang/Acid pool/Fly/Absorb/Sting/Venom Jet/Air lift/Antidote/Bite/Wind shear/Toxic rain/Pinion/Caustic mist/Cyclone/Fever/Skyfall/Black bloom/Vault', // Zubat
 42:'Night chill/Poison Fang/Air lift/Feather/Tailwind/Ambush/Venom pin/Gust/Acid pool/Fly/Absorb/Sting/Venom Jet/Antidote/Wind shear/Bite/Toxic rain/Pinion/Caustic mist/Cyclone/Shadow Ball/Fever/Skyfall/Black bloom/Vault', // Golbat
 43:'Sweet pollen/Nettle net/Razor Leaf/Venom pin/Caustic mist/Vine Wall/Ambush/Absorb/Acid/Synthesis/Sleep Powder/Acid pool/Sting/Venom Jet/Antidote/Bramble cage/Toxic rain/Mega Drain/Elder grove/Fever/Vault/Black bloom', // Oddish
 44:'Absorb/Vine Wall/Antidote/Razor Leaf/Fever/Ambush/Venom pin/Acid/Synthesis/Acid pool/Sleep Powder/Sting/Nettle net/Venom Jet/Sweet pollen/Sludge Bomb/Bramble cage/Toxic rain/Mega Drain/Caustic mist/Elder grove/Vault/Black bloom', // Gloom
 45:'Elder grove/Toxic rain/Synthesis/Razor Leaf/Black bloom/Vine Wall/Ambush/Sleep Powder/Venom pin/Sludge Bomb/Solar Beam/Acid pool/Sting/Nettle net/Venom Jet/Sweet pollen/Antidote/Bramble cage/Mega Drain/Caustic mist/Fever/Vault', // Vileplume
 46:'String Shot/Colony/Synthesis/Nip/Sweet pollen/Vine Wall/Spore/Absorb/Slash/Nectar sip/Nettle net/Web trap/Bramble cage/Chitin charge/Mega Drain/Swarm/Elder grove/Vault', // Paras
 47:'Spore/Nectar sip/X-Scissor/Nip/Bramble cage/Synthesis/Vine Wall/Slash/Absorb/Colony/Nettle net/Web trap/Sweet pollen/Chitin charge/Mega Drain/Swarm/Elder grove/Vault', // Parasect
 48:'String Shot/Sweet pollen/Nip/Acid pool/Sleep Powder/Ambush/Venom pin/Psybeam/Poison Fang/Colony/Sting/Nectar sip/Venom Jet/Web trap/Antidote/Toxic rain/Chitin charge/Caustic mist/Swarm/Fever/Vault/Black bloom', // Venonat
 49:'Sleep Powder/Psybeam/Venom pin/Nip/Sting/Gust/Ambush/Psychic/Poison Fang/Acid pool/Sludge Bomb/Colony/Nectar sip/Venom Jet/Web trap/Antidote/Toxic rain/Chitin charge/Caustic mist/Swarm/Fever/Vault/Black bloom', // Venomoth
 50:'Furrow/Dig/Sinkhole/Mudball/Rupture/Slash/Dust devil/Dune wind/Sand rush/Fault line/Rock Slide/Earthquake/Vault', // Diglett
 51:'Fault line/Dig/Earthquake/Mudball/Dust devil/Rupture/Furrow/Slash/Sinkhole/Dune wind/Rock Slide/Sand rush/Tri Attack/Vault', // Dugtrio
 52:'Feint/Swift Rush/Swipe/Shadow Step/Comet tackle/Helping Hand/Midnight/Eclipse/Bite/Vault/Slash/Rest/Echo burst/Riptail/Drive/Swift/Fortify', // Meowth
 53:'Slash/Ambush/Swipe/Bite/Drive/Helping Hand/Midnight/Eclipse/Swift/Vault/Shadow Ball/Rest/Feint/Echo burst/Riptail/Comet tackle/Swift Rush/Fortify', // Persian
 54:'Mind curl/Surf/Bubble/Mind Burst/Rain Dance/Fortify/Water Gun/Ferry/Ripple cure/Whirlpool/Psychic/Hydro Pump/Seaquake/Bubble Beam/Vault/Ice Beam', // Psyduck
 55:'Mind bend/Water Gun/Whirlpool/Bubble/Fortify/Surf/Ferry/Ripple cure/Rain Dance/Hydro Pump/Psychic/Seaquake/Waterfall/Vault/Ice Beam', // Golduck
 56:'Karate Chop/Palm strike/Shoulder roll/Drive/Shockwave/Second wind/Sky kick/Guard crush/Rupture/Seismic drop/Low Kick/Vault/Fire Punch', // Mankey
 57:'Palm strike/Guard crush/Sky kick/Low Kick/Rupture/Drive/Leg sweep/Second wind/Shockwave/Seismic drop/Karate Chop/Vault/Ice Punch', // Primeape
 58:'Ember/Sunstride/Bite/Fire Fang/Swift Rush/Fire Spin/Flame Burst/Hearthsong/Sunny Day/Flamethrower/Flame Wheel/Falling sun/Body Slam/Vault', // Growlithe
 59:'Flame Burst/Bite/Sky kick/Fire Fang/Ember/Swift Rush/Fire Spin/Sunstride/Hearthsong/Sunny Day/Flame Wheel/Flamethrower/Falling sun/Iron Tail/Vault/Solar Beam', // Arcanine
 60:'Water Gun/Hypnosis/Bubble/Surf/Fortify/Ferry/Ripple cure/Rain Dance/Whirlpool/Hydro Pump/Bubble Beam/Vault/Waterfall', // Poliwag
 61:'Water Gun/Seaquake/Bubble/Surf/Ferry/Fortify/Ripple cure/Rain Dance/Whirlpool/Hydro Pump/Hypnosis/Vault/Body Slam', // Poliwhirl
 62:'Shoulder roll/Surf/Palm strike/Sky kick/Second wind/Fortify/Drive/Water Gun/Ferry/Leg sweep/Hypnosis/Ripple cure/Rain Dance/Whirlpool/Guard crush/Waterfall/Hydro Pump/Shockwave/Bubble/Rupture/Ice Punch/Seaquake/Seismic drop/Vault', // Poliwrath
 63:'Teleport/Mind curl/Pulse/Transpose/Vigil/Starfall/Mind Burst/Psychic/Mind bend/Fire Punch/Vault', // Abra
 64:'Psybeam/Teleport/Pulse/Transpose/Starfall/Mind curl/Vigil/Psychic/Mind bend/Recover/Vault', // Kadabra
 65:'Psychic/Transpose/Teleport/Pulse/Recover/Starfall/Mind curl/Vigil/Mind Burst/Psybeam/Shadow Ball/Vault', // Alakazam
 66:'Karate Chop/Shoulder roll/Guard crush/Second wind/Rupture/Drive/Leg sweep/Sky kick/Shockwave/Seismic drop/Low Kick/Vault/Fire Punch', // Machop
 67:'Sky kick/Karate Chop/Drive/Rupture/Seismic drop/Shoulder roll/Leg sweep/Second wind/Guard crush/Shockwave/Low Kick/Vault/Thunder Punch', // Machoke
 68:'Seismic drop/Rupture/Shoulder roll/Karate Chop/Drive/Leg sweep/Second wind/Sky kick/Guard crush/Shockwave/Ice Punch/Vault/Thunder Punch/Fire Punch', // Machamp
 69:'Vine Whip/Elder grove/Venom pin/Razor Leaf/Sting/Vine Wall/Ambush/Sleep Powder/Synthesis/Acid pool/Wrap/Nettle net/Venom Jet/Sweet pollen/Antidote/Acid/Bramble cage/Toxic rain/Mega Drain/Caustic mist/Fever/Vault/Black bloom', // Bellsprout
 70:'Vine Whip/Acid/Razor Leaf/Vine Wall/Venom Jet/Ambush/Venom pin/Synthesis/Acid pool/Sting/Sleep Powder/Nettle net/Sweet pollen/Antidote/Bramble cage/Wrap/Toxic rain/Mega Drain/Caustic mist/Elder grove/Fever/Vault/Black bloom', // Weepinbell
 71:'Vine Whip/Vine Wall/Acid pool/Razor Leaf/Antidote/Ambush/Venom pin/Sleep Powder/Synthesis/Sting/Sludge Bomb/Nettle net/Venom Jet/Sweet pollen/Bramble cage/Solar Beam/Toxic rain/Mega Drain/Caustic mist/Elder grove/Fever/Vault/Black bloom', // Victreebel
 72:'Acid/Whirlpool/Ferry/Sting/Toxic rain/Fortify/Ambush/Water Gun/Venom pin/Surf/Wrap/Ripple cure/Rain Dance/Venom Jet/Antidote/Sludge Bomb/Hydro Pump/Bubble/Caustic mist/Seaquake/Fever/Vault/Black bloom', // Tentacool
 73:'Water Gun/Ripple cure/Venom Jet/Bubble/Caustic mist/Fortify/Ambush/Venom pin/Surf/Acid/Sludge Bomb/Ferry/Acid pool/Sting/Rain Dance/Ice Beam/Whirlpool/Antidote/Hydro Pump/Toxic rain/Seaquake/Fever/Vault/Black bloom', // Tentacruel
 74:'Rock Wall/Furrow/Flint/Slate chip/Fault line/Fortify/Rupture/Body Slam/Mudball/Rock Tomb/Sinkhole/Rock Throw/Dig/Grit/Dust devil/Crystal spike/Dune wind/Rock Slide/Sand rush/Monolith/Vault/Earthquake', // Geodude
 75:'Slate chip/Grit/Dune wind/Flint/Earthquake/Fortify/Rupture/Furrow/Rock Wall/Mudball/Rock Tomb/Sinkhole/Rock Throw/Dig/Dust devil/Crystal spike/Rock Slide/Sand rush/Monolith/Fault line/Vault', // Graveler
 76:'Earthquake/Rock Wall/Flint/Monolith/Furrow/Fortify/Rupture/Slate chip/Fire Punch/Mudball/Thunder Punch/Rock Tomb/Sinkhole/Rock Throw/Dig/Grit/Dust devil/Crystal spike/Dune wind/Rock Slide/Sand rush/Fault line/Vault', // Golem
 77:'Ember/Falling sun/Flamethrower/Stomp/Swift Rush/Fire Spin/Sunstride/Flame Wheel/Hearthsong/Sunny Day/Quick Attack/Vault', // Ponyta
 78:'Ember/Flame Wheel/Falling sun/Fire Spin/Swift Rush/Sunstride/Stomp/Hearthsong/Sunny Day/Flamethrower/Solar Beam/Vault', // Rapidash
 79:'Rest/Surf/Pulse/Mind curl/Teleport/Fortify/Starfall/Water Gun/Transpose/Ferry/Psychic/Ripple cure/Rain Dance/Vigil/Whirlpool/Mind Burst/Hydro Pump/Mind bend/Seaquake/Vault', // Slowpoke
 80:'Ferry/Whirlpool/Mind Burst/Pulse/Fortify/Starfall/Water Gun/Mind curl/Surf/Transpose/Psychic/Teleport/Ripple cure/Rain Dance/Vigil/Ice Beam/Hydro Pump/Mind bend/Seaquake/Vault', // Slowbro
 81:'Magnetic Tug/Thunderbolt/Thunder Shock/Rivet/Shrapnel/Swift/Drive/Bastion/Thunder Wave/Temper/Static Boost/Storm Call/Anchor/Storm Bolt/Forge/Thunder/Iron star/Meteor/Vault', // Magnemite
 82:'Magnetic Tug/Thunder/Rivet/Thunder Shock/Anchor/Tri Attack/Drive/Thunderbolt/Bastion/Thunder Wave/Swift/Temper/Static Boost/Storm Call/Shrapnel/Storm Bolt/Forge/Iron star/Meteor/Vault', // Magneton
 83:'Wind shear/Feint/Feather/Guard crush/Pinion/Helping Hand/Tailwind/Slash/Gust/Vault/Peck/Fly/Rest/Air lift/Echo burst/Riptail/Cyclone/Comet tackle/Skyfall/Drive/Swift Rush/Fortify', // Farfetch’d
 84:'Peck/Helping Hand/Air lift/Vault/Cyclone/Tailwind/Quick Attack/Fly/Drill Peck/Feather/Rest/Wind shear/Echo burst/Pinion/Riptail/Comet tackle/Skyfall/Drive/Swift Rush/Fortify', // Doduo
 85:'Drill Peck/Tri Attack/Wind shear/Vault/Skyfall/Helping Hand/Tailwind/Quick Attack/Fly/Feather/Wing Attack/Rest/Air lift/Echo burst/Pinion/Riptail/Cyclone/Comet tackle/Drive/Swift Rush/Fortify', // Dodrio
 86:'Ferry/Frost shard/Ripple cure/Water Gun/Ice Beam/Fortify/Surf/Rain Dance/Whirlpool/Hydro Pump/Bubble Beam/Seaquake/Vault', // Seel
 87:'Bladesleet/Surf/Ferry/Rime/Snowdrift/Fortify/Starfall/Water Gun/Frost shard/Ripple cure/Ice Beam/Ice rampart/Rain Dance/Hail/Whirlpool/Waterfall/Hydro Pump/Calving/Winter hush/Seaquake/Blizzard/Vault', // Dewgong
 88:'Acid pool/Vine Wall/Harden/Sting/Ambush/Venom pin/Lick/Venom Jet/Antidote/Toxic rain/Sludge Bomb/Caustic mist/Fever/Black bloom/Vault', // Grimer
 89:'Venom pin/Sludge Bomb/Sting/Acid pool/Ambush/Venom Jet/Antidote/Toxic rain/Caustic mist/Fever/Lick/Black bloom/Body Slam/Vault', // Muk
 90:'Water Gun/Ferry/Surf/Fortify/Rain Dance/Ice Beam/Ripple cure/Whirlpool/Hydro Pump/Seaquake/Bubble Beam/Vault', // Shellder
 91:'Bastion/Surf/Frost shard/Rime/Bladesleet/Fortify/Starfall/Water Gun/Snowdrift/Ferry/Ice Beam/Ripple cure/Ice rampart/Rain Dance/Hail/Tri Attack/Whirlpool/Hydro Pump/Calving/Winter hush/Seaquake/Blizzard/Vault', // Cloyster
 92:'Lick/Lantern/Acid pool/Wisp/Toxic rain/Call wisp/Ambush/Venom pin/Hypnosis/Haunt/Sting/Venom Jet/Night chill/Antidote/Shadow Ball/Possession/Caustic mist/Afterworld/Fever/Vault/Black bloom', // Gastly
 93:'Dread/Night chill/Possession/Wisp/Caustic mist/Call wisp/Ambush/Lantern/Venom pin/Fade/Lick/Acid pool/Haunt/Sting/Venom Jet/Hypnosis/Antidote/Shadow Ball/Toxic rain/Afterworld/Fever/Vault/Black bloom', // Haunter
 94:'Shadow Step/Shadow Ball/Hypnosis/Wisp/Fever/Call wisp/Ambush/Midnight/Eclipse/Lantern/Lick/Venom pin/Fade/Sludge Bomb/Acid pool/Psychic/Haunt/Sting/Venom Jet/Night chill/Antidote/Toxic rain/Possession/Caustic mist/Afterworld/Vault/Black bloom', // Gengar
 95:'Furrow/Rock Wall/Rock Throw/Flint/Earthquake/Fortify/Rupture/Slate chip/Body Slam/Mudball/Iron Tail/Rock Tomb/Sinkhole/Dig/Grit/Dust devil/Crystal spike/Dune wind/Rock Slide/Sand rush/Monolith/Fault line/Vault', // Onix
 96:'Hypnosis/Mind curl/Pulse/Haunt/Transpose/Starfall/Teleport/Vigil/Mind Burst/Mind bend/Psychic/Vault/Psybeam', // Drowzee
 97:'Hypnosis/Mind bend/Afterworld/Pulse/Teleport/Starfall/Midnight/Eclipse/Mind curl/Transpose/Psychic/Vigil/Mind Burst/Shadow Ball/Vault', // Hypno
 98:'Water Gun/Surf/Bubble/Ferry/Ripple cure/Fortify/Rain Dance/Whirlpool/Bubble Beam/Seaquake/Body Slam/Vault', // Krabby
 99:'Water Gun/Guard crush/Harden/Claw/Rain Dance/Fortify/Surf/Ferry/Ripple cure/Whirlpool/X-Scissor/Hydro Pump/Bubble/Seaquake/Slash/Vault', // Kingler
 100:'Thunderbolt/Static Boost/Thunder Wave/Thunder Shock/Swift/Storm Call/Storm Bolt/Thunder/Magnetic Tug/Vault', // Voltorb
 101:'Thunder/Echo burst/Abyss/Thunder Shock/Storm Bolt/Swift/Thunderbolt/Thunder Wave/Static Boost/Storm Call/Hyper Beam/Magnetic Tug/Vault', // Electrode
 102:'Absorb/Sweet pollen/Vigil/Psybeam/Mind bend/Vine Wall/Starfall/Mind curl/Transpose/Synthesis/Hypnosis/Teleport/Pulse/Nettle net/Mind Burst/Sludge Bomb/Bramble cage/Mega Drain/Elder grove/Vault', // Exeggcute
 103:'Vine Wall/Starfall/Elder grove/Absorb/Psychic/Mind curl/Transpose/Synthesis/Teleport/Pulse/Solar Beam/Nettle net/Vigil/Sweet pollen/Mind Burst/Bramble cage/Mega Drain/Mind bend/Vault', // Exeggutor
 104:'Furrow/Drive/Bonemerang/Mudball/Fault line/Rupture/Iron Tail/Sinkhole/Dig/Dust devil/Dune wind/Sand rush/Earthquake/Vault', // Cubone
 105:'Fault line/Bonemerang/Iron Tail/Mudball/Earthquake/Rupture/Furrow/Sinkhole/Dig/Dust devil/Rock Slide/Dune wind/Sand rush/Vault/Fire Punch', // Marowak
 106:'Palm strike/Seismic drop/Low Kick/Leg sweep/Drive/Second wind/Sky kick/Guard crush/Shockwave/Rupture/Body Slam/Feint/Vault', // Hitmonlee
 107:'Palm strike/Fire Punch/Ice Punch/Thunder Punch/Drive/Sky kick/Guard crush/Shockwave/Rupture/Seismic drop/Low Kick/Feint/Vault', // Hitmonchan
 108:'Tackle/Helping Hand/Vault/Lick/Rest/Wrap/Echo burst/Riptail/Comet tackle/Drive/Stomp/Swift Rush/Fortify/Body Slam', // Lickitung
 109:'Venom pin/Sludge Bomb/Sting/Venom Jet/Ambush/Thunderbolt/Antidote/Toxic rain/Caustic mist/Fever/Black bloom/Acid pool/Vault', // Koffing
 110:'Toxic rain/Acid pool/Haunt/Sting/Venom Jet/Ambush/Venom pin/Sludge Bomb/Antidote/Caustic mist/Flamethrower/Fever/Black bloom/Vault', // Weezing
 111:'Horn Attack/Rock Wall/Furrow/Mudball/Rock Slide/Rupture/Fortify/Slate chip/Stomp/Flint/Sinkhole/Rock Tomb/Dig/Rock Throw/Dust devil/Grit/Dune wind/Crystal spike/Sand rush/Fault line/Monolith/Earthquake/Vault', // Rhyhorn
 112:'Monolith/Rock Throw/Rupture/Flint/Fortify/Furrow/Slate chip/Horn Attack/Rock Wall/Mudball/Iron Tail/Sinkhole/Rock Tomb/Dig/Dust devil/Thunder Punch/Grit/Dune wind/Crystal spike/Sand rush/Rock Slide/Fault line/Earthquake/Vault', // Rhydon
 113:'Soft-Boiled/Chorus/Sing/Dewdrop/Drive/Helping Hand/Tackle/Vault/Psychic/Rest/Body Slam/Echo burst/Riptail/Comet tackle/Swift Rush/Fortify', // Chansey
 114:'Vine Wall/Vine Whip/Nettle net/Absorb/Synthesis/Sweet pollen/Bramble cage/Mega Drain/Elder grove/Sleep Powder/Solar Beam/Vault', // Tangela
 115:'Drive/Swift Rush/Helping Hand/Tackle/Fortify/Vault/Body Slam/Rest/Stomp/Echo burst/Fire Punch/Riptail/Comet tackle', // Kangaskhan
 116:'Water Gun/Surf/Bubble/Whirlpool/Ripple cure/Fortify/Rain Dance/Bubble Beam/Hydro Pump/Seaquake/Ice Beam/Vault', // Horsea
 117:'Hydro Pump/Whirlpool/Dragon Stream/Bubble/Rain Dance/Fortify/Water Gun/Surf/Ferry/Ripple cure/Ice Beam/Seaquake/Waterfall/Vault', // Seadra
 118:'Horn Attack/Ripple cure/Ferry/Water Gun/Whirlpool/Fortify/Surf/Rain Dance/Hydro Pump/Seaquake/Peck/Vault/Waterfall', // Goldeen
 119:'Waterfall/Rain Dance/Ripple cure/Horn Attack/Hydro Pump/Fortify/Surf/Ferry/Whirlpool/Seaquake/Water Gun/Vault/Peck', // Seaking
 120:'Water Gun/Whirlpool/Rain Dance/Recover/Fortify/Surf/Ferry/Ripple cure/Hydro Pump/Seaquake/Swift/Vault/Ice Beam', // Staryu
 121:'Starfall/Surf/Teleport/Pulse/Fortify/Water Gun/Mind curl/Transpose/Ferry/Ripple cure/Recover/Rain Dance/Vigil/Whirlpool/Mind Burst/Psychic/Hydro Pump/Ice Beam/Mind bend/Seaquake/Vault', // Starmie
 122:'Transpose/Rock Wall/Mind bend/Pulse/Glimmer/Starfall/Chorus/Mind curl/Psychic/Teleport/Psybeam/Charm/Dewdrop/Vigil/Mind Burst/Thunder Punch/Pixie ring/Moonbeam/Stardust/Dawn chorus/Vault', // Mr. Mime
 123:'Slash/Pinion/Chitin charge/Nip/Tailwind/X-Scissor/Colony/Feather/Nectar sip/Web trap/Wind shear/Wing Attack/Cyclone/Swarm/Skyfall/Feint/Vault', // Scyther
 124:'Winter hush/Sing/Snowdrift/Rime/Teleport/Starfall/Frost shard/Mind curl/Transpose/Ice rampart/Ice Punch/Pulse/Hail/Vigil/Bladesleet/Psychic/Mind Burst/Calving/Mind bend/Blizzard/Ice Beam/Vault', // Jynx
 125:'Thunderbolt/Thunder Punch/Storm Call/Thunder/Static Boost/Low Kick/Thunder Shock/Thunder Wave/Quick Attack/Storm Bolt/Ice Punch/Magnetic Tug/Vault', // Electabuzz
 126:'Flamethrower/Ember/Flame Burst/Fire Punch/Hearthsong/Swift Rush/Fire Spin/Sunstride/Sunny Day/Falling sun/Thunder Punch/Vault/Low Kick', // Magmar
 127:'Shoulder roll/Guard crush/Leg sweep/Nip/Web trap/X-Scissor/String Shot/Harden/Colony/Nectar sip/Body Slam/Chitin charge/Swarm/Feint/Vault', // Pinsir
 128:'Drive/Comet tackle/Earthquake/Tackle/Helping Hand/Vault/Horn Attack/Rest/Stomp/Echo burst/Body Slam/Riptail/Swift Rush/Fortify', // Tauros
 129:'Splash/Flail/Vault/Tackle/Fortify/Swift Rush', // Magikarp
 130:'Hydro Pump/Dragon Breath/Waterfall/Bite/Skyfall/Fortify/Hyper Beam/Water Gun/Ice Beam/Surf/Iron Tail/Ripple cure/Feather/Rain Dance/Air lift/Whirlpool/Wind shear/Pinion/Cyclone/Seaquake/Vault', // Gyarados
 131:'Ferry/Surf/Frost shard/Rime/Fortify/Starfall/Water Gun/Snowdrift/Ripple cure/Ice rampart/Ice Beam/Rain Dance/Hail/Whirlpool/Bladesleet/Body Slam/Hydro Pump/Calving/Sing/Winter hush/Seaquake/Blizzard/Vault', // Lapras
 132:'Transform', // Ditto
 133:'Swift Rush/Quick Attack/Helping Hand/Tackle/Vault/Bite/Rest/Echo burst/Riptail/Comet tackle/Swift/Drive/Fortify/Wish', // Eevee
 134:'Ferry/Hydro Pump/Ripple cure/Bubble/Fortify/Water Gun/Surf/Rain Dance/Whirlpool/Seaquake/Ice Beam/Vault/Waterfall/Quick Attack', // Vaporeon
 135:'Thunderbolt/Quick Attack/Storm Bolt/Thunder Shock/Storm Call/Swift/Thunder Wave/Static Boost/Thunder/Magnetic Tug/Vault', // Jolteon
 136:'Sunstride/Falling sun/Sunny Day/Fire Fang/Swift Rush/Ember/Fire Spin/Quick Attack/Hearthsong/Flamethrower/Bite/Vault/Iron Tail', // Flareon
 137:'Tri Attack/Recover/Teleport/Pulse/Drive/Psybeam/Tackle/Vault/Rest/Hyper Beam/Ice Beam/Echo burst/Riptail/Comet tackle/Swift Rush/Fortify', // Porygon
 138:'Slate chip/Grit/Rain Dance/Flint/Bite/Fortify/Water Gun/Rock Wall/Surf/Ferry/Bubble Beam/Rock Tomb/Ripple cure/Rock Throw/Whirlpool/Crystal spike/Hydro Pump/Rock Slide/Monolith/Seaquake/Vault', // Omanyte
 139:'Surf/Rock Wall/Monolith/Water Gun/Seaquake/Fortify/Slate chip/Bite/Flint/Ferry/Ice Beam/Rock Tomb/Ripple cure/Rock Throw/Rain Dance/Grit/Whirlpool/Crystal spike/Hydro Pump/Rock Slide/Vault', // Omastar
 140:'Slate chip/Rock Slide/Hydro Pump/Flint/Water Gun/Fortify/Rock Wall/Surf/Ferry/Rock Tomb/Absorb/Ripple cure/Rock Throw/Rain Dance/Grit/Waterfall/Whirlpool/Crystal spike/Monolith/Seaquake/Vault', // Kabuto
 141:'Nectar sip/Hydro Pump/Guard crush/Claw/Surf/Fortify/Slate chip/Water Gun/Rock Wall/Flint/Slash/Ferry/Rock Tomb/Ripple cure/Rock Throw/X-Scissor/Rain Dance/Grit/Whirlpool/Crystal spike/Waterfall/Rock Slide/Monolith/Seaquake/Feint/Vault', // Kabutops
 142:'Rock Slide/Fly/Wing Attack/Flint/Fortify/Tailwind/Slate chip/Rock Wall/Rock Tomb/Feather/Bite/Rock Throw/Air lift/Grit/Wind shear/Hyper Beam/Crystal spike/Pinion/Cyclone/Monolith/Dragon Breath/Skyfall/Vault', // Aerodactyl
 143:'Rest/Body Slam/Fortify/Tackle/Hyper Beam/Helping Hand/Vault/Ice Punch/Echo burst/Riptail/Comet tackle/Swift Rush', // Snorlax
 144:'Blizzard/Hail/Gust/Rime/Air lift/Starfall/Tailwind/Frost shard/Snowdrift/Fly/Ice Beam/Ice rampart/Feather/Bladesleet/Wind shear/Hyper Beam/Calving/Pinion/Winter hush/Cyclone/Skyfall/Vault', // Articuno
 145:'Storm Call/Thunder/Thunderbolt/Thunder Shock/Wind shear/Tailwind/Drill Peck/Thunder Wave/Fly/Static Boost/Feather/Air lift/Storm Bolt/Pinion/Cyclone/Magnetic Tug/Skyfall/Vault', // Zapdos
 146:'Falling sun/Fly/Sunny Day/Ember/Pinion/Swift Rush/Tailwind/Wing Attack/Gust/Fire Spin/Solar Beam/Sunstride/Feather/Hearthsong/Air lift/Wind shear/Flamethrower/Cyclone/Skyfall/Vault', // Moltres
 147:'Dragon Stream/Thunder/Ferry/Claw/Royal roar/Triplet/Scale rush/Rend/Wyrm song/Sun fang/Wrap/Astral storm/Dragon Breath/Vault/Thunder Wave', // Dratini
 148:'Storm Bolt/Scale rush/Dawn chorus/Claw/Astral storm/Triplet/Dragon Stream/Rend/Wyrm song/Sun fang/Dragon Breath/Royal roar/Ice Beam/Vault/Thunder Wave', // Dragonair
 149:'Astral storm/Royal roar/Fly/Claw/Dragon Breath/Triplet/Tailwind/Dragon Stream/Scale rush/Rend/Hyper Beam/Feather/Wyrm song/Air lift/Sun fang/Thunder Punch/Wind shear/Pinion/Cyclone/Skyfall/Vault', // Dragonite
 150:'Psychic/Starfall/Transpose/Pulse/Midnight/Eclipse/Mind curl/Teleport/Vigil/Mind Burst/Recover/Shadow Ball/Vault/Ice Beam', // Mewtwo
 151:'Transform/Teleport/Dawn chorus/Pulse/Starfall/Mind curl/Transpose/Vigil/Mind Burst/Psychic/Hyper Beam/Mind bend/Soft-Boiled/Vault', // Mew
}
