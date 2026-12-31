/* SPDX-License-Identifier: AGPL-3.0-only
 * Existing source registry; no new source assets or inferred identity. */
export const legacyStudyPins=Object.freeze(Object.fromEntries(Object.entries({"panel":{"bytes":486000,"count":54000,"sha256":"8efc3867f1d71b2dfb6535da3ad4165021260910d78019bc6fd70f94e86bd618"},"telegraph":{"bytes":486000,"count":54000,"sha256":"3b96ca6e7b9208966e329b2050de7a4d76685f3ec4f74914527d60bcae61742d"},"orchid":{"bytes":486000,"count":54000,"sha256":"5c192deb825fb970ce3529a656ab191e563d84764fb4c39b9a41675ce0c50f40"},"chair":{"bytes":486000,"count":54000,"sha256":"967bf9ddf35ae66f64099aaf8e19f94327e7fd39f9e69191e2845f876829bf1b"},"vase":{"bytes":486000,"count":54000,"sha256":"710ed998b805232a1ea439851fbb1bc2bc51637960fdce02d769cdc6eaf5aabf"},"shell":{"bytes":486000,"count":54000,"sha256":"4abd95fc89d285a1af96121612da2253c92c7f2ccff78e41e915fc207cdbe7d1"},"coral":{"bytes":486000,"count":54000,"sha256":"7de9fc493458ff525246ce3a133c44072fc50f4aec02a966b3fdd823e589b19f"},"fossil":{"bytes":486000,"count":54000,"sha256":"a8b51c8826c9f323b2198c782dcba786bf144534d4c97202e8f82496f3711de2"},"refrigerator":{"bytes":486000,"count":54000,"sha256":"b8309d31898dbe9ecaba3e9b10d41f54255c59143fceb4b6371b0eb6a124917b"},"mansion":{"bytes":864000,"count":96000,"sha256":"2144c6a7b783b513743bba3e815f34f0f2d35a5491a9c1886a6ea7bfd635bfd6"}}).map(([k,p])=>[k,Object.freeze(p)])));
export async function authenticateLegacyStudy(name,response){
 const pin=Object.hasOwn(legacyStudyPins,name)?legacyStudyPins[name]:null;
 if(!pin||!response?.ok||!response.body||typeof crypto?.subtle?.digest!=='function')throw Error('Study source unavailable: '+name);
 // Fixed bound, do not allocate arbitrary response lengths or trust Content-Length.
 const reader=response.body.getReader(),out=new Uint8Array(pin.bytes);let at=0;
 for(;;){const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array)||value.length>out.length-at){await reader.cancel();throw Error('Study source size mismatch: '+name);}out.set(value,at);at+=value.length;}
 if(at!==out.length||out.length!==pin.count*9)throw Error('Study source count mismatch: '+name);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',out)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==pin.sha256)throw Error('Study source integrity mismatch: '+name);
 return new DataView(out.buffer);
}
