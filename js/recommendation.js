export function profileBudget(profile) {
  if (profile.budget === "flexible") return Infinity;
  const budget = Number(profile.budget);
  return Number.isFinite(budget) && budget > 0 ? budget : 0;
}

export function rankProducts(products, profile) {
  return products.filter((product) =>
    product.availability === "available"
    && Number.isFinite(product.priceVnd)
    && (profile.sensitivity !== "often" || product.sensitivityEligible === true)
  ).map((product) => {
    let score = 0;
    const reasons = [];
    if (product.concernTags?.includes(profile.primaryConcern)) { score += 4; reasons.push("khớp nhu cầu chính"); }
    if (product.skinTags?.includes(profile.skinType)) { score += 2; reasons.push("phù hợp loại da tự khai"); }
    if (profile.secondaryConcern !== profile.primaryConcern && product.concernTags?.includes(profile.secondaryConcern)) {
      score += 1;
      reasons.push("hỗ trợ nhu cầu phụ");
    }
    if (product.experienceTags?.includes(profile.experience)) { score += 1; reasons.push("phù hợp mức kinh nghiệm"); }
    return { product, score, reasons };
  }).sort((a, b) => b.score - a.score || a.product.priceVnd - b.product.priceVnd || a.product.id.localeCompare(b.product.id));
}
