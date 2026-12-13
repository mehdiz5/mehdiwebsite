import { chromium } from '@playwright/test';
import { readdir,readFile } from 'node:fs/promises';
import { sep } from 'node:path';

const root = new URL('https://mehdiz5.github.io/mehdiwebsite/');
const dist = new URL('../dist/', import.meta.url);
const files = new Set((await readdir(dist,{recursive:true})).map(path=>path.split(sep).join('/')));
const errors = new Set();
function check(value, source) {
  if (!value || value.startsWith('#')) return;
  const target = new URL(value, new URL(source,root));
  if (target.origin!==root.origin) return;
  const path = decodeURIComponent(target.pathname);
  const relative = path.slice(root.pathname.length);
  if (!path.startsWith(root.pathname) || !files.has(relative+(path.endsWith('/')?'index.html':''))) {
    errors.add(source+' links to missing '+path);
  }
}
if (files.has('CNAME')) throw Error('Unexpected custom domain file');
if ([...files].some(file=>file.startsWith('knowledge/'))) throw Error('Knowledge is local only. Check the Pages configuration.');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({javaScriptEnabled:false});
  let count = 0;
  for (const file of files) {
    if (!/\.(html|css)$/.test(file)) continue;
    const source = await readFile(new URL(file,dist),'utf8');
    if (file.endsWith('.html')) {
      count++;
      // Parse in a detached document so redirects and scripts never execute.
      const links = await page.evaluate(html=>{
        const dom=new DOMParser().parseFromString(html,'text/html');
        return [...dom.querySelectorAll('[href],[src]')].map(el=>el.getAttribute('href')||el.getAttribute('src'));
      },source);
      for (const value of links) check(value,file);
    }
    if (file.endsWith('.css')) {
      for(const match of source.matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(match[1],file);
    }
  }
  if (!count || !files.has('index.html')) throw Error('Missing homepage');
  if (errors.size) throw Error([...errors].join('\n'));
  console.log('Checked local links and assets for '+count+' HTML files under '+root.pathname);
} finally {
  await browser.close();
}
