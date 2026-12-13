import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4337', viewport: {width:1440,height:960} },
  webServer: {
    command:'npm run preview -- --host 127.0.0.1 --port 4337',
    url:'http://127.0.0.1:4337',
  },
});
