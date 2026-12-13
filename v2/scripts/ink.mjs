// Render the original ink study once, offline. Coordinates specify x, y and
// pressure radius at each knot. The site only ships the transparent impressions.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const strokes = [
  [ // Meem and the connecting baseline
    [[485,254,0],[549,297,22],[602,304,11],[599,250,14],[568,179,32],[531,213,13],[489,280,7],[427,298,16],[349,285,21],[311,290,0]],
  ],
  [ // Ha and dal. The tall entry tapers to a point.
    [[327,308,0],[425,260,5],[459,202,18],[436,91,28],[452,43,0],[393,136,5],[351,266,7],[370,350,21],[436,375,16],[457,350,6],[421,303,10],[367,296,19],[315,271,18],[282,188,27],[271,128,17],[288,91,0]],
    [[309,248,0],[267,281,10],[202,283,22],[173,259,7],[191,216,0]],
  ],
  [ // Ya, stretched below the other three letters
    [[159,187,0],[130,147,26],[72,183,10],[38,265,4],[97,292,16],[245,344,31],[336,409,9],[251,451,26],[112,443,37],[20,388,17],[6,302,0]],
    [[213,466,0],[338,435,6],[474,430,1.5],[589,446,0]],
    [[100,529,0],[122,529,21],[144,529,0]],
    [[160,529,0],[182,529,21],[204,529,0]],
  ],
];

// Separate plates for the open brush ring and section dividers.
// Keep the three original impressions and their seeds independent of these.
strokes.push([
  [[513,164,33],[545,223,45],[557,306,41],[533,422,38],[436,521,31],
   [295,553,24],[161,508,19],[72,400,20],[52,287,26],[95,157,30],
   [202,71,22],[307,49,18],[381,60,14],[429,64,9],[463,56,4],[492,36,0]],
  [[88,464,0],[51,378,4],[41,281,3],[73,176,1],[159,85,0]],
  [[278,62,0],[341,66,2],[405,77,2.2],[448,71,1],[479,54,0]],
], [
  [[21,52,7],[83,43,17],[241,37,12],[448,37,8],[722,40,6],[924,35,3],[1185,24,0]],
  [[46,64,0],[204,55,2],[551,48,1],[720,45,0]],
]);

function paint({paths, layer}) {
  const canvas = document.createElement('canvas');
  canvas.width = [1280,1280,1280,1200,2400][layer];
  canvas.height = layer === 4 ? 160 : 1200;
  const g = canvas.getContext('2d');
  g.scale(2,2);
  if (layer < 3) {
    g.translate(320,268);
    g.rotate(-.29);
    g.scale(.96,.96);
    g.translate(-311,-286);
  }
  let seed = 5938 + layer;
  const rand = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const signed = () => rand()*2 - 1;
  const {sin,cos,abs,PI} = Math;
  // Catmull-Rom interpolation keeps pressure and velocity continuous.
  function sample(path,t) {
    const i = Math.floor(t);
    const f = t-i, b = path[i], a = path[i-1] || b;
    const c = path[i+1] || b, d = path[i+2] || c;
    return b.map((v,k) => v + .5*f*(c[k]-a[k] + f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  }
  for (const path of paths) {
    const n = (path.length-1)*60;
    const points = Array.from({ length:n+1 },(_,i) => {
      const [x,y,w] = sample(path,i/60);
      const [u,v] = sample(path,Math.min(n,i+.2)/60);
      const angle = Math.atan2(v-y,u-x) + PI/2;
      return {x,y,w,c:cos(angle),s:sin(angle)};
    });
    // Bristle groups separate as the brush runs dry.
    for (let j=0;j<325;j++) {
      const r = signed(), edge = abs(r);
      const gap = sin(31*r)+sin(62*r)+sin(173*r);
      const phase = rand()*6, loose = edge > .88;
      const off = r*(1+(loose ? .49*rand()**4 : 0));
      const color = Math.floor(8+rand()**4*42);
      g.strokeStyle = 'rgb('+color+','+color+','+(color-1)+')';
      const ring = layer===3 && path===paths[0];
      const from = Math.round(n*rand()*(ring ? .023 : .05)*(1.2+.28*gap));
      const dry = (layer===2 && n>240) || layer>=3;
      // Keep a few loaded bristles together through the last upward flick.
      const lift = ring ? .04 + .13*edge : dry ? .24 : .028;
      const to = n-Math.round(n*rand()**1.2*lift*(1.1-.3*gap));
      const width = (.48+rand()**2*2.3)*(loose ? .42 : 1);
      const alpha = rand()*.65+.15;
      let drift = 0;
      g.lineCap = 'round';
      for(let i=from;i<to;i++) {
        const {x,y,w,c,s}=points[i];
        drift = drift*.92+signed()*.13;
        const offset = (off + sin(phase+i*.022)*.035 + drift*.06 + .015*sin(i*.18))*w + signed()*.71;
        const X=x+offset*c,Y=y+offset*s;
        if (i===from || rand()<.08) {
          if(i!==from) {g.lineTo(X,Y);g.stroke()}
          g.beginPath();
          g.moveTo(X,Y);
          g.globalAlpha = alpha * (.45+rand()*.54);
          g.lineWidth = width*(.5+rand()*.6)*Math.min(1,.25+w/9);
        } else g.lineTo(X,Y);
      }
      g.stroke();
    }
  }
  // Satellites of ink near changes of direction.
  const pools = [
    [[579,270,32,47,4]],
    [[426,107,35,41,4],[269,180,36,35,3]],
    [[145,436,48,51,5],[48,384,25,48,3],[348,426,30,39,3]],
    [[525,194,34,69,5],[110,149,59,70,4],[410,523,43,47,5],[86,388,38,41,3],[456,55,19,12,1.8]],
    [[87,45,18,42,3],[242,31,18,28,2],[656,36,21,12,1.3]],
  ];
  g.fillStyle='#10100f';
  for(const [x,y,d,count,size] of pools[layer]) {
    for(let i=0;i<count;i++){
      const r = rand()**6*size+.45;
      const X=x+(signed()+signed())*d, Y=y+(signed()+signed())*d;
      g.globalAlpha=.52+rand()*.47;
      g.beginPath();
      for(let k=0;k<=18;k++) {
        const theta=k*PI/9, radius=r*(1+signed()*.19);
        g.lineTo(X+cos(theta)*radius,Y+sin(theta)*radius*1.22);
      }
      g.fill();
    }
  }
  return canvas.toDataURL('image/webp',.91).split(',')[1];
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [layer,paths] of strokes.entries()) {
    if (process.argv.includes('--ring') && layer!==3) continue;
    const data = await page.evaluate(paint,{paths,layer});
    await writeFile('public/ink-'+layer+'.webp', Buffer.from(data,'base64'));
  }
} finally {
  await browser.close();
}
