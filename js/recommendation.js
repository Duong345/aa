export const MATCH_WEIGHTS = Object.freeze({ skin: .3, concerns: .3, goals: .2, budget: .1, experience: .1 });

export const STEP_LABELS = {
  makeup: "Tẩy trang", cleanse: "Làm sạch", tone: "Cân bằng da", serum: "Serum",
  treatment: "Chăm sóc chuyên biệt", moisturize: "Dưỡng ẩm", sunscreen: "Chống nắng",
};

export const ROUTINE_LABELS = { minimal: "Minimal Routine", basic: "Basic Routine", advanced: "Advanced Routine" };

const essentials = new Set(["cleanse", "moisturize", "sunscreen"]);
const specializedSteps = ["tone", "serum", "treatment"];
const experienced = ["regular", "experienced"];
const goalConcerns = {
  "oil-control": ["oil"], "acne-care": ["hidden-acne", "blackheads", "inflamed-acne"],
  hydration: ["dehydration"], brightening: ["dullness"], "marks-care": ["marks"],
};
const maintenance = new Set(["cleanse", "moisturize", "sunscreen"]);

export function productStep(product) {
  return product.quizStep ?? product.routineStep;
}

function profileIsCautious(profile) {
  return profile.skinType === "unknown" || ["often", "unknown"].includes(profile.sensitivity);
}

export function decideRoutine(profile) {
  if (profileIsCautious(profile)) {
    return { type: "basic", reason: "Ưu tiên các bước cơ bản dựa trên thông tin loại da và mức độ kích ứng bạn tự khai." };
  }
  if (profile.time === "under-5" || profile.preference === "minimal") {
    return { type: "minimal", reason: "Giảm các bước tùy chọn để phù hợp với thời gian và lựa chọn của bạn." };
  }
  const enoughTime = ["10-15", "over-15"].includes(profile.time);
  const specialNeed = (profile.concerns ?? []).some((tag) => tag !== "none");
  if (experienced.includes(profile.experience) && profile.sensitivity === "rarely"
      && enoughTime && profile.budget >= 500_000
      && (profile.preference === "advanced" || (profile.preference === "smart" && specialNeed))) {
    return { type: "advanced", reason: "Bạn có thời gian và kinh nghiệm cho bước bổ sung. Chỉ đưa vào bước đó khi catalog có dữ liệu phù hợp." };
  }
  return { type: "basic", reason: "Ưu tiên làm sạch, dưỡng ẩm và chống nắng theo thời gian, kinh nghiệm và ngân sách của bạn." };
}

function percentage(selected, matches) {
  return selected.length ? selected.filter((value) => matches(value)).length * 100 / selected.length : 0;
}

function supportsGoal(product, step, goal) {
  if (Array.isArray(product.goalTags)) return product.goalTags.includes(goal);
  if (goal === "cleansing") return step === "cleanse" || step === "makeup";
  if (goal === "maintenance") return maintenance.has(step);
  if (goal === "hydration" && step === "moisturize") return true;
  return (goalConcerns[goal] ?? []).some((tag) => product.concernTags?.includes(tag));
}

function supportsExperience(product, step, experience) {
  if (product.experienceTags?.includes(experience)) return true;
  if (product.experienceTags?.includes("beginner") && (essentials.has(step) || step === "makeup")) return true;
  return experience === "experienced" && product.experienceTags?.includes("regular");
}

function evaluateProduct(product, profile, limit) {
  const step = productStep(product);
  if (product.availability !== "available" || !Number.isFinite(product.priceVnd) || product.priceVnd < 0
      || product.priceVnd > limit || !STEP_LABELS[step] || !supportsExperience(product, step, profile.experience)) return null;
  const essential = essentials.has(step);
  const optionalTreatment = specializedSteps.includes(step);
  if (optionalTreatment && (decideRoutine(profile).type !== "advanced" || product.compatibilityVerified !== true)) return null;
  if (profileIsCautious(profile) && !essential) return null;

  const tags = product.skinTags ?? [];
  const combination = profile.skinType.startsWith("combination-") && tags.includes("combination");
  const knownSkin = profile.skinType !== "unknown";
  const sameSkin = knownSkin && (tags.includes(profile.skinType) || combination);
  if (knownSkin && tags.length && !sameSkin) return null;
  if (!sameSkin && !essential) return null;

  const concerns = profile.concerns ?? [];
  const goals = profile.goals ?? [];
  const scores = {
    skin: sameSkin ? 100 : 50,
    concerns: concerns.includes("none") ? (essential ? 100 : 0) : percentage(concerns, (tag) => product.concernTags?.includes(tag)),
    goals: percentage(goals, (goal) => supportsGoal(product, step, goal)),
    budget: 100,
    experience: 100,
  };
  const score = Object.keys(MATCH_WEIGHTS).reduce((total, key) => total + MATCH_WEIGHTS[key] * scores[key], 0);
  const reasons = [sameSkin ? "khớp dữ liệu loại da tự khai" : "bước cơ bản, dữ liệu loại da chưa đủ để khẳng định phù hợp"];
  if (scores.concerns > 0 && !concerns.includes("none")) reasons.push("khớp một phần hoặc toàn bộ nhu cầu da");
  if (scores.goals > 0) reasons.push("khớp mục tiêu đã chọn");
  reasons.push("nằm trong giới hạn giá và phù hợp mức kinh nghiệm trong dữ liệu demo");
  return { product, step, score, reasons };
}

