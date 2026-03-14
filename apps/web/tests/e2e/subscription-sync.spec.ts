import { devices, expect, test } from '@playwright/test';

const resolveBaseUrl = (testBaseUrl?: string): string => {
  if (testBaseUrl) return testBaseUrl;
  const host = process.env.HOST ?? 'localhost';
  const port = Number(process.env.PORT ?? 3000);
  return `http://${host}:${port}`;
};

test.describe('Subscription sync', () => {
  test('syncs offline edits between Android PWA and desktop web via conflict resolution', async ({ browser }, testInfo) => {
    test.slow();

    const baseURL = resolveBaseUrl(testInfo.project.use?.baseURL as string | undefined);

    const desktopContext = await browser.newContext({
      permissions: ['notifications'],
    });
    const androidContext = await browser.newContext({
      ...devices['Pixel 7'],
      permissions: ['notifications', 'background-sync'],
      serviceWorkers: 'allow',
    });

    const desktopPage = await desktopContext.newPage();
    const androidPage = await androidContext.newPage();

    await test.step('Desktop user adds an essential subscription that must sync everywhere', async () => {
      await desktopPage.goto(`${baseURL}/home`);

      await expect(desktopPage.getByTestId('home-dashboard')).toBeVisible();
      await desktopPage.getByRole('button', { name: /add subscription/i }).click();

  await desktopPage.getByTestId('subscription-form-name').fill('Notion AI');
	await desktopPage.getByTestId('subscription-form-category').selectOption('work');
      await desktopPage.getByTestId('subscription-form-amount').fill('99');
      await desktopPage.getByTestId('subscription-form-currency').selectOption('USD');
      await desktopPage.getByTestId('subscription-form-renewal-type').selectOption('monthly');
      await desktopPage.getByTestId('subscription-form-essential').check();
      await desktopPage.getByRole('button', { name: /save subscription/i }).click();

  await expect(desktopPage.getByTestId('subscription-card-notion-ai')).toBeVisible();
  await expect(desktopPage.getByTestId('subscription-card-notion-ai').getByText('¥')).toBeVisible();
    });

    await test.step('Android PWA receives the subscription via background sync', async () => {
  await androidPage.goto(`${baseURL}/home`);

      await expect(androidPage.getByTestId('pwa-install-banner')).toBeVisible();
      await androidPage.getByRole('button', { name: /install app/i }).click();
      await expect(androidPage.getByTestId('pwa-install-banner')).toBeHidden();
  await expect(androidPage.getByTestId('subscription-card-notion-ai')).toBeVisible();
    });

    await test.step('Android goes offline, edits amount, and queues a sync payload', async () => {
      await androidContext.setOffline(true);

  await androidPage.getByTestId('subscription-card-notion-ai').click();
      await expect(androidPage.getByTestId('subscription-detail')).toBeVisible();

      await expect(androidPage.getByTestId('offline-indicator')).toBeVisible();
      await androidPage.getByTestId('subscription-detail-amount').fill('129');
      await androidPage.getByRole('button', { name: /save changes/i }).click();

      await expect(androidPage.getByTestId('queued-sync-badge')).toHaveText(/pending sync/i);
    });

    await test.step('Upon reconnect, conflict resolution modal guides the merge', async () => {
      await androidContext.setOffline(false);

      await expect(androidPage.getByTestId('conflict-dialog')).toBeVisible();
      await expect(androidPage.getByTestId('conflict-dialog').getByText('Notion AI')).toBeVisible();
      await expect(androidPage.getByTestId('conflict-dialog').getByTestId('android-change')).toContainText('129 USD');
      await expect(androidPage.getByTestId('conflict-dialog').getByTestId('server-value')).toContainText('99 USD');

      await androidPage.getByRole('button', { name: /merge changes/i }).click();
      await expect(androidPage.getByTestId('conflict-dialog')).toBeHidden();
      await expect(androidPage.getByTestId('queued-sync-badge')).toHaveText(/synced/i);
    });

    await test.step('Desktop refresh shows latest amount and sync timeline entry', async () => {
      await desktopPage.reload();

  const desktopCard = desktopPage.getByTestId('subscription-card-notion-ai');
      await expect(desktopCard).toBeVisible();
      await expect(desktopCard.getByTestId('subscription-amount')).toHaveText(/129/);
      await expect(desktopPage.getByTestId('sync-activity-timeline')).toContainText('Android Pixel 7 merged offline edits');
    });

    await Promise.all([desktopContext.close(), androidContext.close()]);
  });
});
