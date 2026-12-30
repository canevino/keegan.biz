/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Source-derived Misc Jersey yarn and counted-grid reference. Not connected to renderer yet.
// Source: misc/knit.js blob 09b7d108b606340d0c7809bc1731d29e1e7f5266.
const {sin,cos,floor}=Math;
const PALETTES=[["211b1b","493637","80554d","b78068","dbc3a9","eee2d0"],["101b23","434951","727c7e","006a44","b8beb2","f5f0db"],["172b21","315d3a","b47b25","a43c29","ddbe6c","f2e9ce"],["231519","604030","9d6630","cda43d","e7cf95","fff1d8"],["25262a","626e36","ba8d26","e9bf36","f4e49e","f4ece0"],["201b22","4c463e","846b4f","a5885d","bcb49b","f2e1c1"],["15201d","414743","704933","ac8657","cebda5","f4e5c6"],["28231b","55332b","bc4535","d8ad56","d4c9ac","f9f1db"]];
// Each richer material retains the original six yarns, adds two measured
// intermediate/secondary shades, and never samples original source pixels
// into the displayed cloth. Cache-stable during motion and scene continuity.
const RICH_EXTRAS=[
 ['a16d5b','ca9a80'], // portrait: midwarm skin and lit cheek
 ['68716c','d8ddd7'], // ball: midgrey seams and pale panels
 ['815b35','d18c49'], // Gira: gold/brown printing and highlights
 ['815744','d9b76a'], // cheese: warm details and intermediate gold
 ['d8a63d','d3d8bc'], // SpongeBob: bright yellow and pale labels
 ['665b52','dac7a6'], // room: neutral shadows and warm timber
 ['665c58','d7a574'], // Guinness: printed brown and gold details
 ['87533c','e8d099'] // Narragansett: intermediate red/brown and gold
];
  function yarn(purl, variant, size, createCanvas) {
    const tile = createCanvas();
    tile.width = tile.height = size;
    const g = tile.getContext('2d');
    g.translate(size / 2, size / 2);
    g.scale(size / 2, size / 2);
    let seed = 1771 + variant * 383;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const tau = 2 * Math.PI;
    for (const side of [-1, 1]) {
      const phase = rand() * tau, lean = rand() * .06;
      const qEdge = q => 1 - Math.sqrt(1-q*q);
      function line(offset, fuzz, angle = 0) {
        g.beginPath();
        let visible = false;
        const count = fuzz ? 32 : 16;
        for (let k = 0; k <= count; k++) {
          const progress = k/count;
          const end = .105 * qEdge(offset);
          const t = end + (1 - 2*end)*progress;
          const theta = angle + t * 5.6 + .15*sin(12*t+phase);
          if (fuzz && cos(theta) < -.1) { visible = false; continue; }
          const radius = .114 + .136 * sin(Math.PI * t) ** .58;
          const q = fuzz ? sin(theta) * fuzz + .045 * sin(14*t + angle) + .012 * sin(t*52 + angle*9) : offset;
          const d = radius * q;
          let x = side * (.049 + (.345 + lean) * t + .016 * sin(7*t + phase)) + d;
          let y = .64 - 1.21*t + side * d * (.35 - .94*(1-t)**5);
          if (purl) {
            x = t * 1.18 - .59;
            y = side * .19 + .086 * cos(tau*t + lean) + d * .91;
          }
          if (visible) g.lineTo(x,y);
          else g.moveTo(x,y);
          visible = true;
        }
        g.stroke();
      }
      g.lineCap = "butt";
      for (const [width, alpha] of [[.47,.05],[.35,.13],[.28,.26]]) {
        g.strokeStyle = 'rgba(0,0,0,' + alpha + ')';
        g.lineWidth = width;
        line(0,0);
      }
      // Shade across the bundle as well as along its tucked ends.
      g.lineCap = "round";
      const steps = Math.min(100, size);
      g.lineWidth = 1.65 / steps;
      for (let i = 0; i <= steps; i++) {
        const q = 2*i/steps - 1;
        const light = Math.sqrt(1-q*q) * .70 + .32 - .16*q;
        const ramp = purl ? g.createLinearGradient(-.59,0,.59,0) : g.createLinearGradient(0,.58,0,-.57);
        for (const [t,v] of [[0,.42],[.19,.82],[.48,1],[.71,.92],[1,.28]]) {
          const ply = .92 + .08 * cos(q*7 + phase + t*16);
          const value = floor(268 * light * ply * v * (purl ? .71 : 1));
          ramp.addColorStop(t,'rgb('+[value,value,value]+')');
        }
        g.strokeStyle = ramp;
        line(q,0);
      }
      for (let i=0; i<200; i++) {
        const flyaway = i < 16;
        g.lineWidth = flyaway ? .007 : .005 + rand()*.01;
        g.strokeStyle = rand() < .54 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.086)';
        line(0, flyaway ? 1.05 + rand()*.62 : .35 + rand()*.72, rand()*tau);
      }
    }
    return tile;
  }

