import { test, expect } from "@playwright/test";
import { ChatPage } from "./pages/ChatPage";

test("page fits the phone screen and the input stays visible", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile-only check");
  const chat = new ChatPage(page);
  await chat.mockReplies([
    { answer: "Here's a longer answer. ".repeat(15), conversationId: "11111111-1111-4111-8111-111111111111" },
  ]);
  await chat.goto();
  await expect(chat.input).toBeInViewport();
  await expect(chat.input).toHaveCSS("font-size", "16px");

  for (let i = 1; i <= 4; i++) {
    await chat.send(`Question ${i}`);
    await expect(page.getByText(`Question ${i}`)).toBeVisible();
  }

  await expect(chat.input).toBeInViewport();
  const fits = await page.evaluate(
    () => document.documentElement.scrollHeight <= window.innerHeight
  );
  expect(fits).toBe(true);
});