import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createDatabase,
  loadDatabase,
  saveDatabase,
  STORAGE_KEY,
} from "../src/storage/database.js";
import {
  advanceSession,
  checkAnswer,
  isValidSession,
  normalizeQuiz,
  selectAnswer,
  withOptionOrder,
} from "../src/domain/quiz.js";

const id = "tieng_anh_6_on_tap_cuoi_hki";
const raw = JSON.parse(
  await readFile(
    new URL("../../json/tieng_anh_6_on_tap_cuoi_hki.json", import.meta.url),
  ),
);

test("Tiếng Anh 6 includes 36 MCQs and 21 fill-in-the-blank questions with valid answers", () => {
  const book = createDatabase().books.find((b) => b.quiz.quiz_id === id);
  assert.ok(book);
  assert.ok(isValidSession(book.session, book.quiz));
  assert.equal(book.quiz.questions.length, 57);
  const mcqs = book.quiz.questions.filter((q) => q.type === "single_choice");
  const blanks = book.quiz.questions.filter((q) => q.type === "fill_in_blank");
  assert.equal(mcqs.length, 36);
  assert.equal(blanks.length, 21);
  for (const q of mcqs) {
    assert.ok(q.options.some((o) => o.id === q.correct_answer));
  }
  for (const q of blanks) {
    assert.equal(q.options.length, 0);
    const answers = Array.isArray(q.correct_answer)
      ? q.correct_answer
      : [q.correct_answer];
    assert.ok(answers.length >= 1 && answers.every((a) => a.trim().length > 0));
  }
});

test("fill_in_blank grades case-insensitively, trims whitespace, supports multiple valid answers, and persists", () => {
  const quiz = normalizeQuiz(raw);
  const q37 = quiz.questions.find((q) => q.id === "ta6_q37");
  const q56 = quiz.questions.find((q) => q.id === "ta6_q56");
  const rest = quiz.questions
    .map((q) => q.id)
    .filter((qid) => qid !== q37.id && qid !== q56.id);

  let session = withOptionOrder(
    {
      queue: [q37.id, q56.id, ...rest],
      retry: [],
      mastered: [],
      round: 1,
      attempts: 0,
      correct: 0,
      selected: [],
      feedback: null,
      optionOrder: null,
    },
    quiz,
  );
  assert.ok(isValidSession(session, quiz));

  // Whitespace-only input cannot be submitted
  session = selectAnswer(session, q37, "   ");
  assert.equal(checkAnswer(session, q37).feedback, null);

  // Wrong answer
  session = selectAnswer(session, q37, "patient");
  session = checkAnswer(session, q37);
  assert.equal(session.feedback, "wrong");
  assert.ok(isValidSession(session, quiz));
  session = advanceSession(session, false);

  // Multi-answer fill_in_blank with case & spacing differences
  session = selectAnswer(session, q56, "  VISITS   relatives ");
  session = checkAnswer(session, q56);
  assert.equal(session.feedback, "correct");
  assert.ok(isValidSession(session, quiz));

  // Survives save + reload
  const db = { version: 1, active: quiz.quiz_id, books: [{ quiz, session }] };
  const values = new Map();
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };
  saveDatabase(db, storage);
  const reloaded = loadDatabase(storage);
  assert.equal(reloaded.canSave, true);
  assert.equal(reloaded.db.books[0].session.feedback, "correct");
  assert.deepEqual(reloaded.db.books[0].session.selected, [
    "  VISITS   relatives ",
  ]);
});

test("Tiếng Anh 6 joins saved libraries once without changing active subject or existing progress", () => {
  const old = createDatabase();
  old.books = old.books.filter((b) => b.quiz.quiz_id !== id);
  old.active = old.books.at(-1).quiz.quiz_id;
  const original = JSON.stringify(old);
  const values = new Map([[STORAGE_KEY, original]]);
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };
  const loaded = loadDatabase(storage);
  assert.equal(loaded.canSave, true);
  assert.equal(loaded.db.active, old.active);
  assert.deepEqual(loaded.db.books.slice(0, -1), old.books);
  assert.equal(loaded.db.books.at(-1).quiz.quiz_id, id);
  assert.equal(storage.getItem(STORAGE_KEY), original);
  saveDatabase(loaded.db, storage);
  assert.deepEqual(loadDatabase(storage).db, loaded.db);
});
