// Enamel, gold bevels and a stone unique to each Gym. Kept as vectors so
// a pin on the map and a badge in the victory ceremony share the same art.
const dies=[
 // Boulder • three interlocking crystal faces
 ['#e3e4ed','#434a62',
  'M32 5L51 13L58 36L45 55L20 57L6 39L11 16Z',
  'M32 6L24 19L11 16ZM11 16L24 19L15 37L7 39ZM16 37L25 44L20 55ZM32 6L51 14L41 20ZM41 20L58 36L47 37ZM25 44L47 37L44 54Z',
  'M32 8L25 19L13 17M25 19L16 36L25 44L46 38L41 20L25 19M10 39L16 36M25 44L21 53M46 38L54 37M41 20L49 15',
  'M32 23L40 29L34 39L24 33Z'],
 // Cascade • a wave breaking in a drop
 ['#7df9ff','#176ad1',
  'M32 4Q56 28 56 38C56 65 8 65 8 38Q8 28 32 4Z',
  'M32 10Q10 32 12 41Q16 29 27 30L32 10M15 48Q32 60 48 46Q33 53 29 42Z',
  'M11 42C21 24 32 31 32 37Q30 42 26 38C28 48 46 46 52 32',
  'M36 21L42 32L36 38L30 31Z'],
 // Thunder · bolt and circuit
 ["#fff473","#ed8315","M29 5L48 5L39 23H57L19 60L26 37H8Z","M30 8H42L20 31H13ZM34 26H49L26 49Z","M36 10L24 30H40L27 45","M32 24L40 30L31 37L25 31Z"],
 // Rainbow • young leaves around a seed
 ['#bbfa64','#158356',
  'M32 58C18 54 6 43 6 22Q19 21 26 26Q25 14 37 5Q47 15 46 24Q52 21 59 21C59 40 49 52 32 58Z',
  'M32 55L25 33Q18 26 9 25Q14 40 32 55M32 55Q36 30 56 24Q53 41 32 55M32 32L37 9L43 24Z',
  'M32 53L31 35L37 13M31 40L15 30M32 46L51 30',
  'M31 26Q46 37 31 47Q17 37 31 26Z'],
 // Soul · twin hearts
 ["#ffa7c2","#ae2457","M32 58Q6 36 6 21C6 5 24 3 32 16C40 3 58 5 58 21Q58 36 32 58Z","M11 21Q14 5 28 16Q12 17 18 35ZM53 22L33 54L50 32Z","M16 23Q21 14 32 25Q43 14 48 23Q48 34 32 46Q16 34 16 23Z","M32 24L40 32L32 41L24 32Z"],
 // Marsh · psychic lens
 ["#ffe483","#b46619","M32 4A28 28 0 1 1 31.99 4Z","M12 34Q16 12 35 10L29 16Q23 15 12 34Z","M15 32Q32 9 49 32Q32 55 15 32ZM32 13V20M32 44V51","M32 22A10 10 0 1 0 32.01 22Z"],
 // Volcano • fire over a coal
 ['#ffae3e','#da3123',
  'M31 59C12 55 3 40 13 19Q15 28 20 27Q30 18 27 4Q44 10 45 26L52 19Q64 44 42 56Z',
  'M14 28Q18 43 26 31Q34 20 31 10Q41 18 38 34Q32 48 20 51Q11 43 14 28M37 47L52 27Q55 48 37 53Z',
  'M17 39Q26 41 34 24M43 45L49 35',
  'M23 47L32 32L41 47L32 55Z'],
 // Earth · veined jade leaf
 ["#c8fc79","#218451","M8 54Q12 43 10 32Q7 17 28 15L48 5L46 17L58 16L50 30L56 33L39 39L42 45L24 46L14 58Z","M14 39Q6 17 38 15Z","M12 54Q26 31 42 18M23 36L38 35M29 30L26 21","M28 23L36 30L28 39L21 32Z"]
]
export function medal(i,size=56,place='card'){
 const [hi,lo,outline,facets,seams,stone]=dies[i]
 const id='badge-'+place+'-'+i,gem=['#d4eaff','#bffff6','#fb4d33','#ff83ba','#fae2d6','#dd685f','#ffeb83','#e2ffd0'][i]
 return `<svg aria-hidden="true" class="gym-badge" viewBox="0 0 64 64" width="${size}" height="${size}" stroke-linejoin="round" stroke-linecap="round">
 <defs><linearGradient id="${id}" x1="20%" y1="0%" x2="70%" y2="94%"><stop stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
 <linearGradient id="${id}-rim" x1="10%" y1="15%" x2="80%" y2="100%"><stop stop-color="#fff9d2"/><stop offset=".47" stop-color="#ffcc64"/><stop offset=".74" stop-color="#ffeaaa"/><stop offset="1" stop-color="#d88c32"/></linearGradient></defs>
 <path d="${outline}" stroke-width="5" stroke="#6c3a21" fill="#613820" transform="translate(0 1.5)"/>
 <path d="${outline}" stroke-width="3.4" stroke="url(#${id}-rim)" fill="url(#${id})"/>
 <path d="${facets}" fill="#fff" opacity=".42"/>
 <path d="${seams}" stroke="#fff4cd" stroke-width="1.6" fill="none"/>
 <path d="${stone}" stroke="#84511d" stroke-width="4.2"/><path d="${stone}" fill="${gem}" stroke="#fff4cc" stroke-width="2.2"/>
 <path d="${stone}" fill="#fff" opacity=".6" style="transform-box:fill-box;transform-origin:35% 30%;transform:scale(.46)"/></svg>`
}

