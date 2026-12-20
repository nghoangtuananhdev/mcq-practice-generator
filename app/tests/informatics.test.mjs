import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createDatabase,
  loadDatabase,
  saveDatabase,
  STORAGE_KEY,
} from "../src/storage/database.js";
import { isValidSession } from "../src/domain/quiz.js";

const id = "tin_hoc_6_on_tap_cuoi_hki";
const raw = JSON.parse(
  await readFile(
    new URL("../../json/tin_hoc_6_on_tap_cuoi_hki.json", import.meta.url),
  ),
);

test("Tin học 6 includes all 40 MCQs and 16 True/False statements with valid answers", () => {
  const book = createDatabase().books.find((b) => b.quiz.quiz_id === id);
  assert.ok(book);
  assert.ok(isValidSession(book.session, book.quiz));
  assert.equal(book.quiz.questions.length, 56);
  const mcqs = raw.questions.filter((q) => q.options.length === 4);
  const tfs = raw.questions.filter((q) => q.options.length === 2);
  assert.equal(mcqs.length, 40);
  assert.equal(tfs.length, 16);
  for (const q of book.quiz.questions) {
    assert.ok(q.options.some((o) => o.id === q.correct_answer));
  }
});

test("Tin học 6 joins saved libraries once without changing active subject or existing progress", () => {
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
