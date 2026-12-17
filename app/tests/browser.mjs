import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { normalizeQuiz } from "../src/domain/quiz.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const quiz = normalizeQuiz(
  JSON.parse(await readFile(resolve(root, "json/default-quiz.json"))),
);
const current = quiz.questions[2];
const answers = Array.isArray(current.correct_answer)
  ? current.correct_answer
  : [current.correct_answer];
const session = {
  queue: quiz.questions.slice(2).map((q) => q.id),
  retry: [quiz.questions[1].id],
  mastered: [quiz.questions[0].id],
  round: 4,
  attempts: 12,
  correct: 8,
  selected: answers,
  feedback: null,
};
const old = { version: 1, active: quiz.quiz_id, books: [{ quiz, session }] };
const raw = JSON.stringify(old);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  acceptDownloads: true,
  viewport: { width: 1365, height: 950 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const appUrl = pathToFileURL(resolve(root, "index.html")).href;
await page.addInitScript(
  ({ raw }) => {
    if (localStorage.getItem("mcq-practice.v1") === null)
      localStorage.setItem("mcq-practice.v1", raw);
  },
  { raw },
);
const database = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("mcq-practice.v1")));
const order = () =>
  page
    .locator(".option input")
    .evaluateAll((inputs) => inputs.map((input) => input.value));
