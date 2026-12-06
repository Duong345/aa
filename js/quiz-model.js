import { readState } from "./storage.js";

export const QUIZ_VERSION = 2;
export const CUSTOM_BUDGET_MIN = 1_000_001;
let questionsRequest;

export function loadQuizQuestions() {
  questionsRequest ??= fetch(new URL("../data/quiz-questions.json", import.meta.url))
    .then(async (response) => {
      if (!response.ok) throw new Error("Không tải được bộ câu hỏi.");
      const { version, questions } = await response.json();
      if (version !== QUIZ_VERSION || questions?.length !== 10) throw new Error("Bộ câu hỏi chưa đầy đủ.");
      return questions;
    });
  return questionsRequest;
}

export function answerError(question, answer, customBudget) {
  const multiple = question.type === "multiple";
  const values = multiple ? answer : [answer];
  const allowed = new Set(question.options.map(({ value }) => value));
  if (!Array.isArray(values) || !values.length || new Set(values).size !== values.length || values.some((value) => !allowed.has(value))) {
    return "Vui lòng chọn câu trả lời để tiếp tục.";
  }
  if (question.exclusive && values.includes(question.exclusive) && values.length > 1) {
    return "Lựa chọn này cần được chọn riêng.";
  }
  if (question.max && values.length > question.max) return `Bạn có thể chọn tối đa ${question.max} mục tiêu.`;
  if (question.id === "Q09" && answer === "custom") {
    const limit = Number(customBudget);
    if (!Number.isSafeInteger(limit) || limit < CUSTOM_BUDGET_MIN) return "Nhập ngân sách trên 1.000.000 ₫ bằng số nguyên.";
  }
  return "";
}

export function buildProfile(answers, customBudget, questions) {
  const invalid = questions.find((question) => answerError(question, answers[question.id], customBudget));
  if (invalid) throw new Error(`Câu ${Number(invalid.id.slice(1))} chưa có đáp án hợp lệ.`);
  const budgetOption = questions.find(({ id }) => id === "Q09").options.find(({ value }) => value === answers.Q09);
  return {
    version: QUIZ_VERSION,
    skinType: answers.Q01,
    concerns: [...answers.Q02],
    sensitivity: answers.Q03,
    ownedSteps: answers.Q04.filter((choice) => choice !== "none"),
    experience: answers.Q05,
    time: answers.Q06,
    challenges: answers.Q07.filter((choice) => choice !== "none"),
    goals: [...answers.Q08],
    budget: budgetOption.ceiling ?? Number(customBudget),
    preference: answers.Q10,
    createdAt: new Date().toISOString(),
  };
}

export function getQuizProfile() {
  const profile = readState("quizResult", null);
  if (profile?.version !== QUIZ_VERSION || !Number.isSafeInteger(profile.budget) || profile.budget < 1
      || typeof profile.skinType !== "string" || typeof profile.createdAt !== "string"
      || ![profile.concerns, profile.ownedSteps, profile.challenges, profile.goals].every(Array.isArray)) return null;
  return profile;
}

export function labelsFor(questions, id, values) {
  const options = questions.find((question) => question.id === id)?.options ?? [];
  return (Array.isArray(values) ? values : [values])
    .map((value) => options.find((option) => option.value === value)?.label)
    .filter(Boolean).join(", ") || "Không có";
}
