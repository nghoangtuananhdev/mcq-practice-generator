function shuffle(items, random = Math.random) {
  let result = [...items];
  for (let l = result.length - 1; l > 0; l--) {
    let u = Math.floor(random() * (l + 1));
    [result[l], result[u]] = [result[u], result[l]];
  }
  return result;
}
var correctAnswerIds = (a) =>
  Array.isArray(a.correct_answer) ? a.correct_answer : [a.correct_answer];
function normalizeFillAnswer(value) {
  return String(value ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}
function isCorrectAnswer(question, selected) {
  if (question.type === "fill_in_blank") {
    if (selected.length !== 1 || typeof selected[0] !== "string") return false;
    let typed = normalizeFillAnswer(selected[0]);
    return (
      !!typed &&
      correctAnswerIds(question).some((ans) => normalizeFillAnswer(ans) === typed)
    );
  }
  let answerIds = correctAnswerIds(question);
  return (
    selected.length === answerIds.length &&
    answerIds.every((u) => selected.includes(u))
  );
}
function normalizeQuiz(input, filename = "Bộ câu hỏi") {
  if (
    !input ||
    typeof input != "object" ||
    !Array.isArray(input.questions) ||
    !input.questions.length
  )
    throw Error("Tệp cần có mảng questions chứa ít nhất một câu hỏi.");
  let questionIds = new Set(),
    questions = input.questions.map((u, f) => {
      let o = (c) => {
        throw Error(`C\xE2u ${f + 1}: ${c}`);
      };
      (!u ||
        typeof u != "object" ||
        typeof u.question != "string" ||
        !u.question.trim()) &&
        o("thiếu nội dung question.");
      let d = String(u.id ?? `q_${f + 1}`).trim();
      (!d || questionIds.has(d)) && o("id trống hoặc bị trùng.");
      questionIds.add(d);
      if (u.type === "fill_in_blank") {
        let answers = (
          Array.isArray(u.correct_answer)
            ? u.correct_answer
            : [u.correct_answer]
        )
          .filter((c) => typeof c == "string" && c.trim())
          .map((c) => c.trim());
        !answers.length &&
          o("fill_in_blank cần ít nhất một đáp án chuỗi không rỗng.");
        return {
          ...u,
          id: d,
          question: u.question,
          type: "fill_in_blank",
          options: [],
          correct_answer: answers.length === 1 ? answers[0] : answers,
          explanation: typeof u.explanation == "string" ? u.explanation : null,
          points:
            typeof u.points == "number" &&
            Number.isFinite(u.points) &&
            u.points >= 0
              ? u.points
              : 1,
        };
      }
      let r = Array.isArray(u.options)
        ? u.options
        : u.options && typeof u.options == "object"
          ? Object.entries(u.options).map(([c, S]) => ({
              id: c,
              text: S,
            }))
          : [];
      r.length < 2 && o("cần ít nhất hai lựa chọn.");
      let i = new Set(),
        L = r.map((c) => {
          (!c || c.id == null || typeof c.text != "string" || !c.text.trim()) &&
            o("mỗi lựa chọn cần id và text.");
          let S = String(c.id).trim();
          return (
            (!S || i.has(S)) && o("id lựa chọn trống hoặc bị trùng."),
            i.add(S),
            {
              id: S,
              text: c.text,
            }
          );
        }),
        x = (
          Array.isArray(u.correct_answer)
            ? u.correct_answer
            : [u.correct_answer]
        ).map((c) => (c == null ? "" : String(c)));
      (!x.length || x.some((c) => !i.has(c)) || new Set(x).size !== x.length) &&
        o("correct_answer phải chứa ID lựa chọn hợp lệ, không lặp.");
      let n = u.type ?? (x.length > 1 ? "multiple_choice" : "single_choice");
      return (
        ["single_choice", "multiple_choice"].includes(n) ||
          o("type phải là single_choice hoặc multiple_choice."),
        n === "single_choice" &&
          x.length !== 1 &&
          o("single_choice chỉ có một đáp án đúng."),
        {
          ...u,
          id: d,
          question: u.question,
          type: n,
          options: L,
          correct_answer: n === "single_choice" ? x[0] : x,
          explanation: typeof u.explanation == "string" ? u.explanation : null,
          points:
            typeof u.points == "number" &&
            Number.isFinite(u.points) &&
            u.points >= 0
              ? u.points
              : 1,
        }
      );
    });
  return {
    ...input,
    schema_version: 1,
    quiz_id: String(input.quiz_id || filename.replace(/\.json$/i, "")),
    title:
      typeof input.title == "string" && input.title.trim()
        ? input.title
        : filename.replace(/\.json$/i, ""),
    questions: questions,
  };
}
function quizFingerprint(quiz) {
  let serialized = JSON.stringify(quiz),
    hash = 2166136261;
  for (let l = 0; l < serialized.length; l++) {
    hash ^= serialized.charCodeAt(l);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
function createSession(quiz) {
  return withOptionOrder(
    {
      queue: shuffle(quiz.questions.map((e) => e.id)),
      retry: [],
      mastered: [],
      round: 1,
      attempts: 0,
      correct: 0,
      selected: [],
      feedback: null,
    },
    quiz,
  );
}
function selectAnswer(session, question, optionId) {
  if (session.feedback) return session;
  if (question.type === "fill_in_blank") {
    let text = String(optionId ?? "");
    return {
      ...session,
      selected: text.length ? [text] : [],
    };
  }
  return {
    ...session,
    selected:
      question.type === "multiple_choice"
        ? session.selected.includes(optionId)
          ? session.selected.filter((l) => l !== optionId)
          : [...session.selected, optionId]
        : [optionId],
  };
}
function checkAnswer(session, question) {
  if (session.feedback || !session.selected.length) return session;
  if (
    question.type === "fill_in_blank" &&
    !normalizeFillAnswer(session.selected[0])
  )
    return session;
  let isCorrect = isCorrectAnswer(question, session.selected);
  return {
    ...session,
    feedback: isCorrect ? "correct" : "wrong",
    attempts: session.attempts + 1,
    correct: session.correct + (isCorrect ? 1 : 0),
  };
}
function advanceSession(session, mastered) {
  if (!session.feedback || (mastered && session.feedback !== "correct"))
    return session;
  let questionId = session.queue[0],
    masteredIds = mastered
      ? [...new Set([...session.mastered, questionId])]
      : session.mastered,
    retry = mastered
      ? session.retry.filter((d) => d !== questionId)
      : [...new Set([...session.retry, questionId])],
    queue = session.queue.slice(1).filter((d) => !masteredIds.includes(d)),
    round = session.round;
  return (
    !queue.length &&
      retry.length &&
      ((queue = shuffle(retry.filter((d) => !masteredIds.includes(d)))),
      (retry = []),
      round++),
    {
      ...session,
      queue: queue,
      retry: retry,
      mastered: masteredIds,
      round: round,
      selected: [],
      feedback: null,
      optionOrder: null,
    }
  );
}
function isValidSession(session, quiz) {
  let questionIds = new Set(quiz.questions.map((f) => f.id));
  if (
    !session ||
    !["queue", "retry", "mastered", "selected"].every((f) =>
      Array.isArray(session[f]),
    )
  )
    return false;
  let allIds = [...session.queue, ...session.retry, ...session.mastered];
  if (
    allIds.some((f) => !questionIds.has(f)) ||
    new Set(allIds).size !== allIds.length ||
    allIds.length !== questionIds.size ||
    !Number.isInteger(session.round) ||
    session.round < 1 ||
    !Number.isInteger(session.attempts) ||
    session.attempts < 0 ||
    !Number.isInteger(session.correct) ||
    session.correct < 0 ||
    session.correct > session.attempts ||
    ![null, "correct", "wrong"].includes(session.feedback)
  )
    return false;
  let question = quiz.questions.find((f) => f.id === session.queue[0]);
  if (!question)
    return (
      !session.retry.length && !session.selected.length && !session.feedback
    );
  if (question.type === "fill_in_blank") {
    if (
      session.selected.length > 1 ||
      session.selected.some((f) => typeof f !== "string")
    )
      return false;
    if (session.feedback) {
      let ok = isCorrectAnswer(question, session.selected);
      if (
        !session.selected.length ||
        !normalizeFillAnswer(session.selected[0]) ||
        (session.feedback === "correct") !== ok
      )
        return false;
    }
    return true;
  }
  if (
    new Set(session.selected).size !== session.selected.length ||
    session.selected.some((f) => !question.options.some((o) => o.id === f)) ||
    (question.type === "single_choice" && session.selected.length > 1)
  )
    return false;
  if (session.feedback) {
    let o = isCorrectAnswer(question, session.selected);
    if (!session.selected.length || (session.feedback === "correct") !== o)
      return false;
  }
  return true;
}
export {
  shuffle,
  correctAnswerIds,
  normalizeQuiz,
  quizFingerprint,
  createSession,
  selectAnswer,
  checkAnswer,
  advanceSession,
  isValidSession,
};

/** Display letters are independent from the immutable IDs in imported JSON. */
export function optionLabel(index) {
  let label = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) {
    label = String.fromCharCode(65 + ((value - 1) % 26)) + label;
  }
  return label;
}

/** Persist one permutation per appearance, including reloads and subject switches. */
export function withOptionOrder(session, quiz, random = Math.random) {
  const question = quiz.questions.find(
    (question) => question.id === session.queue[0],
  );
  if (!question || question.type === "fill_in_blank") return session;
  const ids = question.options.map((option) => option.id);
  const order = session.optionOrder;
  if (
    order?.questionId === question.id &&
    order.round === session.round &&
    Array.isArray(order.ids) &&
    order.ids.length === ids.length &&
    new Set(order.ids).size === ids.length &&
    order.ids.every((id) => ids.includes(id))
  ) {
    return session;
  }
  return {
    ...session,
    optionOrder: {
      questionId: question.id,
      round: session.round,
      ids: shuffle(ids, random),
    },
  };
}
export function getDisplayedOptions(session, question) {
  if (!question || question.type === "fill_in_blank" || !session.optionOrder?.ids)
    return [];
  const options = new Map(
    question.options.map((option) => [option.id, option]),
  );
  return session.optionOrder.ids.map((id) => options.get(id));
}
