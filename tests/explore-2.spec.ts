import { test, expect } from '@playwright/test';
import { loginToCortex, selectAppByName } from '../helpers/playwright-helpers';

test('Explore Medical Record Home Page Deeply', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  console.log(`[Explore] Logging in as ${username}...`);
  await loginToCortex(page, username, password);

  console.log('[Explore] Selecting App "เวชระเบียน"...');
  await selectAppByName(page, 'เวชระเบียน');

  // Wait for the app page to load completely
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(5000);

  console.log(`[Explore] Current URL: ${page.url()}`);

  // List all text on the page
  const textContent = await page.evaluate(() => document.body.innerText);
  console.log('[Explore] Entire Page Text Content:\n', textContent);

  // List ALL buttons and links on the page
  const allClickables = await page.evaluate(() => {
    const elts = Array.from(document.querySelectorAll('button, a, [role="button"], span, div'));
    // Filter clickables that have some text and are visible
    return elts
      .filter(el => {
        const text = (el.textContent || '').trim();
        const style = window.getComputedStyle(el);
        return text.length > 0 && text.length < 100 && style.display !== 'none' && style.visibility !== 'hidden';
      })
      .map(el => ({
        tagName: el.tagName,
        text: el.textContent?.trim(),
        id: el.id,
        className: el.className,
        role: el.getAttribute('role')
      }));
  });

  console.log('[Explore] All Visible Clickable-like elements:', JSON.stringify(allClickables, null, 2));

  // Search for a dummy patient to see if "Create Patient" button appears
  const searchInput = page.locator('input[placeholder="ค้นหาผู้ป่วย"]').first();
  if (await searchInput.isVisible()) {
    console.log('[Explore] Typing dummy search term...');
    await searchInput.fill('ไม่มีชื่อแบบนี้ในระบบแน่นอนเก้าเก้า');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(4000);
    await page.screenshot({ path: 'test-results/after-search-dummy.png', fullPage: true });
    
    const afterSearchText = await page.evaluate(() => document.body.innerText);
    console.log('[Explore] Page Text after search:\n', afterSearchText);
    
    // Find clickables after search
    const afterSearchClickables = await page.evaluate(() => {
      const elts = Array.from(document.querySelectorAll('button, a, [role="button"], span, div'));
      return elts
        .filter(el => {
          const text = (el.textContent || '').trim();
          const style = window.getComputedStyle(el);
          return text.length > 0 && text.length < 100 && style.display !== 'none' && style.visibility !== 'hidden';
        })
        .map(el => ({
          tagName: el.tagName,
          text: el.textContent?.trim(),
          id: el.id,
          className: el.className
        }));
    });
    console.log('[Explore] Clickables after search:', JSON.stringify(afterSearchClickables, null, 2));
  }
});
