import { expect, test } from '@playwright/test';

test.describe('US-02: User Login with Role Selection', () => {
  for (const account of [
    { email: 'leader@example.com', password: 'password123', role: 'leader' },
    { email: 'member@example.com', password: 'password456', role: 'member' },
  ]) {
    test(`AC1: valid credentials (${account.role}) redirect to dashboard and persist across reload`, async ({
      page,
    }) => {
      await page.goto('/');

      await page.getByLabel('Email').fill(account.email);
      await page.getByLabel('Password').fill(account.password);
      await page.getByLabel('Role').selectOption(account.role);
      await page.getByRole('button', { name: 'Log In' }).click();

      await expect(
        page.getByRole('heading', { name: 'Team Task Board' })
      ).toBeVisible();

      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Team Task Board' })
      ).toBeVisible();
    });
  }

  test('AC2: invalid credentials show "Invalid email or password" and remain on Login page', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByLabel('Email').fill('leader@example.com');
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByLabel('Role').selectOption('leader');
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'Invalid email or password'
    );
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });

  test('AC2: empty email or password shows validation error and remains on Login page', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });
});
