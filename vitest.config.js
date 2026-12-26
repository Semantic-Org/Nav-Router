import { playwright } from '@vitest/browser-playwright';
import { configDefaults, defineConfig } from 'vitest/config';

const exclude = [
  ...configDefaults.exclude,
  '**/.claude/**',
  'ai/workspace/**',
  'docs/**',
];

// Chromium alone unless asked for more, as in BROWSERS=chromium,firefox,webkit npm test
const browsers = (process.env.BROWSERS ?? 'chromium').split(',');

// a test runs inside its page and can't see another tab, so the tab a click opened is closed from out here
const closeNewTab = async ({ context, page }) => {
  const isNew = (tab) => tab !== page;
  const tab = context.pages().find(isNew) ?? await context.waitForEvent('page', { predicate: isNew, timeout: 5000 });
  await tab.waitForURL(/^http/, { waitUntil: 'commit', timeout: 5000 });
  const url = tab.url();
  await tab.close();
  return url;
};

export default defineConfig({
  test: {
    watch: false,
    passWithNoTests: true,
    pool: 'threads',
    projects: [
      {
        test: {
          include: ['**/test/**/*.test.{ts,js}'],
          exclude: [
            ...exclude,
            '**/test/browser/**',
          ],
          name: 'node',
          environment: 'node',
        },
      },
      {
        test: {
          include: ['**/test/browser/**/*.test.{ts,js}'],
          exclude,
          name: 'browser',
          testTimeout: 30000,
          fileParallelism: false,
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            screenshotFailures: false,
            commands: { closeNewTab },
            instances: browsers.map((browser) => ({ browser })),
          },
        },
      },
    ],
  },
});
