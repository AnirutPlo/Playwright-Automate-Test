import { test, expect } from '@playwright/test';
import { loginToCortex, selectAppByName } from '../helpers/playwright-helpers';

test('Explore patient registration form', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  await loginToCortex(page, username, password);
  await selectAppByName(page, 'เวชระเบียน');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(6000);

  // 1. Locate the embedded search-patient iframe
  const receptionFrame = page.frameLocator('iframe[src*="/reception/embedded/search-patient"]');
  
  // 2. Locate and click "สร้างผู้ป่วยใหม่" (Create New Patient) button
  const createPatientButton = receptionFrame.locator('button:has-text("สร้างผู้ป่วยใหม่")').first();
  await expect(createPatientButton).toBeVisible({ timeout: 15000 });
  console.log('[Register Explore] Clicking "สร้างผู้ป่วยใหม่" button...');
  await createPatientButton.click();

  // 3. Wait for the form to load (give it some time)
  await page.waitForTimeout(6000);
  
  // Let's check if the iframe URL changed or if we are still in the same iframe
  // Let's list all frames again to see if a new one was created or URL changed
  const frames = page.frames();
  console.log(`[Register Explore] Total frames after clicking: ${frames.length}`);
  for (let i = 0; i < frames.length; i++) {
    console.log(`Frame ${i}: URL="${frames[i].url()}"`);
  }

  // Find the active registration frame
  // The url might be different, let's find any frame containing registration text
  let formFrame = page.mainFrame();
  for (const f of page.frames()) {
    const text = await f.evaluate(() => document.body.innerText).catch(() => '');
    if (text.includes('คำนำหน้า') || text.includes('ชื่อจริง') || text.includes('ชื่อกึ่งกลาง') || text.includes('นามสกุล') || text.includes('บัตรประจำตัวประชาชน') || text.includes('บันทึก')) {
      formFrame = f;
      console.log(`[Register Explore] Found matching form frame: URL="${f.url()}"`);
      break;
    }
  }

  if (formFrame === page.mainFrame()) {
    console.log('[Register Explore] Warning: Could not find explicit form frame by text. Printing all frames text instead...');
    for (let i = 0; i < frames.length; i++) {
      const txt = await frames[i].evaluate(() => document.body.innerText).catch(() => '');
      console.log(`Frame ${i} text snippet:\n`, txt.substring(0, 500));
    }
  }

  // 4. Extract all inputs, selects, textareas, and buttons from the formFrame
  const formElements = await formFrame.evaluate(() => {
    return Array.from(document.querySelectorAll('input, select, textarea, button, a, [role="button"], span.rt-Text')).map(el => {
      const text = (el.textContent || '').trim();
      const parentLabel = el.closest('label')?.textContent?.trim() || '';
      return {
        tagName: el.tagName,
        type: el.getAttribute('type'),
        name: el.getAttribute('name'),
        id: el.id,
        placeholder: el.getAttribute('placeholder'),
        text: text.length < 50 ? text : text.substring(0, 50),
        parentLabel: parentLabel.length < 100 ? parentLabel : parentLabel.substring(0, 100),
        className: el.className
      };
    });
  }).catch(() => []);

  console.log('[Register Explore] Form Elements:\n', JSON.stringify(formElements, null, 2));

  // Take screenshots of all frames to see the visual layout
  await page.screenshot({ path: 'test-results/main-page-register-form.png', fullPage: true });
  
  for (let i = 0; i < frames.length; i++) {
    try {
      await frames[i].locator('body').screenshot({ path: `test-results/frame-${i}-register-form.png` });
      console.log(`[Register Explore] Saved screenshot for Frame ${i}`);
    } catch (e) {}
  }
});
