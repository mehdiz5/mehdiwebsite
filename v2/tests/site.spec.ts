import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const colorScheme of ['light','dark'] as const) {
  for (const [width,height] of [[1440,960],[390,844]]) {
    test('homepage '+width+' '+colorScheme, async ({ page }) => {
      await page.setViewportSize({width,height});
      await page.emulateMedia({colorScheme});
      await page.goto('/');
      await expect(page.locator('#skip-intro')).toBeVisible();
      await page.locator('#skip-intro').click();
      await page.mouse.move(1,1);
      await page.evaluate(() => document.fonts.ready);
      const seal = (await page.locator('.ink .seal').boundingBox())!;
      const replay = (await page.locator('#replay').boundingBox())!;
      expect(replay.y).toBeGreaterThan(seal.y + seal.height);
      await expect(page.locator('#art .shamsa')).toHaveCSS('opacity','0.31');
      await expect(page.locator('html')).toHaveCSS('background-color',colorScheme==='dark'?'rgb(22, 24, 22)':'rgb(255, 255, 255)');
      await page.screenshot({path:'test-results/'+colorScheme+'-'+width+'.png'});
      if(width === 1440 && colorScheme === 'light') {
        await page.screenshot({path:'test-results/homepage.png',fullPage:true});
      }
      const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      expect(results.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
      const toggle = page.locator('#theme');
      const opposite = colorScheme === 'dark' ? 'light' : 'dark';
      const checkTheme = async (expected: 'light'|'dark') => {
        await expect(page.locator('html')).toHaveAttribute('data-theme',expected);
        await expect(page.locator('html')).toHaveCSS('background-color',
          expected === 'dark' ? 'rgb(22, 24, 22)' : 'rgb(255, 255, 255)');
        await expect(toggle.locator(expected === 'dark' ? '.sun' : '.moon')).toBeVisible();
        expect(await page.evaluate(()=>localStorage.getItem('mza:theme'))).toBe(expected);
      };
      await toggle.click();
      await checkTheme(opposite);
      await toggle.click();
      await checkTheme(colorScheme);
      await toggle.press('Enter');
      await checkTheme(opposite);
      await page.reload();
      await checkTheme(opposite);
      await toggle.click();
      await checkTheme(colorScheme);
      await expect(page.locator('#skip-intro')).toBeHidden();
      if (width<500) {
        await page.locator('#menu').click();
        await expect(page.getByRole('link',{name:'Research',exact:true})).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.locator('#menu')).toBeFocused();
      }
    });
  }
}

test('theme selection is independent of the browser chrome color scheme',async ({page}) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.goto('/research/');
  // A host stylesheet can advertise both color schemes for native controls.
  await page.addStyleTag({content:'html:root { color-scheme: light dark !important; }'});
  const toggle = page.locator('#theme');
  await toggle.click();
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(22, 24, 22)');
  await toggle.click();
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await page.goto('/about/');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
});

test('dark browser preference yields to explicit choices across tabs and history',async ({page,context})=>{
  const other=await context.newPage();
  for(const tab of [page,other]) {
    await tab.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await tab.goto(tab===page?'/research/':'/courses/');
    await expect(tab.locator('#theme')).toHaveAttribute('aria-pressed','true');
  }
  await page.locator('#theme .sun').click();
  await expect(other.locator('html')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(other.locator('#theme')).toHaveAttribute('aria-pressed','false');
  await other.locator('#theme').press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.goto('/cv/');
  await page.locator('#theme').click();
  await page.goBack();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  // A cached document can miss storage events while it is frozen.
  await page.evaluate(()=>{
    localStorage.setItem('mza:theme','dark');
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  });
  await expect(page.locator('#theme .sun')).toBeVisible();
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(22, 24, 22)');
});

test('system changes apply until a choice is saved, including when storage is blocked',async({page})=>{
  await page.emulateMedia({colorScheme:'light'});
  await page.goto('/about/');
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.evaluate(()=>localStorage.getItem('mza:theme'))).toBeNull();
  await page.locator('#theme').click();
  await page.emulateMedia({colorScheme:'light'});
  await page.emulateMedia({colorScheme:'dark'});
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage unavailable')}}));
  await page.goto('/courses/');
  await expect(page.locator('#theme .sun')).toBeVisible();
  await page.locator('#theme').click();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(page.locator('#theme .moon')).toBeVisible();
  await page.locator('#theme').click();
  await expect(page.locator('#theme .sun')).toBeVisible();
});

