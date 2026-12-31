const safe=new URLSearchParams(location.search).get('safe')==='1';
if(safe){
 try{(await import('./festival/compatible.mjs?v=solstice11')).start()}
 catch(e){console.error(e);document.body.classList.remove('compatible');document.getElementById('loadText').textContent='Player unavailable. Reload to try again.'}
}else{
 try{await import('./engine/scene.js?v=solstice11')}
 catch(e){console.error(e);document.getElementById('loadText').textContent='Full player unavailable.'}
}
