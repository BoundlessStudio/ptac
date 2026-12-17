# Field art

These PNGs are the current ImageGen artwork masters. The game uses WebP copies under `assets`. Earlier map and cast art is retained in the parent folder.

## Cast

[Dialogue portraits](cast.png) form a four-column by three-row sheet, read left to right. [The cast list](../../src/story.js) and [portrait placement](../../src/journey.js) use the same order.

| First | Second | Third | Fourth |
| --- | --- | --- | --- |
| Aster | Maris | Tor | Yara |
| Sol | Neve | Iris | Cael |
| Tamsin | Ren | Oren | Dame Vey |

The original costumes, silhouettes and color identities carry through. Shaded forms, directional highlights, painted edges and high-contrast eyes keep expressions readable beside the game's Pokémon portraits. The game supplies the frames, dialogue and names.

## Atlas

[Day](atlas.png) and [night](atlas-night.png) use the same coastline, islands and centers of interest. Keep the atlas free of text, pins and roads that would duplicate the interactive layer. The game changes the route overlay, badge seals, local time and player position. `atlasPoints` sets the controls and `atlasFocus` centers the scenic previews independently. The [artwork test](../../tests/artwork.cjs) verifies map selection, portrait slots, light changes and mobile layout.

## Motion

The battle effects use Three.js geometry and the supplied models' original animation rigs. To capture their motion, run `npm run build` and then `node tools/tactics-reel.cjs` from the game root with Chrome and FFmpeg available. The preview uses the game's slower 0.7× setting during the River lesson. Its music and effects are rendered from the same synthesizer as the game.

