# Kanto art direction

## Scenery

The game draws its terrain, battle pieces and silhouettes in 3D. A painted background sets the distant horizon outside each field. The [field settings](../../src/kanto/field-sites.js) pick a backdrop, building set and surface treatment using the location and encounter. The [landmarks](../../src/kanto/scenery.js) and [materials](../../src/kanto/field-materials.js) are built in the renderer. Each landmark sits outside the combat grid.

## Backdrop production

I made these nine landscape images with the built-in imagegen tool. Each used the [existing backdrop](../../assets/crown.webp) from the supplied project for framing and atmosphere. The first prompt paragraph below was followed by the location paragraph for each image. The full-bleed originals were converted to WebP at quality 90 for the game.

### Shared prompt

> Edit the attached 16:9 wide tactical-game sky painting into a replacement backdrop for a different region. Use the attached image only for the composition and quality of atmospheric depth. Match the rich painted, high-end Japanese anime environmental art and luminous aerial perspective of that image. Replace every trace of castles, towers with spires, Gothic arches, fantasy ruins, crystals, magic swirls and floating objects. Keep the edge-weighted composition and sweeping negative space. The game will float a 3D playfield on top of this picture, so keep the middle CLEAR and quiet. Silhouettes concentrated in the upper left, upper right and top quarter, minimal visual noise in the center and entire lower half, which dissolves softly into deeper tinted haze down to the very bottom. Full bleed 16:9 landscape background layer, no foreground, no platforms, no game board, no frame, no characters, no lettering or numbers, no interface, no watermarks.

### [sky-indigo.webp](../../assets/sky-indigo.webp)

> Paint the inside of an immense open-roof Japanese championship stadium on a high mountain plateau in late afternoon. Confident, contemporary 1990s retrofuturistic sports architecture. A huge glinting crescent of curved stands around the top edge seen from high in the arena, broad confident bands of deep indigo and ivory and fine golden trim, banks of tiny warm stadium lights, eight small colored sports pennants hanging from the rim. Stands in deep blue with pinpricks of warm color for the distant crowd. Leave a wide center opening onto an epic vista of blue peaks lit by apricot sunshine and towering white cumulus in a rich blue sky. Layered soft blue haze below the stands fades to deep indigo at the bottom corners. The center and bottom two-thirds are an open airy bowl of diffuse mist. No stadium floor or playing pitch anywhere.

### [sky-saffron.webp](../../assets/sky-saffron.webp)

> Replace the entire backdrop with the airy high-level skyline of a bustling, welcoming Japanese 1990s retrofuturistic city seen from above. A striking cylindrical blue glass office skyscraper with an ivory rooftop communications mast catches the sun at the upper left. Blue-green glass terraces, rooftop gardens, orange awnings, rounded cream office towers, an elevated monorail with a small white train in the distance upper right. Sunlit foothills beyond the city in the upper center, luminous blue midday sky and puffy white clouds. Buildings in the top third and far edges only. Bright atmosphere dissolving into pale cyan aerial haze, darker slate-blue cloud shadow at the bottom. Elegant, memorable, inviting.

### [sky-silph.webp](../../assets/sky-silph.webp)

> Paint a bright high-tech Japanese office atrium viewed from high up across a sunlit indoor space, optimistic 1990s near-future architecture. The atrium is enormous and open. In the high distant ceiling are long skylights above broad ivory balcony bands curving along the top corners, punctuated by pairs of blue glass elevator shafts, potted shrubs, keycard doors, teal handrails and a few tiny amber lights. Hints of a modern city skyline through the enormous blue windows at the upper center. Clean pearl ivory, cobalt and aquamarine. Let turquoise atmospheric haze conceal all floors and cover the whole middle of the atrium, fading to dusky blue at bottom. Crisp small detail at upper edges only. No central feature.

### [sky-turbine.webp](../../assets/sky-turbine.webp)

