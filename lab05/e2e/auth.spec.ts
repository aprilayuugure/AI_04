import { expect, test } from '@playwright/test';

test.describe('US-02: User Login with Role Selection', () => {
  for (const account of [
    {
      email: 'leader@example.com',
      password: 'password123',
      name: 'Alice Leader',
      role: 'leader',
      roleLabel: 'Team Leader',
    },
    {
      email: 'member@example.com',
      password: 'password456',
      name: 'Bob Member',
      role: 'member',
      roleLabel: 'Team Member',
    },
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
      await expect(page.getByText(account.name)).toBeVisible();
      await expect(page.getByText(account.roleLabel)).toBeVisible();

      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Team Task Board' })
      ).toBeVisible();
      await expect(page.getByText(account.name)).toBeVisible();
      await expect(page.getByText(account.roleLabel)).toBeVisible();
    });
  }

  test('Log Out clears the session and returns to the Login page across reload', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByLabel('Email').fill('leader@example.com');
    await page.getByLabel('Password').fill('password123');
    await page.getByLabel('Role').selectOption('leader');
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(
      page.getByRole('heading', { name: 'Team Task Board' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Log Out' }).click();
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });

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

    await expect(page.getByRole('alert')).toHaveText('Email is required');
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });

  test('role mismatch shows authorization error and remains on Login page', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByLabel('Email').fill('member@example.com');
    await page.getByLabel('Password').fill('password456');
    await page.getByLabel('Role').selectOption('leader');
    await page.getByRole('button', { name: 'Log In' }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'Selected role is not authorized for this account'
    );
    await expect(page.getByRole('button', { name: 'Log In' })).toBeVisible();
  });
});
