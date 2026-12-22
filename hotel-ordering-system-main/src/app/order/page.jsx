import ClientOnly from "@/components/client-only";
import Page from "@/components/guest/GuestRegister";
export default function P() {
  return <ClientOnly><Page /></ClientOnly>;
}
