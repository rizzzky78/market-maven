import { waitForMail } from "../mocks/mailbox";
import { accountOf, stateOf } from "./accounts";
import { expect, shootScroll, test, type Page } from "./helpers";

const signIn = async (page: Page, identifier: string, password: string) => {
  await page.getByTestId("login-identifier").fill(identifier);
  await page.getByTestId("login-password").fill(password);
};

test("sign in", async ({ page, shot, viewportName }) => {
  const { username, password } = accountOf("empty", viewportName);
  await page.goto("/login");
  await shot("auth/login");
  await signIn(page, username, password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("auth-error")).toBeVisible();
  await shot("auth/login-terms-required");
  await page.getByTestId("terms-checkbox").click();
  await page.getByTestId("login-password").fill("not-the-password-1");
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("auth-error")).toContainText(/invalid/i);
  await shot("auth/login-wrong-password");
  await page.goto("/login?error=verify-failed");
  await shot("auth/login-link-failed");
  await page.goto("/login?reset=1");
  await shot("auth/login-password-updated");
});

test("sign up with email verification", async ({ page, shot, viewportName }) => {
  const suffix = Date.now().toString(36).slice(-6);
  const account = { username: `maven_${suffix}`, email: `new.${viewportName}.${suffix}@maven.test` };
  await page.goto("/register");
  await shot("auth/register");
  await page.getByTestId("register-username").fill("1x");
  await page.getByTestId("register-email").fill("not-an-email");
  await page.getByTestId("register-password").fill("short");
  await page.getByTestId("register-confirmPassword").fill("different");
  await page.getByTestId("terms-checkbox").click();
  await page.getByTestId("register-submit").click();
  await shot("auth/register-validation");
  await page.getByTestId("register-username").fill(account.username);
  await page.getByTestId("register-email").fill(account.email);
  await page.getByTestId("register-password").fill("Maven-shots-pass-1");
  await page.getByTestId("register-confirmPassword").fill("Maven-shots-pass-1");
  await page.getByTestId("register-submit").click();
  await expect(page.getByTestId("register-sent")).toBeVisible();
  await shot("auth/register-check-inbox");

  const mail = await waitForMail(account.email, "Verify your email");
  await page.setContent(mail.html);
  await shot("auth/email-verify");
  await page.goto(mail.links.find((href) => href.includes("verify-email"))!);
  await expect(page.getByText("already logged in")).toBeVisible();
  await shot("auth/signed-in-redirect");
});

test("password reset", async ({ page, shot, viewportName }) => {
  const { email } = accountOf("empty", viewportName);
  await page.goto("/forgot-password");
  await shot("auth/forgot-email");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("reset link is in its inbox")).toBeVisible();
  await shot("auth/forgot-email-sent");

  const mail = await waitForMail(email, "Reset");
  await page.setContent(mail.html);
  await shot("auth/email-reset");
  await page.goto(mail.links.find((href) => href.includes("reset-password"))!);
  await expect(page.getByRole("button", { name: "Set new password" })).toBeVisible();
  await shot("auth/reset-password");
  await page.locator('input[name="password"]').fill("Maven-shots-pass-1");
  await page.locator('input[name="confirmPassword"]').fill("Maven-shots-pass-2");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await shot("auth/reset-password-mismatch");
  await page.goto("/reset-password");
  await shot("auth/reset-link-expired");

  await page.goto("/forgot-password");
  await page.getByRole("button", { name: "Reset with WhatsApp instead" }).click();
  await shot("auth/forgot-whatsapp");
  await page.getByLabel("WhatsApp number").fill("+628123456789" + (viewportName === "desktop" ? "0" : "1"));
  await page.getByRole("button", { name: "Send reset code" }).click();
  await expect(page.getByLabel("Reset code")).toBeVisible();
  await shot("auth/forgot-whatsapp-code");
});

test("legal pages", async ({ page, shot }) => {
  for (const [path, name] of [["terms-of-service", "terms"], ["privacy-policy", "privacy"]]) {
    await page.goto(`/${path}`);
    await shootScroll(page, shot, `legal/${name}`, 2);
  }
});

test.describe("rate the app", () => {
  test.use({
    storageState: async ({ viewportName }, provide) => provide(stateOf("empty", viewportName)),
  } as Parameters<typeof test.use>[0]);

  test("rating form", async ({ page, shot }) => {
    await page.goto("/rate-app");
    await shot("rate/form");
    await page.getByRole("button", { name: "Very Satisfied rating", exact: true }).click();
    await page.getByLabel("Feedback (optional)").fill("Clear comparisons, and it always names a source.");
    await shot("rate/filled");
    await page.getByRole("button", { name: "Submit Rating" }).click();
    await expect(page.getByText("Thank you for your support")).toBeVisible();
    await shot("rate/thank-you");
  });
});
