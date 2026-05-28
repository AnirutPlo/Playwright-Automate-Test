import { test, expect } from '@playwright/test';
import { loginToCortex } from '../helpers/playwright-helpers';

// Helper function to generate a mathematically valid Thai ID Card Number
function generateValidThaiID(): string {
  let id = '3'; // Starts with 3 (Thai citizen born after 1983)
  for (let i = 0; i < 11; i++) {
    id += Math.floor(Math.random() * 10).toString();
  }

  // Calculate the checksum digit
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(id.charAt(i), 10) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return id + checkDigit.toString();
}

test('Login to Cortex, Open Medical Record and Create Patient Info', async ({ page }) => {
  // Set test timeout to 90 seconds
  test.setTimeout(90000);

  // Step1 Login
  const cortexUrl = process.env.CORTEX_URL || 'https://dev-x.cortexcloud.co/cortex';
  await page.goto(cortexUrl);
  const username = 'User1';
  const password = 'MyPassw0rd';

  console.log(`[Test] 1. Logging in as ${username}...`);
  await loginToCortex(page, username, password);

  // 2. Navigate directly to apps page and select "เวชระเบียน"
  console.log(`[Test] 2. Navigating directly to apps page: ${cortexUrl}/apps`);
  await page.goto(`${cortexUrl}/apps`);
  await page.waitForLoadState('networkidle');
  const receptionApp = page.locator('text="เวชระเบียน"').first();
  await expect(receptionApp).toBeVisible({ timeout: 25000 });
  console.log('[Test] Selecting "เวชระเบียน" App...');
  //await receptionApp.scrollIntoViewIfNeeded();
  await receptionApp.click();

  // 3. Locate the embedded reception iframe
  console.log('[Test] 3. Locating reception iframe...');
  const formFrame = page.frameLocator('iframe[src*="/reception/"]').first();

  // 4. Click "สร้างผู้ป่วยใหม่" (Create New Patient) button inside the iframe
  console.log('[Test] 4. Clicking "สร้างผู้ป่วยใหม่" button inside the iframe...');
  const createPatientButton = formFrame.locator('button:has-text("สร้างผู้ป่วยใหม่")').first();
  await expect(createPatientButton).toBeVisible({ timeout: 35000 }); // Playwright automatically waits
  await createPatientButton.scrollIntoViewIfNeeded();
  await createPatientButton.click();

  const idInput = formFrame.locator('input[name="identifyVerification.identify"]').first();
  await expect(idInput).toBeVisible({ timeout: 25000 });
  await page.screenshot({ path: 'test-results/02-registration-form-loaded.png', fullPage: true });

  // 5. Fill Patient Information Form
  console.log('[Test] 5. Filling Patient Information Form...');
  // 5.1 National ID (เลขบัตรประชาชน)
  const thaiID = generateValidThaiID();
  console.log(`[Test] Generated Valid Thai ID: ${thaiID}`);
  await idInput.fill(thaiID);

  // 5.2 Title (คำนำหน้า)
  console.log('[Test] Selecting Title (คำนำหน้า)...');
  // Locate the button trigger for Title searchbox inside the iframe
  const titleTrigger = formFrame.locator('button._searchbox-trigger-button_1wrks_23').first();
  await expect(titleTrigger).toBeVisible({ timeout: 15000 });
  await titleTrigger.click();
  await page.waitForTimeout(1000);

  // Try to locate option directly in either iframe or main page to bypass search wait if possible
  const titleOption = formFrame.locator('div[role="option"]:has-text("นาย"), li:has-text("นาย"), span:has-text("นาย"), [class*="option"]:has-text("นาย")').first();
  const titleOptionInMain = page.locator('div[role="option"]:has-text("นาย"), li:has-text("นาย"), span:has-text("นาย"), [class*="option"]:has-text("นาย")').first();

  console.log('[Test] Checking for visible Title options...');
  await Promise.race([
    titleOption.waitFor({ state: 'visible', timeout: 3000 }).catch(() => { }),
    titleOptionInMain.waitFor({ state: 'visible', timeout: 3000 }).catch(() => { })
  ]);

  if (await titleOption.isVisible()) {
    console.log('[Test] Clicking option in IFRAME.');
    await titleOption.click();
  } else if (await titleOptionInMain.isVisible()) {
    console.log('[Test] Clicking option in MAIN PAGE.');
    await titleOptionInMain.click();
  } else {
    // If not immediately visible, search for it
    const titleSearchInput = formFrame.locator('input[placeholder="ค้นหา"]').first();
    const titleSearchInputInMain = page.locator('input[placeholder="ค้นหา"]').first();

    if (await titleSearchInput.isVisible().catch(() => false)) {
      await titleSearchInput.fill('นาย');
      await page.waitForTimeout(1000);
      await page.keyboard.press('Enter');
    } else if (await titleSearchInputInMain.isVisible().catch(() => false)) {
      await titleSearchInputInMain.fill('นาย');
      await page.waitForTimeout(1000);
      await page.keyboard.press('Enter');
    } else {
      console.log('[Test] Using keyboard fallback for title...');
      await page.keyboard.type('นาย');
      await page.waitForTimeout(1000);
      await page.keyboard.press('Enter');
    }
  }
  await page.waitForTimeout(500);

  // 5.3 First Name (ชื่อ)
  console.log('[Test] Filling First Name...');
  const firstNameInput = formFrame.locator('input[name="firstName"]').first();
  await firstNameInput.fill('สมศักดิ์');

  // 5.4 Last Name (นามสกุล)
  console.log('[Test] Filling Last Name...');
  const lastNameInput = formFrame.locator('input[name="familyName"]').first();
  await lastNameInput.fill('รักดี');

  // 5.5 Gender (เพศ)
  console.log('[Test] Selecting Gender (เพศ)...');
  const genderSelect = formFrame.locator('select[name="gender"]').first();
  if (await genderSelect.isVisible()) {
    await genderSelect.selectOption({ value: 'male' });
  } else {
    // Custom Radix select trigger
    const genderTrigger = formFrame.locator('button._select-trigger_1u2m1_19').first();
    await genderTrigger.click();
    await page.waitForTimeout(1000);

    const genderOption = formFrame.locator('div[role="option"]:has-text("ชาย"), span:has-text("ชาย"), li:has-text("ชาย")').first();
    const genderOptionInMain = page.locator('div[role="option"]:has-text("ชาย"), span:has-text("ชาย"), li:has-text("ชาย")').first();

    await Promise.race([
      genderOption.waitFor({ state: 'visible', timeout: 3000 }).catch(() => { }),
      genderOptionInMain.waitFor({ state: 'visible', timeout: 3000 }).catch(() => { })
    ]);

    if (await genderOption.isVisible()) {
      await genderOption.click();
    } else if (await genderOptionInMain.isVisible()) {
      await genderOptionInMain.click();
    } else {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');
    }
  }
  await page.waitForTimeout(500);

  // 5.6 Birthdate (วัน/เดือน/ปีพ.ศ. เกิด)
  console.log('[Test] Filling Birthdate (DD / MM / YYYY)...');
  const birthDateInput = formFrame.locator('input[name="birthDate"]').first();
  await birthDateInput.fill('25/08/2533'); // August 25, 1990 in Buddhist Era

  // 5.7 Age (อายุ)
  console.log('[Test] Filling Age...');
  const ageInput = formFrame.locator('input[name="age"]').first();
  await ageInput.fill('35');
  await page.keyboard.press('Tab');

  // 5.8 Official Address (ที่อยู่ตามทะเบียนบ้าน)
  console.log('[Test] Filling Official Address...');
  const addressLineInput = formFrame.locator('input[name="address.officialAddressLine"]').first();
  await addressLineInput.fill('99/9 หมู่ 2');

  // 5.9 Subdistrict/District/Province Address Search (ตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์)
  console.log('[Test] Selecting Subdistrict/District/Province...');
  const addressSearchTrigger = formFrame.locator('button:has-text("ตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์"), button:has-text("ค้นหาที่อยู่")').first();
  await addressSearchTrigger.click();
  await page.waitForTimeout(1000);

  const addressSearchInput = formFrame.locator('input[placeholder*="ค้นหาที่อยู่"], input[placeholder*="ค้นหาตำบล"], input[placeholder="ค้นหา"]').first();
  const addressSearchInputInMain = page.locator('input[placeholder*="ค้นหาที่อยู่"], input[placeholder*="ค้นหาตำบล"], input[placeholder="ค้นหา"]').first();

  await Promise.race([
    addressSearchInput.waitFor({ state: 'visible', timeout: 5000 }).catch(() => { }),
    addressSearchInputInMain.waitFor({ state: 'visible', timeout: 5000 }).catch(() => { })
  ]);

  if (await addressSearchInput.isVisible()) {
    console.log('[Test] Found address search input in IFRAME.');
    await addressSearchInput.fill('ในเมือง');
    await page.waitForTimeout(2000);
    const addressOption = formFrame.locator('div[role="option"], li, [class*="option"], [class*="item"]').first();
    if (await addressOption.isVisible()) {
      await addressOption.click();
    } else {
      await page.keyboard.press('Enter');
    }
  } else if (await addressSearchInputInMain.isVisible()) {
    console.log('[Test] Found address search input in MAIN PAGE.');
    await addressSearchInputInMain.fill('ในเมือง');
    await page.waitForTimeout(2000);
    const addressOption = page.locator('div[role="option"], li, [class*="option"], [class*="item"]').first();
    if (await addressOption.isVisible()) {
      await addressOption.click();
    } else {
      await page.keyboard.press('Enter');
    }
  } else {
    console.log('[Test] Using keyboard fallback for address...');
    await page.keyboard.type('ในเมือง');
    await page.waitForTimeout(1500);
    await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(1000);

  // 5.10 Same Current Address (บ้านเดียวกัน button to autofill)
  console.log('[Test] Clicking "บ้านเดียวกัน" for current address...');
  const sameAddressButton = formFrame.locator('button:has-text("บ้านเดียวกัน")').first();
  await sameAddressButton.scrollIntoViewIfNeeded();
  await sameAddressButton.click();
  await page.waitForTimeout(1000);

  // 5.11 Phone Number (เบอร์โทรศัพท์)
  console.log('[Test] Filling Phone Number...');
  const phoneInput = formFrame.locator('input[name="mobilePhoneNumber"]').first();
  await phoneInput.scrollIntoViewIfNeeded();
  await phoneInput.fill('0812345678');

  // 5.12 Information Provider (ผู้ให้ข้อมูล) - Set to "ผู้ป่วย" (Patient)
  console.log('[Test] Setting Info Provider to "ผู้ป่วย"...');
  const patientRadio = formFrame.locator('label:has-text("ผู้ป่วย")').first();
  await patientRadio.scrollIntoViewIfNeeded();
  await patientRadio.click();
  await page.waitForTimeout(1000);

  // Take screenshot of fully filled form
  await page.screenshot({ path: 'test-results/03-registration-form-filled.png', fullPage: true });
  console.log('[Test] Saved filled form screenshot to test-results/03-registration-form-filled.png');

  // 6. Submit the form (คลิก "บันทึก")
  console.log('[Test] 6. Clicking "บันทึก" (Save) button...');
  const saveButton = formFrame.locator('button[type="submit"]:has-text("บันทึก")').first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();

  // Wait for submission completion and take final screenshot
  console.log('[Test] Waiting for form submission success...');
  await page.waitForTimeout(6000);
  await page.screenshot({ path: 'test-results/04-registration-success.png', fullPage: true });
  console.log('[Test] Completed patient creation automation successfully!');
});
