import { expect, test } from "@playwright/test";

test("registration shows the confirmation state and can resend a link", async ({ page }) => {
  let signupPayload: Record<string, unknown> | undefined;
  let resendPayload: Record<string, unknown> | undefined;
  let signupMethod = "";
  let resendMethod = "";

  await page.route("**/api/auth/sign-up/email", async (route) => {
    signupPayload = route.request().postDataJSON() as Record<string, unknown>;
    signupMethod = route.request().method();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ token: null, user: { id: "test-user", email: "person@example.test", name: "Test Person" } })
    });
  });
  await page.route("**/api/auth/send-verification-email", async (route) => {
    resendPayload = route.request().postDataJSON() as Record<string, unknown>;
    resendMethod = route.request().method();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: true }) });
  });

  await page.goto("/register");
  await page.getByLabel("Nome").fill("Test Person");
  await page.getByLabel("Email").fill("person@example.test");
  await page.getByLabel("Senha").fill("Safe-test-password-123!");
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByRole("status")).toContainText("Conta criada. Confira seu email");
  await expect(page.getByRole("button", { name: "Reenviar email de confirma\u00e7\u00e3o" })).toBeVisible();
  expect(signupMethod).toBe("POST");
  expect(signupPayload).toMatchObject({ email: "person@example.test", callbackURL: "http://127.0.0.1:3101/email-verified" });

  await page.getByRole("button", { name: "Reenviar email de confirma\u00e7\u00e3o" }).click();
  await expect(page.getByRole("status")).toContainText("Pedido de reenvio recebido");
  expect(resendMethod).toBe("POST");
  expect(resendPayload).toMatchObject({ email: "person@example.test", callbackURL: "http://127.0.0.1:3101/email-verified" });
});

test("a verified email callback offers a path to sign in", async ({ page }) => {
  await page.goto("/email-verified");
  await expect(page.getByRole("heading", { name: "Sua conta est\u00e1 pronta." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
});

test("registration never puts credentials in the URL when JavaScript is unavailable", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3101",
    javaScriptEnabled: false
  });
  const page = await context.newPage();
  const submissionPromise = page.waitForRequest((request) =>
    request.method() === "POST" && new URL(request.url()).pathname === "/register"
  );

  try {
    await page.goto("/register");
    await page.getByLabel("Nome").fill("Test Person");
    await page.getByLabel("Email").fill("person@example.test");
    await page.getByLabel("Senha").fill("Safe-test-password-123!");
    await page.getByRole("button", { name: "Criar conta" }).click();

    const request = await submissionPromise;
    expect(new URL(request.url()).search).toBe("");
    expect(request.postData()).toContain("password=Safe-test-password-123%21");
  } finally {
    await context.close();
  }
});

test("login submits credentials and offers confirmation resend after an unverified response", async ({ page }) => {
  let loginPayload: Record<string, unknown> | undefined;
  let resendCalled = false;

  await page.route("**/api/auth/sign-in/email", async (route) => {
    loginPayload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ code: "EMAIL_NOT_VERIFIED", message: "Email not verified" })
    });
  });
  await page.route("**/api/auth/send-verification-email", async (route) => {
    resendCalled = true;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: true }) });
  });

  await page.goto("/login");
  await page.getByLabel("Email").fill("person@example.test");
  await page.getByLabel("Senha").fill("Safe-test-password-123!");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.locator("p.form-error[role='alert']")).toContainText("N\u00e3o foi poss\u00edvel entrar");
  await expect(page.getByRole("button", { name: "Reenviar email de confirma\u00e7\u00e3o" })).toBeVisible();
  expect(loginPayload).toMatchObject({ email: "person@example.test", password: "Safe-test-password-123!" });
  await page.getByRole("button", { name: "Reenviar email de confirma\u00e7\u00e3o" }).click();
  await expect(page.getByRole("status")).toContainText("Pedido de reenvio recebido");
  expect(resendCalled).toBe(true);
});
