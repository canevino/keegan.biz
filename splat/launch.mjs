import {rootFallbackURL} from './engine/root-fallback-policy.mjs?v=solstice35';
const params=new URLSearchParams(location.search);
const safe=params.get('safe')==='1';
// Only the public, automatic player may switch modes. Keep explicit full
// and Advanced/standalone requests intact; never re-enter fallback on failure.
function recoverWindowsImport(){
 if(!/Windows/i.test(navigator.userAgent))return false;
 const next=rootFallbackURL(location.href);if(!next)return false;
 location.replace(next);
 return true;
}
if(safe){
 try{(await import('./festival/compatible.mjs?v=solstice39b')).start()}
 catch(e){console.error(e);document.body.classList.remove('compatible');document.getElementById('loadText').textContent='Player unavailable. Reload to try again.'}
}else{
 try{await import('./engine/scene.js?v=solstice38')}
 catch(e){console.error(e);if(!recoverWindowsImport())document.getElementById('loadText').textContent='Full player unavailable. Choose Lightweight player.'}
}
