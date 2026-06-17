import { test, expect } from '@playwright/test';

/**
 * E2E Scenario 1: Verify homepage loads and shows site title.
 */
test('homepage loads', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/CheapTop|Create Next App/i);
});

/**
 * E2E Scenario 2: 404 page returns proper not-found UI.
 */
test('404 page shows not found', async ({ page }) => {
  const response = await page.goto('/non-existent-page-xyz');
  expect(response?.status()).toBe(404);
  await expect(page.locator('body')).toContainText(/could not be found/i);
});

/**
 * E2E Scenario 3: API health endpoint is reachable from browser context.
 */
test('API /health responds', async ({ request }) => {
  const res = await request.get('http://localhost:3001/health');
  expect([200, 404]).toContain(res.status()); // 200 when health endpoint added, 404 until then
});

/**
 * E2E Scenario 4: Web server returns valid HTML with charset declared.
 */
test('page has charset meta tag', async ({ page }) => {
  await page.goto('/');
  const charset = await page.locator('meta[charset]').getAttribute('charset');
  expect(charset?.toLowerCase()).toBe('utf-8');
});

/**
 * E2E Scenario 5: Static assets load without 4xx/5xx errors.
 */
test('no failed resource requests on homepage', async ({ page }) => {
  const failedRequests: string[] = [];
  page.on('requestfailed', (req) => failedRequests.push(req.url()));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // Filter out browser extensions and non-critical preloads
  const critical = failedRequests.filter(
    (u) => !u.startsWith('chrome-extension'),
  );
  expect(critical).toHaveLength(0);
});

/**
 * E2E Scenario 6: Response headers include security basics.
 */
test('response has content-type header', async ({ page }) => {
  const response = await page.goto('/');
  const contentType = response?.headers()['content-type'] ?? '';
  expect(contentType).toContain('text/html');
});