test('intro, replay, skip, fragment and reduced motion',async ({page}) => {
  await page.goto('/#research');
  await expect(page.locator('#skip-intro')).toBeHidden();
  await page.goto('/about/');
  await expect(page.locator('#skip-intro')).toHaveCount(0);
  await page.goto('/');
  const skip = page.locator('#skip-intro');
  await expect(skip).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(skip).toBeHidden();
  await page.locator('#replay').click();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(skip).toBeHidden();
  await page.locator('#replay').click();
  await expect(skip).toBeVisible();
  await expect(page.locator('.land')).toBeVisible();
  await expect(page.locator('.sunrise')).toHaveCount(0);
  await page.waitForTimeout(610);
  await page.screenshot({path:'test-results/opening.png'});
  await page.waitForTimeout(2350);
  await page.screenshot({path:'test-results/intro.png'});
  await expect(page.locator('.land')).toBeHidden({timeout:4000});
  await expect(skip).toBeHidden();
  await page.evaluate(()=>localStorage.clear());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await expect(skip).toBeHidden();
  await expect(page.locator('#replay')).toBeHidden();
});

test('keyboard title search opens real Markdown and closes on Escape',async({page})=>{
  await page.goto('/writing/');
  await page.keyboard.press('Control+k');
  await expect(page.locator('#query')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await page.keyboard.press('Meta+k');
  await page.locator('#query').fill('cosine');
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('Cosine similarity');
  await expect(page.locator('.prose')).toContainText('dot product');
});

test('all sections and entries fit small screens and load locally',async({page})=>{
  await page.setViewportSize({width:320,height:720});
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors:string[]=[];
  page.on('pageerror', error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400) errors.push(response.url())});
  await page.goto('/');
  const paths=await page.locator('#results a').evaluateAll(links=>links.map(a=>a.getAttribute('href')!));
  expect(paths.length).toBeGreaterThanOrEqual(12);
  for(const path of ['/',...paths]){
    expect((await page.goto(path))?.ok(),path).toBeTruthy();
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(320);
  }
  expect(errors).toEqual([]);
});

