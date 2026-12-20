# Pokémon Tactics · The Community League

The Community League is live on [the public beta site](https://ptac.rgbknights.com/). [Update 41](release/Pokemon-Tactics-Update-41.html) uses new move, ability and item tables. See the [player guide](README.md#play-a-friends-challenge) and [release evidence](#10--release-evidence).

Keep campaign missions, existing relationships, reputation, progression, UI guidance and practice modes. Keep deadlines, daily or weekly quests, real-world resets, login streaks and associated rewards out of this release. No additional friendship meters, relationship ranks or personal storylines. Seasonal events, advanced forms, live multiplayer, matchmaking, accounts, ranked services and other previously deferred work remain out of scope. Pokégear provides access to existing characters.

For the current local build, each trainer unlocks Community League by finishing or skipping the four opening lessons. Choose **Game modes → Community League** on the title screen or in the game menu. The title uses the save selected by Continue. Standalone practice does not create a guest profile. The optional city tour and Gym Badges are independent. Older release checks below describe the builds tested at that time.

## 1 · Trainer Cards

A polished Discord-ready PNG shows Trainer name, ID, portrait, title, Badge acquisition order, starter or partner, six featured Pokémon, playtime, Pokédex and Shiny counts, Champion status, organization recognition, battle and Tower records, achievements and selected community Badges. Select background, border, finish, portrait, title and ribbon. Featured partners are independent of the defending team. Profile images have no QR, playable challenge data or embedded team. Create Challenge is a separate action on the profile screen.

| Card tier | Suggested qualification |
| --- | --- |
| Standard | Start a journey |
| Bronze | Eight Badges |
| Silver | Champion |
| Gold | Complete Pokédex |
| Platinum | Major postgame challenges |
| Holographic | Major achievements on the chosen path |

All rewards must be achievable through existing progression, achievements and challenges.

## 2 · Pokégear

Build on Call Professor Oak. Retain contextual combat help and campaign guidance. Add a progress-dependent directory, incoming calls and messages, current invitations and notifications, replies or acceptance where appropriate, history, reusable portraits and navigation respecting travel gates. Use current objectives and actual character availability.

| Contact | Subject |
| --- | --- |
| Oak | Advice and research |
| Nurse Joy | Health and recovery |
| Officer Jenny | Rocket investigations and rescues |
| Bill | Storage and technology |
| Gym Leaders | Tactics, local requests and rematches |
| Rival | Battles and story |
| Mr. Fuji | Pokémon care |

Menu and Pokégear share a count of unread messages. Opening Pokégear takes the player to Inbox when messages are waiting. Mark all read applies only to the current list. It leaves invitations open, keeps replies in History and ignores messages that arrived in another tab afterward. Closed invitations stay visible in History without counting as unread.

Settings → Battle & adventure → Pokégear calls offers Important, Balanced (default) and All updates. Balanced highlights one message per delivery and spaces routine invitations from the same person by campaign progress. A quiet invitation still opens from History. Changing the setting leaves old conversations alone.

Contacts offer questions and requests based on current progress. A referral can lead to another caller’s existing invitation. Thanking someone leaves the offer open. Only accepting or explicitly following work changes the map objective. Track again restores an accepted job without sending another reply.

## 3 · Unified Challenge Cards

One creation, preview, validation, export, import and battle flow covers trainer duels, player Gyms, puzzles, scenarios, rentals, bosses and mirror matches. A single Challenge Card PNG shows a rendered preview of the actual field, Trainer or Gym identity, rules, Badge and team details respecting blind formats. Embed the entire challenge and a visible QR code encoding a compact self-contained URL. No team database. Support file selection, drag and drop, clipboard paste, mobile gallery, QR scanning, direct links and recovery from readable QR when metadata was stripped.

Use stable identifiers within format 2 and check integrity and bounds. The creator’s edition number is independent. Decline format 1 PNGs, links and QR codes before changing the active match, even when the old numbers would happen to be in bounds. Handle unsupported versions, malformed or conflicting payloads safely. Keep private save data, money and inventory out. Treat input as untrusted data. Never execute imported instructions, fetch arbitrary content or silently omit part of a challenge during export.

## 4 · Asynchronous battles

Set the defending team, deployment, format and AI approach. Preserve species, levels, shiny status, moves, natures, individual stats, training, held items, combat traits, formation and strategy. Use existing trainer AI with Balanced, Aggressive, Defensive, Control, Combination and Adaptive preferences. Recipient previews, prepares and plays locally. Support original levels or standardized level 50 as friendly default, two or three active partners, blind preview, mirror, item restrictions and supplied rentals. Retain switching, reserves and energy recovery.

## 5 · Custom Gyms and fields

Configure name, Badge, specialty, opening and outcome dialogue, defenders, rules, weather, lighting, AI and standard or custom field. Share the existing editor's full 11 × 8 grid with heights, terrain, props, architecture, both teams' starts and objectives. Allow asymmetric advantages. Check legal deployment, reachability, interaction, traps, stalemates and reasonable turn limits. Regress the layout with seven empty columns between teams. Shared playtests use the imported two or three active rules. Creator completion is required for puzzles and fixed-team challenges. Preserve normal editor workflows and local drafts.

## 6 · Community Badges

Use predefined shapes, symbols, colors, gems and borders. Separate these from the official eight. Record Gym, Leader, Badge, challenge identity and version, dates, attempts, winning team and best turn count. Display selected Badges on Trainer Cards. Prevent duplicate awards across imports, repeated victories and rematches.

## 7 · Puzzles and scenarios

Predetermine either or both teams, rentals, mirrors, bosses, turn limits and objectives including escort, rescue, defense, survival, control, escape, siege and stealth. Reuse existing engine and editor. Preview win and loss conditions before accepting.

## 8 · Result sharing

Optional Discord-ready result PNG with participants, AI designation, outcome, turns, remaining team, MVP, super-effective and coordinated attacks and any Badge awarded. Challenge Me Back QR is optional and belongs only to an explicitly created reciprocal challenge. Never put one on the Trainer Card.

## 9 · Verification

- Add and run automated tests with every feature. Repeat the existing 2.0 suites. Include actual results, coverage and gaps.
- Trainer progression, styles, Unicode, PNG export, absence of QR and playable metadata, separation of featured and defending teams.
- Contact progression, relevant legal advice, notifications, history, acceptance, routing, deduplication, reloads and uninterrupted Oak access.
- Round trips across all 151 species, Shiny variants, duplicates, parties of one through six, legal moves, all 48 layouts, custom fields, starts, objectives, strategies, active limits, format versions, maximum payloads, invalid input, damaged images and mismatched metadata and QR.
- Exported images, QR-only recovery, resizing and screenshots. Check real Discord round trips only when authorized and available. Report emulation separately.
- Simulate every format with victories, losses, rematches, switches, energy, objectives, invalid maps, timeouts and creator verification.
- Check Badge, statistics and result accuracy, repeated wins and imports, save and resume, isolated active campaign fights, Tower runs and drafts. Imported matches may never grant Pokémon, items, campaign XP, money or reputation or change campaign HP, status or supplies. Separate community achievements.
- Desktop, mobile portrait and landscape, keyboard, touch, accessibility, camera permissions and alternative import routes, offline use and local release build.

## 10 · Release evidence

### Update 41 · The Combat Update

A fresh campaign uses format 4 and separate slots. All newly exported challenges use format 2. Opening a previous card explains why the creator needs to rebuild it. Keep current campaigns, draft teams, Trainer Cards and active matches isolated. Trainer Cards remain pictures with no QR or embedded match.

- Use the [Riverbend Gym PNG](preview/community/Riverbend-Gym.png) or open the [challenge from the player guide](README.md#play-a-friends-challenge). In the revised battle, Eviolite lets Bulbasaur survive the opening. The visiting trainer wins in 19 turns with one coordinated attack and three super-effective hits. Repeated wins still award one Badge.
- Exercise [old cards and damaged images](tests/community-cards.mjs), [old save slots](tests/kanto-beta-upgrade.mjs), [suspended replacement screens](tests/switch-upgrade.mjs) and [local visitors](tests/community-visit.mjs) without loading changes on the public site.

### Live 2.1 evidence before the combat update

The public beta is [Pokémon Tactics 2.1](https://ptac.rgbknights.com/). The [versioned link](https://ptac.rgbknights.com/?v=2.1) is useful when an earlier page preview was cached. The page declares a new 1,200 × 630 image with its own filename and content hash. Do not assume a chat service will replace an existing preview.

| Test | Result |
| --- | --- |
| [Public build](tests/live.mjs) | All 229 files match the hosted candidate after accounting for the hosting service’s injected browser check. Verified anonymous gameplay, a Gym, switching, a forecast, the Pokédex, Sandbox and a reload. |
| [Shared links](tests/sharing.mjs) | The root and versioned addresses returned the new metadata, JPEG and dimensions to requests using Discord, Facebook and X crawler identities. Checked the sitemap and robots file. |
| [Card exports](tests/community-cards.mjs) | Trainer PNG with no QR or match payload. Playable PNG, original and stripped copies, screenshots, 1,280 to 1,600 pixel resizes, JPEG compression and a deliberately conflicting QR. |
| [Match formats](tests/community.test.js) | Round trips covered all 151 species, repeated and Shiny partners, one through six slots, 48 standard layouts, custom terrain and legal moves. Each of the seven formats played a full match. |
| [Creator certification](tests/community-objectives.test.js) | For each of 13 objectives, replayed a genuine victory and a loss. Verified that a shortened or losing solution cannot authorize publication. |
| [Challenge simulations](tests/community-matrix.mjs) | Played 7,488 matches in 122,834 turns across 48 fields, 13 objectives, two active limits and six strategies. Recorded 3,838 wins and 3,650 losses including three timeouts. Replayed 242 cases with identical summaries. |
| [State separation](tests/community-resume.cjs) | Active campaign and Tower matches resumed without campaign changes. Tested editor, saved drafts, creator proof, Pokégear routing, invitation acceptance, replies, history and Oak. |
| [Earlier saves](tests/kanto-backups.mjs) | Restored 128 Kanto checkpoints and replayed the expanded set of 211, including 55 active fights and 20 Tower states. Verified 316 follow-up decisions and checked the six changed Earthquake decisions against the original battles. |
| [Kanto update](tests/kanto-beta-upgrade.mjs) | Switched builds on one test address with the earlier script in cache. The opening enemy attack resolved exactly once. The first player turn, health, positions, supplies, weather and newly pinned trail survived the update and reload in Chromium, Firefox and WebKit. |
| [Phone layouts](tests/kanto-city.cjs) | Open a separate city or route panel on a phone and keep the sidebar on desktop. Checked seven sizes, keyboard and touch, nested menus, return travel, a distant selection and persistence of manual zoom on reload. |
| [Player notifications](tests/kanto-inbox.cjs) | Verified a fifth-slot illness, mixed ailments, healing, unread counts, open and expired invitations, bulk reading and reloads. Checked [mouse hover and keyboard dismissal](tests/kanto-mouse.cjs) separately. |
| [First beta fixes](tests/community-tabs.mjs) | Prevented an old forfeit confirmation in a second tab from erasing newer turns. Verified one attempt, one win and one Badge on the live site. A [PC release check](tests/pc-safety.cjs) also verified that Trainer Card partners retain their identities when a prior slot disappears. |
| [Riverbend Gym](tests/community-river.mjs) | Exported the [original share artwork matchup](preview/community/LIVE_2.1_Riverbend-Gym.png) from a creator victory. In Chromium, WebKit and Firefox, a new guest played the public game from the PNG, a 1,280 px JPEG stripped of metadata and the direct link. Each of the nine 12-turn wins recorded two combinations and three super-effective attacks. Each profile finished with three wins and one Badge. |
| [Visitor flow](tests/community-visit.mjs) | Tested a direct Gym, rematch, reciprocal challenge, keyboard, clipboard, file drop, simulated camera and denied access on the deployed game. |

**Scope of the evidence** — Simulations measure behavior under the test pilots. Use human feedback to judge difficulty. Browser and emulator results do not establish physical-device performance, battery life, Safari behavior, real camera recognition or Discord recompression. No private saves were uploaded and no posts were sent to external chats.
