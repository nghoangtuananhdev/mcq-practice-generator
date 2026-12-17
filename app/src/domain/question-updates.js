import updates from "../../../json/question-updates.json" with { type: "json" };

const questionKey = (text) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** Append the requested question only to a recognizable original MongoDB set.
 * Never replace existing questions, answers, selections or review counters.
 */
export function appendQuestionUpdates(book) {
  const knownQuestions = new Set(
    book.quiz.questions.map((q) => questionKey(q.question)),
  );
  if (
    !updates.reference_questions.every((q) =>
      knownQuestions.has(questionKey(q.question)),
    )
  ) {
    return book;
  }
  const usedIds = new Set(book.quiz.questions.map((q) => q.id));
  const additions = updates.questions.filter(
    (q) => !usedIds.has(q.id) && !knownQuestions.has(questionKey(q.question)),
  );
  if (!additions.length) return book;
  const questions = [...book.quiz.questions, ...additions];
  const metadata = {
    ...book.quiz.metadata,
    unique_question_count: questions.length,
  };
  if (metadata.dataset_summary) {
    metadata.dataset_summary = {
      ...metadata.dataset_summary,
      total_questions: questions.length,
      last_updated: "2026-11-15",
      user_supplied_screenshot_items: 1,
    };
  }
  metadata.original_question_set = {
    original_questions_preserved: 86,
    questions_added: 1,
    total_questions: 87,
    question_ids: [
      ...updates.reference_questions.map((q) => q.id),
      ...updates.questions.map((q) => q.id),
    ],
  };
  return {
    ...book,
    quiz: { ...book.quiz, metadata, questions },
    session: {
      ...book.session,
      queue: [...book.session.queue, ...additions.map((q) => q.id)],
    },
  };
}
