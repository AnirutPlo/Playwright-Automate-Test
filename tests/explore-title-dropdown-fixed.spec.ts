import { test, expect } from '@playwright/test';
import { loginToCortex } from '../helpers/playwright-helpers';

test('Explore title dropdown elements correct frame', async ({ page }) => {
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

  const formFrameLocator = page.frameLocator('iframe[src*="/reception/"]');
  
  // Click สร้างผู้ป่วยใหม่
  await formFrameLocator.locator('button:has-text("สร้างผู้ป่วยใหม่")').first().click();
  await page.waitForTimeout(6000);

  // Find the exact create-patient Frame object
  const formFrame = page.frames().find(f => f.url().includes('/create-patient'));
  if (!formFrame) {
    console.log('[Explore Title] Error: Create Patient frame not found. Current frames:');
    for (const f of page.frames()) {
      console.log(`- URL: ${f.url()}`);
    }
    return;
  }
  console.log(`[Explore Title] Found Create Patient Frame: URL="${formFrame.url()}"`);

  // Click Title (คำนำหน้า) trigger
  console.log('[Explore Title] Clicking คำนำหน้า trigger...');
  const titleTrigger = formFrame.locator('button._searchbox-trigger-button_1wrks_23').first();
  await titleTrigger.click();
  await page.waitForTimeout(3000);

  // Take screenshot to see if popover is open
  await page.screenshot({ path: 'test-results/title-dropdown-open.png', fullPage: true });

  // Print all elements inside the iframe to see what newly appeared!
  const elements = await formFrame.evaluate(() => {
    return Array.from(document.querySelectorAll('input, select, textarea, button, span, div, li, [role="option"]')).map(el => {
      const text = (el.textContent || '').trim();
      const style = window.getComputedStyle(el);
      return {
        tagName: el.tagName,
        type: el.getAttribute('type'),
        name: el.getAttribute('name'),
        id: el.id,
        placeholder: el.getAttribute('placeholder'),
        role: el.getAttribute('role'),
        text: text.length < 50 ? text : text.substring(0, 50),
        className: el.className,
        visible: style.display !== 'none' && style.visibility !== 'hidden'
      };
    }).filter(item => item.visible && item.text.length > 0 && item.text.length < 100);
  });

  console.log('[Explore Title] Visible elements with text:', JSON.stringify(elements, null, 2));

  // Let's print all input elements in the create-patient frame
  const inputs = await formFrame.evaluate(() => {
    return Array.from(document.querySelectorAll('input')).map(el => ({
      tagName: el.tagName,
      type: el.getAttribute('type'),
      name: el.getAttribute('name'),
      id: el.id,
      placeholder: el.getAttribute('placeholder'),
      className: el.className,
      value: el.value
    }));
  });
  console.log('[Explore Title] All input elements in create-patient frame:', JSON.stringify(inputs, null, 2));
});
