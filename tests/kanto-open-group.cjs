// Walk through the same map and location controls that players use.
// Never force a click or open a group by writing its DOM state. Dialogs
// and the world menu intentionally share a few actions.
const grouped=/^(centre|rest|shop|gyms|team:box|reminder|department|discoveries|fieldMedicine|rescueCall|familyStudy|visitFuji|visitLab|destinations:fly|explore|showTrail|mission:.+|local:.+|go:.+:(?:dig|teleport)|oakTrip|birdNote|leagueDesk)$/
const onMap=/^(destinations|mapLegend|atlasZoom:.+|hubPlaces|pin:.+)$/
module.exports=async function reveal(page,key,touch=false){
 if(!grouped.test(key)&&!onMap.test(key)&&!['team','modes','oak'].includes(key))return key
 const target='[data-act="'+key+'"]'
 if(await page.locator(target+':visible').count()||!await page.locator('.k-world:visible').count())return key
 const press=el=>touch?el.tap():el.click()
 const nav=k=>press(page.locator('[data-act="'+k+'"]:visible').last())
 if(key==='team')return 'partyHome'
 if(key==='oak'){
  await nav('club:enter:gear')
  return 'club:oak'
 }
 if(key==='modes')await nav('menu')
 if(onMap.test(key)&&await page.locator('.k-local:visible').count())await nav('hubMap')
 if(await page.locator('.k-split:not(.k-local) #k-hub-groups '+target).count())await nav('hubLocation')
 const opener=page.locator('.k-fold:not([open]):has('+target+') > summary').first()
 if(await opener.count()){
  await press(opener)
  await page.locator(target+':visible').last().waitFor({timeout:5000})
 }
 return key
}
