const { test, expect } = require('@playwright/test');
const { events } = require('../../../academy-data.json');

test.beforeEach(async ({ page }) => {
  // The UI test must be reproducible and never hit publishers or private data.
  await page.route(/.*/, r => /^http:\/\/127\.0\.0\.1:49197\//.test(r.request().url()) ? r.continue() : r.abort());
});
test('Academy search, access filters and dates', async ({ page }) => {
  await page.goto('/academy.html');
  const cards = page.locator('.archive-card');
  await expect(cards).toHaveCount(events.length);
  const dates = await page.locator('#cards time').evaluateAll(nodes => nodes.map(n => n.dateTime));
  expect(dates).toEqual([...dates].sort().reverse());
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  const q = page.getByRole('searchbox');
  await q.fill('وال‌پست');
  await expect(page.getByRole('heading', { name: 'پرسش‌وپاسخ طراحی، نظارت و اجرای وال‌پست' })).toBeVisible();
  await q.fill('revit');
  await expect(page.getByRole('heading', { name: 'دوره رایگان Revit Structure دانشگاه تهران' })).toBeVisible();
  await q.fill('banan–no–matching–course');
  await expect(cards).toHaveCount(0);
  await q.clear();
  const filters = page.locator('#accessFilters');
  for (const [mode, label] of [['public','رایگان'],['provider','دسترسی با خرید دوره'],['none','فقط پوستر یا فایل']]) {
    const filter = filters.getByRole('button', { name:label, exact:true });
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed','true');
    await expect(cards).toHaveCount(events.filter(e => e.recording===mode).length);
    await expect(cards.locator('.academy-access:not([data-mode="'+mode+'"])')).toHaveCount(0);
  }
  await expect(page.locator('#cards article')).toHaveCount(0);
});
test('Homepage search and adjacent panel alignment', async ({ page }, info) => {
  await page.goto('/');
  const a = page.locator('#mb-academy-search');
  const b = page.locator('#mb-resource-search');
  await expect(a).toBeVisible();
  await expect(b).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('[data-home-catalog="academy"] li')).toHaveCount(3);
  await expect(page.locator('[data-home-catalog="resources"] li')).toHaveCount(3);
  if (info.project.name==='desktop' || info.project.name==='chromium-desktop') {
    const first = await a.boundingBox(), second = await b.boundingBox();
    expect(Math.abs(first.y-second.y)).toBeLessThanOrEqual(1);
    const x = await page.locator('[data-home-catalog="academy"] li').first().boundingBox();
    const y = await page.locator('[data-home-catalog="resources"] li').first().boundingBox();
    expect(Math.abs(x.y-y.y)).toBeLessThanOrEqual(1);
  }
  await a.fill('Revit');
  await expect(page.locator('[data-home-catalog="academy"] li').first()).toContainText('Revit');
  await b.fill('۲۸۰۰');
  await expect(page.locator('[data-home-catalog="resources"] li').first()).toContainText('۲۸۰۰');
});

