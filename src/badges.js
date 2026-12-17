// Enamel, gold bevels and a stone unique to each Gym. Kept as vectors so
// a pin on the map and a badge in the victory ceremony share the same art.
const dies=[
 // Seed • young leaves around a seed
 ['#bbfa64','#158356',
  'M32 58C18 54 6 43 6 22Q19 21 26 26Q25 14 37 5Q47 15 46 24Q52 21 59 21C59 40 49 52 32 58Z',
  'M32 55L25 33Q18 26 9 25Q14 40 32 55M32 55Q36 30 56 24Q53 41 32 55M32 32L37 9L43 24Z',
  'M32 53L31 35L37 13M31 40L15 30M32 46L51 30',
  'M31 26Q46 37 31 47Q17 37 31 26Z'],
 // Tide • a wave breaking in a drop
 ['#7df9ff','#176ad1',
  'M32 4Q56 28 56 38C56 65 8 65 8 38Q8 28 32 4Z',
  'M32 10Q10 32 12 41Q16 29 27 30L32 10M15 48Q32 60 48 46Q33 53 29 42Z',
  'M11 42C21 24 32 31 32 37Q30 42 26 38C28 48 46 46 52 32',
  'M36 21L42 32L36 38L30 31Z'],
 // Copper • three interlocking crystal faces
 ['#ffc082','#ad4a21',
  'M32 5L51 13L58 36L45 55L20 57L6 39L11 16Z',
  'M32 6L24 19L11 16ZM11 16L24 19L15 37L7 39ZM16 37L25 44L20 55ZM32 6L51 14L41 20ZM41 20L58 36L47 37ZM25 44L47 37L44 54Z',
  'M32 8L25 19L13 17M25 19L16 36L25 44L46 38L41 20L25 19M10 39L16 36M25 44L21 53M46 38L54 37M41 20L49 15',
  'M32 23L40 29L34 39L24 33Z'],
 // Lantern • suspended lantern and violet wisp
 ['#f0b1ff','#7738b3',
  'M32 4L39 12L54 15L50 24L54 40L42 48L35 49L32 59L29 49L22 48L10 40L14 24L10 15L25 12Z',
  'M32 7L38 15L49 17L34 20L16 17L26 15ZM16 24L22 26L20 41L13 38ZM48 24L42 26L44 41L51 38Z',
  'M14 19Q32 24 50 19M16 42Q32 48 48 42M23 23Q19 33 23 43M41 23Q45 33 41 43',
  'M33 25Q42 39 32 42Q23 39 29 30L31 33Z'],
 // Forge • fire over a coal
 ['#ffae3e','#da3123',
  'M31 59C12 55 3 40 13 19Q15 28 20 27Q30 18 27 4Q44 10 45 26L52 19Q64 44 42 56Z',
  'M14 28Q18 43 26 31Q34 20 31 10Q41 18 38 34Q32 48 20 51Q11 43 14 28M37 47L52 27Q55 48 37 53Z',
  'M17 39Q26 41 34 24M43 45L49 35',
  'M23 47L32 32L41 47L32 55Z'],
 // Frost • six-point snow crystal
 ['#d6ffff','#3396bf',
  'M32 3L41 17L57 17L49 32L57 47L41 47L32 61L23 47L7 47L15 32L7 17L23 17Z',
  'M32 7L32 32L24 19ZM53 20L32 32L40 19ZM53 44L32 32L47 32ZM32 57L32 32L40 46ZM11 44L32 32L24 45ZM11 20L32 32L17 32Z',
  'M32 10V54M13 21L51 43M13 43L51 21',
  'M32 19L43 26V38L32 45L21 38V26Z'],
 // Zephyr • two tall wings
 ['#c9ceff','#5c65ca',
  'M32 56L22 48L13 44L15 40L7 34L11 30L4 13Q24 17 32 29Q39 17 60 8L54 28L57 31L49 40L51 43L41 48Z',
  'M8 17L29 29L31 35L13 28ZM56 14L51 26L34 35L36 29ZM12 34L31 44L17 38ZM52 31L45 39L34 44Z',
  'M12 29L27 36M17 40L27 44M51 27L37 36M46 40L36 44',
  'M32 28L41 39L32 52L23 39Z'],
 // Regent • a crown protecting the river
 ['#ffdd75','#b45c1d',
  'M8 39L4 13L20 24L32 5L44 24L60 13L56 39L50 51L32 58L14 51Z',
  'M9 20L19 28L14 39ZM32 10L32 44L23 27ZM55 20L51 39L45 28ZM13 43Q32 51 51 43L48 48L32 55L17 48Z',
  'M12 41Q32 48 52 41M19 28L23 38M45 28L41 38',
  'M32 18L42 32L32 42L22 32Z']
]
export function medal(i,size=56,place='card'){
 const [hi,lo,outline,facets,seams,stone]=dies[i]
 const id='badge-'+place+'-'+i,gem=i===7?'#ff4058':i===3?'#b9ffef':i===5?'#a8ffff':'#ffda61'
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

