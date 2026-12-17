import {isBerry} from './berries.js'

// The three fruit silhouettes stay distinct in the Bag, a partner’s
// held-item slot and the battle summary, even at twenty pixels.
const fruit={
 'Sitrus Berry':`<path d="M14 9Q9 7 7 12C3 18 4 23 10 27Q17 31 24 26Q30 20 23 14L19 10Z" fill="#f5ac35"/>
  <path d="M12 10C20 7 29 20 22 24Q14 30 7 21Q3 13 12 10" fill="#ffdb57" stroke="none"/>
  <path d="M8 17Q11 11 16 12Q11 11 9 12Z" fill="#fff8bb" stroke="none"/>
  <g fill="#cc7c23" stroke="none"><circle cx="19" cy="18" r="1.8"/><circle cx="22.5" cy="21" r="1.1"/><circle cx="16.5" cy="23" r="1.25"/></g>`,
 'Lum Berry':`<path d="M13 9Q5 10 4 18Q4 27 13 28Q22 31 27 22Q30 10 18 9Z" fill="#48a866"/>
  <path d="M13 10Q5 11 5 19Q7 25 16 24Q24 23 24 15Q23 9 13 10" fill="#97de69" stroke="none"/>
  <path d="M9 15Q12 12 15 13" stroke="#e7ffbf" fill="none" stroke-width="2.8"/>
  <path d="M11 22Q15 25 20 20M22 20L25 16" stroke="#e0ed83" fill="none" stroke-width="1.7"/>`,
 'Leppa Berry':`<path d="M15 11Q8 6 4 14C1 20 9 30 15 27Q23 32 28 18Q29 8 19 9Z" fill="#bb3540"/>
  <path d="M15 12Q7 7 5 15C3 22 16 26 23 21C28 16 26 8 20 10Z" fill="#ff654c" stroke="none"/>
  <path d="M16 14Q16 19 23 16Q25 20 20 24Q14 23 16 14" fill="#ffae46" stroke="none"/>
  <path d="M7 16Q8 12 11 13" fill="none" stroke="#ffdfc3" stroke-width="2.7"/>`
}
export function berryIcon(name,size=24){
 if(!isBerry(name))return ''
 return `<svg class="berry-art" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 32 32" stroke="#532d32" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
  ${fruit[name]}
  <path d="M16 11Q17 6 6 3Q7 11 16 11Z" fill="#6bc668" stroke="#164d46"/>
  <path d="M15 11Q17 2 26 3Q23 12 15 11Z" fill="#b1d85c" stroke="#164d46"/>
  <path d="M16 11L21 7M15 10L10 7" fill="none" stroke="#2c794a" stroke-width="1.3"/>
  </svg>`
}

