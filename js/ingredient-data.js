let ingredientsPromise;

export function getIngredients() {
  ingredientsPromise ??= fetch(new URL("../data/ingredients.json", import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error("Không tải được thư viện thành phần.");
      return response.json();
    })
    .then(({ ingredients }) => ingredients);
  return ingredientsPromise;
}
