const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './test',
  timeout: 20000,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    browserName: 'firefox',
    baseURL: 'http://127.0.0.1:49197',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    serviceWorkers: 'block'
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile-width', use: { viewport: { width: 390, height: 844 } } },
    { name: 'chromium-desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-mobile-width', use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'python3 -m http.server 49197 --bind 127.0.0.1 --directory ../..',
    url: 'http://127.0.0.1:49197/academy.html',
    reuseExistingServer: false
  }
});

