const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
 testDir: './browser', timeout: 30000, retries: 0, workers: 2,
 reporter: 'list', use: { baseURL: 'http://127.0.0.1:8765', trace: 'retain-on-failure' },
 webServer: { command: 'python3 server.py', url: 'http://127.0.0.1:8765/accounting/', reuseExistingServer: false, timeout: 30000 },
 projects: [
 {name:'chromium', use:{...devices['Desktop Chrome']}},
 {name:'firefox', use:{...devices['Desktop Firefox']}},
 {name:'webkit-mobile', use:{...devices['iPhone 13']}}
 ]
});