test('a course card opens a curriculum and connects consecutive articles',async({page})=>{
  await page.goto('/courses/');
  await expect(page.locator('a[href*="/courses/representation-learning/"]')).toHaveCount(0);
  const card=page.locator('.course-card').filter({hasText:'Agentic Memory'});
  await expect(card.locator('.syllabus a')).toHaveCount(8);
  await expect(card.locator('.cover img')).toHaveJSProperty('complete',true);
  expect(await card.locator('.cover img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await card.locator('.cover').click();
  await expect(page).toHaveURL('/courses/agentic-memory/');
  await page.locator('.course-index .syllabus a').first().click();
  await expect(page.locator('.lesson-meta')).toContainText('Chapter 1 of 8');
  await expect(page.locator('.prose')).toHaveCSS('font-family',/Source Serif 4/);
  await expect(page.locator('.chapters [rel=prev]')).toHaveCount(0);
  await page.locator('.chapters [rel=next]').click();
  await page.locator('.course-menu summary').click();
  await expect(page.locator('.course-menu [aria-current]')).toContainText('The KV cache and computational efficiency');
  await page.locator('.course-menu a').last().click();
  await expect(page.locator('.chapters [rel=next]')).toHaveCount(0);
  await page.locator('.chapters [rel=prev]').click();
  await expect(page.locator('.lesson-meta')).toContainText('Chapter 7 of 8');
});

test('documentation navigation filters notes and collapses on narrow screens',async({page})=>{
  await page.goto('/knowledge/');
  const panel=page.locator('.kb-nav');
  await panel.locator('input').fill('no such note');
  await expect(panel.getByRole('status')).toBeVisible();
  await panel.locator('input').fill('vectors');
  await panel.getByText('Cosine similarity').click();
  await expect(panel.locator('[aria-current]')).toHaveText('Cosine similarity');
  await page.setViewportSize({width:375,height:812});
  await expect(panel.locator('input')).toBeHidden();
  await panel.getByText('Browse notes').click();
  await panel.getByText('All notes').click();
  await expect(page).toHaveURL('/knowledge/');
});

test('reading and navigation still work with JavaScript disabled',async({browser,baseURL})=>{
  const page = await browser.newPage({ javaScriptEnabled:false,baseURL,viewport:{width:375,height:740} });
  await page.goto('/');
  await expect(page.locator('#skip-intro')).toBeHidden();
  await page.locator('nav a[href="/research/"]').click();
  await page.locator('.rows a[href="/research/hhnet/"]').click();
  await expect(page.locator('.prose')).toContainText('Abstract');
  await page.close();
});

test('tablet layout and touch navigation',async ({browser,baseURL})=>{
  const page = await browser.newPage({baseURL,hasTouch:true,viewport:{width:820,height:1080}});
  await page.goto('/');
  await page.locator('#skip-intro').tap();
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('#menu')).toBeVisible();
  await page.locator('#menu').tap();
  await page.locator('nav a[href="/about/"]').tap();
  await expect(page.locator('.prose')).toContainText('IRT SystemX');
  await page.locator('header .brand').tap();
  await expect(page.locator('#skip-intro')).toBeHidden();
  await page.locator('.explore').tap();
  await expect(page).toHaveURL(/#research$/);
  await page.close();
});

test('the seal links home from both ends of the page', async ({page}) => {
  await page.goto('/about/');
  const brands = page.locator('.brand');
  await expect(brands).toHaveCount(2);
  for (const brand of await brands.all()) {
    await expect(brand).toHaveAttribute('href','/');
    await expect(brand.locator('img')).toHaveAttribute('src','/favicon.svg');
    await expect(brand).toHaveText('MZA');
  }
  await page.locator('footer .brand').click();
  await expect(page).toHaveURL('/');
});

test('homepage features selected papers while Research and CV use publication dates', async ({page}) => {
  await page.goto('/#research');
  const links = page.locator('#research .rows a');
  await expect(links.nth(0)).toHaveAttribute('href','/research/rave/');
  await expect(links.nth(1)).toHaveAttribute('href','/research/hhnet/');
  const order = [/ICML Workshop/,/NeurIPS Workshop/,/ECIR/,/WEBIST/,/Preprint/];
  await page.goto('/research/');
  await expect(page.locator('main .rows .meta')).toHaveText(order);
  await page.goto('/cv/');
  await expect(page.locator('.paper .when')).toHaveText(order);
});

test('scroll paints a divider without blocking reading or reduced motion', async ({page}) => {
  await page.goto('/');
  await page.locator('#skip-intro').click();
  const heading=page.locator('#research .section-heading');
  await page.evaluate(()=>window.scrollTo({top:530,behavior:'instant'}));
  await expect(heading).toHaveClass(/painted/);
  await heading.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
  await expect(heading).toBeVisible();
  expect(await heading.evaluate(el=>Number(getComputedStyle(el,'::before').opacity))).toBeGreaterThan(.9);
  await page.screenshot({path:'test-results/scroll.png'});
  const bottom = await page.locator('#research').evaluate(el=>el.offsetTop+el.offsetHeight);
  await page.evaluate(y=>window.scrollTo({top:y-60,behavior:'instant'}),bottom);
  await expect(heading).toHaveClass(/painted/);
  await page.evaluate(y=>window.scrollTo({top:y+20,behavior:'instant'}),bottom);
  await expect(heading).not.toHaveClass(/painted/);
  await page.evaluate(()=>window.scrollTo({top:530,behavior:'instant'}));
  await expect(heading).toHaveClass(/painted/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#writing');
  await expect(page.locator('.enso')).toBeHidden();
  await expect(page.locator('#writing')).toBeInViewport();
  expect(await page.locator('#writing').evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
});

test('the intro and hover draw the same open ring with a rising tip',async ({page})=>{
  await page.goto('/');
  for(const selector of ['.enso', '.hover-ring']){
    if(selector==='.hover-ring'){
      await page.locator('#skip-intro').click();
      await page.locator('#art').hover();
    }
    const ring=page.locator(selector);
    await expect(ring).toBeVisible();
    const shape=await ring.locator('path').first().evaluate((path:SVGPathElement)=>{
      const length=path.getTotalLength();
      const start=path.getPointAtLength(0);
      const end=path.getPointAtLength(length);
      const before=path.getPointAtLength(length-58);
      return {gap:Math.hypot(end.x-start.x,end.y-start.y),rise:before.y-end.y,
        animated:path.getAnimations().some(a=>a.effect?.getTiming().duration)};
    });
    expect(shape.gap).toBeGreaterThan(80);
    expect(shape.rise).toBeGreaterThan(15);
    expect(shape.animated).toBe(true);
  }
});

test('the gold mosaic assembles in waves and stays still with reduced motion',async ({page})=>{
  await page.goto('/');
  await expect(page.locator('.mosaic .zellij')).toHaveCount(2);
  const tiles=page.locator('.mosaic .left .tile');
  const wave=await tiles.evaluateAll(nodes=>nodes.map(node=>{
    const tile=node as SVGUseElement;
    return {
      delay:tile.getAnimations()[0]?.effect?.getTiming().delay,
      width:tile.getBBox().width,
      target:document.querySelector(tile.href.baseVal)?.id
    };
  }));
  expect(wave.length).toBeGreaterThan(8);
  expect(wave.every(t=>t.target && t.width>0)).toBe(true);
  expect(new Set(wave.map(t=>t.delay)).size).toBeGreaterThan(3);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.land')).toBeHidden();
  await page.locator('#art').hover();
  await expect(page.locator('.halo')).toBeHidden();
  await expect(page.locator('#art .lattice')).toBeVisible();
});

test('tracing the signature shows ornament, leaves ink, then clears', async ({page})=>{
  await page.goto('/');
  await page.locator('#skip-intro').click();
  const box=await page.locator('#art').boundingBox();
  if (!box) throw Error('Missing signature');
  await page.mouse.move(box.x+90,box.y+120);
  await page.mouse.move(box.x+235,box.y+180,{steps:12});
  await expect(page.locator('.halo')).toBeVisible();
  await expect(page.locator('.halo .zellij.compact')).toHaveCount(2);
  const ink = () => page.locator('#pen').evaluate((canvas:HTMLCanvasElement)=>
    canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data.some(x=>x>0));
  await expect.poll(ink).toBe(true);
  await page.mouse.move(1,1);
  await expect(page.locator('.halo')).toBeHidden();
  await expect.poll(ink).toBe(false);
});

test('homepage profile links, signature and downloadable CV', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('.hero [lang="ar"], .section-heading [lang="ar"]')).toHaveCount(0);
  await expect(page.locator('#art .shamsa')).toBeVisible();
  const links = page.locator('.profiles a');
  await expect(page.locator('.hero .role')).toContainText('AI Researcher & Engineer · PhD Candidate');
  await expect(links.nth(0)).toHaveAttribute('href','https://github.com/mehdiz5');
  await expect(links.nth(1)).toHaveAttribute('href',/^https:\/\/scholar\.google\.com\/citations\?user=9BigTpwAAAAJ/);
  await expect(links.nth(2)).toHaveAttribute('href','https://www.linkedin.com/in/adjal-mehdi-zakaria-a40a39223/');
  await links.nth(3).click();
  await expect(page).toHaveURL(/\/cv\/$/);
  await expect(page.locator('.sheet')).toHaveCount(2);
  await expect(page.locator('.cv')).toContainText('CombiLatent');
  const url = await page.locator('.cv a[download]').getAttribute('href');
  const pdf = await page.request.get(url!);
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0,5).toString()).toBe('%PDF-');
});

