import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";

const root = fileURLToPath(new URL("../../", import.meta.url));
await mkdir(resolve(root, "app/test-results"), { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1365, height: 950 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const database = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("mcq-practice.v1")));
  await page.goto(pathToFileURL(resolve(root, "index.html")).href);
  await page.locator(".question-text").waitFor();
  const before = await database();
  await page.getByRole("button", { name: /KHTN 6/ }).click();
  for (let i = 0; i < 60; i++) {
    const db = await database();
    const book = db.books.find((b) => b.quiz.quiz_id === db.active);
    assert.equal(book.quiz.quiz_id, "khtn_6_on_tap_cuoi_hki");
    const q = book.quiz.questions.find((q) => q.id === book.session.queue[0]);
    assert.equal(await page.locator(".question-text").innerText(), q.question);
    await page.locator(`input[value="${q.correct_answer}"]`).check();
    await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
    await page.locator(".feedback").waitFor();
    const checked = await database();
    assert.equal(
      checked.books.find((b) => b.quiz.quiz_id === db.active).session.feedback,
      "correct",
    );
    if (i === 0) {
      await page.reload();
      await page.locator(".feedback").waitFor();
      assert.deepEqual(await database(), checked);
      for (const [label, width, height] of [
        ["desktop", 1365, 950],
        ["mobile", 375, 812],
      ]) {
        await page.setViewportSize({ width, height });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await page.screenshot({
          path: resolve(root, `app/test-results/science-${label}.png`),
          fullPage: true,
        });
      }
      await page.setViewportSize({ width: 1365, height: 950 });
    }
    await page.getByRole("button", { name: "Đã thuộc", exact: true }).click();
  }
  const after = await database();
  const science = after.books.find((b) => b.quiz.quiz_id === after.active);
  assert.equal(science.session.mastered.length, 60);
  assert.equal(science.session.queue.length, 0);
  assert.deepEqual(
    after.books.filter((b) => b !== science),
    before.books.filter((b) => b.quiz.quiz_id !== science.quiz.quiz_id),
  );
  await page.reload();
  await page.getByRole("button", { name: /KHTN 6.*60 \/ 60/ }).waitFor();
  assert.deepEqual(await database(), after);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: all 60 science questions offline, shuffled answer scoring, reload, independent progress, desktop and 375px mobile.",
  );
} finally {
  await browser.close();
}
