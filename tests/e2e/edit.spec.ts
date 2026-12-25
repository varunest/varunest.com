// The owner's in-page editor, with the /api/edit endpoints mocked (the real ones are covered in
// tests/unit/edit-worker.test.ts and, through wrangler, tests/e2e/worker.spec.ts).
import { expect, test, type Page } from "@playwright/test";

const POST_PATH = "src/content/posts/spark-button.md";
const POST_TEXT = `---
slug: spark-button
topic: projects
date: 2016-07-08
title: "SparkButton: an Android button with a little firework"
summary: "An Android button with a little firework, like Twitter's heart."
tags:
- android
---

First paragraph.

Second paragraph.
`;

async function signIn(page: Page) {
  const { hostname } = new URL(test.info().project.use.baseURL!);
  await page.context().addCookies([{ name: "editor", value: "1", domain: hostname, path: "/" }]);
}

/** Serves the file and records saves. `put` decides what a save answers. */
async function mockApi(page: Page, file: { path: string; text: string }, put: { status: number; body: object } = { status: 200, body: { sha: "new", commit: "https://github.com/varunest/varunest.com/commit/abc" } }) {
  const saves: { path: string; sha: string; text: string }[] = [];
  await page.route("**/api/edit/file**", async (route) => {
    const req = route.request();
    if (req.method() === "GET") {
      expect(new URL(req.url()).searchParams.get("path")).toBe(file.path);
      return route.fulfill({ json: { path: file.path, sha: "opened", text: file.text, branch: "master" } });
    }
    saves.push(req.postDataJSON());
    return route.fulfill({ status: put.status, json: put.body });
  });
  return saves;
}

