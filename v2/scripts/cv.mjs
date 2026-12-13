// Print the same Astro page for the download and the static build.
// Build rendering is offline. During development use only the local Astro port.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const filename = 'Mehdi-Zakaria-Adjal-CV.pdf';
async function renderCV({dir,port,base}) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ colorScheme: 'light', reducedMotion: 'reduce', javaScriptEnabled: !dir });
    const origin = port ? 'http://127.0.0.1:'+port : 'http://cv.localhost';
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (!dir) return route.continue();
      if (!url.pathname.startsWith(base+'/')) return route.abort();
      const relative = url.pathname.slice(base.length+1);
      const path = relative === 'cv/' ? 'cv/index.html' : relative;
      if (!/^(cv\/index\.html|favicon\.svg|_astro\/[\w.-]+)$/.test(path)) return route.abort();
      return route.fulfill({body:await readFile(new URL(path,dir)),
        contentType: path.endsWith('.css')?'text/css':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.woff2')?'font/woff2':'text/html'});
    });
    await page.emulateMedia({media:'print'});
    const response=await page.goto(origin+base+'/cv/');
    if(!response?.ok()) throw Error('CV page could not be rendered');
    await page.locator('.sheet').first().waitFor({timeout:5000});
    await page.evaluate(()=>document.fonts.ready);
    return await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:true});
  } finally {
    await browser.close();
  }
}
export default base => ({
  name:'mza-cv',
  hooks:{
    'astro:build:done':async ({dir})=>{
      await writeFile(new URL(filename,dir),await renderCV({dir,base}));
    },
    'astro:server:setup':({server})=>{
      let pending;
      server.middlewares.use(async (req,res,next)=>{
        if(req.url!==base+'/'+filename) return next();
        try {
          pending ??= renderCV({base,port:req.socket.localPort}).finally(()=>{pending=undefined});
          const pdf=await pending;
          res.writeHead(200,{'Content-Type':'application/pdf','Cache-Control':'no-store'});
          res.end(pdf);
        } catch(e) {next(e)}
      });
    }
  }
});