export function rankProducts(products, profile, limit = profile.budget) {
  return products.map((product) => evaluateProduct(product, profile, limit))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.product.priceVnd - b.product.priceVnd || a.product.id.localeCompare(b.product.id));
}

export function matchLabel(score) {
  if (score >= 90) return "Best Match";
  if (score >= 75) return "Recommended";
  if (score >= 60) return "Alternative";
  return "Low Match";
}

export function routinePlan(profile, ranked) {
  const { type, reason } = decideRoutine(profile);
  const owned = new Set(profile.ownedSteps ?? []);
  const morning = type === "minimal" ? ["moisturize", "sunscreen"] : ["cleanse", "moisturize", "sunscreen"];
  const evening = ["cleanse", "moisturize"];
  if (type !== "advanced") return { type, reason, morning, evening };

  const fallback = {
    type: "basic",
    reason: "Hiện chưa có bước chuyên biệt đã xác nhận phù hợp với hồ sơ và ngân sách của bạn, nên routine ưu tiên các bước cơ bản.",
    morning,
    evening,
  };
  const specialized = ranked.filter(({ step, product }) => specializedSteps.includes(step)
    && (product.amPm?.includes("am") || product.amPm?.includes("pm")));
  if (!specialized.length) return fallback;
  const { choices: essentialsOnly } = buildRoutineChoices(fallback, ranked, profile);
  const essentialCost = Object.values(essentialsOnly).reduce((sum, choice) => {
    return sum + (ranked.find(({ product }) => product.id === choice.id)?.product.priceVnd ?? 0);
  }, 0);
  const match = specialized.find(({ step, product }) => owned.has(step) || product.priceVnd <= profile.budget - essentialCost);
  if (!match) return fallback;

  const advancedMorning = [...morning];
  const advancedEvening = [...evening];
  if (owned.has("makeup") || ranked.some((item) => item.step === "makeup")) advancedEvening.unshift("makeup");
  if (match.product.amPm.includes("pm")) advancedEvening.splice(-1, 0, match.step);
  else advancedMorning.splice(-2, 0, match.step);
  return { type, reason, morning: advancedMorning, evening: advancedEvening };
}

export function routineDisplay(plan, choices) {
  const hasSpecializedStep = specializedSteps.some((step) => choices[step]?.id || choices[step]?.owned);
  if (plan.type === "advanced" && !hasSpecializedStep) {
    return { type: "basic", reason: "Routine đang dùng các bước cơ bản vì bạn chưa chọn bước chuyên biệt." };
  }
  return plan;
}

export function buildRoutineChoices(plan, ranked, profile) {
  const steps = [...new Set([...plan.morning, ...plan.evening])];
  const candidates = Object.fromEntries(steps.map((step) => [
    step,
    ranked.filter((item) => item.step === step
      && (!plan.morning.includes(step) || item.product.amPm?.includes("am"))
      && (!plan.evening.includes(step) || item.product.amPm?.includes("pm"))).map(({ product }) => product),
  ]));
  const order = ["cleanse", "moisturize", "sunscreen", ...specializedSteps, "makeup"].filter((step) => steps.includes(step));
  const owned = new Set(profile.ownedSteps ?? []);
  const choices = Object.fromEntries(steps.map((step) => [step, { id: "", owned: owned.has(step) }]));
  let remaining = profile.budget;
  order.forEach((step, index) => {
    if (owned.has(step)) return;
    const remainingEssentials = order.slice(index + 1).filter((next) => essentials.has(next) && !owned.has(next) && candidates[next].length);
    const reserve = remainingEssentials.reduce((total, next) =>
      total + Math.min(...candidates[next].map(({ priceVnd }) => priceVnd)), 0);
    const limit = remaining - reserve;
    const product = candidates[step].find((item) => item.priceVnd <= limit)
      ?? (essentialFallback(step, remainingEssentials, candidates, remaining));
    if (product) {
      choices[step].id = product.id;
      remaining -= product.priceVnd;
    }
  });
  return { choices, candidates };
}

function essentialFallback(step, remainingSteps, candidates, remaining) {
  if (!essentials.has(step)) return undefined;
  const affordable = candidates[step].filter(({ priceVnd }) => priceVnd <= remaining);
  if (!affordable.length) return undefined;
  const cheapest = affordable.reduce((a, b) => a.priceVnd <= b.priceVnd ? a : b);
  const alternatives = remainingSteps.flatMap((key) => candidates[key].map(({ priceVnd }) => priceVnd));
  return !alternatives.length || cheapest.priceVnd <= Math.min(...alternatives) ? cheapest : undefined;
}
