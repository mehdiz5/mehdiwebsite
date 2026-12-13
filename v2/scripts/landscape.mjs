// Three separate ink washes for the opening shot, painted offline.
// Regenerate from v2 with node scripts/landscape.mjs. No canvas work on the client.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

function wash(layer) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2048, h = canvas.height = 920;
  const g = canvas.getContext('2d');
  const { sin, cos, abs, floor, pow, max, min, PI } = Math;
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
  g.lineCap='round';
  function stroke(x,y,u,v,width) {
    g.beginPath(); g.lineWidth=width;
    g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  // Ragged sprays of needles around a crooked pine trunk.
  function pine(x,y,size,bend) {
    g.save(); g.translate(x,y); g.scale(size/100,size/100);
    let px=0,py=0;
    for(let k=1;k<=19;k++) {
      const f=k/19, u=bend*f+4*sin(f*8)+jitter(), v=-100*f;
      stroke(px,py,u,v,3.3*(1-f)+.65);
      px=u;py=v;
      if(k<4)continue;
      const sign=k%2?1:-1, length=(1-f)*28+5;
      const a=u+sign*length*(.5+rand()), b=v-6+7*jitter();
      stroke(u,v,a,b,1.35);
      for(let j=0;j<58;j++){
        const s=rand(), xx=a+length*jitter()*.59, yy=b+s*8-4;
        stroke(xx,yy,xx+sign*rand()*6,yy-2-rand()*6,.5+rand()*1.2);
      }
    }
    g.restore();
  }
  if (layer) {
    g.strokeStyle='#121313';
    for(let x=1;x<w;x+=1+floor(rand()*6)) {
      const side=abs(x-w/2)/(w/2);
      const size=pow(side,2)*(layer===2?70:27)*(.3+rand()**3)*(.6+noise(x/55)*.5);
      if(size<3) continue;
      g.globalAlpha=(layer===2?.84:.44)*(.67+rand()*.33);
      pine(x,ridge[x]+size*.22,size,6*jitter());
    }
    if (layer===2) {
      g.globalAlpha=.95;
      for(const [x,size,bend] of [[120,205,18],[181,120,26],[252,165,28],[1825,132,-12],[1890,231,-31],[1950,150,-22]]) {
        pine(x,ridge[x]+12,size,bend);
      }
    }
  }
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
