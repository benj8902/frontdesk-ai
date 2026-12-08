import { test, expect } from "@playwright/test";
import { ChatPage } from "./pages/ChatPage";

const CONVO_ID = "11111111-1111-4111-8111-111111111111";

test.describe("chat", () => {
  test("shows the bot's answer to a question", async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.mockReplies([{ answer: "A driveway runs $150–$250.", conversationId: CONVO_ID }]);
    await chat.goto();

    await chat.send("How much for a driveway?");

    await expect(page.getByText("How much for a driveway?")).toBeVisible();
    await expect(page.getByText("A driveway runs $150–$250.")).toBeVisible();
    await expect(chat.input).toHaveValue("");
  });

  test("sends the conversation id back on the next message", async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.mockReplies([
      { answer: "First answer.", conversationId: CONVO_ID },
      { answer: "Second answer.", conversationId: CONVO_ID },
    ]);
    await chat.goto();

    await chat.send("First question");
    await expect(page.getByText("First answer.")).toBeVisible();
    await chat.send("Second question");
    await expect(page.getByText("Second answer.")).toBeVisible();

    expect(chat.requests).toHaveLength(2);
    expect(chat.requests[0].business).toBe("sunshine"); // the page says which tenant it's for
    expect(chat.requests[0].conversationId).toBeFalsy();
    expect(chat.requests[1].conversationId).toBe(CONVO_ID);
  });

  test("puts the message back in the box when the server fails", async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.mockError(500);
    await chat.goto();

    await chat.send("Do you clean gutters?");

    await expect(chat.input).toHaveValue("Do you clean gutters?");
    await expect(page.getByText("Do you clean gutters?")).toHaveCount(0); // bubble removed
  });

  test("does not send a blank message", async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.mockReplies([{ answer: "Should not appear.", conversationId: CONVO_ID }]);
    await chat.goto();

    await chat.input.fill("   ");
    await chat.input.press("Enter");

    // Proving something did NOT happen, so there's nothing to auto-wait for.
    await page.waitForTimeout(500);
    expect(chat.requests).toHaveLength(0);
  });

  test("caps messages at 500 characters", async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await expect(chat.input).toHaveAttribute("maxlength", "500");
  });
});