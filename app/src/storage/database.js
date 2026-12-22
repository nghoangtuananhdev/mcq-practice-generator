import { appendQuestionUpdates } from "../domain/question-updates.js";
import rawDefaultQuiz from "../../../json/default-quiz.json" with { type: "json" };
import rawHistoryQuiz from "../../../json/lich_su_6_on_tap_cuoi_hki.json" with { type: "json" };
import rawLocalEducationQuiz from "../../../json/gddp_6_hki.json" with { type: "json" };
import rawNaturalScienceQuiz from "../../../json/khtn_6_on_tap_cuoi_hki.json" with { type: "json" };
import rawCivicEducationQuiz from "../../../json/gdcd_6_on_tap_cuoi_hki.json" with { type: "json" };
import rawInformaticsQuiz from "../../../json/tin_hoc_6_on_tap_cuoi_hki.json" with { type: "json" };
import rawEnglishQuiz from "../../../json/tieng_anh_6_on_tap_cuoi_hki.json" with { type: "json" };
import {
  normalizeQuiz,
  createSession,
  isValidSession,
  withOptionOrder,
} from "../domain/quiz.js";

const defaultQuiz = normalizeQuiz(rawDefaultQuiz);
const additionalQuizzes = [
  rawHistoryQuiz,
  rawLocalEducationQuiz,
  rawCivicEducationQuiz,
  rawNaturalScienceQuiz,
  rawInformaticsQuiz,
  rawEnglishQuiz,
].map((raw) => normalizeQuiz(raw));
export const STORAGE_KEY = "mcq-practice.v1";
export const BACKUP_KEY = STORAGE_KEY + ".backup-before-option-shuffle";
export const QUESTION_UPDATE_BACKUP_KEY =
  STORAGE_KEY + ".backup-before-zip-index-20261115";

export function createDatabase() {
  return {
    version: 1,
    active: defaultQuiz.quiz_id,
    books: [defaultQuiz, ...additionalQuizzes].map((quiz) => ({
      quiz,
      session: createSession(quiz),
    })),
  };
}

export function loadDatabase(storage) {
  try {
    storage ??= globalThis.localStorage;
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { db: createDatabase(), warning: "", canSave: true };
    const database = JSON.parse(raw);
    if (
      database.version !== 1 ||
      !Array.isArray(database.books) ||
      !database.books.length
    ) {
      throw new Error("Invalid database");
    }
    const quizIds = new Set();
    database.books = database.books.map((book) => {
      const quiz = normalizeQuiz(book.quiz);
      // Never silently replace a saved review session with a fresh session.
      if (quizIds.has(quiz.quiz_id) || !isValidSession(book.session, quiz)) {
        throw new Error("Invalid saved session");
      }
      quizIds.add(quiz.quiz_id);
      const updated = appendQuestionUpdates({ ...book, quiz });
      return {
        ...updated,
        session: withOptionOrder(updated.session, updated.quiz),
      };
    });
    if (!database.books.some((book) => book.quiz.quiz_id === database.active)) {
      throw new Error("Missing active quiz");
    }
    for (const quiz of additionalQuizzes) {
      if (!quizIds.has(quiz.quiz_id)) {
        database.books.push({ quiz, session: createSession(quiz) });
      }
    }
    return { db: database, warning: "", canSave: true };
  } catch {
    return {
      db: createDatabase(),
      canSave: false,
      warning:
        "Không đọc được tiến độ đã lưu. Dữ liệu cũ được giữ nguyên; phiên tạm thời này sẽ không ghi đè dữ liệu đó. Hãy sao lưu tiến độ trước khi khôi phục.",
    };
  }
}

export function saveDatabase(database, storage = localStorage) {
  const previous = storage.getItem(STORAGE_KEY);
  if (previous !== null && storage.getItem(BACKUP_KEY) === null) {
    // Backup must succeed before the first updated write; failure leaves old data intact.
    storage.setItem(BACKUP_KEY, previous);
  }
  if (
    previous !== null &&
    storage.getItem(QUESTION_UPDATE_BACKUP_KEY) === null
  ) {
    storage.setItem(QUESTION_UPDATE_BACKUP_KEY, previous);
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(database));
}

export function downloadProgressBackup(database, preserveStored = false) {
  let raw = JSON.stringify(database);
  if (preserveStored) {
    try {
      raw = localStorage.getItem(STORAGE_KEY) || raw;
    } catch {}
  }
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    "recall-progress-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
