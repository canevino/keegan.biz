// Stitch owns the repeat functions, menu order and labels for both tools.
// Each consumer supplies its own playback state. Scarf always uses stills.
export function createPatterns(isMoving = () => false) {
  const { sin, cos, abs, floor } = Math;
  const fold = (x, n) => abs(x - n * Math.round(x / n));

  // Coordinates are in stitches, with the repeat centered in the swatch.
  const wrap=(v,n)=>((v%n)+n)%n;
  const mod = wrap;
  const { round, hypot, atan2, min, max } = Math;
  // Read each counted row from the heart centre out to the cuff.
  const ring=[
    '1','11','1','11111','1..111','1...11','1...11',
    '111111','122221','111111','',
    '..3333',
    '.333333',
    '33333333111',
    '3333333311111',
    '33333333..11111...11111',
    '33333333...111111112121',
    '3333333..11111111112121',
    '333333.1111111111112121',
    '33333.1111..11111112121',
    '3333.111..1111111112121',
    '333.111.111111111112121',
    '33.111.111..11111112121',
    '3.111.111.1111111111111',
    '..11.111.111.1111',
    '....111.111.111',
    '.......111.111',
    '..........11',
  ];
  // Original five-bit rows. Lowercase descenders use the final two rows.
  const letters=[
    [0,0,14,1,15,17,15], [16,16,30,17,17,17,30],
    [0,0,15,16,16,16,15], [1,1,15,17,17,17,15],
    [0,0,14,17,31,16,14], [6,9,8,30,8,8,8],
    [0,0,15,17,17,17,15,1,14], [16,16,30,17,17,17,17],
    [4,0,12,4,4,4,14], [2,0,6,2,2,2,2,18,12],
    [16,16,18,20,24,20,18], [12,4,4,4,4,4,6],
    [0,0,26,21,21,21,21], [0,0,30,17,17,17,17],
    [0,0,14,17,17,17,14], [0,0,30,17,17,17,30,16,16],
    [0,0,15,17,17,17,15,1,1], [0,0,22,25,16,16,16],
    [0,0,15,16,14,1,30], [8,8,30,8,8,9,6],
    [0,0,17,17,17,17,15], [0,0,17,17,17,10,4],
    [0,0,17,17,21,21,10], [0,0,17,10,4,10,17],
    [0,0,17,17,17,17,15,1,14], [0,0,31,2,4,8,31]
  ];
  const digits=[
    [14,17,19,21,25,17,14], [4,12,4,4,4,4,14],
    [14,17,1,2,4,8,31], [30,1,1,14,1,1,30],
    [2,6,10,18,31,2,2], [31,16,16,30,1,17,14],
    [6,8,16,30,17,17,14], [31,1,2,4,8,8,8],
    [14,17,17,14,17,17,14], [14,17,17,15,1,2,12]
  ];
  // Seven-bit rows for $, €, £, ¥, ₴, ₹.
  const money=[
    [8,62,73,72,62,9,73,62,8],
    [14,17,32,126,32,126,32,17,14],
    [28,34,32,32,124,32,32,66,126],
    [65,65,34,20,127,8,127,8,8],
    [60,66,2,127,24,127,32,66,60],
    [127,4,2,127,2,28,16,8,4]
  ];
  function typeChart(glyphs,bits,x,y,t,cols) {
    const step=bits+2, col=floor(x/step), row=floor(y/11);
    const i=wrap(x,step)-1,j=wrap(y,11)-1;
    if (i<0 || i>=bits || j<0 || j>=9) return 0;
    const n=wrap(row*cols+col,glyphs.length);
    if (!(glyphs[n][j] & (1<<(bits-1-i)))) return 0;
    return isMoving() && n===wrap(floor(t*3),glyphs.length) ? 3 : 1;
  }
  // Paired five-lobed leaves. The dots inside the silhouette are veins.
  const ivyLeaf=[
    '..1.........1',
    '..111.....111',
    '..11111.11111',
    '...111111111',
    '...111111111',
    '..111.111.111',
    '.11111.1.11111',
    '111111111111111',
    '...1111.1111',
    '....111.111',
    '.....11.11',
    '.....11.11',
    '......111',
    '.......1'
  ];
  // Original studies after the motif list at aon-celtic.com/pages/free-cross-stitch.
  // Paint stepped ribbons once. A cleared edge lets the top strand cross
  // the lower one even when both strands use the same yarn.
  function ribbonChart(w,h,draw) {
    const grid=new Uint8Array(w*h);
    function line(ink,r,...points) {
      let [x,y]=points;
      for(let i=2;i<points.length;i+=2) {
        const dx=points[i]-x,dy=points[i+1]-y,n=Math.max(abs(dx),abs(dy),1);
        for(let j=0;j<=n;j++) {
          const u=Math.round(x+j*dx/n),v=Math.round(y+j*dy/n);
          for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++)
            if(a*a+b*b<=r*r+(r===1 ? 1 : 0)) grid[wrap(v+b,h)*w+wrap(u+a,w)]=ink;
        }
        x+=dx; y+=dy;
      }
    }
    function over(ink,...p) {
      const gap=p.slice();
      for(const i of [0,1,p.length-2,p.length-1])
        gap[i]+=Math.sign(p[i<2?i+2:i-2]-p[i]);
      line(0,2,...gap);
      line(ink,1,...p);
    }
    draw(line,over);
    return (x,y,t)=>{
      const c=grid[wrap(y+floor(h/2),h)*w+wrap(x+floor(w/2),w)];
      return c===3 && isMoving() && sin(t+x*.12+y*.08)>.8 ? 1 : c;
    };
  }
  // Original counted suit symbols. A single repeat includes the blank margin.
  function suit(rows) {
    return (x,y,t)=>{
      const row=rows[wrap(y+6,16)];
      if(row?.[fold(x,14)]!=='1') return 0;
      return isMoving() && sin(t+x*.18+y*.12)>.8 ? 3 : 1;
    };
  }
  // Original thread counts. Pick the visible yarn with a two-over-two twill.
  function sett(counts,mirror) {
    const threads=[];
    for(const [ink,n] of counts) threads.push(...Array(n).fill(ink));
    if(mirror) threads.push(...threads.slice().reverse());
    return (x,y,t)=>{
      const a=threads[wrap(x,threads.length)],b=threads[wrap(y,threads.length)];
      const c=wrap(x-y,4)<2 ? a : b;
      return isMoving() && c===3 && sin(t)>.7 ? 1 : c;
    };
  }
  const designs = {
    // Original repeats informed by Ukrainian textiles in the M. F. Sumtsov
    // Kharkiv Historical Museum. Photo references (CC BY 4.0) at
    // https://museum.kh.ua/en/collection/ under the inventory IDs below.
    // tk-144/ photo 5. Alternating flower wheels on a stepped chain.
    'wheel chain'(x,y,t) {
      const u=fold(x,22),v=fold(y,24),a=Math.max(u,v),b=Math.min(u,v);
      if(a<=5 && (b===0 || a===b && a<4 || a+b<=3))
        return a<=1 ? 3 : 1;
      if(u>=9 && v<=2) return 3;
      if(v<=8 && abs(Math.max(0,u-2)+v-9)<=1) return 1;
      return v===10 && u%3===0 ? 2 : 0;
    },
    // tk-2057/ photo 6. Cupped roses and a double picot edge.
    'collar roses'(x,y,t) {
      const u=fold(x,24),v=wrap(y+11,22)-11;
      if(abs(v)>=8) return abs(v)===9 ? 1 : u%4===0 ? 3 : 0;
      if(u>=8 && abs(abs(v)-3)+abs(u-10)<=3) return 1;
      if(u*u+v*v>43) return 0;
      if(v< -1 && u<=2) return v===-6 ? 0 : 3;
      if(v<0) return u>=3 && u<=5 ? 1 : 0;
      const cup=v+Math.round(u*u/8);
      if(cup<=2) return 3;
      if(cup>=4 && cup<=6) return 1;
      return 0;
    },
    // tk-4649/ photo 6. Long-tailed birds on twin rails.
    'perched birds'(x,y,t) {
      const u=wrap(x+10,26),v=wrap(y+12,26);
      if(v===19 || v===22) return 1;
      if(v===5 && u>=1 && u<=3) return 3;
      if((u-6)**2+(v-5)**2<=7) return u===5 && v===4 ? 0 : 1;
      if(u>=5 && u<=8 && v>=6 && v<=10) return 1;
      if((u-10)**2+2*(v-11)**2<=26)
        return v<=11 && u>=9 && u-v<=3 ? 3 : 1;
      if(u>=14 && u<=22 && abs(v-10-floor((u-14)*.8))<=1) return 3;
      if(v>=14 && v<=18 && (u===8 || u===12)) return 1;
      return 0;
    },
    // tk-6156/ photo 5. Paired curls and buds off a horizontal stem.
    'curling fronds'(x,y,t) {
      const u=wrap(x,18),v=fold(y,22);
      if(v===0 || (u<=8 && abs(2*v-u)<=1)) return 1;
      if(abs(u-10)+abs(v-5)<=2) return 3;
      if(u>=12 && u<=17 && v>=2 && v<=8) {
        const d=(u-14)**2+(v-5)**2;
        if(d>=4 && d<=11 && (u>=14 || v>5)) return 1;
      }
      if(u<=5 && abs(v-7)+abs(u-3)<=2) return 3;
      return 0;
    },
    // Original colour studies of Ukrainian rushnyky. Object references:
    // M. F. Sumtsov Kharkiv Historical Museum, museum.kh.ua/en/collection/
    // Photo references CC BY 4.0. No photo, chart or textile design reproduced.
    // tk-5243/ photo 5. Opposing leaf pairs joined at diamond nodes.
    'leaf joints'(x,y,t) {
      const u=wrap(x+8,16)-8,v=fold(y,22),d=abs(u)+v;
      if(d<=3) return d===3 ? 1 : d===1 ? 3 : 0;
      if(v===0) return 1;
      if(v===9) return wrap(x,4)<2 ? 3 : 0;
      const a=abs(u-v);
      if(v<=7 && u>=1 && a<=Math.min(2,v-1,7-v))
        return a===0 && v>2 && v<7 ? 2 : 1;
      return 0;
    },
    // tk-5254/ photo 4. Offset crosses between diagonal stitch pairs.
    'cross stitch rows'(x,y,t) {
      const row=floor((y+5)/10),u=wrap(x+row*7+7,14)-7,v=y-row*10;
      if(abs(u)+abs(v)<=3 && (!u || !v || abs(u)+abs(v)===2)) return 1;
      const slash=wrap(u+(row%2?v:-v),14);
      return abs(v)<=2 && (slash===5 || slash===8) ? 3 : 0;
    },
    // tk-2080/ Rubizhne. Negative-space lattice on an intact knit ground.
    'openwork diamonds'(x,y,t) {
      const u=fold(x,16),v=fold(y,20);
      const d=abs(u+Math.round(v*.8)-8);
      if(d===0) return 0;
      if(d<=2) return 1;
      if(d===3) return (u+v)%2 ? 2 : 0;
      return d>=7 ? 3 : 0;
    },
    // tk-4111/ Dmytrivka. Upright and inverted clusters on a common stem.
    'flower trios'(x,y,t) {
      const col=floor((x+9)/18),u=fold(x,18),v=(wrap(y+12,24)-12)*(col%2?-1:1);
      if(v===0 || (!u && v>0 && v<=8) || (u<=5 && v===u)) return 1;
      const d=Math.min(u+abs(v-8),abs(u-5)+abs(v-5));
      if(d<=3) return d===0 ? 1 : d===3 && (u%5) ? 0 : 3;
      if(v<0 && u>=2 && u<=7 && abs(v+u-1)<=1) return 2;
      return 0;
    },
    // tk-3651/ Scalloped edging with alternating drop lengths.
    'scallop fringe'(x,y,t) {
      const u=fold(x,16),v=wrap(y+10,22),arc=10-Math.round(u*u/9);
      if(v===1 || v===3) return 1;
      if(v===2) return u%2 ? 2 : 0;
      if(v<4) return 0;
      if(v===arc || v===arc+1) return 1;
      if(v<arc) return v===5 && u<=3 ? 3 : 0;
      const tip=fold(x,32)<8 ? 17 : 14;
      if(!u && v<tip) return 1;
      if(u+abs(v-tip)<=2) return 3;
      return u===8 && v<=8 ? 1 : 0;
    },
    // Independently drawn repeats. Page numbers refer to the APL PDFs.
    // T. Teschendorff, Kreuzstich-Muster (1884), H-RM002 p.4.
    'linen cones'(x,y,t) {
      const u=fold(x,18),v=wrap(y+11,24);
      if(v===0 || v===21) return 1;
      if(v===22) return u%3===0 ? 3 : 0;
      if(v<3 || v>19) return 0;
      if(u===0 && v<6) return 1;
      if(v<=14) {
        const width=Math.min(v-4,6,19-v);
        if(u<=width) return u===width || wrap(v+u,4)===0 || wrap(v-u,4)===0 ? 1 : 2;
      }
      if(v===15 && u<=4) return 1;
      if(v>=16 && (u===0 || u===v-15 || u===v-14)) return 3;
      return u>=7 && abs(v-9)+9-u<3 ? 1 : 0;
    },
    // H-RM002 p.7, scattered three-leaf filling. Alternate the stem direction.
    'linen sprigs'(x,y,t) {
      const row=floor((y+6)/12),v=y-12*row;
      const u=wrap(x+7*row+7,14)-7;
      const a=row%2 ? -u : u;
      if(a===v && v>=0 && v<5) return 1;
      if(a===0 || v===0 || (a>0 && v>0)) return 0;
      const d=abs(a)+abs(v);
      if(d<3 || d>7 || Math.max(abs(a),abs(v))>4) return 0;
      return abs(a)===abs(v) && d===4 ? 2 : 1;
    },
    // Stickerei-Muster No. 27 (undated, ca. 1900), C-YS003 p.3.
    'garden pair'(x,y,t) {
      const u=fold(x,36),v=wrap(y+9,20);
      if(v===16) return 1;
      if(v===18) return u%4<2 ? 3 : 0;
      if(u===0 && v>=7 && v<16) return 1;
      if(u+abs(v-5)<=2) return 3;
      if(u<=2 && v===10+u) return 1;
      if(u===4 && v===6) return 1;
      if((u-7)**2+(v-6)**2<=6) return u===6 && v===5 ? 0 : 1;
      if(v>=8 && v<=12 && u>=5+Math.max(0,v-10) && u<=12-abs(v-10))
        return u>=8 && v<=10 ? 3 : 1;
      if(u>=11 && u<=16 && abs(v+u-21)<=1) return 1;
      return (u===8 || u===10) && v>=13 && v<=15 ? 1 : 0;
    },
    // C-YS003 p.9, scalloped arch edging with pendant buds.
    'bud arcade'(x,y,t) {
      const u=fold(x,16),v=wrap(y+8,18);
      if(v===1 || v===15) return 1;
      if(v===0) return u%4===0 ? 1 : 0;
      const arch=3+floor(u*u/8);
      if(v===arch || v===arch+1 || (u===8 && v>10 && v<15)) return 1;
      if(!u && v>=5 && v<=8) return 1;
      if(u+abs(v-10)<=3) return u+abs(v-10)===1 ? 2 : 3;
      return v===13 && u>=5 && u<=6 ? 1 : 0;
    },
    // Dillmont, Motifs for Embroideries, sixth series, plate 2.
    'crossed beads'(x,y,t) {
      const u=fold(x,20),v=fold(y,12);
      if(v===6) return u%2 ? 1 : 0;
      if(u<=4 && v<=3 && u+v<=5) return u===2 && v===1 ? 2 : 3;
      return v<4 && abs(u-8)===v ? 1 : 0;
    },
    // Plate 14, alternating radial and corner fillings.
    'sunburst tiles'(x,y,t) {
      const i=floor((x+10)/20),j=floor((y+10)/20);
      const u=x-20*i,v=y-20*j,r=u*u+v*v;
      if(r>90) return abs(u)===10 || abs(v)===10 ? 1 : 2;
      if((i+j)%2) {
        if(Math.max(u,v)===4 || Math.max(u,v)===5) return 1;
        if(u>2 || v>2) return 0;
        return (u===v || u===1 || v===1 || u===2*v || v===2*u) ? 3 : 0;
      }
      if(r<=5) return 1;
      const angle=Math.atan2(v,u)*8;
      return r<=56 && abs(sin(angle))<.52 ? (cos(angle)>0 ? 1 : 3) : 0;
    },
    // Original counted studies of CC0 textiles, Cleveland Museum of Art.
    // 1961.388, Anatolia. Side borders only, with a jagged dividing line.
    'anatolian border'(x,y,t) {
      const u=fold(x,24),v=fold(y,12);
      if(u>=9) return u+v===12 || (u===12 && v<4) ? 1 : 0;
      if(u===7+fold(y,4)) return 3;
      const d=u+v;
      if(d===5 || d===6) return 1;
      if(d<=2) return isMoving() && sin(t+y*.2)>.6 ? 1 : 3;
      return d===9 ? 2 : 0;
    },
    // 1940.595, Punjab, India. Framed diamonds and triangular edging.
    'phulkari lattice'(x,y,t) {
      const v=fold(y,32);
      if(v===10) return 1;
      if(v>10) return fold(x,10)<=v-11 ? 3 : 2;
      const d=abs(fold(x,16)+fold(y,16)-8);
      if(d<=1) return 1;
      if(d===4) return 3;
      return d>=7 ? (isMoving() && sin(t+x*.16)>.5 ? 3 : 1) : 0;
    },
    // 1925.477, Minangkabau, Sumatra. Fine horizontal brocade bands.
    'sumatran brocade'(x,y,t) {
      const v=fold(y,22),u=fold(x,20);
      if(v===7 || v===10) return 1;
      if(v>7) return wrap(x,4)<2 ? 2 : 0;
      if(u+v===6 || (u>=7 && 10-u+v===3)) return 1;
      if(u+v<=3) return v===0 || u===0 ? 3 : 1;
      if(v===0 && u===10) return 1;
      return v===5 && u>=5 ? (isMoving() && sin(t)>.5 ? 3 : 1) : 0;
    },
    // 2016.89, Shakhrisyabz, Uzbekistan. Staggered flowering sprays.
    'suzani sprays'(x,y,t) {
      const row=floor((y+10)/30),v=y-30*row;
      const u=fold(x+13*row,26),a=Math.max(u,abs(v)),b=Math.min(u,abs(v));
      if(a<=2) return a===2 ? 1 : 2;
      if((a-5)**2+b*b<=6 || (a-4)**2+(b-4)**2<=4)
        return isMoving() && sin(t+row)>.65 ? 1 : 3;
      if(v>=7 && v<=17 && u===0) return 1;
      if(u>=1 && u<=9 && abs(v+u-17)<=Math.min(2,u-1,9-u))
        return v+u===17 ? 1 : 2;
      return 0;
    },
    // 1920.1869, silk fragment, origin uncertain. Octagons and squares.
    'octagon florets'(x,y,t) {
      const u=fold(x,20),v=fold(y,20),a=Math.max(u,v),b=Math.min(u,v);
      if(a+b===14 || (a===10 && b<4)) return 1;
      if(a+b>14) return a+b>=18 ? 3 : 0;
      if(a<=1) return 1;
      if((a-4)**2+b*b<=6)
        return fold(x,40)<10 ? 1 : isMoving() && sin(t)>.7 ? 1 : 3;
      return 0;
    },
    // Colour studies on the knit grid. The twill changes direction at
    // each herringbone break, with the two halves offset by one pick.
    herringbone(x,y) {
      const u=wrap(x,12);
      return wrap(y+(u<6 ? u : 13-u),4)<2 ? 1 : 0;
    },
    houndstooth:sett([[0,4],[1,4]],false),
    'glen check':sett([[0,4],[1,4],[0,4],[1,4],[0,2],[1,2],[0,2],[1,2],
      [3,2],[1,2],[0,2],[1,2]],false),
    windowpane(x,y) {
      return !wrap(x,16) || !wrap(y,24) ? 1 : 0;
    },
    pinstripe(x,y) {
      return !wrap(x,10) && wrap(y,6)!==5 ? 1 : 0;
    },
    birdseye(x,y) {
      const u=fold(x+4*floor(y/5),8),v=abs(wrap(y,5)-2);
      return u+v===2 ? 1 : u+v===0 ? 3 : 0;
    },
    barleycorn(x,y) {
      const v=wrap(y,8),u=fold(x+3*floor(y/8),6);
      return v===0 || v===6 ? (u===0 ? 1 : 0) :
        v===7 ? 0 : u===1 || (v===3 && u===2) ? 1 : 0;
    },
    basketweave(x,y) {
      const horizontal=wrap(floor(x/6)+floor(y/6),2);
      const strand=wrap(horizontal?y:x,6);
      return strand%2 ? 0 : strand===2 ? 3 : 1;
    },
    "shepherd's check"(x,y) {
      const a=wrap(x,16)<8,b=wrap(y,16)<8;
      return (a===b ? a : wrap(x+y,4)<2) ? 1 : 0;
    },
    'flannel plaid':sett([[0,8],[3,2],[0,2],[1,1],[0,3],[2,6],[1,2]],true),
    // Shetland Museum, 1913 pullover. Alternate trees and petal crosses.
    'fair isle grove'(x,y,t) {
      const v=wrap(y,20),u=fold(x,14);
      if(v===0 || v===16) return 1;
      if(v>16) return fold(x,6)+abs(v-18)===1 ? 3 : 0;
      if(fold(x,28)<=7) {
        if(v<2 || v>14) return 0;
        if(v>12) return u===0 ? 1 : 0;
        return u<=floor((v-2)/4)+wrap(v-2,4) ? 1 : 0;
      }
      const d=abs(v-8);
      if(u+d===0) return isMoving() && sin(t)>.5 ? 1 : 3;
      return abs(u-3)+d<=2 || abs(d-3)+u<=2 ? 1 : 0;
    },
    // Original two-tone rose lattice after the Sanquhar traditions
    // documented by Future Museum. Stagger the flower centres.
    'sanquhar rose'(x,y) {
      const u=fold(x+8*floor((y+4)/8),16),v=fold(y,8);
      return u+v===8 || u+v===0 || (u+v===3 && u && v) ||
        (u===2 && v===2) || (u===4 && !v) ? 1 : 0;
    },
    portcullis(x,y) {
      const u=fold(x,20),v=fold(y,24);
      if(v>=10) return v===11 ? 1 : wrap(x,4)<2 ? 3 : 0;
      if(u===9 || v===9) return 0;
      if(u===8 || v===8) return 1;
      return u%4<2 && v%4<2 ? 0 : (u<6 && v<6 ? 3 : 1);
    },
    argyle(x,y) {
      const u=fold(x,20),v=fold(y,28);
      if(abs(7*u-5*v)<4) return 1;
      if(7*u+5*v>=70) return 0;
      return fold(x,40)<=10 ? 3 : 2;
    },
    hearts:suit(['..111','.11111','111111','111111','111111','111111','11111','1111','111','11','1']),
    clubs:suit(['11','111','111','111','11','1.111','111111','111111','111111','1.111','11','111']),
    spades:suit(['1','11','111','1111','11111','111111','111111','111111','11.11','1','11','111']),
    diamonds:suit(['1','11','11','111','1111','11111','11111','1111','111','11','11','1']),
    stars:suit(['1','1','11','11','111111','11111','1111','111','1111','1111','1.111','....1']),
    dots(x,y,t) {
      const u=fold(x+8*floor(y/10),16),v=fold(y-5,10);
      return u*u+v*v<=10 ? (isMoving() && sin(t+y*.2)>.8 ? 3 : 1) : 0;
    },
    tartan:sett([[0,6],[1,2],[0,2],[3,4],[2,2],[1,2]],true),
    'offset plaid':sett([[0,9],[1,1],[0,2],[1,1],[0,3],[2,6],[3,2],[2,4]],false),
    gingham(x,y) {
      return wrap(wrap(x+y,2)?x:y,12)<6 ? 1 : 0;
    },
    'buffalo check':sett([[0,12],[1,12]],false),
    // Ring and arms share one silhouette. Compensate for shorter knit rows.
    'celtic cross'(x,y,t) {
      const u=fold(x,34),v=wrap(y+23,46)-18;
      const h=abs(v)*.75,r=u*u+h*h;
      const shaft=v>=-15 && v<=24 && u<=(v>=21 || v<=-12 ? 4 : 2);
      const arm=u<=13 && abs(v)<=(u>=10 ? 5 : 3);
      if(shaft || arm) {
        if(u+h<2.5) return isMoving() && sin(t)>.5 ? 1 : 3;
        if((u===0 && h>4 && v<21 && v>-12) || (!v && u>4 && u<11)) return 2;
        return 1;
      }
      return r>=56 && r<=105 ? 3 : 0;
    },
    // Independent studies. Met collection IDs identify the source objects.
    // Japanese hemp leaf, Met 53215 (37.14.41). Triangles with radial veins.
    'asanoha'(x,y,t) {
      const row=floor(y/16),v=wrap(y,16),u=fold(x+row*7,14);
      const a=16*u-7*v;
      if(v===0 || abs(a)<=8) return 1;
      const p=a>0 ? 7-u : u,q=a>0 ? v : 16-v;
      return (q>=5 && !p) || (q<=5 && abs(5*p+7*q-35)<=4) ? 3 : 0;
    },
    // Palestinian embroidery, Met 82693. Stepped lozenges in offset rows.
    'stepped lozenges'(x,y,t) {
      const u=fold(x,28),v=fold(y,28);
      const d=abs(floor((u+1)/2)+floor((v+1)/2)-7);
      if(!d) return 1;
      if(d===3 || d===4) return 3;
      return d>=6 ? 1 : 0;
    },
    // Hungarian embroidery, Met 221376. Winding stem with alternating flowers.
    'rosette vine'(x,y,t) {
      const row=floor((x+8)/16),u=fold(x,16);
      const v=(wrap(y+12,24)-12)*(row%2?-1:1);
      const stem=Math.round(5*cos(u*Math.PI/16));
      if(abs(v-stem)<=1 || (!u && v>=-5 && v<=5)) return 1;
      const b=abs(v+5);
      if(u*u+b*b<=3) return 1;
      if((u-3)**2+b*b<=3 || (b-3)**2+u*u<=3 || (u-2)**2+(b-2)**2<=1)
        return isMoving() && sin(t+row)>.7 ? 1 : 3;
      return abs(u-4)+abs(v-u-1)<=2 ? 2 : 0;
    },
    // Wari stepped geometry, Cleveland Museum of Art 1956.84.
    'step frets'(x,y,t) {
      const row=floor(y/16),v=wrap(y,16);
      const u=wrap(row%2?-x:x,20);
      if(v>=14) return 1;
      if(u<8) return v>=10-3*floor(u/2) ? 1 : 0;
      if(v<2 || u>=18) return 0;
      if(v<4 || u>=16 || (v>=10 && u>=10)) return 3;
      return u>=10 && u<14 && v>=6 && v<10 ? 1 : 0;
    },
    // Kente strip organisation, Met 85576. Original alternating block sequence.
    'striped blocks'(x,y,t) {
      const col=floor(x/14),u=wrap(x,14),v=wrap(y+col*12,48);
      if(u===0 || u===13) return 1;
      if(v<12) return v%4<2 ? 1 : 0;
      if(v<24) return u%4<2 ? 3 : 0;
      if(v<36) return (floor(u/3)+floor(v/3))%2 ? 1 : 2;
      return u===6 || u===7 || v===41 || v===42 ? 1 : 3;
    },
    'trefoil knot':ribbonChart(35,64,(line,over)=>{
      for(const flip of [false,true]) {
        const path=(...p)=>p.map((v,i)=>flip && i%2 ? 63-v : v);
        line(1,1,...path(17,3,24,11,24,19,20,24,13,27,3,27,6,18,12,14,22,14,28,18,31,27,21,27,14,24,10,19,10,11,17,3));
        over(3,...path(6,18,12,14,14,14));
        over(3,...path(24,11,24,19));
        over(3,...path(14,24,21,27,23,27));
      }
    }),
    'kells bird':ribbonChart(40,36,(line,over)=>{
      line(3,1,22,21,30,18,34,12,33,7,29,5,25,8,26,12,29,12);
      line(1,2,11,9,11,19,16,25,23,26,34,21);
      line(1,3,10,9,13,9,14,19,19,22);
      line(3,1,3,13,4,9,8,9);
      line(0,1,11,9,11,9); line(2,0,11,9,11,9);
      line(0,1,14,15,19,20,25,20);
      over(3,14,16,18,14,27,16,21,21,17,21,14,16);
      line(2,0,16,16,22,17);
      line(1,1,25,23,30,22);
      line(3,0,15,27,15,31,11,31,20,31,20,28);
    }),
    // Two arms of a single scroll meet at the centre. Shared endpoints
    // at the sides of each cell keep the alternating curls connected.
    'spiral border':ribbonChart(64,40,(line)=>{
      for(const turn of [-1,1]) for(const side of [-1,1]) {
        const points=[];
        for(let j=0;j<=64;j++) {
          const r=side*(16-j/4),theta=turn*j*Math.PI/26;
          points.push(Math.round(32+16*turn+r*cos(theta)),Math.round(20+1.16*r*sin(theta)));
        }
        line(turn<0?1:3,1,...points);
      }
    }),
    'eternity knot':ribbonChart(40,24,(line,over)=>{
      line(1,1,0,12,7,5,13,5,27,19,33,19,40,12);
      line(3,1,0,12,7,19,13,19,27,5,33,5,40,12);
      over(1,16,8,24,16); over(3,-4,8,4,16);
      line(2,1,10,12,10,12); line(2,1,30,12,30,12);
    }),
    // Stagger two chains of upright triangles. At each link the sloping
    // edges pass over one another in the opposite order to the base.
    'triangle knot'(x,y,t) {
      const u=fold(x,44),v=wrap(y+25,54)-25;
      const edge=(a,h)=>{
        if(h>12) return Math.hypot(Math.max(0,a-20),h-12);
        const side=abs(1.5*a-h-18)/1.8;
        return a<=20 ? Math.min(side,abs(h-12)) : side;
      };
      const front=edge(u,v),back=edge(22-u,v-10);
      const upper=v<8 ? back : front,lower=v<8 ? front : back;
      if(upper<=1.45) return v<8 ? 3 : 1;
      if(upper<=2.5) return 0;
      return lower<=1.45 ? (v<8 ? 1 : 3) : 0;
    },
    // Original Ukrainian studies. M. F. Sumtsov Kharkiv Historical Museum,
    // museum.kh.ua/en/collection/ (CC BY 4.0 reference photos only).
    // tk-4263/ photo 6. Open tulips with folded petals.
    'tulip cups'(x,y,t) {
      const u=fold(x,20),v=wrap(y+12,24);
      if(!u && v>=10 && v<=21) return 1;
      if(v>=3 && v<=11 && u<=5 && u<=12-v) {
        if(u>=abs(v-9) || u<=1 && v>=5) return 3;
        if(u>=4 && v<=6) return 1;
      }
      if(v>=10 && v<=18 && abs(u+v-18)<=Math.min(2,u-1,8-u)) return 1;
      return 0;
    },
    // tk-4939/ photo 4. Lobed leaves and paired acorns.
    'oak & acorns'(x,y,t) {
      const row=floor((y+12)/24),u=fold(x+10*row,20),v=y-24*row;
      if(u===0 && v>=-10 && v<=10) return 1;
      if(v<=2 && v>=-10) {
        const lobe=Math.min((u-3)**2+(v+7)**2,(u-4)**2+(v+3)**2,(u-3)**2+(v-1)**2);
        if(lobe<=3 || (u<=2 && v>=-9)) return u===1 ? 3 : 1;
      }
      if(v===8-u && u<=5) return 1;
      if(v===4 && abs(u-5)<=2) return 1;
      return v>=5 && v<=8 && abs(u-5)<=Math.min(2,8-v) ? 3 : 0;
    },
    // tk-5267/ photo 6. Alternating stepped braces in a double rail.
    'folded rails'(x,y,t) {
      const u=wrap(x,24),v=fold(y,18);
      if(v===7) return 1;
      if(v>5) return 0;
      const h=abs(u-12)-6,s=wrap(y+9,18)-9;
      if(abs(s-h)<=1) return 3;
      if(u%12===0) return 1;
      return abs(s+h)<=1 && v>=3 ? 1 : 0;
    },
    Claddagh(x,y,t) {
      const u=fold(x,48),v=wrap(y+15,32);
      const mark=ring[v]?.[u];
      if (mark==='3' && wrap(x,48)<24 && u===5 && v===14 && sin(t)>.45) return 1;
      return mark==='3' ? 3 : mark==='2' ? 2 : mark==='1' ? 1 : 0;
    },
    Holly(x,y,t) {
      const v=wrap(y+15,32)-15, u=fold(x+20*Math.round((y-v)/32),40);
      // Three round berries below a pair of saw-edged leaves.
      if ((u-3)**2+(v-3)**2*.64<=6 || u*u+(v-9)**2*.64<=6)
        return u===4 && v===2 && sin(t)>.4 ? 1 : 3;
      const a=u-2, b=-v, along=a+b, across=a-b;
      if (along>=0 && along<=28) {
        const edge=[1,2,3,4,5,6,9,8,7,6,7,8,11,9,8,7,6,7,10,7,6,5,4,3,2,2,1,1,0][along];
        if (abs(across)<=edge) return across===0 && along<24 ? 2 : 0;
      }
      return v===0 && u<4 ? 0 : 1;
    },
    Ivy(x,y,t) {
      const b=wrap(y+10,20)-10;
      const a=fold(x,38);
      const stem=Math.round(2*sin(b*Math.PI/10));
      const branch=a<=10 && abs(b-floor(a/2)+10)<=1;
      if (fold(x-stem,38)<=1 || branch || (a===10 && b>=-6 && b<=-2)) return 1;
      const u=a-3, v=b+5;
      if (ivyLeaf[v]?.[u]==='1') {
        return v===7 && u===7+Math.round(3*sin(t)) ? 3 : 1;
      }
      return 0;
    },
    Alphabet(x,y,t,cols=13) { return typeChart(letters,5,x,y,t,cols); },
    numbers(x,y,t,cols=10) { return typeChart(digits,5,x,y,t,cols); },
    currency(x,y,t,cols=6) { return typeChart(money,7,x,y,t,cols); },

    // Original chart repeats, named for their visual influences.
    'fair isle'(x,y,t) {
      const band = Math.round(y/20), v = fold(y,20);
      const u = fold(x + band*9,18);
      const a = Math.max(u,v), b = Math.min(u,v);
      if (v >= 8) return v === 9 ? 1 : fold(x+floor(2*t),4) < 1 ? 3 : 2;
      if (a === 0 || (a === 2 && b === 0)) return 3;
      if (a + Math.min(b, a-b)*2 <= 6 + (isMoving() ? 1.7*sin(t + .12*y) : 0)) return 1;
      return u+v === 8 || (u===9 && v<2) ? 2 : 0;
    },
    'welsh cross'(x,y,t) {
      const u = fold(x,24), v = fold(y,24);
      const d = Math.max(Math.min(u,v),Math.max(u,v)-5);
      if (d <= 1) return 3;
      if (d < 4 + (isMoving() ? sin(t + y*.13) : 0)) return 1;
      if (Math.min(u,v) >= 8) return (u+v)%2 ? 1 : 2;
      return d === 6 ? 2 : 0;
    },
    'hutsul bands'(x,y,t) {
      const v = fold(y,26), u = fold(x + Math.round(y/26)*8,16);
      if (v>9) return v===10 || v===13 ? 1 : fold(x+floor(t*2),6)===v-11 ? 3 : 2;
      const d = fold(u+v,8);
      return d===0 ? 1 : d===1 ? 2 : d===2 ? 0 : (u+v<8+sin(t)) ? 3 : 1;
    },
    'baltic star'(x,y,t) {
      const u=fold(x+10*Math.round(y/20),20), v=fold(y,20);
      const a=Math.max(u,v), b=Math.min(u,v);
      if (a+b<=2) return 2;
      if (a-b<=2 && b>0 && a+b<=12+1.8*sin(t)) return 1;
      if (a<=7 && b<=fold(a,4)) return 3;
      return a+b===10 || (a===9 && b===9) ? 1 : 0;
    },
    'carpathian hooks'(x,y,t) {
      const u=fold(x,20), v=fold(y,20);
      const d=abs(u+v-10);
      if (d<2) return 1;
      const a=Math.min(u,10-v), b=Math.min(v,10-u);
      if (a===3 && b<=4 || b===4 && a<=3 || b===2 && a<=1) return 3;
      return d===3+Math.round(sin(t)) ? 2 : 0;
    },
    'shetland peerie'(x,y,t) {
      const v=fold(y,12), u=fold(x + 4*Math.round(y/12),8);
      if (v>=4) return v===5 ? 1 : fold(x+floor(t*2),4)===0 ? 2 : 0;
      return u+v===3 ? 1 : u+v<2 ? 3 : 0;
    },
    // Original studies of textile construction, not reproductions of named motifs.
    // Ghanaian strip weaving · Met 894795
    'strip cloth'(x,y,t) {
      const u=fold(x,12), v=fold(y+12*Math.round(x/12)+floor(3*t),24);
      if (u>=5) return u===6 ? 3 : 0;
      if (v<5) return (u+v)%2 ? 2 : 1;
      return v===6 || v===9 ? 1 : u<2 ? 3 : 0;
    },
    'warp bars'(x,y,t) {
      const u=fold(x,18), v=fold(y+floor(2*t),16);
      if (u===9 || v===8) return 1;
      if (u>5) return v%3 ? 0 : 2;
      return v<=2 ? 3 : u===0 || u===4 ? 1 : 0;
    },
    // Andean tunic panels · Met, The Andean Tunic exhibition
    'andean checks'(x,y,t) {
      const u=fold(x,20), v=fold(y+floor(2*t),20);
      const split=(u<5)!==(v<5);
      if (abs(u-5)+abs(v-5)<=2) return 3;
      if (u===5 || v===5) return 2;
      return split ? 1 : 0;
    },
    'terraces'(x,y,t) {
      const a=floor(fold(x,24)/3), b=fold(y+floor(t*2),24);
      const d=abs(b-3*a);
      return d===0 ? 1 : d<=2 ? 2 : d>=9 ? 3 : 0;
    },
    // Japanese counted stitching · LACMA 218796
    'kogin rows'(x,y,t) {
      const v=fold(y,16), u=fold(x+8*Math.round(y/16),16);
      if (v===8) return 0;
      if (v%2) return u===v ? 2 : 0;
      if (u===0 && v===0) return 3;
      return u<=6-v+Math.round(sin(t)) ? 1 : 0;
    },
    'running lines'(x,y,t) {
      const u=fold(x,12), v=fold(y,12);
      if (u+v===6) return 3;
      if (!u && fold(y+floor(3*t),6)<2) return 1;
      if (!v && fold(x-floor(3*t),6)<2) return 1;
      return u===3 && v===1 ? 2 : 0;
    },
    // Gujarat and Sindh block printing · Ashmolean Newberry collection
    'block flowers'(x,y,t) {
      const u=fold(x,22), v=fold(y,22);
      const a=Math.max(u,v), b=Math.min(u,v);
      if (a===11) return b%3 ? 2 : 1;
      if (a+b<=2) return 3;
      if ((a-6)**2+b*b<=7+2*sin(t)) return 1;
      if ((a-5)**2+(b-5)**2<=5) return 2;
      return a+b===17 ? 3 : 0;
    },
    'printed tile'(x,y,t) {
      const u=fold(x,16),v=fold(y,16);
      const d=abs(Math.hypot(u,v)-6);
      if (u+v<=2) return 3;
      if (d<1+.5*sin(t)) return 1;
      return u===v || Math.min(u,v)===0 ? 2 : 0;
    },
    // Diagonal plaiting · Te Papa topic 3647
    'plait'(x,y,t) {
      const a=x+y+floor(t*2), b=x-y;
      const over=(Math.round(a/8)+Math.round(b/8))%2===0;
      const d=fold(over?a:b,8);
      return d===4 ? 0 : d===3 ? 3 : over ? 1 : 2;
    },
    'basket twill'(x,y,t) {
      const u=fold(x,8),v=fold(y,8);
      if (u===4 || v===4) return 0;
      const over=fold(Math.round(x/8)-Math.round(y/8)+floor(t),4)<2;
      return (over?u:v)===2 ? 3 : over?1:2;
    },
    // Anatolian flatweave borders · Met 455276
    'kilim teeth'(x,y,t) {
      const v=fold(y,24), u=fold(x+floor(t*2),12);
      if (v===12 || v===0) return 1;
      if (v<=u) return 2;
      if (v>=u+6) return 3;
      return v===u+3 ? 1 : 0;
    },
    // American strip piecing · Met 18361
    'log cabin'(x,y,t) {
      const u=fold(x,40)-10,v=fold(y,40)-10;
      const a=Math.max(abs(u),abs(v));
      if (a<2) return 3;
      if (a===10) return 0;
      const stripe=fold(a+floor(2*t),6)<2;
      return u+v<0 ? (stripe?1:2) : (stripe?3:0);
    },
    // Further studies in the same construction families cited above.
    // Strip weaving, stepped panels, counted stitches and border repeats.
    'reed mat'(x,y,t) {
      const u=fold(x,14),v=fold(y+floor(2*t),18);
      if (u===7 || v===9) return 1;
      if (u===0 || u===4) return v<4 ? 3 : 2;
      return v===4 && u<4 ? 1 : 0;
    },
    'stair border'(x,y,t) {
      const v=fold(y,24),u=fold(x+floor(2*t),24);
      const a=floor(u/3),b=floor(v/3);
      if (v===12) return 1;
      if (a===b) return (u%3===1 && v%3===1) ? 0 : 1;
      return a>b ? 2 : v===0 || u===0 ? 3 : 0;
    },
    'barley'(x,y,t) {
      const u=fold(x,12),v=fold(y+floor(t*2),10);
      if (!u) return 1;
      if (u>4) return 0;
      return v===u ? 3 : v===u+1 ? 1 : v===0 ? 2 : 0;
    },
    'pinwheel quilt'(x,y,t) {
      const a=fold(x,32)-8,b=fold(y,32)-8;
      const edge=abs(a)-abs(b);
      if (!a || !b) return 2;
      if (abs(edge)<=1+1.5*sin(t)) return 1;
      return (a*b>0)===(edge>0) ? 3 : 0;
    },
    'nine patch'(x,y,t) {
      const u=fold(x,18),v=fold(y,18);
      if (u===9 || v===9) return 1;
      if (u<3 && v<3) return 3;
      if (u<3 || v<3) return 0;
      return fold(u+v+floor(t*2),6)<2 ? 1 : 2;
    },
    'sawtooth quilt'(x,y,t) {
      const u=fold(x,24),v=fold(y,24);
      const a=Math.max(u,v),b=Math.min(u,v);
      if (a<=4) return a===4 ? 2 : 0;
      if (b<=4) return a-4<=2*b+Math.round(sin(t)) ? 1 : 0;
      return a+b<17 ? 3 : 0;
    },
    'darning grid'(x,y,t) {
      const u=fold(x,10),v=fold(y,10);
      if (u===5 || v===5) return 0;
      if (u===v) return 1;
      return fold(x+y+floor(t*2),4)===0 ? 2 : u+v===5 ? 3 : 0;
    },
    'block vines'(x,y,t) {
      const v=fold(y,16),u=fold(x+floor(2*t),24);
      if (abs(v-2-floor(u/3))===0) return 1;
      if ((u-3)**2+(v-5)**2<=4) return 3;
      return u>=6 && u<=10 && v===u-6 ? 2 : 0;
    },
    'trellis print'(x,y,t) {
      const u=fold(x,20),v=fold(y,20);
      if (abs(u+v-10)<2) return 1;
      if (u*v===0 && u+v<5) return 3;
      return abs(u-v)<2 && u+v<7+sin(t)*2 ? 2 : 0;
    },
    'plaited chevron'(x,y,t) {
      const a=fold(x,16),b=fold(y+floor(t*2)-a,16);
      if (a===0 || a===8) return 3;
      return b<=2 ? 1 : b>=6 ? 2 : 0;
    },
    'window checks'(x,y,t) {
      const a=fold(x,18),b=fold(y+floor(t*2),18);
      if (a<=1 && b<=1) return 3;
      if (a<=1 || b<=1) return 1;
      return a===4 || b===4 ? 2 : 0;
    },
    'chain band'(x,y,t) {
      const a=fold(x+floor(t*2),18),b=fold(y,20);
      if (b>=9) return 2;
      if (b===0 && a>=4) return 3;
      return abs(a*a+b*b-36)<=10 ? 1 : 0;
    },
    'eclipse'(x,y,t) {
      const a=fold(x,30),b=fold(y,30);
      if (Math.hypot(a-5-3*sin(t),b)<8) return 0;
      const r=Math.hypot(a,b);
      return r<10 ? 1 : r<12 ? 3 : r<13 ? 2 : 0;
    },
    'interference'(x,y,t) {
      const a=fold(x,40),b=fold(y,32);
      const p=sin(Math.hypot(a,b)*.8+t)+cos(Math.hypot(20-a,16-b)*.8-t);
      return p>1 ? 1 : p< -1 ? 3 : p>0 ? 2 : 0;
    },
    'orbits'(x,y,t) {
      const a=fold(x,36),b=fold(y,36);
      if (Math.hypot(a-13*abs(cos(t)),b-13*abs(sin(t)))<3) return 3;
      if (abs(Math.hypot(a,b)-13)<1) return 1;
      return a*a+b*b<30 ? 2 : 0;
    },
    'halftone'(x,y,t) {
      const r=2.6+1.8*cos(Math.PI*fold(x,60)/30+t);
      const d=Math.hypot(fold(x,10),fold(y,10));
      return d<r*.5 ? 3 : d<r ? 1 : d<r+.65 ? 2 : 0;
    },
    'ribbons'(x,y,t) {
      const a=fold(x,40)*Math.PI/20;
      const d=fold(y+Math.round(6*cos(a+t)),24),e=fold(y-Math.round(6*cos(a-t)),24);
      return d<3 && e<3 ? 3 : d<3 ? 1 : e<3 ? 2 : 0;
    },
    'echoes'(x,y,t) {
      const a=fold(x,36),b=fold(y,36);
      const r=fold(Math.max(a,b)+.4*Math.min(a,b)-t*2,9);
      return r<1 ? 1 : r<2 ? 2 : r>4 ? 3 : 0;
    },
    'lava'(x,y,t) {
      const a=fold(x,48)*Math.PI/24,b=fold(y,36)*Math.PI/18;
      const p=cos(a+t)+sin(b-t)+cos(2*a+b+.5*t);
      return p>1 ? 1 : p>0 ? 2 : p>-.45 ? 3 : 0;
    },
    'lens'(x,y,t) {
      const a=fold(x,32),b=fold(y,24);
      const r=fold(a*(1+.6*cos(b*.25+t)),6);
      return r<1 ? 1 : r<2 ? 0 : b<6 ? 2 : 3;
    },
    'spectrum'(x,y,t) {
      const a=fold(x,48),b=fold(y,24);
      const h=6+4*sin(floor(a/3)*1.7+t);
      if (a%3===0 || b>h) return 0;
      return b>h-2 ? 3 : b<3 ? 2 : 1;
    },
    'facets'(x,y,t) {
      const a=fold(x,28),b=fold(y,28);
      if (a+b<4+2*sin(t)) return 1;
      if (a+b>17) return 0;
      return a>b ? 2 : 3;
    },
    'tunnel'(x,y,t) {
      const r=Math.hypot(fold(x,48),fold(y,48));
      const p=fold(Math.sqrt(r)*6-2*t,7);
      return p<1 ? 1 : p<2 ? 2 : p<3 ? 0 : 3;
    },
    'static'(x,y,t) {
      const a=fold(x,32),b=fold(y,32);
      const v=fold((a^b)+floor(t*3),16);
      return v<2 ? 1 : v<5 ? 0 : v<7 ? 2 : 3;
    },
    'soundings'(x,y,t) {
      const d=!isMoving() ? Math.hypot(fold(x,40),fold(y,40)) : Math.hypot(x+16*cos(t),y+10*sin(t*.8)) + 3*sin(y*.2+t);
      return fold(d-t*4,10)<1 ? 1 : fold(d-t*4,20)<4 ? 3 : fold(d,30)<5 ? 2 : 0;
    },
    'mirror band'(x,y,t) {
      const row = Math.round(y/28);
      const v = fold(y,28), u = fold(x + row*12,24);
      if (v>=11) return v===11 || v===14 ? 1 : fold(x+floor(2*t),6)===v-12 ? 3 : 0;
      const edge = abs(u + v - 9);
      if (edge < 1.5) return 1;
      if (edge === 3) return 2;
      if (u+v<6 && (u===v || Math.min(u,v)===0)) return 3;
      if (u>=10 && v<4+sin(t)) return 1;
      return 0;
    },
    rosette(x, y, t) {
      const v = fold(y, 24);
      const u = fold(x + 12 * Math.round(y / 24), 24);
      const pulse = isMoving() ? 1.6 * sin(t + .18 * y) : 0;
      const a = Math.max(u, v), b = Math.min(u, v);
      if (v >= 10) return v === 11 ? 2 : fold(x + floor(t * 2), 4) === 0 ? 3 : 1;
      if (u + v < 2.6 + pulse) return 3;
      if (a + abs(b - 3) < 8 + pulse) return a + b < 5 + pulse ? 2 : 1;
      if (abs(u + v - 10 - pulse) < .8) return 2;
      return u >= 10 && v <= 12 - u ? 3 : 0;
    },
    tide(x, y, t) {
      const d = !isMoving() ? fold(y+Math.round(4*cos(fold(x,32)*Math.PI/16)),17) : fold(y + 4 * sin(x * .19 + t) + 2 * sin(.31 * x - t + y * .13), 17);
      return d < 1 ? 3 : d < 3 ? 1 : d < 5 ? 2 : 0;
    },
    contour(x, y, t) {
      const d = !isMoving() ? fold(fold(x,30)+Math.round(4*cos(fold(y,24)*Math.PI/12)),9) : fold(6 * sin(.11 * x + t) + 5 * cos(.14 * y - t * .7)
        + 3 * sin(.17 * (x + y)) + y * .35, 9);
      return d < .65 ? 1 : d < 1.4 ? 2 : d > 4 ? 3 : 0;
    },
    fir(x, y, t) {
      const u = fold(x, 16);
      const d = fold(y - u - t * 3, 18);
      return d < 1 ? 3 : d < 4 ? 1 : d < 6 ? 2 : u === 0 ? 1 : 0;
    },

    // Original studies after M. F. Sumtsov Kharkiv Historical Museum photos (CC BY 4.0).
    // Тк-1879, image 5. Alternating open and dotted triangular fills.
    'mesh peaks'(x,y,t=0){
      const v=mod(y,20),u=fold(x,24);
      if(v===1 || v===17) return 1;
      if(v<3 || v>15) return 0;
      const d=v-u-3;
      if(abs(d)<=1) return 1;
      if(abs(d)<4) return 0;
      return d>0 ? (mod(x+v,3)===0 ? 3 : 0) : (u%3===0 && v%3===0 ? 1 : 0);
    },
    // Тк-3359, image 6. Staggered sprays of round, capped berries.
    'berry boughs'(x,y,t=0){
      const row=floor((y+12)/24),v=y-row*24;
      const u=mod(x+row*10+10,20)-10;
      if(!u && v>=-8 && v<=10) return 1;
      for(const [a,b] of [[0,-8],[-5,-4],[5,-1],[-5,3],[5,6]]){
        const dx=u-a,dy=v-b;
        if(dx*dx+dy*dy<=5) return dy<0 ? 1 : 3;
        if(a && u*a>0 && abs(u)<5 && abs(dy+abs(u)-4)<=1) return 1;
      }
      return 0;
    },
    // Тк-3381, image 5. Pointed edge and radiating openwork ribs.
    'lace fans'(x,y,t=0){
      const u=fold(x,24),v=mod(y,22);
      if(v===1 || v===4) return 1;
      if(v<4) return v===3 && u%3===0 ? 3 : 0;
      if(v+u>18) return 0;
      if(v+u>=17) return 1;
      if(v<=7) return u%3===0 ? 1 : 0;
      const a=16-v;
      return u===0 || abs(2*u-a)<=1 || abs(u-a)<=1 ? 3 : 0;
    },
    // Тк-4030, image 6. Circular arrangement with alternating leaf pairs.
    'leaf wreaths'(x,y,t=0){
      const u=mod(x+16,32)-16,v=mod(y+20,40)-20;
      const h=v*.8,r=hypot(u,h),angle=atan2(h,u);
      if(abs(r-10)<.72) return 1;
      if(abs(r-12)<2.1 && cos(12*angle+(r-13)*.7)>.32) return 3;
      if(abs(r-8)<2.1 && cos(12*angle-(r-7)*.7)<-.3) return 1;
      return 0;
    },
    // Тк-5252, image 4. Alternating pierced crosses and small four-petal squares.
    'cross lock'(x,y,t=0){
      const u=fold(x,20),v=fold(y,16);
      if(v===7) return 1;
      if(v>4) return 0;
      if(u<=4 && (u<=2 || v<=2)) return u<=1 && v<=1 ? 0 : 1;
      if(u>=7 && u<=9 && v>=1 && v<=3 && (u!==7 || v!==3)) return 3;
      return 0;
    },

    // Kharkiv continued. Inventory and image numbers at museum.kh.ua/en/collection/tk-{number}/
    // 1982, placket. A branching diagonal with alternating leaves and blooms.
    'diagonal blooms'(x,y,t=0){
      const u=mod(x+14,28)-14,v=mod(y+14,28)-14;
      if(fold(u+v,28)<=1) return 1;
      const a=abs(u-6),b=abs(v-6);
      if(a*a+b*b<=4) return 2;
      if((a-4)**2+b*b<=8 || (b-4)**2+a*a<=8) return 3;
      if(abs(u-v)<=1 && u>=0 && u<6) return 1;
      if(abs(u+7)+abs(v+5)<=3 || abs(u+5)+abs(v+9)<=2) return 1;
      return u===-5 && v>=-7 && v<=5 ? 1 : 0;
    },
    // 2597, hem. A colour interpretation of pierced cloth and open ovals.
    'eyelet windows'(x,y,t=0){
      const u=fold(x,18),v=fold(y,20);
      if(v===8) return 1;
      if(v>=7) return 0;
      if(u>=6) return u%2 && v%2 ? 0 : 1;
      const r=2*u*u+v*v;
      if(r>=21 && r<=40) return 3;
      return v===0 && u<2 ? 1 : 0;
    },
    // 4096, hem. Narrow alternating negative-space leaves.
    'ink vine'(x,y,t=0){
      const n=floor((x+6)/12),u=x-12*n,v=(mod(y+9,18)-9)*(n%2?-1:1);
      if(abs(v)===7) return 1;
      const stem=round(4*cos(u*Math.PI/12));
      if(abs(v-stem)<=1) return 1;
      const d=abs(v-u+2);
      if(abs(u)<=3 && d<=Math.min(2,3-abs(u))) return d===0 && abs(u)<2 ? 0 : 1;
      return u===3 && v===2 ? 1 : 0;
    },
    // 4285, radial flower. Alternate offset rows of split-petal roundels.
    'petal discs'(x,y,t=0){
      const row=floor((y+13)/26),u=mod(x+row*13+13,26)-13,v=(y-row*26)*.8;
      const r=hypot(u,v);
      if(r<2) return 1;
      if(r<3) return 0;
      if(r<5) return 3;
      const petal=cos(10*atan2(v,u));
      return r>=5.6 && r<10+petal && petal>-.72 ? 1 : 0;
    },

    // Lithuanian sashes, Livonian mittens (National Museum of Finland, CC BY 4.0 photos), and Met public domain objects.
    // Lithuanian sashes, LIMIS 50000016563244
    'sash arrows'(x,y,t=0){
      const u=fold(x,28),v=fold(y,22);
      if(v>=8) return v===9 || (v===10 && u%2===0) ? 1 : 0;
      const k=u-2*floor(v/2);
      if(k>=1 && k<=3) return 1;
      if(k>=5 && k<=7) return 3;
      return u+abs(v-6)<=2 ? 1 : 0;
    },
    // Livonian mittens, National Museum of Finland SU4106:375ab
    'lantern diamonds'(x,y,t=0){
      const row=floor((y+12)/24),u=fold(x+10*row,20),v=fold(y,24);
      if(v>=9) return u<=2 && (v===9 || !u) ? 1 : 0;
      const d=u+max(0,v-3);
      if(d===7 || d===8) return 1;
      if(d>8) return u===10 && v<=1 ? 3 : 0;
      if(max(u,v)===3) return 3;
      return u+v<=1 ? 1 : 0;
    },
    // English blackwork, Met 239343
    pomegranates(x,y,t=0){
      const row=floor((y+14)/28),u=fold(x+12*row,24),v=mod(y+14,28)-14;
      if(v< -5) return v>=-10 && (u===0 || u===floor((-v-4)/2)+1 || v===-6 && u<=2) ? 1 : 0;
      const r=hypot(u,v-2);
      if(r<=8) {
        if(r>=6.5 || !u) return 1;
        return u%3===2 && mod(v+floor(u/3),3)===0 ? 3 : 0;
      }
      return u>=6 && u<=10 && abs(v+u-2)<=min(u-6,10-u) ? 3 : 0;
    },
    // Sampler animals, Met 228287
    'antlered stags'(x,y,t=0){
      const u=mod(x+16,32),v=mod(y+15,30);
      if(v===27) return 3;
      if(v>=2 && v<=9 && (u===10 || u===17-v || u===v+4 && v<6 || u===8 && v<=5)) return 1;
      if(v>=9 && v<=12 && u>=3 && u<=11 && (u>=7 || v>=10)) return u===8 && v===10 ? 0 : 1;
      if(v>=11 && v<=19 && u>=v-3 && u<=v) return 1;
      if(v>=15 && v<=20 && u>=11 && u<=24 && u>=max(12,29-v) && u+v<=43)
        return v===17 && u%3===0 ? 3 : 1;
      if(v>=12 && v<=16 && u+v>=39 && u+v<=40) return 1;
      if(v>=20 && v<=26){
        const d=v-20;
        if(u===13 || u===21 || u===15+floor(d/2) || u===23+floor(d/2)) return 1;
      }
      return 0;
    },
    // Stepped flower compartments, Met 228211
    'garden windows'(x,y,t=0){
      const u=fold(x,22),v=mod(y+14,28);
      if(v===24 || v===26) return 1;
      if(v>=24) return 0;
      const edge=2+2*floor(u/3);
      if(v===edge || v===edge+1 || (u>=10 && v>edge)) return 1;
      if(v>=14 && (u===0 || u<=5 && abs(v+u-21)<=1)) return 1;
      const h=abs(v-12);
      if(u+h<=1) return 1;
      return max(u,h)<=4 && min(u,h)<=1 || u+h===4 ? 3 : 0;
    },
    // Irish crochet, Met 214772. Outline only, no changes to knit structure.
    'loop net'(x,y,t=0){
      const a=hypot(fold(x,16),fold(y,20)*.8);
      const b=hypot(fold(x-8,16),fold(y-10,20)*.8);
      if(abs(a-6.4)<.85) return 1;
      if(abs(b-6.4)<.85) return 3;
      return 0;
    },
    // Irish collar, Met 212544
    'leaf links'(x,y,t=0){
      const u=fold(x,24),v=fold(y,24);
      if(abs(hypot(u,v)-4)<1) return 1;
      if(u+v>=5 && u+v<=19 && abs(u-v)<=min(3,u+v-5,19-u-v))
        return u===v ? 0 : 3;
      return abs(hypot(12-u,12-v)-3)<1 ? 1 : 0;
    },
    // Linlithgow sampler, Met 228316
    'urn border'(x,y,t=0){
      const u=fold(x,28),v=mod(y+15,30);
      if(v===27) return 1;
      if(v===25 && u<=5 || v>=21 && v<25 && u<=2) return 1;
      if(v>=12 && v<=21){
        if(v===12 && u<=7 || v===18 && u<=6) return 1;
        if(v>=13 && u<=min(6,24-v)) return 3;
        return u>=6 && abs(u-8)+abs(v-15)===3 ? 1 : 0;
      }
      if(v<=11 && v>=4 && (u===0 || u+v===11)) return 1;
      return u+abs(v-4)<=2 || abs(u-7)+abs(v-5)<=2 ? 3 : 0;
    },

    // Independent studies of period plates via Antique Pattern Library and Smithsonian. No scan or chart data.
    // Toni Teschendorff, 1884, H-RM002 PDF p.3. Two alternating silhouettes.
    'palmette row'(x,y,t=0){
      const u=fold(x,14),v=mod(y+10,20);
      if(v===16 || v===18) return 1;
      if(v<3 || v>14) return 0;
      if(v===14 && u<=3 || !u && v>9) return 1;
      if(fold(x,28)<=7){
        if(v<=11 && u<=min(v-3,5,13-v)) return u===0 && v>=7 ? 0 : 3;
      }else{
        if(!u && v<=12 || abs(2*u+v-13)<=1 && u<=4) return 1;
        if(abs(u-4)+abs(v-5)<=1) return 3;
      }
      return 0;
    },
    // H-RM002 PDF p.6. Floral cutouts in an uninterrupted coloured band.
    'cutout blooms'(x,y,t=0){
      const u=fold(x,22),v=fold(y,26);
      if(v===11) return u%4<2 ? 1 : 0;
      if(v>9) return 0;
      const a=max(u,v),b=min(u,v);
      if(a<=1) return 3;
      if((a-5)**2+b*b<=5 || (u-4)**2+(v-4)**2<=1) return 0;
      if(u>=8 && u+v===14) return 0;
      return 1;
    },
    // Stickerei-Muster No.27, C-YS003 PDF p.2. Four-way alternating tiles.
    'split checks'(x,y,t=0){
      const i=floor(x/8),j=floor(y/8),u=mod(x,8),v=mod(y,8);
      if(!u || !v) return 1;
      if(mod(i+j,2)) return max(abs(u-4),abs(v-4))===3 ? 0 : 3;
      return abs(u-4)===abs(v-4) ? 1 : 0;
    },
    // C-YS003 PDF p.7. Opposed corner frets enclosing a central diamond.
    'fret corners'(x,y,t=0){
      const u=fold(x,28),v=fold(y,28),a=max(u,v),b=min(u,v);
      if(a===14) return 1;
      if(u+v<=7) return u+v>=6 || u+v<2 ? 3 : 0;
      if(a===11 && b>=4 || b===5 && a>=8 && a<=11) return 1;
      if(b===8 && a<=10) return 1;
      return 0;
    },
    // Thérèse de Dillmont, Motifs for Embroideries VI, plate 1.
    'pennant peaks'(x,y,t=0){
      const u=fold(x,20),v=mod(y+12,24);
      if(v===20 || v===22) return 1;
      if(v<2 || v>18) return 0;
      if(v>=8+u) return v>=12+u ? 0 : 1;
      const d=abs(v-7);
      if(10-u+d<=5) return u===10 ? 1 : 3;
      return 0;
    },
    // Plate 5. Rays fanning from alternating corners.
    'corner fans'(x,y,t=0){
      const flip=mod(floor(x/16)+floor(y/16),2);
      const u=mod(x,16),v=flip ? mod(y,16) : 15-mod(y,16);
      if(u===0 || v===0) return 1;
      const r=u*u+v*v;
      if(r<=16) return 3;
      if(r<=170 && (u===v || min(u,v)===2 || abs(2*min(u,v)-max(u,v))<=1)) return 1;
      return abs(u-12)+abs(v-12)<=1 ? 3 : 0;
    },
    // Plate 9. Upright flower spikes and paired chevron leaves.
    'plume stems'(x,y,t=0){
      const u=fold(x,16),v=mod(y+13,26);
      if(v<2 || v>23) return 0;
      if(!u && v>6) return 1;
      if(v<=9 && u<=min(v-1,10-v)) return u%2 && v<6 ? 0 : 3;
      if(u>0 && u<=5 && v+u>=14 && v+u<=22) return (v+u)%3===0 ? 0 : 1;
      return 0;
    },
    // Plate 13. Staggered stepped compartments and diagonal fillings.
    'notched frames'(x,y,t=0){
      const row=floor((y+10)/20),u=mod(x+14*row+14,28)-14,v=mod(y+10,20)-10;
      const a=abs(u),b=abs(v);
      if(b===9 && a<=6 || a===6 && b>=6 || b===6 && a>=6 && a<=12 || a===12 && b<=6) return 1;
      if(b<=3 && abs(2*u+v)<=9 && fold(2*u+v,8)<=1) return 3;
      return 0;
    },

    // Original flat colourwork after fishermen's ganseys (Wick Museum,
    // Highland Threads) and Irish sweater motifs (National Museum of Ireland).
    'gansey ladders'(x,y) {
      const u=fold(x,22),v=fold(y,20);
      if (u>=9) return u===9 || v%4===0 ? 1 : 0;
      if (abs(5*u+4*v-36)<=4) return 1;
      return u+v<=2 ? 3 : 0;
    },
    'honeycomb'(x,y) {
      const u=fold(x,18),v=fold(y,10);
      if (v===5) return +(u<=3);
      if (!v) return +(u>=6);
      return +(abs(u-6+v*.6)<=.5);
    },
    'braid rows'(x,y) {
      const v=wrap(y,16),u=wrap(x,16);
      const a=fold(u-v,16),b=fold(u+v,16);
      const over=wrap(u+4,16)<8;
      const top=over ? a : b, under=over ? b : a;
      if (top<=1) return top===0 ? 3 : 1;
      return top>2 && under<=1 ? 1 : 0;
    },
    // Sanquhar glove traditions, Future Museum. New two-tone grids
    // inspired by Duke and Midge & Flea, without tracing the gloves.
    'duke checks'(x,y) {
      const u=fold(x,10),v=fold(y,10);
      const dark=wrap(floor((x+5)/10)+floor((y+5)/10),2);
      return u===5 || v===5 ? 1 : dark ^ +(u+v===3 || u+v===0);
    },
    'midge & flea'(x,y) {
      const u=fold(x,8),v=fold(y,8);
      return u+v===1 || u===4 && v===4 || u===2 && v===2 ? 1 : 0;
    },
    // Geometric yoke bands after Shetland Museum's Fair Isle collection.
    'fair isle yoke'(x,y) {
      const v=fold(y,32),u=fold(x,16);
      if (v===9 || v===14) return 1;
      if (v===12 || v===11) return fold(x+v,4)<=1 ? 3 : 0;
      if (v>=8) return 0;
      if (u+v===7) return 1;
      if (u+v>7) return u-v===2 ? 2 : 0;
      if (u===v && v<=2) return 3;
      return min(u,v)<=1 && u+v<=5 ? 1 : 0;
    },
    'cricket stripe'(x,y) {
      const d=fold(y,30);
      return d<=2 || d===7 ? 1 : d===5 ? 3 : 0;
    },
    // Open scallops and eyelets inspired by Irish crochet (Met 214772).
    'lace scallops'(x,y) {
      const v=wrap(y,16),u=fold(x+8*floor(y/16),16);
      if (v===0 || v===2 && x%2===0) return 1;
      if (v<4) return 0;
      const d=u*u+(v-4)**2;
      if (d>=56 && d<=72 || d>=24 && d<=32) return 1;
      return u+abs(v-6)===2 || u+abs(v-14)===1 ? 3 : 0;
    }
  };

  return designs;
}

