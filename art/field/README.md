# First campaign art archive

These are the original map and portrait sheets. The Kanto build uses [the region illustration and 24 portraits in art/kanto](../kanto/README.md).

## Cast

[Dialogue portraits](cast.png) form a four-column by three-row sheet, read left to right. These historical slots belong to the first campaign. The Kanto portrait sheet uses six columns.

| First | Second | Third | Fourth |
| --- | --- | --- | --- |
| Aster | Maris | Tor | Yara |
| Sol | Neve | Iris | Cael |
| Tamsin | Ren | Oren | Dame Vey |

The original costumes, silhouettes and color identities carry through. Shaded forms, directional highlights, painted edges and high-contrast eyes keep expressions readable beside the game's Pokémon portraits. The game supplies the frames, dialogue and names.

## Atlas

[Day](atlas.png) and [night](atlas-night.png) use the same coastline, islands and centers of interest. Keep the atlas free of text, pins and roads that would duplicate the interactive layer. The game changes the route overlay, badge seals, local time and player position. `atlasPoints` sets the controls and `atlasFocus` centers the scenic previews independently. The [artwork test](../../tests/artwork.cjs) verifies map selection, portrait slots, light changes and mobile layout.

## Motion

The [original recordings](../../preview/history/index.html) used the first campaign's synthesizer and River lesson. For Kanto, use the [current capture instructions](../kanto/README.md).

