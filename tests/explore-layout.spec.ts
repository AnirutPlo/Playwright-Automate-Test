import { test, expect } from '@playwright/test';
import { loginToCortex, selectAppByName } from '../helpers/playwright-helpers';

test('Deep layout analysis', async ({ page }) => {
  process.env.CORTEX_URL = 'https://dev-x.cortexcloud.co/cortex';
  const username = 'User1';
  const password = 'MyPassw0rd';

  await loginToCortex(page, username, password);
  await selectAppByName(page, 'เวชระเบียน');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(5000);

  // 1. Analyze page HTML structure
  const bodyHtml = await page.evaluate(() => {
    // Return a simplified outline of the body's structure, looking for menus, sider, headers
    function outline(el: Element, depth = 0): string {
      if (depth > 6) return '';
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const classes = el.className ? `.${Array.from(el.classList).join('.')}` : '';
      const text = el.childNodes.length === 1 && el.childNodes[0].nodeType === Node.TEXT_NODE ? ` "${el.textContent?.trim()}"` : '';
      
      let childOutlines = '';
      if (el.children.length > 0) {
        childOutlines = '\n' + Array.from(el.children)
          .map(child => outline(child, depth + 1))
          .filter(Boolean)
          .join('\n');
      }
      
      const indent = '  '.repeat(depth);
      return `${indent}${tag}${id}${classes}${text}${childOutlines.replace(/\n/g, '\n' + indent)}`;
    }
    return outline(document.body);
  });

  console.log('[Layout] Simplified Body Structure:\n', bodyHtml);
});
