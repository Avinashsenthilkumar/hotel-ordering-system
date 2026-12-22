import { route } from "@/lib/server";
import { monitorOrders } from "@/lib/orders";
export const GET = route("staff", () => monitorOrders());
