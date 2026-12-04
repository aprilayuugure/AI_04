import { expect, test } from '@playwright/test';

test('US-01: create and delete a task', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Email').fill('leader@example.com');
  await page.getByLabel('Password').fill('password123');
  await page.getByLabel('Role').selectOption('leader');
  await page.getByRole('button', { name: 'Log In' }).click();

  await expect(page.getByRole('heading', { name: 'Team Task Board' })).toBeVisible();

  const title = `E2E task ${Date.now()}`;
  await page.getByLabel('Title *').fill(title);
  await page.getByLabel('Description *').fill('Verify end-to-end CRUD');
  await page.getByLabel('Assignee *').fill('Alice');
  await page.getByLabel('Due Date *').fill('2026-12-15');
  await page.getByRole('button', { name: 'Create Task' }).click();

  await expect(page.getByRole('heading', { name: title })).toBeVisible();

  page.once('dialog', (d) => d.accept());
  await page
    .getByRole('listitem')
    .filter({ hasText: title })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
});