export const categories = {
    "letters & symbols": ["Alphabet", "antlered stags", "clubs", "currency", "diamonds", "dots", "hearts", "numbers", "Claddagh", "spades", "stars"],
    "birds": ["garden pair", "kells bird", "perched birds"],
    "knots & interlace": ["braid rows", "celtic cross", "eternity knot", "plait", "plaited chevron", "trefoil knot", "triangle knot"],
    "checks & plaids": ["andean checks", "argyle", "buffalo check", "duke checks", "flannel plaid", "gingham", "glen check", "offset plaid", "shepherd's check", "split checks", "tartan", "window checks", "windowpane"],
    "woven textures": ["barleycorn", "basket twill", "basketweave", "birdseye", "darning grid", "herringbone", "houndstooth", "reed mat"],
    "stripes & bars": ["cricket stripe", "pinstripe", "running lines", "strip cloth", "striped blocks", "sumatran brocade", "warp bars"],
    "flowers": ["block flowers", "collar roses", "cutout blooms", "diagonal blooms", "flower trios", "garden windows", "octagon florets", "petal discs", "rosette", "sanquhar rose", "suzani sprays", "tulip cups"],
    "leaves & vines": ["barley", "berry boughs", "block vines", "curling fronds", "fir", "Holly", "ink vine", "Ivy", "leaf joints", "leaf links", "leaf wreaths", "linen cones", "linen sprigs", "oak & acorns", "plume stems", "pomegranates", "rosette vine", "trellis print"],
    "borders & bands": ["anatolian border", "bud arcade", "chain band", "crossed beads", "eyelet windows", "fair isle grove", "fair isle yoke", "hutsul bands", "lace fans", "lace scallops", "mirror band", "palmette row", "scallop fringe", "spiral border", "stair border", "urn border", "wheel chain"],
    "stars & crosses": ["baltic star", "cross lock", "cross stitch rows", "fair isle", "midge & flea", "shetland peerie", "sunburst tiles", "welsh cross"],
    "diamonds & lattices": ["asanoha", "gansey ladders", "honeycomb", "kogin rows", "lantern diamonds", "loop net", "openwork diamonds", "phulkari lattice", "portcullis", "stepped lozenges"],
    "steps & zigzags": ["carpathian hooks", "folded rails", "kilim teeth", "mesh peaks", "pennant peaks", "sash arrows", "step frets", "terraces"],
    "tiles & patchwork": ["corner fans", "fret corners", "log cabin", "nine patch", "notched frames", "pinwheel quilt", "printed tile", "sawtooth quilt"],
    "abstract": ["contour", "echoes", "eclipse", "facets", "halftone", "interference", "lava", "lens", "orbits", "ribbons", "soundings", "spectrum", "static", "tide", "tunnel"],
  };
export const labelFor=key=>key==='Claddagh' ? 'ring' : key.toLowerCase();
