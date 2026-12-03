import { readState, removeState, writeState } from "./storage.js";
import { track } from "./analytics.js";
import { escapeHtml, renderError } from "./ui.js";

const root = document.querySelector("[data-quiz-root]");
let questions = [];
let draft = readState("quizDraft", { answers: {}, currentQuestion: 0 });

function scoreProfile(answers) {
  const score = { dry: 0, oily: 0, combination: 0, normal: 0 };
  if (score[answers.Q01] != null) score[answers.Q01] += 2;
  if (score[answers.Q02] != null) score[answers.Q02] += 2;
  if (score[answers.Q03] != null) score[answers.Q03] += 1;
  const high = Math.max(...Object.values(score));
  const winners = Object.entries(score).filter(([, value]) => value === high && value >= 2).map(([key]) => key);
  return {
    skinType: winners.length === 1 ? winners[0] : "unclear",
    confidence: winners.length === 1 && high >= 4 ? "high" : winners.length === 1 ? "medium" : "low",
    sensitivity: answers.Q04,
    primaryConcern: answers.Q05,
    secondaryConcern: answers.Q06,
    experience: answers.Q07,
    time: answers.Q08,
    budget: answers.Q09,
    ownedSteps: answers.Q10 === "none" ? [] : [answers.Q10],
    score,
    createdAt: new Date().toISOString(),
  };
}

function persist() {
  writeState("quizDraft", draft);
}

function render() {
  const index = Math.min(Math.max(0, draft.currentQuestion || 0), questions.length - 1);
  draft.currentQuestion = index;
  const question = questions[index];
  const answered = draft.answers[question.id];
  root.innerHTML = `<div class="cluster" style="justify-content:space-between"><strong>Câu ${index + 1}/${questions.length}</strong><button class="btn btn--ghost" type="button" data-reset-quiz>Làm lại</button></div><div class="progress-track" style="margin-block:1rem 2rem"><div class="progress-bar" style="width:${((index + 1) / questions.length) * 100}%"></div></div><p class="eyebrow">${escapeHtml(question.id)}</p><h2 style="font-size:clamp(1.8rem,4vw,2.8rem)">${escapeHtml(question.text)}</h2><fieldset style="border:0;padding:0;margin:0"><legend class="fine-print">Chọn một câu trả lời</legend><div class="quiz-options">${question.options.map((option) => `<label><input type="radio" name="quiz-answer" value="${escapeHtml(option.value)}" ${answered === option.value ? "checked" : ""}><span>${escapeHtml(option.label)}</span></label>`).join("")}</div></fieldset><p class="form-error" data-quiz-error hidden>Vui lòng chọn một câu trả lời để tiếp tục.</p><div class="cluster" style="justify-content:space-between"><button class="btn btn--ghost" type="button" data-quiz-back ${index === 0 ? "disabled" : ""}>Quay lại</button><button class="btn btn--primary" type="button" data-quiz-next>${index === questions.length - 1 ? "Xem kết quả" : "Tiếp tục"}</button></div>`;
}

root.addEventListener("change", (event) => {
  if (event.target.name !== "quiz-answer") return;
  if (!Object.keys(draft.answers).length) track("quiz_start");
  draft.answers[questions[draft.currentQuestion].id] = event.target.value;
  persist();
  root.querySelector("[data-quiz-error]").hidden = true;
});

root.addEventListener("click", (event) => {
  if (event.target.closest("[data-reset-quiz]")) {
    draft = { answers: {}, currentQuestion: 0 };
    removeState("quizDraft");
    removeState("quizResult");
    render();
    return;
  }
  if (event.target.closest("[data-quiz-back]")) {
    draft.currentQuestion = Math.max(0, draft.currentQuestion - 1);
    persist();
    render();
    return;
  }
  if (event.target.closest("[data-quiz-next]")) {
    const question = questions[draft.currentQuestion];
    if (!draft.answers[question.id]) {
      root.querySelector("[data-quiz-error]").hidden = false;
      return;
    }
    if (draft.currentQuestion < questions.length - 1) {
      draft.currentQuestion += 1;
      persist();
      render();
    } else {
      writeState("quizResult", scoreProfile(draft.answers));
      track("quiz_complete");
      removeState("quizDraft");
      location.href = "quiz-result.html";
    }
  }
});

async function init() {
  try {
    const response = await fetch(new URL("../data/quiz-questions.json", import.meta.url));
    if (!response.ok) throw new Error("Không tải được bộ câu hỏi.");
    questions = (await response.json()).questions;
    render();
  } catch (error) {
    renderError(root, error.message);
  }
}

init();
