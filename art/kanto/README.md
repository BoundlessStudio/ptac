# Kanto artwork

[kanto.png](kanto.png) is the regional map. The 24 numbered transparent portraits run from [Professor Oak](01-professor.png) to [Lance](24-dragon.png). The filename order sets each person's portrait slot in a six-column sheet. Check a change against the [cast list](../../src/story.js), dialogue, Pokégear and the small icons.

From the project root, run `node tools/kanto-art.mjs` after changing a master, then `npm run build`. The packer uses shoulder positions in the alpha channel to align portraits and creates both map sizes. The interactive map supplies roads, weather and markers.

## Gameplay recordings

With Chrome and FFmpeg available, run `npm run preview:kanto` after building. The [opening, Route 1 practice and Championship](../../preview/kanto/index.html) use the offline game. The Championship begins from an earned Squirtle save. The four starter portraits, moves and battle effects come from gameplay.

Run `npm run test:previews` to decode the movies, check the current move list and test the gallery with touch and keyboard. Use `npm run guide:fields` to refresh the [location views](../../preview/kanto/field-review.html), including places that share a battlefield.
