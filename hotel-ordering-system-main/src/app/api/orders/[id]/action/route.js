import { route } from "@/lib/server";
import { orderAction } from "@/lib/orders";
export const POST = route(["cashier", "sales", "kitchen"], ({ params, body, user }) => orderAction(params.id, body.action, user));
