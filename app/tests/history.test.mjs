import test from "node:test";
import assert from "node:assert/strict";
import {
  createDatabase,
  loadDatabase,
  saveDatabase,
  STORAGE_KEY,
} from "../src/storage/database.js";
import {
  checkAnswer,
  createSession,
  isValidSession,
  selectAnswer,
} from "../src/domain/quiz.js";

const historyId = "lich_su_6_on_tap_cuoi_hki";
const memoryStorage = (database) => {
  const entries = new Map([[STORAGE_KEY, JSON.stringify(database)]]);
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
};

test("new libraries include the history session with all 34 source questions and marked answers", () => {
  const database = createDatabase();
  const history = database.books.find(
    (book) => book.quiz.quiz_id === historyId,
  );
  assert.ok(history, "History should be available without importing a file");
  assert.notEqual(database.active, historyId);
  assert.equal(history.quiz.questions.length, 34);
  assert.ok(isValidSession(history.session, history.quiz));
  assert.deepEqual(
    history.quiz.questions.slice(0, 13).map((q) => q.correct_answer),
    ["B", "A", "C", "B", "C", "A", "D", "D", "A", "B", "B", "A", "A"],
  );
  assert.deepEqual(
    history.quiz.questions.slice(13).map((q) => q.correct_answer),
    [
      "true",
      "true",
      "false",
      "true",
      "true",
      "true",
      "false",
      "true",
      "true",
      "false",
      "true",
      "true",
      "false",
      "true",
      "false",
      "true",
      "false",
      "true",
      "false",
      "true",
      "true",
    ],
  );
  for (const question of history.quiz.questions) {
    const subject = { ...history.quiz, questions: [question] };
    const session = createSession(subject);
    assert.equal(
      checkAnswer(
        selectAnswer(session, question, question.correct_answer),
        question,
      ).feedback,
      "correct",
    );
    const wrong = question.options.find(
      (option) => option.id !== question.correct_answer,
    );
    assert.equal(
      checkAnswer(selectAnswer(session, question, wrong.id), question).feedback,
      "wrong",
    );
  }
  for (const question of history.quiz.questions.slice(13)) {
    assert.deepEqual(
      question.options.map((option) => option.text),
      ["Đúng", "Sai"],
    );
  }
});

test("existing libraries receive history once while preserving every saved book and active selection", () => {
  const existing = createDatabase();
  existing.books = existing.books.filter(
    (book) => book.quiz.quiz_id !== historyId,
  );
  const first = existing.books[0];
  const question = first.quiz.questions.find(
    (q) => q.id === first.session.queue[0],
  );
  const answer = Array.isArray(question.correct_answer)
    ? question.correct_answer[0]
    : question.correct_answer;
  first.session = selectAnswer(first.session, question, answer);
  const store = memoryStorage(existing);
  const before = JSON.parse(JSON.stringify(existing));
  const loaded = loadDatabase(store);
  assert.equal(loaded.canSave, true);
  assert.equal(loaded.db.active, before.active);
  assert.deepEqual(loaded.db.books.slice(0, before.books.length), before.books);
  assert.equal(
    loaded.db.books.filter((book) => book.quiz.quiz_id === historyId).length,
    1,
  );
  saveDatabase(loaded.db, store);
  assert.deepEqual(loadDatabase(store).db, loaded.db);
});

test("history progress and customized content survive reload without replacement", () => {
  const database = structuredClone(createDatabase());
  const history = database.books.find(
    (book) => book.quiz.quiz_id === historyId,
  );
  assert.ok(history);
  history.quiz.title = "Lịch sử của tôi";
  const question = history.quiz.questions.find(
    (q) => q.id === history.session.queue[0],
  );
  history.session = checkAnswer(
    selectAnswer(history.session, question, question.correct_answer),
    question,
  );
  database.active = historyId;
  const store = memoryStorage(database);
  const loaded = loadDatabase(store);
  assert.equal(loaded.canSave, true);
  assert.deepEqual(loaded.db, database);
});
