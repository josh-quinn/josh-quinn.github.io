import { defineConfig, devices } from '@playwright/test';

// PW_PORT lets a run use its own preview server when something else (such as `npm run dev`) holds 4321.
const port = Number(process.env.PW_PORT ?? 4321);

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  // Visual baselines are Linux-rendered and run in Docker: npm run test:visual.
  testIgnore: ['visual/**'],
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run preview -- --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    // Astro 7 backgrounds `preview` when it detects an AI agent environment;
    // Playwright needs it in the foreground.
    env: { AI_AGENT: '', CLAUDECODE: '' },
  },
});
