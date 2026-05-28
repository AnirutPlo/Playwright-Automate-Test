import { Page, expect } from '@playwright/test';

/**
 * Reusable login function for Cortex using resilient locators.
 */
export async function loginToCortex(page: Page, username: string, password: string) {
  const cortexUrl = process.env.CORTEX_URL || '';
  const currentUrl = page.url();
  
  // Check if we are already logged in to skip login entirely
  const loggedInIndicator = page
    .locator('text="ยินดีต้อนรับสู่ Cortex", text="กรุณาเลือก App", text="เลือก App", [data-testid*="user"]')
    .first();
    
  if (await loggedInIndicator.isVisible().catch(() => false)) {
    console.log(`[Helper] Already logged in (detected via UI indicator), bypassing login steps.`);
    if (!page.url().includes('/apps')) {
      const appsPageUrl = cortexUrl.replace(/\/$/, '') + '/apps';
      await page.goto(appsPageUrl);
      await page.waitForLoadState('networkidle');
    }
    return;
  }
  
  // Only navigate if we are not already on the Cortex host
  try {
    const targetHost = new URL(cortexUrl).hostname;
    if (!currentUrl || currentUrl === 'about:blank' || !currentUrl.includes(targetHost)) {
      console.log(`[Helper] Navigating to Cortex URL: ${cortexUrl}...`);
      await page.goto(cortexUrl);
      await page.waitForLoadState('networkidle');
    } else {
      console.log(`[Helper] Already on Cortex page (${currentUrl}), skipping initial navigation.`);
    }
  } catch (e) {
    console.log(`[Helper] Navigating to Cortex URL (fallback): ${cortexUrl}...`);
    await page.goto(cortexUrl);
    await page.waitForLoadState('networkidle');
  }

  // Wait for either the landing page button OR the already logged-in apps grid to appear (up to 15 seconds)
  const enterLoginButton = page
    .locator('button, a, [role="button"]')
    .filter({ hasText: 'ลงชื่อเข้าใช้' })
    .first();
    
  console.log(`[Helper] Checking for landing page or logged-in apps page...`);
  await Promise.race([
    enterLoginButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}),
    loggedInIndicator.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  ]);
    
  // If we are already logged in and see the apps page, bypass everything instantly!
  if (await loggedInIndicator.isVisible().catch(() => false)) {
    console.log(`[Helper] Already logged in (detected via apps grid). Skipping login.`);
    if (!page.url().includes('/apps')) {
      const appsPageUrl = cortexUrl.replace(/\/$/, '') + '/apps';
      await page.goto(appsPageUrl);
      await page.waitForLoadState('networkidle');
    }
    return;
  }
    
  if (await enterLoginButton.isVisible().catch(() => false)) {
    console.log(`[Helper] Clicking 'ลงชื่อเข้าใช้' button...`);
    await enterLoginButton.click();
    await page.waitForLoadState('networkidle');
  } else {
    console.log(`[Helper] Landing page button not detected, checking form directly...`);
  }

  // Resiliently wait for EITHER the login form OR the apps grid (already logged in session bypass)
  const usernameField = page
    .locator('input[name="username"], input[id="username"], input[type="text"]')
    .first();
    
  console.log(`[Helper] Waiting for login form or apps page redirect...`);
  await Promise.race([
    usernameField.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
    loggedInIndicator.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  ]);

  // If we are already logged in or redirected directly, bypass form filling
  if (await loggedInIndicator.isVisible().catch(() => false)) {
    console.log(`[Helper] Bypassed login form and redirected directly to apps page.`);
    if (!page.url().includes('/apps')) {
      const appsPageUrl = cortexUrl.replace(/\/$/, '') + '/apps';
      await page.goto(appsPageUrl);
      await page.waitForLoadState('networkidle');
    }
    return;
  }

  await expect(usernameField).toBeVisible({ timeout: 10000 });
  await usernameField.fill(username);

  const passwordField = page
    .locator('input[name="password"], input[id="password"], input[type="password"]')
    .first();
  await expect(passwordField).toBeVisible({ timeout: 30000 });
  await passwordField.fill(password);

  const submitButton = page
    .locator('button[type="submit"], input[type="submit"], button#kc-login')
    .first();
  await submitButton.click();
  await page.waitForLoadState('networkidle');

  // Ensure fully loaded on the apps page
  const appsUrl = (process.env.CORTEX_URL || '').replace(/\/$/, '') + '/apps';
  console.log(`[Helper] Ensuring redirection to apps page: ${appsUrl}`);
  await page.goto(appsUrl);
  await page.waitForLoadState('networkidle');
}

