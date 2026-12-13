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
      await expect(page.locator('html')).toHaveCSS('background-color',colorScheme==='dark'?'rgb(22, 24, 22)':'rgb(255, 255, 255)');
      await page.screenshot({path:'test-results/'+colorScheme+'-'+width+'.png'});
      if(width === 1440 && colorScheme === 'light') {
        await page.screenshot({path:'test-results/homepage.png',fullPage:true});
      }
      const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      expect(results.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
      await page.locator('#theme').click();
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme',colorScheme==='dark'?'light':'dark');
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
  await page.waitForTimeout(1630);
  await page.screenshot({path:'test-results/intro.png'});
  await expect(skip).toBeHidden({timeout:4000});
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

test('reading and navigation still work with JavaScript disabled',async({browser,baseURL})=>{
  const page = await browser.newPage({ javaScriptEnabled:false,baseURL,viewport:{width:375,height:740} });
  await page.goto('/');
  await expect(page.locator('#skip-intro')).toBeHidden();
  await page.locator('nav a[href="/research/"]').click();
  await page.locator('.rows a').first().click();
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
  await page.locator('.brand').tap();
  await expect(page.locator('#skip-intro')).toBeHidden();
  await page.locator('.explore').tap();
  await expect(page).toHaveURL(/#research$/);
  await page.close();
});
