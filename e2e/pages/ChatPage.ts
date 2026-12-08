import { Page, Locator, expect } from "@playwright/test";

export type ChatReply = { answer: string; conversationId: string };
type ChatRequest = { business?: string; conversationId?: string | null; message: string };

export class ChatPage {
  readonly page: Page;
  readonly input: Locator;
  readonly sendButton: Locator;
  readonly requests: ChatRequest[] = [];

  constructor(page: Page) {
    this.page = page;
    this.input = page.getByRole("textbox");
    this.sendButton = page.getByRole("button", { name: "Send" });
  }

  async goto() {
    await this.page.goto("/");
  }

  // Fake the backend: each call to /api/chat gets the next reply in the list,
  // and we record what the page sent so tests can check it.
  async mockReplies(replies: ChatReply[]) {
    let i = 0;
    await this.page.route("**/api/chat", async (route) => {
      this.requests.push(route.request().postDataJSON());
      const reply = replies[Math.min(i++, replies.length - 1)];
      await route.fulfill({ json: reply });
    });
  }

  async mockError(status = 500) {
    await this.page.route("**/api/chat", (route) =>
      route.fulfill({ status, json: { error: "Something went wrong" } })
    );
  }

  async send(text: string) {
    // The page can render before React hydrates. Text typed in that gap
    // never reaches React state, so retry the fill until Send is enabled.
    await expect(async () => {
      await this.input.fill(text);
      await expect(this.sendButton).toBeEnabled({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await this.sendButton.click();
  }
}