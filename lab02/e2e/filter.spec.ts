import { expect, test } from '@playwright/test';

test('US-05: filter tasks by assignee and clear filters', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email').fill('leader@example.com');
  await page.getByLabel('Password').fill('password123');
  await page.getByLabel('Role').selectOption('leader');
  await page.getByRole('button', { name: 'Log In' }).click();

  await expect(page.getByRole('heading', { name: 'Team Task Board' })).toBeVisible();

  const suffix = Date.now();
  const aliceTitle = `Alice task ${suffix}`;
  const bobTitle = `Bob task ${suffix}`;

  for (const task of [
    { title: aliceTitle, assignee: 'Alice' },
    { title: bobTitle, assignee: 'Bob' },
  ]) {
    await page.getByLabel('Title *').fill(task.title);
    await page.getByLabel('Description *').fill('Filter flow test');
    await page.getByLabel('Assignee *').fill(task.assignee);
    await page.getByLabel('Due Date *').fill('2026-12-15');
    await page.getByRole('button', { name: 'Create Task' }).click();
    await expect(page.getByRole('heading', { name: task.title })).toBeVisible();
  }

  await page.getByLabel('Filter by assignee').selectOption('Alice');
  await expect(page.getByRole('heading', { name: aliceTitle })).toBeVisible();
  await expect(page.getByRole('heading', { name: bobTitle })).toHaveCount(0);

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('heading', { name: bobTitle })).toBeVisible();

  for (const title of [aliceTitle, bobTitle]) {
    page.once('dialog', (d) => d.accept());
    await page
      .getByRole('listitem')
      .filter({ hasText: title })
      .getByRole('button', { name: 'Delete' })
      .click();
    await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
  }
});
