import { expect, test, useAccount, useSignedOut, type Page } from "./fixtures";
import { waitForMail } from "../mocks/mailbox";
import { TEST_USERS } from "../mocks/fixtures/users";

useSignedOut();

const signIn = async (
  page: Page,
  identifier: string,
  password: string,
  acceptTerms = true
) => {
  await page.goto("/login");
  await page.getByTestId("login-identifier").fill(identifier);
  await page.getByTestId("login-password").fill(password);
  if (acceptTerms) await page.getByTestId("terms-checkbox").click();
  await page.getByTestId("login-submit").click();
};

test.describe("authentication", { tag: "@auth" }, () => {
  test("sends a signed-out visitor from the chat to the login page", async ({ page }) => {
    await page.goto("/chat");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId("login-submit")).toBeVisible();
  });

  test("sends a signed-out visitor from the root to the login page", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId("login-submit")).toBeVisible();
  });

  test("asks to accept the terms before signing in", async ({ page }) => {
    const { username, password } = TEST_USERS.other;
    await signIn(page, username, password, false);
    await expect(page.getByTestId("auth-error")).toContainText("accept the terms");
  });

  test("rejects a wrong password", async ({ page }) => {
    await signIn(page, TEST_USERS.other.username, "not-the-password-1");
    await expect(page.getByTestId("auth-error")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("signs in with a username and opens the chat", async ({ page }) => {
    const { username, password } = TEST_USERS.other;
    await signIn(page, username, password);
    await expect(page).toHaveURL(/\/chat$/);
    await expect(page.getByTestId("user-profile")).toBeVisible();
  });

  test("registers, verifies the email and signs in", async ({ page }) => {
    const suffix = Date.now().toString(36);
    const account = {
      username: `e2e_${suffix}`,
      email: `e2e-${suffix}@maven.test`,
      password: "Maven-e2e-pass-1",
    };

    await page.goto("/register");
    await page.getByTestId("register-username").fill(account.username);
    await page.getByTestId("register-email").fill(account.email);
    await page.getByTestId("register-password").fill(account.password);
    await page.getByTestId("register-confirmPassword").fill(account.password);
    await page.getByTestId("terms-checkbox").click();
    await page.getByTestId("register-submit").click();
    await expect(page.getByTestId("register-sent")).toBeVisible();

    const mail = await waitForMail(account.email, "Verify your email for Maven AI");
    const link = mail.links.find((href) => href.includes("verify-email"));
    expect(link, "verification link in the email").toBeTruthy();
    await page.goto(link!);
    await expect(page).not.toHaveURL(/verify-failed/);

    await page.context().clearCookies();
    await signIn(page, account.username, account.password);
    await expect(page).toHaveURL(/\/chat$/);
  });
});

test.describe("root redirect when signed in", { tag: "@auth" }, () => {
  useAccount("primary");

  test("opens the chat from the root", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/chat$/);
    await expect(page.getByTestId("user-profile")).toBeVisible();
  });
});
