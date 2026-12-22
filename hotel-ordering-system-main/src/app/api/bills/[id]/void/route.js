import { route } from "@/lib/server";
import { voidBill } from "@/lib/orders";
export const POST = route(["cashier"], ({ params, body, user }) => voidBill(params.id, body, user));
