import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import cv from './scripts/cv.mjs';

const pages = process.env.PAGES_BUILD === 'true';
const base = pages ? '/mehdiwebsite' : '';
// Authors can always use site-relative links, even when the site is under a project path.
const localLinks = {
  name:'site-links',
  element:{
    filter:['a','img'],
    visit(node, ctx) {
      const key = node.tagName === 'a' ? 'href' : 'src';
      const path = node.properties?.[key];
      if (typeof path === 'string' && /^\/(?!\/)/.test(path)) ctx.setProperty(node,key,base+path);
    }
  }
};

export default defineConfig({
  output: 'static',
  vite: {
    server:{watch:{ignored:['**/.tools/**','**/.science/render-*/**','**/.science/cache/**','**/.science/public/**']}},
  },
  site: pages ? 'https://mehdiz5.github.io' : undefined,
  base: base + '/',
  trailingSlash:'always',
  redirects:{
    '/experience/':base+'/about/',
    '/papers/':base+'/research/',
    '/papers/page/1/':base+'/research/',
    '/papers/research/':base+'/research/',
    '/papers/hhnet/':base+'/research/hhnet/',
    '/papers/meta/':base+'/research/meta/',
    '/papers/beamwalk/':base+'/research/beamwalk/',
    '/blog/':base+'/writing/',
    '/blog/blog/':base+'/writing/',
    '/blog/page/1/':base+'/writing/',
    '/blog/guide-pytorch/':base+'/writing/ai/guide-pytorch/',
    '/blog/how-to-structure-dl-research-project/':base+'/writing/ai/guide-pytorch/',
    '/categories/':base+'/writing/',
    '/tags/':base+'/writing/',
  },
  markdown:{
    processor:satteri({hastPlugins:[localLinks]}),
    shikiConfig:{themes:{light:'github-light-default',dark:'github-dark'},defaultColor:'light',wrap:false},
  },
  integrations: [cv(base)],
  devToolbar: { enabled: false },
});
