import "dotenv/config";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";

test("two development accounts share only the invited household", async ({ page }) => {
  test.setTimeout(90_000);
  const suffix = randomUUID();
  const ownerEmail = `owner-${suffix}@example.invalid`;
  const memberEmail = `member-${suffix}@example.invalid`;
  const householdName = `E2E household ${suffix}`;
  const password = `Dev-e2e-${randomUUID()}!`;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  const authRequests: string[] = [];

  try {
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith("/api/auth/")) authRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
    });
    await page.goto("/register");
    await page.getByLabel("Nome").fill("E2E Owner");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Senha").fill(password);
    const signupResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/auth/sign-up/email"));
    await page.getByRole("button", { name: "Criar conta" }).click();
    const signupResponse = await Promise.race([
      signupResponsePromise,
      page.waitForTimeout(15_000).then(() => null)
    ]);
    expect(signupResponse, `No signup response. Auth requests: ${authRequests.join("; ") || "none"}`).not.toBeNull();
    if (!signupResponse) throw new Error("Signup response missing");
    const signupBody = await signupResponse.json() as { code?: string; token?: string | null };
    expect(signupResponse.ok(), `Signup API returned ${signupResponse.status()} (${signupBody.code ?? "no error code"})`).toBe(true);
    expect(signupBody.token).toBeTruthy();
    await expect(page).toHaveURL(/\/setup$/);

    await page.locator("#name").fill(householdName);
    await page.locator("#name").locator("xpath=../..").getByRole("button").click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.locator(".card").filter({ hasText: "Adicionar participante" }).getByRole("button").click();
    const invitationCode = await page.locator("code").innerText();
    expect(invitationCode.length).toBeGreaterThanOrEqual(32);

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/register");
    await page.getByLabel("Nome").fill("E2E Member");
    await page.getByLabel("Email").fill(memberEmail);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page).toHaveURL(/\/setup$/);
    await page.locator("#token").fill(invitationCode);
    await page.locator("#token").locator("xpath=../..").getByRole("button").click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(householdName)).toBeVisible();

    await page.getByRole("button", { name: "Sair" }).click();
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(householdName)).toBeVisible();

    const categoryName = `E2E expense ${suffix}`;
    await page.goto("/categories");
    await page.locator('input[name="name"]').first().fill(categoryName);
    await page.locator('form').filter({ has: page.getByRole("button", { name: "Adicionar categoria" }) }).getByRole("button").click();
    await expect(page.getByText(categoryName)).toBeVisible();

    await page.goto("/transactions/new");
    await page.locator('input[name="description"]').fill(`E2E transaction ${suffix}`);
    await page.locator('input[name="amount"]').fill("123,45");
    await page.locator('input[name="occurredOn"]').fill("2026-12-09");
    await page.locator('select[name="categoryId"]').selectOption({ label: `${categoryName} - Despesa` });
    await page.locator('form[action]').getByRole("button").click();
    await expect(page).toHaveURL(/\/transactions\?result=saved$/);
    const transactionRow = page.locator(".list-row").filter({ hasText: `E2E transaction ${suffix}` });
    await expect(transactionRow).toBeVisible();
    await transactionRow.getByRole("link", { name: "Editar" }).click();
    await page.locator('input[name="description"]').fill(`E2E edited ${suffix}`);
    await page.locator('form[action]').getByRole("button").click();
    await expect(page.locator(".list-row").filter({ hasText: `E2E edited ${suffix}` })).toBeVisible();
    const editedRow = page.locator(".list-row").filter({ hasText: `E2E edited ${suffix}` });
    await editedRow.getByText("Estornar").click();
    await page.locator('input[name="reason"]').fill("E2E void reason");
    await page.getByRole("button", { name: "Confirmar estorno" }).click();
    await expect(page).toHaveURL(/\/transactions\?result=voided$/);
    await page.locator('input[name="voided"]').check();
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.locator(".list-row").filter({ hasText: "E2E void reason" })).toBeVisible();

    const recurrenceName = `E2E recurrence ${suffix}`;
    await page.goto("/recurrences");
    await page.locator('input[name="description"]').fill(recurrenceName);
    await page.locator('input[name="amount"]').first().fill("80,50");
    await page.locator('select[name="categoryId"]').selectOption({ label: `${categoryName} - Despesa` });
    await page.locator('select[name="frequency"]').selectOption("MONTHLY");
    await page.locator('input[name="description"]').locator("xpath=../..").getByRole("button").click();
    await expect(page).toHaveURL(/\/recurrences\?result=saved$/);
    const pendingOccurrence = page.locator(".list-row").filter({ hasText: recurrenceName }).filter({ hasText: "Pendente" }).first();
    await expect(pendingOccurrence).toBeVisible();
    await pendingOccurrence.locator('input[name="amount"]').fill("83,25");
    await pendingOccurrence.getByRole("button", { name: "Confirmar" }).click();
    await expect(page).toHaveURL(/\/recurrences\?result=confirmed$/);
    await page.goto("/transactions");
    const confirmedTransaction = page.locator(".list-row").filter({ hasText: recurrenceName });
    await expect(confirmedTransaction).toBeVisible();
    await expect(confirmedTransaction).toContainText("83,25");
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Resumo financeiro" })).toBeVisible();
    await expect(page.locator(".chart-card")).toBeVisible();
    await expect(page.locator(".recent-section").filter({ hasText: recurrenceName })).toBeVisible();
    const selectedMonth = await page.locator("#month").inputValue();
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page).toHaveURL(/\/dashboard\?month=\d{4}-\d{2}$/);
    expect(selectedMonth).toMatch(/^\d{4}-\d{2}$/);
  } finally {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const users = await client.query('SELECT "id" FROM "user" WHERE "email" = ANY($1::text[])', [[ownerEmail, memberEmail]]);
      const userIds = users.rows.map((user) => user.id as string);
      const households = await client.query('SELECT "id" FROM "Household" WHERE "name" = $1', [householdName]);
      const householdIds = households.rows.map((household) => household.id as string);
      if (householdIds.length) {
        await client.query('DELETE FROM "Transaction" WHERE "occurrenceId" IN (SELECT "id" FROM "RecurrenceOccurrence" WHERE "recurrenceId" IN (SELECT "id" FROM "Recurrence" WHERE "householdId" = ANY($1::uuid[]) AND "description" = $2))', [householdIds, `E2E recurrence ${suffix}`]);
        await client.query('DELETE FROM "RecurrenceOccurrence" WHERE "recurrenceId" IN (SELECT "id" FROM "Recurrence" WHERE "householdId" = ANY($1::uuid[]) AND "description" = $2)', [householdIds, `E2E recurrence ${suffix}`]);
        await client.query('DELETE FROM "Recurrence" WHERE "householdId" = ANY($1::uuid[]) AND "description" = $2', [householdIds, `E2E recurrence ${suffix}`]);
        await client.query('DELETE FROM "Transaction" WHERE "householdId" = ANY($1::uuid[]) AND "description" = $2', [householdIds, `E2E edited ${suffix}`]);
        await client.query('DELETE FROM "Category" WHERE "householdId" = ANY($1::uuid[]) AND "name" = $2', [householdIds, `E2E expense ${suffix}`]);
        await client.query('DELETE FROM "Invitation" WHERE "householdId" = ANY($1::uuid[])', [householdIds]);
        await client.query('DELETE FROM "HouseholdMember" WHERE "householdId" = ANY($1::uuid[]) OR "userId" = ANY($2::text[])', [householdIds, userIds]);
        await client.query('DELETE FROM "Household" WHERE "id" = ANY($1::uuid[])', [householdIds]);
      } else if (userIds.length) {
        await client.query('DELETE FROM "HouseholdMember" WHERE "userId" = ANY($1::text[])', [userIds]);
      }
      if (userIds.length) await client.query('DELETE FROM "user" WHERE "id" = ANY($1::text[])', [userIds]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
      await pool.end();
    }
  }
});
