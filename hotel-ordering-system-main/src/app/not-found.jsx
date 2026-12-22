import Link from "next/link";
export default function NotFound() {
  return <div className="empty"><strong>Page not found</strong><p><Link href="/staff">Go to staff login</Link></p></div>;
}
