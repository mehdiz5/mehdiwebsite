// Three separate ink washes for the opening shot, painted offline.
// Regenerate from v2 with node scripts/landscape.mjs. No canvas work on the client.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

function wash(layer) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2048, h = canvas.height = 920;
  const g = canvas.getContext('2d');
  const { sin, abs, floor, pow, max, min } = Math;
  let seed = 5043 + layer * 102;
  const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
  const jitter = () => rand() * 2 - 1;
  const values = Float32Array.from({length:65536},jitter);
  function noise(x,y=0) {
    const i=floor(x),j=floor(y);
    const a=(i+j*273)&65535, b=(a+273)&65535;
    x-=i; y-=j;
    x*=x*(3-2*x); y*=y*(3-2*y);
    return (1-y)*(values[a]*(1-x)+values[(a+1)&65535]*x)
          + y*(values[b]*(1-x)+values[(b+1)&65535]*x);
  }
  const clamp = a=>max(0,min(1,a));
  const ridge = [];
  const height = [315,417,512][layer];
  for(let x=0;x<w;x++) {
    const offset=abs(x/w-.5)*2;
    let crags = 0;
    for(let freq=156;freq>1;freq/=2.13) {
      crags+=noise(x/freq,freq)*pow(freq,.88);
    }
    ridge.push([122,268,422][layer]+height*(1-offset**1.64)
      +crags*(.65+.52*offset)+24*sin(x/61+layer*11));
  }
  const pixels = g.createImageData(w,h);
  const ink = pixels.data;
  ink.fill(255);
  for(let y=0;y<h;y++) {
    for(let x=0;x<w;x++){
      const depth=y-ridge[x];
      if(depth < -2) continue;
      const mist=noise(x/180,y/44)*.4+noise(x/74,y/31)*.25+noise(x/300,y/98);
      const cliff=x+depth*(x<w/2?.44:-.5)+17*noise(x/48,y/98);
      const grain=.16*noise(cliff/27,y/64)+.11*noise(cliff/8,y/31)
        +.072*noise(cliff/4,y/11)+.05*jitter();
      const veil=layer===2 ? 1 : clamp(1.12-depth/290 + mist*.62);
      const val = [48,125,217][layer]*clamp(1+grain+mist*.22)*veil
        *clamp(depth*.9+rand())*(1-.9*clamp(1-abs(x-w/2)/580));
      const p=(x+y*w)*4;
      ink[p]=ink[p+1]=ink[p+2]=255-val;
    }
  }
  g.putImageData(pixels,0,0);
  return canvas.toDataURL('image/webp',.83).split(',')[1];
}

const browser=await chromium.launch();
try {
  const page=await browser.newPage();
  for (let layer=0;layer<3;layer++) {
    const bytes=await page.evaluate(wash,layer);
    await writeFile('public/ridge-'+layer+'.webp',Buffer.from(bytes,'base64'));
  }
} finally { await browser.close(); }
