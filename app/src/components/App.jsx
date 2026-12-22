import { Button, classNames } from "./Button.jsx";
import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CircleCheck,
  CircleQuestionMark,
  CircleX,
  Download,
  Layers,
  Leaf,
  Moon,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  correctAnswerIds,
  normalizeQuiz,
  quizFingerprint,
  createSession,
  selectAnswer,
  checkAnswer,
  advanceSession,
  withOptionOrder,
  getDisplayedOptions,
  optionLabel,
} from "../domain/quiz.js";
import {
  loadDatabase,
  saveDatabase,
  downloadProgressBackup,
} from "../storage/database.js";
const initialState = loadDatabase();
function renderFormattedText(text) {
  if (typeof text !== "string" || !text.includes("<u>")) return text;
  return text.split(/(<u>.*?<\/u>)/g).map((part, i) =>
    part.startsWith("<u>") && part.endsWith("</u>")
      ? React.createElement("u", { key: i }, part.slice(3, -4))
      : part,
  );
}
function App() {
  let [theme, setTheme] = React.useState(() =>
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    ),
    [database, setDatabase] = React.useState(initialState.db),
    [warning, setWarning] = React.useState(initialState.warning),
    [message, setMessage] = React.useState(null),
    [pendingQuiz, setPendingQuiz] = React.useState(null),
    [showRestart, setShowRestart] = React.useState(false),
    [showHelp, setShowHelp] = React.useState(false),
    [importing, setImporting] = React.useState(false),
    fileInput = React.useRef(),
    questionHeading = React.useRef(),
    previousQuestion = React.useRef(),
    helpDialog = React.useRef(),
    activeBook = database.books.find((v) => v.quiz.quiz_id === database.active),
    { quiz: quiz, session: session } = activeBook,
    question = quiz.questions.find((v) => v.id === session.queue[0]),
    percentage = Math.round(
      (100 * session.mastered.length) / quiz.questions.length,
    ),
    displayedOptions = getDisplayedOptions(session, question);
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#1f1f1f" : "#235b43");
    try {
      localStorage.setItem("mcq-practice.theme", theme);
    } catch {}
  }, [theme]);
  React.useEffect(() => {
    try {
      if (initialState.canSave) saveDatabase(database);
    } catch {
      setWarning(
        "Trình duyệt không lưu được tiến độ. Giữ trang này mở; kiểm tra quyền lưu trữ hoặc dung lượng trống.",
      );
    }
  }, [database]);
  React.useEffect(() => {
    let v = quiz.quiz_id + ":" + session.queue[0];
    previousQuestion.current &&
      previousQuestion.current !== v &&
      questionHeading.current?.focus({
        preventScroll: true,
      });
    previousQuestion.current = v;
  }, [quiz.quiz_id, session.queue[0]]);
  React.useEffect(() => {
    let v = helpDialog.current;
    if (showHelp) {
      v.showModal();
      let q = document.body.style.overflow;
      return (
        (document.body.style.overflow = "hidden"),
        () => {
          document.body.style.overflow = q;
        }
      );
    }
    v.close();
  }, [showHelp]);
  let updateSession = (v) =>
      setDatabase((q) => ({
        ...q,
        books: q.books.map((fa) =>
          fa.quiz.quiz_id === q.active
            ? {
                ...fa,
                session: withOptionOrder(v(fa.session, fa.quiz), fa.quiz),
              }
            : fa,
        ),
      })),
    activateQuiz = (v) => {
      setDatabase((q) => ({
        ...q,
        active: v,
      }));
      setShowRestart(false);
      setPendingQuiz(null);
      setMessage(null);
    },
    importQuiz = (v) => {
      setDatabase((q) => ({
        ...q,
        active: v.quiz_id,
        books: q.books.some((fa) => fa.quiz.quiz_id === v.quiz_id)
          ? q.books.map((fa) =>
              fa.quiz.quiz_id === v.quiz_id
                ? {
                    quiz: v,
                    session: createSession(v),
                  }
                : fa,
            )
          : [
              ...q.books,
              {
                quiz: v,
                session: createSession(v),
              },
            ],
      }));
      setPendingQuiz(null);
      setShowRestart(false);
      setMessage({
        kind: "success",
        text: `\u0110\xE3 nh\u1EADp \u201C${v.title}\u201D \xB7 ${v.questions.length} c\xE2u h\u1ECFi.`,
      });
    };
  async function handleImport(v) {
    if (v) {
      setImporting(true);
      setMessage(null);
      setPendingQuiz(null);
      try {
        if (v.size > 20 * 1024 * 1024)
          throw Error("Tệp quá lớn. Hãy chọn tệp JSON nhỏ hơn 20 MB.");
        let q;
        try {
          q = JSON.parse(await v.text());
        } catch {
          throw Error(
            "Tệp không phải JSON hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và mã hóa UTF-8.",
          );
        }
        let fa = normalizeQuiz(q, v.name),
          qe = database.books.find((Dh) => Dh.quiz.quiz_id === fa.quiz_id);
        qe && quizFingerprint(qe.quiz) === quizFingerprint(fa)
          ? (activateQuiz(fa.quiz_id),
            setMessage({
              kind: "success",
              text: "Bộ này đã có trong thư viện. Tiến độ của bạn được giữ nguyên.",
            }))
          : qe
            ? setPendingQuiz(fa)
            : importQuiz(fa);
      } catch (q) {
        setMessage({
          kind: "error",
          text: q.message,
        });
      } finally {
        setImporting(false);
        fileInput.current && (fileInput.current.value = "");
      }
    }
  }
  let downloadQuiz = () => {
      let v = URL.createObjectURL(
          new Blob([JSON.stringify(quiz, null, 2)], {
            type: "application/json;charset=utf-8",
          }),
        ),
        q = document.createElement("a");
      q.href = v;
      q.download = quiz.quiz_id.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
      q.click();
      setTimeout(() => URL.revokeObjectURL(v), 1e3);
    },
    handleSelect = (v) => updateSession((q) => selectAnswer(q, question, v)),
    handleAdvance = (v) => updateSession((q) => advanceSession(q, v)),
    handleSubmit = (v) => {
      v.preventDefault();
      updateSession((q) => checkAnswer(q, question));
    },
    answerIds = question ? correctAnswerIds(question) : [];
  return (
    <div className={"app-shell"}>
      <aside className={"sidebar"}>
        <a
          href={"#main"}
          className={"brand"}
          aria-label={"Recall — đến nội dung ôn tập"}
        >
          <span className={"brandmark"}>
            <Layers size={22} />
          </span>
          {"recall"}
          <span className={"brand-dot"}>{"."}</span>
        </a>
        <nav aria-label={"Chọn môn ôn tập"} className={"subjects"}>
          {database.books.map((v) => (
            <button
              type={"button"}
              key={v.quiz.quiz_id}
              className={classNames(
                "subject",
                v.quiz.quiz_id === database.active && "active",
              )}
              onClick={() => activateQuiz(v.quiz.quiz_id)}
              aria-current={
                v.quiz.quiz_id === database.active ? "page" : void 0
              }
            >
              <BookOpen size={18} />
              <span>
                <strong>{v.quiz.title}</strong>
                <small>
                  {v.session.mastered.length}
                  {" / "}
                  {v.quiz.questions.length}
                  {" đã thuộc"}
                </small>
              </span>
              {v.quiz.quiz_id === database.active && (
                <span className={"active-dot"} />
              )}
            </button>
          ))}
        </nav>
        <Button
          className={"import-btn"}
          onClick={() => fileInput.current.click()}
          disabled={importing}
        >
          <Plus size={17} />
          {importing ? "Đang nhập…" : "Nhập bộ câu hỏi"}
        </Button>
        <div className={"sidebar-foot"}>
          <div className={"sidebar-tools"}>
            <Button
              kind={"ghost"}
              className={"theme-toggle"}
              onClick={() => setTheme((v) => (v === "dark" ? "light" : "dark"))}
              aria-label={"Chế độ tối"}
              aria-pressed={theme === "dark"}
              title={
                theme === "dark"
                  ? "Chuyển sang chế độ sáng"
                  : "Chuyển sang chế độ tối"
              }
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <span>
                {theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
              </span>
            </Button>
            <Button
              kind={"ghost"}
              onClick={() => setShowHelp(!showHelp)}
              aria-label={"Cách học"}
              aria-haspopup={"dialog"}
              aria-expanded={showHelp}
            >
              <CircleQuestionMark size={18} />
              <span>{"Cách học"}</span>
            </Button>
          </div>
          <Button
            className={"text-button"}
            kind={"ghost"}
            onClick={downloadQuiz}
          >
            <Download size={16} />
            {"Tải JSON bộ hiện tại"}
          </Button>
          <Button
            className={"text-button"}
            kind={"ghost"}
            onClick={() =>
              downloadProgressBackup(database, !initialState.canSave)
            }
          >
            <Download size={16} />
            {"Sao lưu toàn bộ tiến độ"}
          </Button>
        </div>
      </aside>
      <div className={"workspace"}>
        <main id={"main"} tabIndex={-1} className={"main"}>
          {warning && (
            <div className={"message warning"} role={"alert"}>
              <TriangleAlert size={19} />
              <span>{warning}</span>
            </div>
          )}
          {message && (
            <div
              className={classNames(
                "message",
                message.kind === "error" ? "error" : "success",
              )}
              role={message.kind === "error" ? "alert" : "status"}
            >
              {message.kind === "error" ? (
                <CircleX size={19} />
              ) : (
                <CircleCheck size={19} />
              )}
              <span>{message.text}</span>
              <Button
                kind={"ghost"}
                onClick={() => setMessage(null)}
                aria-label={"Đóng thông báo"}
              >
                {"×"}
              </Button>
            </div>
          )}
          {pendingQuiz && (
            <div
              className={"confirmation"}
              role={"region"}
              aria-label={"Xác nhận thay bộ câu hỏi"}
            >
              <h2>{"Bộ câu hỏi này có phiên bản khác"}</h2>
              <p>
                {"Mã “"}
                {pendingQuiz.quiz_id}
                {
                  "” đã tồn tại. Thay bộ này sẽ xóa tiến độ của riêng bộ đó; các môn khác được giữ nguyên."
                }
              </p>
              <div className={"flex flex-wrap gap-2"}>
                <Button
                  kind={"primary"}
                  onClick={() => importQuiz(pendingQuiz)}
                >
                  {"Thay bộ và bắt đầu lại"}
                </Button>
                <Button onClick={() => setPendingQuiz(null)}>{"Hủy"}</Button>
              </div>
            </div>
          )}
          <section
            className={"progress-section"}
            aria-label={"Tiến độ học thuộc"}
          >
            <div className={"progress-line"}>
              <div>
                <strong>
                  {session.mastered.length}
                  <span>
                    {" / "}
                    {quiz.questions.length}
                  </span>
                </strong>
                <span className={"progress-label"}>{"câu đã thuộc"}</span>
              </div>
              <span className={"percentage"}>
                {percentage}
                {"%"}
              </span>
            </div>
            <div
              className={"progress-track"}
              role={"progressbar"}
              aria-valuemin={0}
              aria-valuemax={quiz.questions.length}
              aria-valuenow={session.mastered.length}
              aria-label={"Số câu đã thuộc"}
            >
              <span
                style={{
                  width: percentage + "%",
                }}
              />
            </div>
          </section>
          {question ? (
            <form
              onSubmit={handleSubmit}
              className={"question-panel"}
              key={question.id}
            >
              <div className={"question-meta"}>
                <span className={"question-type"}>
                  {question.type === "multiple_choice" ? (
                    <Layers size={14} />
                  ) : question.type === "fill_in_blank" ? (
                    <PenLine size={14} />
                  ) : (
                    <BookOpen size={14} />
                  )}{" "}
                  {question.type === "multiple_choice"
                    ? "Chọn nhiều đáp án"
                    : question.type === "fill_in_blank"
                      ? "Điền vào chỗ trống"
                      : "Chọn một đáp án"}
                </span>
              </div>
              <h2
                ref={questionHeading}
                tabIndex={-1}
                className={"question-text"}
              >
                {renderFormattedText(question.question)}
              </h2>
              {question.image && (
                <figure className={"question-figure"}>
                  <img
                    className={"question-image"}
                    src={question.image}
                    alt={question.image_alt || "Hình minh họa câu hỏi"}
                  />
                </figure>
              )}
              <p className={"answer-hint"}>
                {question.type === "multiple_choice"
                  ? "Chọn tất cả phương án bạn cho là đúng."
                  : question.type === "fill_in_blank"
                    ? "Nhập từ hoặc cụm từ chính xác vào ô trống (không phân biệt chữ hoa/thường)."
                    : "Chọn phương án đúng nhất."}
              </p>
              {question.type === "fill_in_blank" ? (
                <div className={"fill-answer"}>
                  <label htmlFor={"fill-" + question.id} className={"sr-only"}>
                    {"Nhập đáp án vào ô trống"}
                  </label>
                  <input
                    id={"fill-" + question.id}
                    type={"text"}
                    className={classNames(
                      "fill-input",
                      session.feedback === "correct" && "right",
                      session.feedback === "wrong" && "wrong",
                    )}
                    value={session.selected[0] ?? ""}
                    onChange={(e) => handleSelect(e.target.value)}
                    disabled={!!session.feedback}
                    placeholder={"Nhập đáp án của bạn…"}
                    autoComplete={"off"}
                    autoCapitalize={"off"}
                    spellCheck={false}
                  />
                </div>
              ) : (
                <fieldset disabled={!!session.feedback} className={"options"}>
                  <legend className={"sr-only"}>{"Các phương án trả lời"}</legend>
                  {displayedOptions.map((v, optionIndex) => {
                    let q = session.selected.includes(v.id),
                      fa = answerIds.includes(v.id),
                      qe = !!session.feedback;
                    return (
                      <label
                        key={v.id}
                        className={classNames(
                          "option",
                          q && !qe && "selected",
                          qe && fa && "right",
                          qe && q && !fa && "wrong",
                        )}
                      >
                        <input
                          type={
                            question.type === "multiple_choice"
                              ? "checkbox"
                              : "radio"
                          }
                          name={"answer-" + question.id}
                          checked={q}
                          onChange={() => handleSelect(v.id)}
                          value={v.id}
                        />
                        <span className={"option-id"}>
                          {optionLabel(optionIndex)}
                        </span>
                        <span className={"option-text"}>
                          {renderFormattedText(v.text)}
                        </span>
                        {qe && fa ? (
                          <CircleCheck
                            className={"option-icon"}
                            size={19}
                            aria-label={"Đáp án đúng"}
                          />
                        ) : qe && q ? (
                          <CircleX
                            className={"option-icon"}
                            size={19}
                            aria-label={"Lựa chọn sai"}
                          />
                        ) : null}
                      </label>
                    );
                  })}
                </fieldset>
              )}
              {session.feedback && (
                <section
                  className={classNames(
                    "feedback",
                    session.feedback === "correct" ? "correct" : "incorrect",
                  )}
                  aria-live={"polite"}
                  aria-atomic={"true"}
                >
                  <h3>
                    {session.feedback === "correct" ? (
                      <CircleCheck size={20} />
                    ) : (
                      <RefreshCw size={20} />
                    )}{" "}
                    {session.feedback === "correct"
                      ? "Chính xác. Bạn đã chắc chưa?"
                      : "Chưa đúng — thêm một lần để nhớ."}
                  </h3>
                  <p className={"correct-answer"}>
                    {"Đáp án đúng: "}
                    <strong>
                      {question.type === "fill_in_blank"
                        ? answerIds.join(" / ")
                        : displayedOptions
                            .filter((option) => answerIds.includes(option.id))
                            .map((option, idx, arr) => (
                              <React.Fragment key={option.id}>
                                {`${optionLabel(displayedOptions.indexOf(option))} — `}
                                {renderFormattedText(option.text)}
                                {idx < arr.length - 1 ? "; " : ""}
                              </React.Fragment>
                            ))}
                    </strong>
                  </p>
                  <p>
                    {question.explanation ||
                      "Bộ câu hỏi chưa có giải thích cho câu này. Đối chiếu nội dung đáp án với tài liệu nguồn để hiểu rõ hơn."}
                  </p>
                  {question.type !== "fill_in_blank" &&
                    question.explanation &&
                    /\b[A-Z]\b/.test(question.explanation) && (
                      <details className={"source-details"}>
                        <summary>
                          {"Đối chiếu ký hiệu trong giải thích"}
                        </summary>
                        <p>
                          {"Giải thích giữ nguyên ký hiệu của tài liệu gốc. "}
                          {displayedOptions
                            .map(
                              (option, index) =>
                                option.id +
                                " (gốc) → " +
                                optionLabel(index) +
                                " (hiện tại)",
                            )
                            .join("; ")}
                        </p>
                      </details>
                    )}
                  {Array.isArray(question.sources) &&
                    question.sources.some((v) =>
                      /^https?:\/\//i.test(v.url || ""),
                    ) && (
                      <details className={"source-details"}>
                        <summary>{"Đối chiếu tài liệu nguồn"}</summary>
                        {question.sources
                          .filter((v) => /^https?:\/\//i.test(v.url || ""))
                          .map((v, q) => (
                            <a
                              key={q}
                              href={v.url}
                              target={"_blank"}
                              rel={"noopener noreferrer"}
                            >
                              {v.title || "Mở tài liệu"}
                              <ArrowUpRight size={13} />
                            </a>
                          ))}
                      </details>
                    )}
                </section>
              )}
              <div className={"question-actions"}>
                {(session.feedback || question.type !== "multiple_choice") && (
                  <span className={"action-note"}>
                    {session.feedback
                      ? session.feedback === "correct"
                        ? "Chỉ đánh dấu khi bạn hiểu vì sao đáp án đúng."
                        : "Câu này sẽ trở lại sau lượt hiện tại."
                      : question.type === "multiple_choice"
                        ? `${session.selected.length} l\u1EF1a ch\u1ECDn \u0111\xE3 ch\u1ECDn`
                        : "Không vội. Nghĩ kỹ trước khi trả lời."}
                  </span>
                )}
                <div className={"action-buttons"}>
                  {session.feedback ? (
                    session.feedback === "correct" ? (
                      <React.Fragment>
                        <Button onClick={() => handleAdvance(false)}>
                          <RefreshCw size={16} />
                          {"Chưa chắc chắn"}
                        </Button>
                        <Button
                          kind={"primary"}
                          onClick={() => handleAdvance(true)}
                        >
                          <Check size={17} />
                          {"Đã thuộc"}
                        </Button>
                      </React.Fragment>
                    ) : (
                      <Button
                        kind={"primary"}
                        onClick={() => handleAdvance(false)}
                      >
                        {"Ôn lại ở lượt sau"}
                        <ArrowRight size={17} />
                      </Button>
                    )
                  ) : (
                    <button
                      className={"btn primary"}
                      type={"submit"}
                      disabled={
                        question.type === "fill_in_blank"
                          ? !(session.selected[0] || "").trim()
                          : !session.selected.length
                      }
                    >
                      {"Kiểm tra đáp án"}
                      <ArrowRight size={17} />
                    </button>
                  )}
                </div>
              </div>
            </form>
          ) : (
            <section className={"completion"} aria-live={"polite"}>
              <div className={"completion-mark"}>
                <Leaf size={38} />
              </div>
              <h2>{"Bạn đã đi hết bộ câu hỏi."}</h2>
              <p>
                {"Tất cả "}
                {quiz.questions.length}
                {" câu đã được bạn đánh dấu “Đã thuộc”."}
                <br />
                {
                  "Hãy quay lại sau một khoảng nghỉ để kiểm tra trí nhớ lần nữa."
                }
              </p>
              <Button kind={"primary"} onClick={() => setShowRestart(true)}>
                <RotateCcw size={17} />
                {"Ôn một vòng mới"}
              </Button>
            </section>
          )}
          <section
            className={"restart-section"}
            aria-label={"Bắt đầu lại bộ câu hỏi"}
          >
            <Button
              kind={"ghost"}
              onClick={() => setShowRestart(!showRestart)}
              aria-expanded={showRestart}
            >
              <RotateCcw size={16} />
              {"Học lại từ đầu"}
            </Button>
            {showRestart && (
              <div
                className={"confirmation"}
                role={"region"}
                aria-label={"Xác nhận học lại"}
              >
                <h2>
                  {"Học lại toàn bộ "}
                  {quiz.questions.length}
                  {" câu?"}
                </h2>
                <p>
                  {
                    "Các câu đã thuộc sẽ trở lại. Tiến độ và số lượt trả lời của riêng bộ này được đặt lại."
                  }
                </p>
                <div className={"flex flex-wrap gap-2"}>
                  <Button
                    kind={"primary"}
                    onClick={() => {
                      updateSession(() => createSession(quiz));
                      setShowRestart(false);
                    }}
                  >
                    {"Bắt đầu lại bộ này"}
                  </Button>
                  <Button onClick={() => setShowRestart(false)}>
                    {"Giữ tiến độ"}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
      <input
        type={"file"}
        accept={".json,application/json"}
        ref={fileInput}
        className={"sr-only"}
        aria-label={"Nhập bộ câu hỏi JSON"}
        onChange={(v) => handleImport(v.target.files[0])}
      />
      <dialog
        ref={helpDialog}
        className={"help-dialog"}
        aria-labelledby={"help-title"}
        onCancel={(v) => {
          v.preventDefault();
          setShowHelp(false);
        }}
        onClose={() => setShowHelp(false)}
        onClick={(v) => {
          if (v.target !== v.currentTarget) return;
          let q = v.currentTarget.getBoundingClientRect();
          (v.clientX < q.left ||
            v.clientX > q.right ||
            v.clientY < q.top ||
            v.clientY > q.bottom) &&
            setShowHelp(false);
        }}
      >
        <section className={"help"} aria-label={"Cách ôn tập"}>
          <div className={"help-heading"}>
            <h2 id={"help-title"}>{"Cách học"}</h2>
            <Button
              kind={"ghost"}
              aria-label={"Đóng hướng dẫn"}
              onClick={() => setShowHelp(false)}
            >
              <X size={20} />
            </Button>
          </div>
          <ol>
            <li>
              {
                "Câu hỏi được xáo trộn ở mỗi lượt. Các phương án cũng được đảo vị trí và gán lại nhãn A, B, C, D mỗi khi câu hỏi xuất hiện ở lượt mới; thứ tự giữ nguyên khi chọn, xem kết quả hoặc tải lại trang."
              }
            </li>
            <li>
              {"Trả lời đúng: chọn "}
              <strong>{"Đã thuộc"}</strong>
              {" để loại câu khỏi các lượt sau, hoặc "}
              <strong>{"Chưa chắc chắn"}</strong>
              {" để ôn lại."}
            </li>
            <li>
              {
                "Trả lời sai: xem đáp án và giải thích, rồi đưa câu về lượt sau."
              }
            </li>
            <li>
              {
                "Chỉ khi đi hết lượt hiện tại, các câu cần ôn mới được xáo trộn và xuất hiện lại."
              }
            </li>
          </ol>
          <p>
            {
              "Câu nhiều đáp án cần chọn đủ và không chọn thừa. “Đã thuộc” là tự đánh giá của bạn, không phải chứng nhận mức độ thành thạo."
            }
          </p>
          <details>
            <summary>{"Định dạng JSON để nhập môn khác"}</summary>
            <pre>
              {JSON.stringify(
                {
                  quiz_id: "mon_hoc_01",
                  title: "Môn học của tôi",
                  questions: [
                    {
                      id: "q_1",
                      question: "Chọn các số chẵn.",
                      type: "multiple_choice",
                      options: [
                        {
                          id: "A",
                          text: "2",
                        },
                        {
                          id: "B",
                          text: "3",
                        },
                        {
                          id: "C",
                          text: "4",
                        },
                        {
                          id: "D",
                          text: "5",
                        },
                      ],
                      correct_answer: ["A", "C"],
                      explanation: "2 và 4 chia hết cho 2.",
                      points: 1,
                    },
                  ],
                },
                null,
                2,
              )}
            </pre>
            <p>
              {
                "single_choice dùng correct_answer là một ID; multiple_choice dùng mảng ID; fill_in_blank không cần options và dùng correct_answer là chuỗi hoặc mảng chuỗi đáp án đúng."
              }
            </p>
          </details>
        </section>
      </dialog>
    </div>
  );
}
export { App };
