import {defineConfig, devices} from '@playwright/test';
const port = process.env.PORT || 5530;
export default defineConfig({
  testDir: 'testet', timeout: 30000, expect: {timeout: 8000}, workers: 3, retries: 0, reporter: [['list']], outputDir: 'test-results',
  use: {baseURL: process.env.BASE || `http://localhost:${port}`, channel: 'chrome', locale: 'sq-AL', timezoneId: 'Europe/Tirane', serviceWorkers: 'block', screenshot: 'only-on-failure'},
  webServer: process.env.BASE ? undefined : {command: `node server.mjs`, env: {PORT: String(port)}, url: `http://localhost:${port}/`, reuseExistingServer: false},
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome'], channel: 'chrome', viewport: {width: 1366, height: 820}}},
    {name: 'celular', use: {...devices['Pixel 7'], channel: 'chrome'}}
  ]
});