export function makeJerseyAtlas(pitch, yarns, createCanvas=()=>document.createElement('canvas')) {
 if(!Number.isFinite(pitch)||pitch<4||pitch>40||!Array.isArray(yarns)||yarns.length<4||yarns.length>8||!yarns.every(x=>typeof x==="string"&&/^[0-9a-f]{6}$/i.test(x))||new Set(yarns.map(x=>x.toLowerCase())).size!==yarns.length)throw Error("invalid jersey atlas");
 const size=Math.min(320,Math.max(80,40*Math.ceil(pitch/20))), tileWidth=Math.min(size,Math.ceil(2*pitch)), stride=tileWidth+2;
 const base=Array.from({length:6},(_,i)=>yarn(false,i,size,createCanvas));
 const canvas=createCanvas();canvas.width=6*stride;canvas.height=yarns.length*stride;const g=canvas.getContext('2d');
 for(let r=0;r<yarns.length;r++)for(let v=0;v<6;v++){
  const tile=createCanvas();tile.width=tile.height=tileWidth;const t=tile.getContext('2d');
  t.drawImage(base[v],0,0,tileWidth,tileWidth);t.globalCompositeOperation='multiply';t.fillStyle='#'+yarns[r];t.fillRect(0,0,tileWidth,tileWidth);t.globalCompositeOperation='destination-in';t.drawImage(base[v],0,0,tileWidth,tileWidth);
  g.drawImage(tile,1+v*stride,1+r*stride);
 }
 return {canvas,tileWidth,stride,palette:yarns.slice(),variants:6};
}
export function jerseyCell(width,height,pitch,x,y){const noise=sin(x*37.3+y*83.7)*43758.5453,r=noise-floor(noise);return {x,y,variant:floor(6*((r*13)%1)),left:Math.round(width/2+pitch*(x-1+.03*sin(noise))),top:Math.round(height/2+pitch*(.75*y-1+.025*cos(noise))),tileWidth:Math.ceil(2*pitch)};}
export function jerseyNeighbors(width,height,pitch,px,py){const x=Math.round((px-width/2)/pitch),y=Math.round((py-height/2)/(.75*pitch));const result=[];for(let j=y+2;j>=y-2;j--)for(let i=x-1;i<=x+1;i++){const c=jerseyCell(width,height,pitch,i,j);if(px>=c.left&&px<c.left+c.tileWidth&&py>=c.top&&py<c.top+c.tileWidth)result.push(c);}return result;}
export function jerseySample(samples,palette){if(samples.length!==5||palette.length<4||palette.length>8)throw Error("invalid counted inputs");const weights=[2,1,1,1,1];let alpha=0,sum=[0,0,0];for(let i=0;i<5;i++){const s=samples[i];if(s.length!==4||!s.every(Number.isFinite)||s.some(x=>x<0||x>1)||s.slice(0,3).some(x=>x>s[3]+1/255))throw Error("not premultiplied RGBA");alpha+=s[3]*weights[i];for(let k=0;k<3;k++)sum[k]+=s[k]*weights[i];}if(alpha<1.5)return {role:-1,coverage:alpha/6};const color=sum.map(x=>Math.min(1,x/alpha));let role=-1,best=Infinity;for(let i=0;i<palette.length;i++){const d=color.map((x,k)=>x-palette[i][k]),l=d[0]*.2126+d[1]*.7152+d[2]*.0722,cost=.75*d[0]**2+1.1*d[1]**2+.65*d[2]**2+1.4*l*l;if(cost<best){best=cost;role=i}}return {role,coverage:alpha/6};}
export function jerseyGrid(width,height,pitch){
 if(!Number.isSafeInteger(width)||width<1||!Number.isSafeInteger(height)||height<1||!Number.isFinite(pitch)||pitch<4||pitch>40)throw Error('invalid jersey grid');
 const cols=Math.ceil(width/pitch/2)+1,rows=Math.ceil(height/pitch/1.5)+1;
 const nx=2*cols+1,ny=2*rows+1,cells=nx*ny;
 if(!Number.isSafeInteger(cells)||cells<1||cells>1048576)throw Error('jersey placement capacity');
 const placement=new Int32Array(cells*4);
 for(let j=-rows;j<=rows;j++)for(let i=-cols;i<=cols;i++){const k=((j+rows)*nx+i+cols)*4,c=jerseyCell(width,height,pitch,i,j);placement.set([c.left,c.top,c.variant,1],k);}
 return {cols,rows,nx,ny,placement};
}
export function jerseyComposite(source,sewn,bg,amount){
 if(![source,sewn].every(x=>Array.isArray(x)&&x.length===4&&x.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&x.slice(0,3).every(v=>v<=x[3]+1/255))||!Array.isArray(bg)||bg.length!==3||!bg.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!Number.isFinite(amount)||amount<0||amount>1)throw Error('invalid premultiplied input');
 const a=source[3]*(1-amount)+sewn[3]*amount;
 return [...source.slice(0,3).map((v,i)=>Math.max(0,Math.min(1,v*(1-amount)+sewn[i]*amount+bg[i]*(1-a)))),1];
}
export function jerseyPalette(kind,count=6){if(!Number.isInteger(kind)||kind<0||kind>=8||![4,6,8].includes(count))throw Error('invalid jersey palette');const base=PALETTES[kind];return count===4?[base[0],base[2],base[3],base[5]]:count===8?[...base,...RICH_EXTRAS[kind]]:base.slice();}
export function richJerseyRoleCount(kind){if(!Number.isInteger(kind)||kind<0||kind>=8)throw Error('invalid jersey palette');return kind===1?6:8;}
