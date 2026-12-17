import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import {
  normalizeQuiz,
  quizFingerprint,
  createSession,
  selectAnswer,
  checkAnswer,
  advanceSession,
  isValidSession,
  withOptionOrder,
  getDisplayedOptions,
  optionLabel,
} from "../src/domain/quiz.js";
import {
  loadDatabase,
  createDatabase,
  saveDatabase,
  STORAGE_KEY,
  BACKUP_KEY,
} from "../src/storage/database.js";

const original = await readFile(
  new URL("../backups/index.before-restructure-20261115.html", import.meta.url),
  "utf8",
);
const originalData = JSON.parse(
  original.match(
    /<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/,
  )[1],
);
const source = [...original.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].at(
  -1,
)[1];
const legacy = vm.runInNewContext(
  source.slice(source.indexOf("function hh("), source.indexOf("var Cn=")) +
    ";({normalize:sd, fingerprint:gn, validate:Sh, advance:Ch})",
);
const quiz = normalizeQuiz(originalData);
const clone = (value) => JSON.parse(JSON.stringify(value));
test("GDĐP keeps all 40 numbered items and joins existing libraries once", () => {
  const id = "gddp_6_hki";
  const db = createDatabase();
  const subject = db.books.find((book) => book.quiz.quiz_id === id);
  assert.ok(subject);
  assert.ok(isValidSession(subject.session, subject.quiz));
  const questions = subject.quiz.questions;
  assert.equal(questions.length, 40);
  assert.equal(questions.map((q) => q.correct_answer).join(""),
    "BCBBAAABCA" + "BCDBDCACBA" + "CBBBCCDDCB" + "BAAACABCCD");
  assert.equal(questions[37].question, questions[20].question);
  assert.equal(questions[37].options.length, 3);
  db.books = db.books.filter((book) => book !== subject);
  db.active = db.books.at(-1).quiz.quiz_id;
  const store = storage({ [STORAGE_KEY]: JSON.stringify(db) });
  const loaded = loadDatabase(store);
  assert.ok(loaded.canSave);
  assert.equal(loaded.db.active, db.active);
  assert.deepEqual(loaded.db.books.slice(0, -1), db.books);
  assert.equal(loaded.db.books.at(-1).quiz.quiz_id, id);
  saveDatabase(loaded.db, store);
  assert.deepEqual(loadDatabase(store).db, loaded.db);
});
test("GDCD 6 keeps all 40 items (24 MCQ + 16 T/F) and joins existing libraries once", () => {
  const id = "gdcd_6_on_tap_cuoi_hki";
  const db = createDatabase();
  const subject = db.books.find((book) => book.quiz.quiz_id === id);
  assert.ok(subject);
  assert.ok(isValidSession(subject.session, subject.quiz));
  const questions = subject.quiz.questions;
  assert.equal(questions.length, 40);
  const mcq = questions.slice(0, 24);
  const tf = questions.slice(24);
  assert.equal(
    mcq.map((q) => q.correct_answer).join(""),
    "ACACBCBCBC" + "ACBCADACBD" + "CABD",
  );
  assert.deepEqual(
    tf.map((q) => q.correct_answer),
    [
      "false",
      "false",
      "true",
      "true",
      "false",
      "false",
      "true",
      "true",
      "false",
      "false",
      "true",
      "true",
      "false",
      "false",
      "true",
      "true",
    ],
  );
  db.books = db.books.filter((book) => book !== subject);
  db.active = db.books.at(-1).quiz.quiz_id;
  const store = storage({ [STORAGE_KEY]: JSON.stringify(db) });
  const loaded = loadDatabase(store);
  assert.ok(loaded.canSave);
  assert.equal(loaded.db.active, db.active);
  assert.deepEqual(loaded.db.books.slice(0, -1), db.books);
  assert.equal(loaded.db.books.at(-1).quiz.quiz_id, id);
  saveDatabase(loaded.db, store);
  assert.deepEqual(loadDatabase(store).db, loaded.db);
});
function storage(initial = {}) {
  const entries = new Map(Object.entries(initial));
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}
function fixture(selected = [], feedback = null) {
  return {
    queue: quiz.questions.slice(2).map((q) => q.id),
    retry: [quiz.questions[1].id],
    mastered: [quiz.questions[0].id],
    round: 4,
    attempts: 12,
    correct: 8,
    selected,
    feedback,
  };
}