> A cavernous hydroelectric turbine hall, a charming 1990s near-future Japanese industrial anime painting. In the upper left and right silhouetted banks of enormous vertically ribbed muted cobalt generators, golden-orange busbars and pipes, spiral insulators and yellow safety-rail catwalks, small warm indicator lights. Tall industrial clerestory windows shine cool cyan light across the top into the vast open air below. The middle and all lower layers are swallowed in quiet luminous soft blue-gray steam, fading to deep rich petrol blue at the bottom edge. Readable, graphic, inviting. No outdoor scenery, no towers or signs.

### [sky-lantern.webp](../../assets/sky-lantern.webp)

> Paint the reverent interior of a vast quiet Japanese memorial hall seen from high inside a mountain sanctuary. Lavender and lilac shafts of morning light fall through long rows of tall translucent shoji lattice windows and dark plum wooden columns high at the top, to either side. A few tiny glowing amber paper lanterns, low rows of rounded gray memorial tablets and white flower offerings in the far left and right margins only. Silhouettes of roof beams along the very top. The air in the middle is pale wisteria mist descending to muted deep aubergine at the bottom, with soft warm light points dying away in the distance. Serene and hopeful. No ghosts, no religion symbols or text, no outdoor buildings.

### [sky-burrow.webp](../../assets/sky-burrow.webp)

> Paint a warm earthen sandstone cavern from inside, looking down into a huge open chamber. Beautiful terraced ochre and cinnamon rock strata arch over a scattering of rounded dark tunnel mouths dug into the cliff sides high at the left, right and top edge. Natural wide round rock formations and warm sunbeams from small cracks overhead through amber dust, with occasional tiny warm miners' lamps on rough wooden support beams on the distant ledges. Ancient sediments in curved layers. Lower half and center fade into smooth luminous dusty air, warm apricot to soft muted brown-violet shadow. No outside landscape. No vegetation or crystals. Luminous and inviting, no large foreground features.

### [sky-headland.webp](../../assets/sky-headland.webp)

> Paint an expansive aerial view of a bright Japanese island chain on the ocean. Warm summer sunshine, gentle ripples of deep turquoise, silver sunlight sparkling across breakers and pale blue currents among green rocky islets along the upper LEFT edge. A small pair of arched offshore rocks with pale icy blue limestone caves and surf foaming around their base on the FAR RIGHT, one tiny boat far on the horizon. The golden sunlight falls from the upper left of a richly blue sky with towering cumulus above a level sea horizon near the top. The water below is peaceful, gently textured and falls away into turquoise marine haze, deep soft rich sea blue at the bottom. No buildings or foreground beach.

### [sky-greenway.webp](../../assets/sky-greenway.webp)

> Paint a gorgeous warm sunny morning over green hills in the Japanese countryside. In the upper left a small distant friendly hillside village of white stucco houses with steep vermilion tile roofs, a friendly white-and-aquamarine research laboratory with a small white satellite dish, and neat farm plots. At far upper right, lush sunlit green woodland and a thin winding river, with one red-roofed house. Beyond the hills a chain of distant blue mountains, big white cumulus against an azure sky, a low warm golden sun through the hills. A soft vista, emerald and golden-green in the upper corners, falling away to fresh pale blue atmospheric mist in the center and cool lake blue at the bottom. No medieval buildings or windmills.

### [sky-ridge.webp](../../assets/sky-ridge.webp)

> Paint an aerial view of the craggy foothills surrounding a rocky Japanese alpine pass. On the far upper left a large pale sandstone quarry carved into steep ochre and rust red mountain layers. Small scale hints of mining equipment, one distant ochre excavator and a tiny wooden mine entrance. On the far right, broken warm granite cliffs with a few windswept green pines, a little red metal truss bridge spanning a narrow gorge. Range of high mountains receding toward a soft clear blue sky across the top. Warm golden afternoon sunlight highlights the upper rim and shafts of light fill the lower part with soft dust and amber mist, gradually deepening to subdued slate mauve at the bottom. No fantasy buildings.
