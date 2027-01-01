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
function showRecovery(){
 const by=id=>document.getElementById(id);
 window.roomMusic?.haltForRenderer();
 document.body.classList.remove('compatible');
 by('sourceGate').hidden=by('musicPanel').hidden=by('progress').hidden=true;
 by('musicToggle').disabled=by('playToggle').disabled=true;
 by('loading').hidden=false;
 by('loadText').textContent=safe?'Player unavailable. ':'Full player unavailable. ';
 const link=by('loading').querySelector('a');
 link.classList.remove('test-only');
 if(safe){
  const url=new URL(location.href);url.searchParams.delete('safe');
  link.href=url.href;link.textContent='Full player';
 }
 by('retry').hidden=false;by('retry').onclick=()=>location.reload();
}
if(safe){
 try{(await import('./festival/compatible.mjs?v=solstice44')).start()}
 catch(e){console.error(e);showRecovery()}
}else{
 try{await import('./engine/scene.js?v=optics3')}
 catch(e){console.error(e);if(!recoverWindowsImport())showRecovery()}
}
