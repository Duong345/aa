import { track } from "./analytics.js";
import { answerError, buildProfile, CUSTOM_BUDGET_MIN, getQuizProfile, loadQuizQuestions, QUIZ_VERSION } from "./quiz-model.js";
import { readState, removeState, writeState } from "./storage.js";
import { escapeHtml, renderError } from "./ui.js";

const root = document.querySelector("[data-quiz-root]");
const quizTitle = document.querySelector("#quiz-title");
const freshDraft = () => ({ version: QUIZ_VERSION, answers: {}, currentQuestion: 0, customBudget: "" });
const saved = readState("quizDraft", null);
let draft = saved?.version === QUIZ_VERSION && saved.answers ? saved : freshDraft();
let questions;

function introduction(focus = false) {
  const resume = Object.keys(draft.answers).length > 0;
  root.innerHTML = `
    <div class="stack quiz-intro">
      <p>Dành 2–3 phút cho 10 câu hỏi để nhận gợi ý chăm sóc da theo nhu cầu, thời gian và ngân sách của bạn.</p>
      <div class="cluster">
        <button type="button" class="btn btn--primary" data-quiz-start>${resume ? "Tiếp tục khảo sát" : "Bắt đầu khảo sát"}</button>
        ${getQuizProfile() ? '<a class="btn btn--ghost" href="quiz-result.html">Xem hồ sơ đã lưu</a>' : ""}
        ${resume ? '<button type="button" class="btn btn--ghost" data-reset-quiz>Làm lại câu hỏi</button>' : ""}
      </div>
      <p class="fine-print">Kết quả dựa trên thông tin bạn tự khai và không thay thế tư vấn chuyên môn.</p>
    </div>`;
  if (focus) quizTitle.focus();
}

function renderQuestion() {
  draft.currentQuestion = Math.min(Math.max(0, Math.trunc(draft.currentQuestion) || 0), questions.length - 1);
  const index = draft.currentQuestion;
  const question = questions[index];
  const multiple = question.type === "multiple";
  const answer = draft.answers[question.id];
  const selected = new Set(multiple && Array.isArray(answer) ? answer : [answer]);
  root.innerHTML = `
    <p class="quiz-count"><strong>Câu ${index + 1}/${questions.length}</strong></p>
    <progress class="quiz-progress" max="${questions.length}" value="${index + 1}" aria-label="Tiến độ khảo sát"></progress>
    <h2 class="quiz-question" id="quiz-question" tabindex="-1">${escapeHtml(question.text)}</h2>
    <fieldset class="quiz-fieldset" aria-labelledby="quiz-question">
      <legend class="fine-print">${question.max ? `Chọn tối đa ${question.max} đáp án` : multiple ? "Có thể chọn nhiều đáp án" : "Chọn một đáp án"}</legend>
      <div class="quiz-options">
        ${question.options.map(({ value, label }) => `
          <label><input type="${multiple ? "checkbox" : "radio"}" name="quiz-answer" value="${escapeHtml(value)}" ${selected.has(value) ? "checked" : ""}><span>${escapeHtml(label)}</span></label>`).join("")}
      </div>
    </fieldset>
    ${question.id === "Q09" ? `<div class="field quiz-budget" data-quiz-budget-field ${answer === "custom" ? "" : "hidden"}>
      <label for="quiz-budget">Ngân sách tối đa của bạn (₫)</label>
      <input type="number" class="input" id="quiz-budget" min="${CUSTOM_BUDGET_MIN}" step="1" inputmode="numeric" value="${escapeHtml(draft.customBudget)}">
    </div>` : ""}
    <p class="form-error" data-quiz-error role="status" hidden></p>
    <div class="cluster quiz-actions">
      <button class="btn btn--ghost" type="button" data-quiz-back>Quay lại</button>
      <button class="btn btn--primary" type="button" data-quiz-next>${index === questions.length - 1 ? "Xem kết quả" : "Tiếp tục"}</button>
    </div>`;
  root.querySelector("h2").focus({ preventScroll: true });
  const questionTop = root.getBoundingClientRect().top;
  if (questionTop < 0 || questionTop > window.innerHeight * .65) root.scrollIntoView({ block: "start" });
}

function showError(message) {
  const error = root.querySelector("[data-quiz-error]");
  error.textContent = message;
  error.hidden = !message;
}

function saveDraft() {
  writeState("quizDraft", draft);
}

root.addEventListener("input", (event) => {
  if (event.target.id !== "quiz-budget") return;
  draft.customBudget = event.target.value;
  saveDraft();
  showError("");
});

root.addEventListener("change", (event) => {
  const input = event.target;
  if (input.name !== "quiz-answer") return;
  const question = questions[draft.currentQuestion];
  showError("");
  if (question.type === "multiple") {
    const inputs = [...root.querySelectorAll("[name=quiz-answer]")];
    if (input.checked && question.exclusive) {
      if (input.value === question.exclusive) inputs.forEach((option) => { if (option !== input) option.checked = false; });
      else inputs.find((option) => option.value === question.exclusive).checked = false;
    }
    if (question.max && inputs.filter((option) => option.checked).length > question.max) {
      input.checked = false;
      showError(`Bạn có thể chọn tối đa ${question.max} mục tiêu.`);
    }
    draft.answers[question.id] = inputs.filter((option) => option.checked).map(({ value }) => value);
  } else {
    draft.answers[question.id] = input.value;
    const budget = root.querySelector("[data-quiz-budget-field]");
    if (budget) budget.hidden = input.value !== "custom";
  }
  saveDraft();
});

root.addEventListener("click", (event) => {
  if (event.target.closest("[data-quiz-start]")) {
    if (!draft.started) {
      draft.started = true;
      saveDraft();
      track("quiz_start");
    }
    renderQuestion();
  } else if (event.target.closest("[data-reset-quiz]")) {
    draft = freshDraft();
    removeState("quizDraft");
    introduction(true);
  } else if (event.target.closest("[data-quiz-back]")) {
    if (draft.currentQuestion === 0) introduction(true);
    else {
      draft.currentQuestion--;
      saveDraft();
      renderQuestion();
    }
  } else if (event.target.closest("[data-quiz-next]")) {
    const question = questions[draft.currentQuestion];
    const message = answerError(question, draft.answers[question.id], draft.customBudget);
    if (message) {
      showError(message);
      return;
    }
    if (draft.currentQuestion < questions.length - 1) {
      draft.currentQuestion++;
      saveDraft();
      renderQuestion();
      return;
    }
    const invalid = questions.findIndex((item) => answerError(item, draft.answers[item.id], draft.customBudget));
    if (invalid >= 0) {
      draft.currentQuestion = invalid;
      saveDraft();
      renderQuestion();
      showError("Vui lòng hoàn thiện câu hỏi này trước khi xem kết quả.");
      return;
    }
    const save = writeState("quizResult", buildProfile(draft.answers, draft.customBudget, questions));
    if (!save.ok || !save.persistent) {
      showError("Trình duyệt chưa cho lưu hồ sơ. Hãy bật lưu dữ liệu trang rồi thử lại.");
      return;
    }
    track("quiz_complete");
    removeState("quizDraft");
    location.href = "quiz-result.html";
  }
});

loadQuizQuestions().then((data) => {
  questions = data;
  introduction();
}).catch((error) => renderError(root, error.message));
