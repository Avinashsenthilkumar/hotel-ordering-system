import { text, int, fail } from "./server";
export function readMenuItem(b) {
  const img = text(b.img, 500, "Image link");
  if (img && !/^https?:\/\//.test(img)) fail("Image link must start with https://");
  return {
    category: text(b.category, 50, "Category", true),
    name: text(b.name, 100, "Item name", true),
    price: int(b.price, "Price"),
    description: text(b.description, 255, "Description"),
    img,
    available: b.available === false || b.available === 0 ? 0 : 1,
  };
}