test('reading outline, local fonts and code controls work in both themes',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/knowledge/mathematics/cosine-similarity/');
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.prose')).toHaveCSS('font-family',/DM Sans/);
  const code=page.locator('pre code').first();
  await expect(code).toHaveCSS('font-family',/JetBrains Mono/);
  await page.getByRole('button',{name:'Copy code'}).first().click();
  const copied=await page.evaluate(()=>navigator.clipboard.readText());
  expect(copied.replaceAll('\r\n','\n')).toBe(await code.textContent());
  const keyword = code.locator('span[style]').first();
  const light = await keyword.evaluate(el=>getComputedStyle(el).color);
  for (const mode of ['light','dark']) {
    if (mode==='dark') {
      await page.locator('#theme').click();
      await expect(keyword).not.toHaveCSS('color',light);
    }
    const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(results.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.failureSummary)])).toEqual([]);
  }
  await page.setViewportSize({width:360,height:720});
  await page.goto('/writing/ai/guide-pytorch/');
  await expect(page.locator('.prose')).toHaveCSS('font-family',/Source Serif 4/);
  await expect(page.locator('.outline details')).not.toHaveAttribute('open','');
  await page.locator('.outline summary').click();
  await page.locator('.outline a').nth(2).click();
  await expect(page).toHaveURL(/#project-layout$/);
  await expect(page.locator('.outline a').nth(2)).toHaveAttribute('aria-current','location');
  await page.getByRole('button',{name:'Wrap lines'}).first().click();
  expect(await page.locator('pre').first().evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});
