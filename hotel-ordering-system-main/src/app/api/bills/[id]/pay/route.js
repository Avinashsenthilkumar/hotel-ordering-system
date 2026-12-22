import { route } from "@/lib/server";
import { payBill } from "@/lib/orders";
export const POST = route(["cashier"], ({ params, body, user }) => payBill(params.id, body, user));