test("a visitor gets no editor: nothing shown, nothing downloaded, nothing asked of the server", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  for (const path of ["/blog/spark-button", "/about", "/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator(".edit-bar")).toHaveCount(0);
  }
  expect(requests.filter((u) => /\/editor\.[^/]*\.js|\/api\//.test(u))).toEqual([]);
});

test.describe("signed in", () => {
  test.beforeEach(async ({ page }) => signIn(page));

  test("a post can be edited in place and saved as one file", async ({ page }) => {
    const saves = await mockApi(page, { path: POST_PATH, text: POST_TEXT });
    await page.goto("/blog/spark-button");
    const bar = page.getByRole("region", { name: "Edit this page" });
    await bar.getByRole("button", { name: /Edit this page/ }).click();

    // The fields hold the file's text, in place of the rendered post.
    const [title, summary, body] = [page.getByLabel("Title"), page.getByLabel("Summary"), page.getByLabel("Text (Markdown)")];
    await expect(title).toHaveValue("SparkButton: an Android button with a little firework");
    await expect(summary).toHaveValue("An Android button with a little firework, like Twitter's heart.");
    await expect(body).toHaveValue("First paragraph.\n\nSecond paragraph.");
    await expect(page.locator("article h1")).toBeHidden();
    await expect(page.locator("article .body")).toBeHidden();
    // The title is typed in the heading's own type.
    expect(await title.evaluate((e) => getComputedStyle(e).fontFamily)).toBe(await page.locator("article h1").evaluate((e) => getComputedStyle(e).fontFamily));

    await title.fill("SparkButton: a button that sparks");
    await body.fill("First paragraph, edited.\n\nSecond paragraph.");
    await bar.getByRole("button", { name: "Save" }).click();

    await expect(bar).toContainText("Saved.");
    await expect(bar.getByRole("link", { name: "View the commit" })).toHaveAttribute("href", "https://github.com/varunest/varunest.com/commit/abc");
    expect(saves).toEqual([{
      path: POST_PATH,
      sha: "opened",
      text: POST_TEXT.replace('"SparkButton: an Android button with a little firework"', '"SparkButton: a button that sparks"').replace("First paragraph.", "First paragraph, edited."),
    }]);
    // Back to the page, with the new title showing at once.
    await expect(page.getByLabel("Title")).toHaveCount(0);
    await expect(page.locator("article h1")).toHaveText("SparkButton: a button that sparks");
    await expect(page.locator("article .body")).toBeVisible();
  });

  test("Cancel puts the page back and saves nothing", async ({ page }) => {
    const saves = await mockApi(page, { path: POST_PATH, text: POST_TEXT });
    await page.goto("/blog/spark-button");
    await page.getByRole("button", { name: /Edit this page/ }).click();
    await expect(page.getByLabel("Title")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByLabel("Title")).toHaveCount(0);
    await expect(page.locator("article h1")).toBeVisible();
    await expect(page.locator("article .body")).toBeVisible();
    expect(saves).toEqual([]);
  });

  test("saving without a change sends nothing", async ({ page }) => {
    const saves = await mockApi(page, { path: POST_PATH, text: POST_TEXT });
    await page.goto("/blog/spark-button");
    await page.getByRole("button", { name: /Edit this page/ }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("region", { name: "Edit this page" })).toContainText("Nothing has changed yet.");
    expect(saves).toEqual([]);
  });

  test("a conflict or an expired sign-in keeps the text on screen and says what to do", async ({ page }) => {
    await mockApi(page, { path: POST_PATH, text: POST_TEXT }, { status: 409, body: { error: "This file changed on GitHub since you opened it. Copy your text, reload and try again." } });
    await page.goto("/blog/spark-button");
    await page.getByRole("button", { name: /Edit this page/ }).click();
    await page.getByLabel("Text (Markdown)").fill("Edited.");
    await page.getByRole("button", { name: "Save" }).click();
    const bar = page.getByRole("region", { name: "Edit this page" });
    await expect(bar).toContainText("changed on GitHub");
    await expect(page.getByLabel("Text (Markdown)")).toHaveValue("Edited.");

    await page.unroute("**/api/edit/file**");
    await page.route("**/api/edit/file**", (route) => route.fulfill({ status: 401, json: { error: "Your sign-in has expired." } }));
    await page.getByRole("button", { name: "Save" }).click();
    await expect(bar).toContainText("Your sign-in has expired.");
    await expect(bar.getByRole("link", { name: /Sign in again/ })).toHaveAttribute("href", "/api/edit/login?to=%2Fblog%2Fspark-button");
    await expect(page.getByLabel("Text (Markdown)")).toHaveValue("Edited.");
  });

  test("the About bio is editable as text only", async ({ page }) => {
    const saves = await mockApi(page, { path: "src/content/about.md", text: "I'm Varun.\n" });
    await page.goto("/about");
    await page.getByRole("button", { name: /Edit this page/ }).click();
    await expect(page.getByLabel("Title")).toHaveCount(0);
    await expect(page.getByLabel("Summary")).toHaveCount(0);
    await page.getByLabel("Text (Markdown)").fill("I'm Varun, edited.");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("region", { name: "Edit this page" })).toContainText("Saved.");
    expect(saves).toEqual([{ path: "src/content/about.md", sha: "opened", text: "I'm Varun, edited.\n" }]);
    // The rest of About is not part of the file and stays on screen throughout.
    await expect(page.locator("h1")).toHaveText("Varun Verma");
  });

  test("pages with no editable file show no editor", async ({ page }) => {
    for (const path of ["/", "/blog", "/topics"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator(".edit-bar")).toHaveCount(0);
    }
  });

  test("Sign out removes the editor", async ({ page }) => {
    let out = 0;
    await page.route("**/api/edit/logout", (route) => { out += route.request().method() === "POST" ? 1 : 0; return route.fulfill({ json: { ok: true } }); });
    await page.goto("/blog/spark-button");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.locator(".edit-bar")).toHaveCount(0);
    expect(out).toBe(1);
  });

  test("on a phone the editor fits the screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await mockApi(page, { path: POST_PATH, text: POST_TEXT });
    await page.goto("/blog/spark-button");
    await page.getByRole("button", { name: /Edit this page/ }).click();
    await expect(page.getByLabel("Text (Markdown)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const box = (await page.locator(".edit-bar").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
  });
});
