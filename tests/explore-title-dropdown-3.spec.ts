import { test, expect } from '@playwright/test';
import { loginToCortex } from '../helpers/playwright-helpers';

test('Explore title dropdown location', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  await loginToCortex(page, username, password);
  await page.goto('https://dev-x.cortexcloud.co/cortex/apps');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000);

  // Click เวชระเบียน
  await page.locator('text="เวชระเบียน"').first().click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(6000);

  const formFrame = page.frameLocator('iframe[src*="/reception/"]').first();
  
  // Click สร้างผู้ป่วยใหม่
  await formFrame.locator('button:has-text("สร้างผู้ป่วยใหม่")').first().click();
  await page.waitForTimeout(6000);

  // Click Title (คำนำหน้า) trigger
  console.log('[Explore Location] Clicking คำนำหน้า trigger...');
  const titleTrigger = formFrame.locator('button._searchbox-trigger-button_1wrks_23').first();
  await expect(titleTrigger).toBeVisible({ timeout: 15000 });
  await titleTrigger.click();
  await page.waitForTimeout(3000);

  // Take screenshot
  await page.screenshot({ path: 'test-results/title-dropdown-location-test.png', fullPage: true });

  // Check if input[placeholder="ค้นหา"] exists inside main page
  const inMainPage = await page.locator('input[placeholder="ค้นหา"]').first().isVisible().catch(() => false);
  console.log(`[Explore Location] Is search input visible in MAIN page? : ${inMainPage}`);
  if (inMainPage) {
    console.log('[Explore Location] Main page input HTML:', await page.locator('input[placeholder="ค้นหา"]').first().evaluate(el => el.outerHTML).catch(() => ''));
  }

  // Check if input[placeholder="ค้นหา"] exists inside iframe (formFrame)
  const inIframe = await formFrame.locator('input[placeholder="ค้นหา"]').first().isVisible().catch(() => false);
  console.log(`[Explore Location] Is search input visible in IFRAME? : ${inIframe}`);
  if (inIframe) {
    console.log('[Explore Location] Iframe input HTML:', await formFrame.locator('input[placeholder="ค้นหา"]').first().evaluate(el => el.outerHTML).catch(() => ''));
  }

  // Let's print out all inputs in the MAIN page
  const mainInputs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('input')).map(el => ({
      placeholder: el.getAttribute('placeholder'),
      id: el.id,
      className: el.className
    }));
  });
  console.log('[Explore Location] All inputs in MAIN page:', JSON.stringify(mainInputs, null, 2));

  // Let's print out all inputs in the IFRAME frame
  const frameObject = page.frames().find(f => f.url().includes('/reception/'));
  if (frameObject) {
    const iframeInputs = await frameObject.evaluate(() => {
      return Array.from(document.querySelectorAll('input')).map(el => ({
        placeholder: el.getAttribute('placeholder'),
        id: el.id,
        className: el.className
      }));
    });
    console.log('[Explore Location] All inputs in IFRAME:', JSON.stringify(iframeInputs, null, 2));
  }
});
