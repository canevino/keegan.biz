const params=new URLSearchParams(location.search);
const safe=params.get('safe')==='1';
// Only the public, automatic player may switch modes. Keep explicit full
// and Advanced/standalone requests intact; never re-enter fallback on failure.
function recoverWindowsImport(){
 if(params.has('safe')||params.has('test')||!/^\/splat\/(?:index\.html)?$/.test(location.pathname)||!/Windows/i.test(navigator.userAgent))return false;
 const next=new URL(location.href);
 next.searchParams.set('safe','1');
 location.replace(next.href);
 return true;
}
if(safe){
 try{(await import('./festival/compatible.mjs?v=solstice12')).start()}
 catch(e){console.error(e);document.body.classList.remove('compatible');document.getElementById('loadText').textContent='Player unavailable. Reload to try again.'}
}else{
 try{await import('./engine/scene.js?v=solstice12')}
 catch(e){console.error(e);if(!recoverWindowsImport())document.getElementById('loadText').textContent='Full player unavailable. Choose Lightweight player.'}
}
