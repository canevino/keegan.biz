// Three measured yarn harmonies; role identities retain source footage assignment.
export const NIGHT_PALETTES=Object.freeze({
  midnight:Object.freeze(['101b31','d49386','95b3d4','dfb96e','78b5a1','f0dfb5']),
  gala:Object.freeze(['171d2c','c77763','a6b7c9','daa456','759885','f3e5ca']),
  emerald:Object.freeze(['112821','cf927e','92c0c9','e0b96d','8cb9a2','f3e3c1'])
});
export const nightPalette=id=>NIGHT_PALETTES[id]||NIGHT_PALETTES.midnight;
export const yearPalette=id=>{let p=nightPalette(id);return [p[0],p[4],p[5],p[3],p[1],p[2]];};

export const countdownPalette=id=>{let p=yearPalette(id);p[2]='f8ebce';p[3]='e5a747';return p;};
