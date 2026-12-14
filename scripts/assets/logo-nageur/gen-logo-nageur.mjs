// Logo « nageur sur la carte » (version 6 picked by Ous, 9 Dec 2026). Writes logo-*/icon-*/app-* SVGs next to this file;
// copy logo-6 -> public/logo-mark.svg, icon-6 -> public/favicon.svg, app-6 -> scripts/assets/icon-app.svg.
import fs from 'fs';
const R=new URL('../../../', import.meta.url).pathname;
const inner=f=>fs.readFileSync(R+f,'utf8').replace(/<\?xml[^>]*>/,'').replace(/<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
const MAP=inner('scripts/assets/logo-map-only.svg'), SW=inner('scripts/assets/og-swimmer.svg');
const NAVY='#003254',Y='#FFE500',BLUE='#00569C';
const mapNavy=MAP.replace(/fill="#fff"/g,`fill="${NAVY}"`).replace(/fill="#FFE500"/gi,`fill="${NAVY}"`);
// a silhouette of the swimmer (all paths one colour, thick stroke) for a halo / cut-out
const sil=(c,w)=>SW.replace(/fill="[^"]*"/g,`fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`);
const swIcon=SW.replace(/fill="#FFE500"/,`fill="#FFE500" stroke="${NAVY}" stroke-width="14"`);
const swim=(x,y,w,body=SW)=>`<svg x="${x}" y="${y}" width="${w}" height="${(w*816/1264).toFixed(1)}" viewBox="0 0 1264 816">${body}</svg>`;
const map=(x,y,w,body=MAP)=>`<svg x="${x}" y="${y}" width="${w}" height="${(w*552/798).toFixed(1)}" viewBox="100 4 798 552">${body}</svg>`;
const wd=(x0,x1,y,a,L)=>{let d=`M${x0},${y}`;for(let x=x0;x<x1-1;x+=L)d+=` q${L/4},${-a} ${L/2},0 t${L/2},0`;return d;};
const wave=(x0,x1,y,a,L,col,sw)=>`<path d="${wd(x0,x1,y,a,L)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
// c = palette {map, sw, halo, line, line2}
const art={
 // 4: swimmer drawn on top of the map, centre-bottom, double-stroke wave readable on map and sea
 4:{y0:0,H:560,g:c=>`${map(1,0,798,c.map)}${swim(150,70,560,c.sw)}${wave(110,730,425,16,80,c.line2,24)}${wave(110,730,425,16,80,c.line,10)}`},
 // 5: swimmer crosses the Mediterranean: his lower body hidden behind North Africa
 5:{y0:-250,H:806,g:c=>`${swim(130,-245,520,c.sw)}${map(1,0,798,c.map)}`},
 // 6: cut-out: the swimmer is separated from the map by a gap in the header colour
 6:{y0:0,H:560,g:c=>`${map(1,0,798,c.map)}${swim(150,70,560,sil(c.halo,50))}${swim(150,70,560,c.sw)}<path d="${wd(110,730,425,16,80)}" fill="none" stroke="${c.halo}" stroke-width="36" stroke-linecap="round"/>${wave(110,730,425,16,80,c.line,11)}`},
};
const W={map:MAP,sw:SW,halo:BLUE,line:'#fff',line2:NAVY}, N={map:mapNavy,sw:swIcon,halo:Y,line:NAVY,line2:Y};
const out={};
for(const k in art){const a=art[k];
 out['logo-'+k]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${a.y0} 800 ${a.H}">${a.g(W)}</svg>`;
 const s=a.H>700?0.64:0.74, w=800*s, h=a.H*s, x=(800-w)/2, y=(800-h)/2;
 const inside=`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 ${a.y0} 800 ${a.H}">${a.g(N)}</svg>`;
 out['icon-'+k]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><circle cx="400" cy="400" r="400" fill="${Y}"/>${inside}</svg>`;
 out['app-'+k]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -80 960 960"><rect x="-80" y="-80" width="960" height="960" fill="${NAVY}"/><circle cx="400" cy="400" r="400" fill="${Y}"/>${inside}</svg>`;
}
for(const k in out) fs.writeFileSync(`${R}scripts/assets/logo-nageur/${k}.svg`,out[k]);