/**
 * Clicks a button using various text-based strategies.
 */
export async function clickButtonByText(page: Page, text: string) {
  // 1. Try modern resilient getByText locator for visible elements first
  const textLocator = page.getByText(text).filter({ visible: true }).first();
  const isFound = await textLocator
    .waitFor({ state: 'visible', timeout: 10000 })
    .then(() => true)
    .catch(() => false);
    
  if (isFound) {
    console.log(`[Helper] Found visible text element for "${text}", clicking it...`);
    await textLocator.scrollIntoViewIfNeeded();
    await textLocator.click();
    await page.waitForLoadState('networkidle');
    return;
  }

  // 2. Fallback to standard selector list
  const button = page
    .locator(
      [
        `button:has-text("${text}")`,
        `a:has-text("${text}")`,
        `[role="button"]:has-text("${text}")`,
        `[data-testid*="${text}"]`,
        `.menu-item:has-text("${text}")`,
        `li:has-text("${text}")`,
      ].join(', ')
    )
    .first();

  await expect(button, `Button "${text}" should be visible`).toBeVisible({ timeout: 20000 });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await page.waitForLoadState('networkidle');
}

/**
 * Selects an application from the Cortex workspace app grid.
 */
export async function selectAppByName(page: Page, appName: string, appsUrl?: string) {
  let resolvedUrl = appsUrl || process.env.CORTEX_URL || 'https://cortex.srbrhospital.com/cortex/';
  if (process.env.CORTEX_URL && resolvedUrl.includes('cortex.srbrhospital.com')) {
    try {
      const envUrl = new URL(process.env.CORTEX_URL);
      resolvedUrl = resolvedUrl.replace('https://cortex.srbrhospital.com', envUrl.origin);
    } catch (e) {
      console.warn(`[Helper] Could not parse CORTEX_URL: ${process.env.CORTEX_URL}`);
    }
  }
  
  // Ensure the URL ends with /apps to go directly to the apps grid page
  if (!resolvedUrl.endsWith('/apps') && !resolvedUrl.endsWith('/apps/')) {
    resolvedUrl = resolvedUrl.replace(/\/$/, '') + '/apps';
  }
  
  console.log(`[Helper] Navigating to apps page: ${resolvedUrl}`);
  await page.goto(resolvedUrl);
  await page.waitForLoadState('networkidle');

  await expect(page).toHaveURL(/\/cortex\/apps/, { timeout: 15000 });

  // 1. Try modern resilient getByText locator for visible elements first
  const textLocator = page.getByText(appName).filter({ visible: true }).first();
  const isFound = await textLocator
    .waitFor({ state: 'visible', timeout: 10000 })
    .then(() => true)
    .catch(() => false);
    
  if (isFound) {
    console.log(`[Helper] Found visible app element for "${appName}", clicking it...`);
    await textLocator.scrollIntoViewIfNeeded();
    await textLocator.click();
    await page.waitForLoadState('networkidle');
    return;
  }

  // 2. Fallback to selector list
  const appCard = page
    .locator(
      [
        `[data-testid*="app"]:has-text("${appName}")`,
        `[role="button"]:has-text("${appName}")`,
        `button:has-text("${appName}")`,
        `a:has-text("${appName}")`,
        `.app-card:has-text("${appName}")`,
        `div.card:has-text("${appName}")`,
      ].join(', ')
    )
    .first();

  await expect(appCard, `App "${appName}" should be visible on the apps page`).toBeVisible({
    timeout: 15000,
  });
  await appCard.scrollIntoViewIfNeeded();
  await appCard.click();
  await page.waitForLoadState('networkidle');
}
