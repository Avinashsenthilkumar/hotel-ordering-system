import ClientOnly from "@/components/client-only";
import Page from "@/components/guest/GuestTracker";
export default function P() {
  return <ClientOnly><Page /></ClientOnly>;
}
