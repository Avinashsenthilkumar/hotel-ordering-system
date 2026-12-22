import { q } from "@/lib/db";
import { route, fail } from "@/lib/server";
import { getOrder } from "@/lib/orders";

/** Counts a kitchen slip print; the 2nd one onwards is marked DUPLICATE on paper. */
export const POST = route(["cashier", "sales", "kitchen"], async ({ params }) => {
  const o = await getOrder(params.id);
  if (!["Preparing", "Ready", "Collected"].includes(o.status)) fail("Confirm the order before printing the slip");
  await q("UPDATE orders SET kot_prints=kot_prints+1 WHERE id=?", [params.id]);
  return { copy: o.kot_prints + 1 };
});
