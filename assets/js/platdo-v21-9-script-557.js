
/* PLATDO City: Sandbox and online rooms are separate games (V10.7). Game only. V19.6: Story was taken out at the owner's
 * request (its menu entries, save slot, twelve missions and four contacts); a story mode will be made later. Where each
 * rule lives:
 * - Saves: Sandbox has its own save slot (economy.js SaveManager 'sandbox'), and an online character lives on the room's
 *   host (city-sandbox-save.cjs). Nothing is copied between them: a new game only reuses the look of its own last save
 *   (rememberedCityIdentity), and a new online character is the plain guy or girl in the starter clothes (world.cjs).
 * - Sandbox is the free mode: you choose the money you start with ($10,000 to $10,000,000), Sandbox tools add more,
 *   and every house and the mansion is open without buying it (this file switches the mansion on; the houses are in
 *   city-house-life.js and city-house-look.js). Buying a home there only makes it a home you can start at.
 * - Online is earned: $100,000 and a red scooter (world.cjs ONLINE), jobs, and its own homes and vehicles. */
(function(root){'use strict';
const arm=()=>{try{root.CityMansion?.openInSandbox?.(true);}catch(_){}};
arm();root.addEventListener?.('platdo:ready',arm,{once:true});root.addEventListener?.('platdo:citymodechange',arm);
// which game a simulation belongs to: 'online' or 'sandbox'
function of(sim){return sim?.onlineRoom?'online':'sandbox';}
root.CityModes={of,arm};
})(typeof globalThis!=='undefined'?globalThis:this);
