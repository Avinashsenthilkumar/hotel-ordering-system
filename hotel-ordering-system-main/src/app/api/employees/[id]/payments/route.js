import { route } from "@/lib/server";
import { payEmployee } from "@/lib/employees";
export const POST = route(["cashier"], ({ params, body, user }) => payEmployee(params.id, body, user));
