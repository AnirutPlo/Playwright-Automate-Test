import { test, expect } from '@playwright/test';
import { loginToCortex } from '../helpers/playwright-helpers';

test('Robust patient registration form explorer', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  console.log(`[Explore] Logging in as ${username}...`);
  await loginToCortex(page, username, password);

  // Navigate directly to the apps page and wait for loading
  const appsUrl = 'https://dev-x.cortexcloud.co/cortex/apps';
  console.log(`[Explore] Navigating directly to apps page: ${appsUrl}`);
  await page.goto(appsUrl);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(5000);

  // Find and click "เวชระเบียน" app card with highly resilient selectors and long timeout
  const appSelector = page.locator('text="เวชระเบียน"').first();
  await expect(appSelector).toBeVisible({ timeout: 30000 });
  console.log('[Explore] Found "เวชระเบียน" app card, clicking it...');
  await appSelector.scrollIntoViewIfNeeded();
  await appSelector.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(8000); // Wait for the main page and iframe to load

  console.log(`[Explore] Main Page URL: ${page.url()}`);

  // Find the reception iframe
  const iframeSelector = 'iframe[src*="/reception/"]';
  const iframeElement = page.locator(iframeSelector).first();
  await expect(iframeElement).toBeVisible({ timeout: 30000 });
  
  const receptionFrame = page.frameLocator(iframeSelector);
  console.log('[Explore] Found reception iframe, waiting for "สร้างผู้ป่วยใหม่" button...');

  // Wait for "สร้างผู้ป่วยใหม่" button inside the iframe
  const createPatientButton = receptionFrame.locator('button:has-text("สร้างผู้ป่วยใหม่")').first();
  await expect(createPatientButton).toBeVisible({ timeout: 30000 });
  console.log('[Explore] Clicking "สร้างผู้ป่วยใหม่" button inside the iframe...');
  await createPatientButton.scrollIntoViewIfNeeded();
  await createPatientButton.click();

  // Wait for the form to load inside the iframe
  await page.waitForTimeout(6000);

  // Let's find which frame contains the registration form
  const frames = page.frames();
  console.log(`[Explore] Total active frames: ${frames.length}`);

  let formFrame = page.mainFrame();
  for (const f of frames) {
    const text = await f.evaluate(() => document.body.innerText).catch(() => '');
    if (text.includes('คำนำหน้า') || text.includes('ชื่อ') || text.includes('นามสกุล') || text.includes('บัตรประชาชน') || text.includes('บันทึก')) {
      formFrame = f;
      console.log(`[Explore] Found matching form frame: URL="${f.url()}"`);
      break;
    }
  }

  if (formFrame === page.mainFrame()) {
    // If not found by specific text, let's look at Frame 2 or fallback to the receptionFrame
    console.log('[Explore] Could not find form frame by text, fallback to checking Frame 2...');
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (f.url().includes('/reception/')) {
        formFrame = f;
        console.log(`[Explore] Using Frame ${i} as form frame: URL="${f.url()}"`);
        break;
      }
    }
  }

  // Extract all inputs, selects, labels, and text contents from the form frame
  const formDetails = await formFrame.evaluate(() => {
    // Helper to get labels or parent container text
    return Array.from(document.querySelectorAll('input, select, textarea, button, span, label')).map(el => {
      const tagName = el.tagName;
      const type = el.getAttribute('type');
      const name = el.getAttribute('name');
      const id = el.id;
      const placeholder = el.getAttribute('placeholder');
      const text = (el.textContent || '').trim();
      const className = el.className;
      
      // If it's an input/select, find its label if possible
      let labelText = '';
      if (tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA') {
        // Try to find label element with for=id
        if (id) {
          const lbl = document.querySelector(`label[for="${id}"]`);
          if (lbl) labelText = lbl.textContent?.trim() || '';
        }
        // Try parent text if no label found
        if (!labelText) {
          labelText = el.closest('label')?.textContent?.trim() || el.parentElement?.textContent?.trim() || '';
        }
      }

      return {
        tagName,
        type,
        name,
        id,
        placeholder,
        text: text.length < 60 ? text : text.substring(0, 60),
        labelText: labelText.length < 60 ? labelText : labelText.substring(0, 60),
        className
      };
    }).filter(item => {
      // Filter out useless empty spans or large wrappers to keep output concise
      if (item.tagName === 'SPAN' && !item.text) return false;
      if (item.tagName === 'LABEL' && !item.text) return false;
      return true;
    });
  }).catch(() => []);

  console.log('[Explore] Form Details:\n', JSON.stringify(formDetails, null, 2));

  // Save screenshots
  await page.screenshot({ path: 'test-results/explore-2-main-page.png', fullPage: true });
  await formFrame.locator('body').screenshot({ path: 'test-results/explore-2-form-frame.png' });
  console.log('[Explore] Screenshots saved successfully.');
});
