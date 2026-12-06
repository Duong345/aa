let catalogPromise;

export const skinLabels = { dry: "Da khô", oily: "Da dầu", combination: "Da hỗn hợp", normal: "Da thường" };
export const concernLabels = {
  dehydration: "Thiếu ẩm", dullness: "Da xỉn màu", oil: "Bóng dầu",
  clogged: "Bít tắc", sensitivity: "Dễ khó chịu", marks: "Thâm, không đều màu",
};

const localProductImages = {
  "demo-cleanser-gentle": new URL("../assets/products/gentle-olive-768.png", import.meta.url).href,
  "demo-moisturizer-rich": new URL("../assets/products/hyaluronic-768.png", import.meta.url).href,
  "demo-serum-focus": new URL("../assets/products/aha-768.png", import.meta.url).href,
  "demo-sunscreen-daily": new URL("../assets/products/product-placeholder.svg", import.meta.url).href,
};

export async function getCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch(new URL("../data/products.json", import.meta.url))
      .then((response) => {
        if (!response.ok) throw new Error(`Không tải được catalog (${response.status})`);
        return response.json();
      })
      .then(({ products }) => {
        if (!Array.isArray(products)) return [];
        return products.map((product) => {
          const image = localProductImages[product.id];
          return image ? { ...product, images: [image, ...product.images.slice(1)] } : product;
        });
      });
  }
  return catalogPromise;
}

export async function getProductById(id) {
  const products = await getCatalog();
  return products.find((product) => product.id === id) ?? null;
}

export function normalizeSearch(value = "") {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi-VN")
    .trim();
}
