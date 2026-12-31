// Keep existing optical impact on its leased bass choice when present.
// For a currently leased raster/print lead or support, recover a lost phrase-scale
// impact with modest headroom. No effect nomination, cue creation, or clocks.
const safePrint=new Set([4,7,8,27,28,30,37]);
export function opticalImpactRole(assigned,phrase,enabled,active){
 if(active(assigned)||!enabled)return {k:assigned,scale:.84};
 if(phrase.pending)return null;
 for(const k of [phrase.lead,...phrase.support])if(safePrint.has(k)&&active(k))return {k,scale:.44};
 return null;
}
