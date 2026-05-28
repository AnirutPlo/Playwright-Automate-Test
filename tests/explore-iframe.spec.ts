import { test, expect } from '@playwright/test';
import { loginToCortex, selectAppByName } from '../helpers/playwright-helpers';

test('Explore iframes on the page', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  await loginToCortex(page, username, password);
  await selectAppByName(page, 'เวชระเบียน');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(7000); // Wait for iframe to render and load content

  // 1. Get all frames
  const frames = page.frames();
  console.log(`[Iframe Explore] Found ${frames.length} frames on the page.`);
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    console.log(`Frame ${i}: Name="${frame.name()}", URL="${frame.url()}"`);
  }

  // 2. Let's inspect the content of each frame
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    if (frame === page.mainFrame()) continue; // Skip main frame

    try {
      console.log(`\n--- Inspecting Frame ${i} (${frame.url()}) ---`);
      
      // Wait for frame to be fully loaded
      await frame.waitForLoadState('networkidle').catch(() => {});

      // Extract text content of the frame
      const frameText = await frame.evaluate(() => document.body.innerText).catch(e => `Error reading text: ${e.message}`);
      console.log(`[Frame ${i} Text (Truncated)]:\n`, frameText.substring(0, 1000));

      // Find input fields in this frame
      const frameInputs = await frame.evaluate(() => {
        return Array.from(document.querySelectorAll('input, select, textarea, button, a, [role="button"]')).map(el => {
          const text = (el.textContent || '').trim();
          return {
            tagName: el.tagName,
            type: el.getAttribute('type'),
            name: el.getAttribute('name'),
            id: el.id,
            placeholder: el.getAttribute('placeholder'),
            text: text.length < 50 ? text : text.substring(0, 50),
            className: el.className
          };
        });
      }).catch(e => []);

      console.log(`[Frame ${i} Elements]:`, JSON.stringify(frameInputs, null, 2));

      // Try searching for a dummy patient inside the iframe if there's a search input
      const searchInput = frame.locator('input[placeholder*="ค้นหา"], input[placeholder*="HN"], input[type="text"]').first();
      if (await searchInput.isVisible().catch(() => false)) {
        console.log(`[Frame ${i}] Found search input. Performing dummy search...`);
        await searchInput.fill('ไม่มีชื่อคนนี้ในสารบบแน่นอนสิบเก้าแปด');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(4000);
        
        const textAfterSearch = await frame.evaluate(() => document.body.innerText).catch(() => '');
        console.log(`[Frame ${i} Text After Search]:\n`, textAfterSearch.substring(0, 1000));
        
        // Take a screenshot of the frame
        await frame.locator('body').screenshot({ path: `test-results/frame-${i}-after-search.png` });
        console.log(`[Frame ${i}] Saved screenshot after search`);
      }
    } catch (err: any) {
      console.log(`Error inspecting frame ${i}: ${err.message}`);
    }
  }

  // Also take a screenshot of the main page
  await page.screenshot({ path: 'test-results/main-page-final.png', fullPage: true });
});
