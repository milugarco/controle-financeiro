import { expect, test } from "@playwright/test";

test("home page offers account creation and sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /o dinheiro do casal/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar conta" })).toHaveAttribute("href", "/register");
  await expect(page.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
});

test("registration and login forms expose accessible required fields", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByLabel("Nome")).toHaveJSProperty("required", true);
  await expect(page.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(page.getByLabel("Senha")).toHaveJSProperty("required", true);

  await page.goto("/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Senha")).toBeVisible();
});

test("dashboard redirects unauthenticated visitors to sign in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