try {
  await page.goto(appUrl);
  await page.locator(".question-text").waitFor();
  assert.equal(
    await page.locator(".question-text").innerText(),
    current.question,
  );
  assert.deepEqual(
    await page.locator(".option-id").allTextContents(),
    current.options.map((_, i) => String.fromCharCode(65 + i)),
  );
  const loaded = await database();
  const { optionOrder, ...unchanged } = loaded.books[0].session;
  assert.deepEqual(unchanged, session);
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("mcq-practice.v1.backup-before-option-shuffle"),
    ),
    raw,
  );
  const firstOrder = await order();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  assert.equal((await database()).books[0].session.feedback, "correct");
  assert.deepEqual(await order(), firstOrder);
  const correctText = await page.locator(".correct-answer").innerText();
  for (const answer of answers) {
    const index = firstOrder.indexOf(answer);
    assert.ok(
      correctText.includes(
        String.fromCharCode(65 + index) +
          " — " +
          current.options.find((o) => o.id === answer).text,
      ),
    );
  }
  await page.reload();
  await page.locator(".feedback").waitFor();
  assert.deepEqual(await order(), firstOrder);
  assert.equal((await database()).books[0].session.feedback, "correct");
  await page.getByRole("button", { name: "Chế độ tối", exact: true }).click();
  assert.deepEqual(await order(), firstOrder);
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sao lưu toàn bộ tiến độ" }).click();
  const download = await downloadEvent;
  assert.deepEqual(
    JSON.parse(await readFile(await download.path())),
    await database(),
  );
  await page.getByRole("button", { name: "Đã thuộc", exact: true }).click();
  assert.equal((await database()).books[0].session.mastered.length, 2);

  // Import nonalphabetic IDs and multiple answers, then repeat the same question.
  const imported = {
    quiz_id: "browser-multiple",
    title: "Browser multiple",
    questions: [
      {
        id: "only",
        question: "Choose even numbers",
        type: "multiple_choice",
        options: [
          { id: "two", text: "2" },
          { id: "three", text: "3" },
          { id: "four", text: "4" },
          { id: "five", text: "5" },
        ],
        correct_answer: ["two", "four"],
        explanation: "Both even.",
      },
    ],
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(imported)),
  });
  await page.getByRole("heading", { name: "Choose even numbers" }).waitFor();
  const seen = new Set();
  for (let i = 0; i < 7; i++) {
    const currentOrder = await order();
    seen.add(currentOrder.join(","));
    await page.locator('input[value="two"]').check();
    assert.deepEqual(await order(), currentOrder);
    await page.locator('input[value="four"]').check();
    await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
    assert.equal((await database()).books.at(-1).session.feedback, "correct");
    await page
      .getByRole("button", { name: "Chưa chắc chắn", exact: true })
      .click();
  }
  assert.ok(
    seen.size > 1,
    "Repeated appearances should sample new permutations",
  );
  await page.locator('input[value="three"]').check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  assert.equal((await database()).books.at(-1).session.feedback, "wrong");
  await page.getByRole("button", { name: "Ôn lại ở lượt sau" }).click();
  const beforeSwitch = await order();
  await page.getByRole("button", { name: /Trắc nghiệm MongoDB/ }).click();
  await page.getByRole("button", { name: /Browser multiple/ }).click();
  assert.deepEqual(await order(), beforeSwitch);
  // Identical re-import keeps review state and permutation.
  const beforeReimport = await database();
  await page.locator('input[type="file"]').setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(imported)),
  });
  await page.getByRole("status").filter({ hasText: "Bộ này đã có" }).waitFor();
  assert.deepEqual(await database(), beforeReimport);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await mkdir(resolve(root, "app/test-results"), { recursive: true });
  await page.screenshot({
    path: resolve(root, "app/test-results/mobile.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1365, height: 950 });
  await page.screenshot({
    path: resolve(root, "app/test-results/desktop.png"),
    fullPage: true,
  });
  assert.deepEqual(errors, []);

  // Exercise the actual 86 → 87 migration with a selected, checked answer.
  const migrationContext = await browser.newContext();
  const migrationPage = await migrationContext.newPage();
  const originalSubset = { ...quiz, questions: quiz.questions.slice(0, 86) };
  const originalSession = {
    ...session,
    queue: originalSubset.questions.slice(2).map((q) => q.id),
    feedback: "correct",
  };
  const oldSubset = {
    version: 1,
    active: quiz.quiz_id,
    books: [{ quiz: originalSubset, session: originalSession }],
  };
  await migrationPage.addInitScript((raw) => {
    if (localStorage.getItem("mcq-practice.v1") === null)
      localStorage.setItem("mcq-practice.v1", raw);
  }, JSON.stringify(oldSubset));
  await migrationPage.goto(appUrl);
  await migrationPage.locator(".feedback").waitFor();
  const migrated = await migrationPage.evaluate(() =>
    JSON.parse(localStorage.getItem("mcq-practice.v1")),
  );
  assert.equal(migrated.books[0].quiz.questions.length, 87);
  const { optionOrder: migratedOrder, ...migratedSession } =
    migrated.books[0].session;
  assert.deepEqual(migratedSession, {
    ...originalSession,
    queue: [...originalSession.queue, "q_418"],
  });
  await migrationPage.reload();
  await migrationPage.locator(".feedback").waitFor();
  const reloaded = await migrationPage.evaluate(() =>
    JSON.parse(localStorage.getItem("mcq-practice.v1")),
  );
  assert.deepEqual(reloaded, migrated);
  await migrationContext.close();

  // The bundled history subject works offline and keeps independent progress.
  const historyContext = await browser.newContext({
    viewport: { width: 1365, height: 950 },
  });
  try {
    const historyPage = await historyContext.newPage();
    historyPage.on("pageerror", (error) => errors.push(error.message));
    const historyDatabase = () =>
      historyPage.evaluate(() =>
        JSON.parse(localStorage.getItem("mcq-practice.v1")),
      );
    await historyPage.goto(appUrl);
    await historyPage.locator(".question-text").waitFor();
    const initial = await historyDatabase();
    await historyPage.getByRole("button", { name: /Lịch sử 6/ }).click();
    await historyPage.screenshot({
      path: resolve(root, "app/test-results/history-desktop.png"),
      fullPage: true,
    });
    const optionCounts = new Set();
    for (let i = 0; i < 34; i++) {
      const database = await historyDatabase();
      const book = database.books.find(
        (book) => book.quiz.quiz_id === database.active,
      );
      assert.equal(book.quiz.quiz_id, "lich_su_6_on_tap_cuoi_hki");
      const question = book.quiz.questions.find(
        (q) => q.id === book.session.queue[0],
      );
      assert.equal(
        await historyPage.locator(".question-text").innerText(),
        question.question,
      );
      optionCounts.add(await historyPage.locator(".option").count());
      await historyPage
        .locator(`input[value="${question.correct_answer}"]`)
        .check();
      await historyPage
        .getByRole("button", { name: "Kiểm tra đáp án" })
        .click();
      await historyPage.locator(".feedback").waitFor();
      const checked = await historyDatabase();
      assert.equal(
        checked.books.find((b) => b.quiz.quiz_id === database.active).session
          .feedback,
        "correct",
      );
      if (i === 0) {
        await historyPage.reload();
        await historyPage.locator(".feedback").waitFor();
        assert.deepEqual(await historyDatabase(), checked);
        await historyPage.setViewportSize({ width: 390, height: 844 });
        assert.ok(
          await historyPage.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await historyPage.screenshot({
          path: resolve(root, "app/test-results/history-mobile.png"),
          fullPage: true,
        });
        await historyPage.setViewportSize({ width: 1365, height: 950 });
      }
      await historyPage
        .getByRole("button", { name: "Đã thuộc", exact: true })
        .click();
    }
    assert.deepEqual([...optionCounts].sort(), [2, 4]);
    const complete = await historyDatabase();
    const history = complete.books.find(
      (b) => b.quiz.quiz_id === complete.active,
    );
    assert.equal(history.session.mastered.length, 34);
    assert.deepEqual(history.session.queue, []);
    assert.deepEqual(complete.books[0], initial.books[0]);
    await historyPage.reload();
    await historyPage
      .getByRole("button", { name: /Lịch sử 6.*34 \/ 34/ })
      .waitFor();
    assert.deepEqual(await historyDatabase(), complete);
    assert.deepEqual(errors, []);
  } finally {
    await historyContext.close();
  }

  // Blocked storage must still render, and corrupt legacy data must remain untouched.
  const blockedContext = await browser.newContext();
  const blockedPage = await blockedContext.newPage();
  const blockedErrors = [];
  blockedPage.on("pageerror", (error) => blockedErrors.push(error.message));
  await blockedPage.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
  });
  await blockedPage.goto(appUrl);
  await blockedPage.locator(".question-text").waitFor();
  await blockedPage.getByRole("alert").waitFor();
  assert.deepEqual(blockedErrors, []);
  await blockedContext.close();

  const corruptContext = await browser.newContext();
  const corruptPage = await corruptContext.newPage();
  await corruptPage.addInitScript(() =>
    localStorage.setItem("mcq-practice.v1", "{broken"),
  );
  await corruptPage.goto(appUrl);
  await corruptPage.locator(".question-text").waitFor();
  await corruptPage.getByRole("alert").waitFor();
  assert.equal(
    await corruptPage.evaluate(() => localStorage.getItem("mcq-practice.v1")),
    "{broken",
  );
  await corruptContext.close();

  // Optional HTTP entry also works independently, for future static hosting.
  const server = spawn(process.execPath, ["scripts/serve.mjs"], {
    cwd: resolve(root, "app"),
    env: { ...process.env, PORT: "4178" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    await new Promise((resolve, reject) => {
      server.stdout.once("data", resolve);
      server.once("error", reject);
      server.once("exit", (code) => reject(new Error("Server exited " + code)));
    });
    const served = await context.newPage();
    await served.goto("http://localhost:4178");
    await served.locator(".question-text").waitFor();
    assert.equal((await served.locator(".option").count()) >= 2, true);
    await served.close();
  } finally {
    server.kill();
  }
  console.log(
    "Browser passed: file:// startup, legacy progress/selection/feedback, stable reload, relabelled correct answers, backup download, single/multiple grading, retry reshuffle, subject switch, identical reimport, mobile layout, original 86-to-87 migration, all 34 history questions, independent history progress/completion/reload, blocked/corrupt storage, HTTP startup.",
  );
} finally {
  await context.close();
  await browser.close();
}
