import { route, endSession } from "@/lib/server";
export const POST = route("public", async () => endSession());