test("all 417 questions retain identical normalization, IDs, answers, explanations and import fingerprints", async () => {
  assert.equal(quiz.questions.length, 417);
  assert.deepEqual(quiz, clone(legacy.normalize(originalData)));
  assert.equal(
    quizFingerprint(quiz),
    legacy.fingerprint(legacy.normalize(originalData)),
  );
  const updated = JSON.parse(
    await readFile(new URL("../../json/default-quiz.json", import.meta.url)),
  );
  assert.equal(updated.questions.length, 418);
  assert.deepEqual(updated.questions.slice(0, 417), originalData.questions);
});

test("legacy progress, selected answers, feedback and every subject survive migration", () => {
  const q = quiz.questions[2];
  const answers = Array.isArray(q.correct_answer)
    ? q.correct_answer
    : [q.correct_answer];
  for (const [selected, feedback] of [
    [[], null],
    [answers, null],
    [answers, "correct"],
  ]) {
    const session = fixture(selected, feedback);
    assert.ok(legacy.validate(session, quiz));
    const second = { ...quiz, quiz_id: "second-subject" };
    const old = {
      version: 1,
      active: quiz.quiz_id,
      books: [
        { quiz, session },
        { quiz: second, session: fixture() },
      ],
    };
    const raw = JSON.stringify(old);
    const store = storage({ [STORAGE_KEY]: raw });
    const loaded = loadDatabase(store);
    assert.equal(loaded.canSave, true);
    loaded.db.books.slice(0, old.books.length).forEach((book, index) => {
      const { optionOrder, ...unchanged } = book.session;
      assert.deepEqual(unchanged, {
        ...old.books[index].session,
        queue: [...old.books[index].session.queue, "q_418"],
      });
      assert.deepEqual(
        book.quiz.questions.slice(0, 417),
        old.books[index].quiz.questions,
      );
      assert.equal(book.quiz.questions.at(-1).id, "q_418");
      assert.equal(new Set(optionOrder.ids).size, q.options.length);
    });
    saveDatabase(loaded.db, store);
    assert.equal(store.getItem(BACKUP_KEY), raw);
    saveDatabase(loaded.db, store);
    assert.equal(store.getItem(BACKUP_KEY), raw);
  }
});

test("answer order remains stable on selection, checking, save/reload; refreshes on retry", () => {
  const single = normalizeQuiz({
    quiz_id: "one",
    questions: [
      {
        id: "q",
        question: "Pick 2",
        options: [
          { id: "x", text: "1" },
          { id: "y", text: "2" },
          { id: "z", text: "3" },
        ],
        correct_answer: "y",
      },
    ],
  });
  let session = withOptionOrder(
    { ...createSession(single), optionOrder: null },
    single,
    () => 0,
  );
  const first = session.optionOrder;
  session = withOptionOrder(
    selectAnswer(session, single.questions[0], "y"),
    single,
  );
  assert.deepEqual(session.optionOrder, first);
  session = withOptionOrder(checkAnswer(session, single.questions[0]), single);
  assert.equal(session.feedback, "correct");
  assert.deepEqual(withOptionOrder(clone(session), single).optionOrder, first);
  session = withOptionOrder(
    advanceSession(session, false),
    single,
    () => 0.9999,
  );
  assert.equal(session.round, 2);
  assert.notDeepEqual(session.optionOrder.ids, first.ids);
  assert.deepEqual(session.selected, []);
  assert.ok(isValidSession(session, single));
});

test("single and multiple answers grade by original IDs across many permutations, without mutating questions", () => {
  const snapshot = JSON.stringify(quiz);
  for (const question of quiz.questions) {
    const subject = { ...quiz, questions: [question] };
    for (const random of [() => 0, () => 0.9999, Math.random]) {
      let session = withOptionOrder(
        { ...createSession(subject), optionOrder: null },
        subject,
        random,
      );
      const displayed = getDisplayedOptions(session, question);
      assert.deepEqual(
        displayed.map((o) => o.id).sort(),
        question.options.map((o) => o.id).sort(),
      );
      const answers = Array.isArray(question.correct_answer)
        ? question.correct_answer
        : [question.correct_answer];
      for (const answer of answers)
        session = selectAnswer(session, question, answer);
      session = checkAnswer(session, question);
      assert.equal(session.feedback, "correct");
      assert.ok(isValidSession(session, subject));
      assert.deepEqual(advanceSession(session, true).mastered, [question.id]);
      const wrong = question.options.find(
        (option) => !answers.includes(option.id),
      );
      if (wrong) {
        const bad = checkAnswer(
          { ...session, selected: [wrong.id], feedback: null },
          question,
        );
        assert.equal(bad.feedback, "wrong");
      }
    }
  }
  assert.equal(JSON.stringify(quiz), snapshot);
});

