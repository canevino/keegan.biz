/* SPDX-License-Identifier: AGPL-3.0-only */
// The show is opt-in by path, never by a query flag, a hash or the date.
export function isNyeRoute(pathname){
 return ['/splat/nye','/splat/nye/','/splat/nye/index.html'].includes(pathname);
}
export function rootFallbackURL(href){
 try{
  const u=new URL(href);
  if(!isNyeRoute(u.pathname)&&!['/splat/','/splat/index.html'].includes(u.pathname))return null;
  if(u.searchParams.has('safe')||u.searchParams.has('test'))return null;
  u.searchParams.set('safe','1');
  return u.href;
 }catch{return null;}
}
export function graphicsFallbackError(error){const text=String(error?.message||error||'');return /GPU allocation failed|exceeds GPU|GPU texture limit is too small|out of memory|WebGL2 is unavailable|WebGL shader compilation failed|WebGL program link failed|Unsafe upload state|Graphics context lost|Effect (?:texture|framebuffer) allocation failed|Effect framebuffer incomplete|Visual (?:texture|framebuffer|buffer) allocation failed|Subject (?:buffer|history) allocation failed|Invalid draw state|Frame submission failed/i.test(text);}
