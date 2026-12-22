import ClientOnly from "@/components/client-only";
import Page from "@/components/guest/GuestMenu";
export default function P() {
  return <ClientOnly><Page /></ClientOnly>;
}