test("completed sessions remain completed and malformed display order is repaired without resetting review", () => {
  const complete = {
    ...fixture(),
    queue: [],
    retry: [],
    mastered: quiz.questions.map((q) => q.id),
  };
  assert.equal(withOptionOrder(complete, quiz), complete);
  const saved = {
    ...fixture(),
    optionOrder: {
      questionId: quiz.questions[2].id,
      round: 4,
      ids: ["invalid"],
    },
  };
  const repaired = withOptionOrder(saved, quiz);
  assert.deepEqual(repaired.queue, saved.queue);
  assert.deepEqual(repaired.mastered, saved.mastered);
  assert.ok(!repaired.optionOrder.ids.includes("invalid"));
  assert.equal(optionLabel(0), "A");
  assert.equal(optionLabel(25), "Z");
  assert.equal(optionLabel(26), "AA");
});

test("invalid saved progress is never overwritten; backup failure prevents writes", () => {
  const raw = "{broken";
  const store = storage({ [STORAGE_KEY]: raw });
  const result = loadDatabase(store);
  assert.equal(result.canSave, false);
  assert.equal(store.getItem(STORAGE_KEY), raw);
  const existing = JSON.stringify({ old: true });
  let writes = 0;
  assert.throws(() =>
    saveDatabase(
      {},
      {
        getItem: (key) => (key === STORAGE_KEY ? existing : null),
        setItem: () => {
          writes++;
          throw new Error("Quota");
        },
      },
    ),
  );
  assert.equal(writes, 1);
});

test("zip-index update adds one question to the original 86 without resetting progress and is idempotent", async () => {
  const subset = {
    ...quiz,
    quiz_id: "my-original-86",
    questions: quiz.questions.slice(0, 86),
  };
  const selected = Array.isArray(subset.questions[2].correct_answer)
    ? subset.questions[2].correct_answer
    : [subset.questions[2].correct_answer];
  const previousSession = withOptionOrder(
    {
      ...fixture(selected, "correct"),
      queue: subset.questions.slice(2).map((q) => q.id),
    },
    subset,
  );
  const previous = {
    version: 1,
    active: subset.quiz_id,
    books: [{ quiz: subset, session: previousSession }],
  };
  const store = storage({ [STORAGE_KEY]: JSON.stringify(previous) });
  const result = loadDatabase(store);
  assert.equal(result.canSave, true);
  const book = result.db.books[0];
  assert.equal(book.quiz.questions.length, 87);
  assert.deepEqual(book.quiz.questions.slice(0, 86), subset.questions);
  assert.equal(book.quiz.questions.at(-1).correct_answer, "B");
  assert.deepEqual(book.session, {
    ...previousSession,
    queue: [...previousSession.queue, "q_418"],
  });
  assert.ok(isValidSession(book.session, book.quiz));
  saveDatabase(result.db, store);
  assert.equal(
    store.getItem(STORAGE_KEY + ".backup-before-zip-index-20261115"),
    JSON.stringify(previous),
  );
  assert.deepEqual(loadDatabase(store).db, result.db);
  const standalone = JSON.parse(
    await readFile(
      new URL("../../json/mongodb_mcq_original.json", import.meta.url),
    ),
  );
  assert.equal(standalone.questions.length, 87);
  assert.deepEqual(
    standalone.questions.slice(0, 86),
    originalData.questions.slice(0, 86),
  );
});

test("completed original sets keep mastered questions and receive only the new question in their queue", () => {
  const subset = { ...quiz, questions: quiz.questions.slice(0, 86) };
  const session = {
    ...fixture(),
    queue: [],
    retry: [],
    mastered: subset.questions.map((q) => q.id),
  };
  const store = storage({
    [STORAGE_KEY]: JSON.stringify({
      version: 1,
      active: subset.quiz_id,
      books: [{ quiz: subset, session }],
    }),
  });
  const book = loadDatabase(store).db.books[0];
  assert.deepEqual(book.session.mastered, session.mastered);
  assert.deepEqual(book.session.queue, ["q_418"]);
  assert.equal(book.session.attempts, session.attempts);
  assert.ok(isValidSession(book.session, book.quiz));
});

test("zip update does not affect unrelated subjects or duplicate an already-present question", () => {
  const unrelated = { ...quiz, questions: quiz.questions.slice(86) };
  const originalSession = createSession(unrelated);
  const store = storage({
    [STORAGE_KEY]: JSON.stringify({
      version: 1,
      active: unrelated.quiz_id,
      books: [{ quiz: unrelated, session: originalSession }],
    }),
  });
  assert.deepEqual(loadDatabase(store).db.books[0], {
    quiz: unrelated,
    session: originalSession,
  });
});
