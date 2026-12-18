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

const id = "khtn_6_on_tap_cuoi_hki";
const raw = JSON.parse(
  await readFile(
    new URL("../../json/khtn_6_on_tap_cuoi_hki.json", import.meta.url),
  ),
);

test("KHTN includes every photographed item with valid answers and explanations", () => {
  const book = createDatabase().books.find((b) => b.quiz.quiz_id === id);
  assert.ok(isValidSession(book.session, book.quiz));
  assert.equal(book.quiz.questions.length, 60);
  assert.deepEqual(
    raw.questions.map((q) => q.source_question),
    Array.from({ length: 60 }, (_, i) => i + 1),
  );
  for (const q of book.quiz.questions) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.some((o) => o.id === q.correct_answer));
    assert.ok(q.explanation.length > 20);
  }
  // Deliberately general source wording needs explicit scope in the teaching notes.
  assert.match(raw.questions[51].explanation, /nếu cho dư đường hoặc muối/);
  assert.match(raw.questions[59].explanation, /không phải mọi tế bào thực vật/);
});

test("KHTN joins saved libraries once without changing active subject or existing progress", () => {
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
