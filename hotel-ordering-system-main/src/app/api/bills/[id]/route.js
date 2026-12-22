import { route } from "@/lib/server";
import { getBill, discountBill } from "@/lib/orders";
export const GET = route(["cashier", "sales"], ({ params }) => getBill(params.id));
export const PATCH = route(["cashier"], ({ params, body }) => discountBill(params.id, body));
