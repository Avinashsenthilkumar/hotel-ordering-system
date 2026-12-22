import { redirect } from "next/navigation";
import { getUser, getSettings } from "@/lib/server";
import { getBill } from "@/lib/orders";
import { dateTime, shortId, MODE } from "@/lib/format";
import PrintNow from "@/components/print-now";

const m = (n) => n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
export default async function Bill({ params, searchParams }) {
  const user = await getUser();
  if (!user || !["admin", "cashier", "sales"].includes(user.role)) redirect("/staff");
  const { auto } = await searchParams;
  const [b, s] = await Promise.all([getBill((await params).id), getSettings()]);
  return (
    <div className="paper-page"><style>{"@page{size:80mm auto;margin:0 4mm}"}</style>
      <div className="paper">
        {s.logo_url && <img src={s.logo_url} alt="" />}
        <h1>{s.hotel_name}</h1>
        {s.address && <p className="c" style={{ whiteSpace: "pre-line" }}>{s.address}</p>}
        {s.phone && <p className="c">Phone: {s.phone}</p>}
        {s.gstin && <p className="c">GSTIN: {s.gstin}</p>}
        {b.status === "void" && <p className="huge">CANCELLED</p>}
        <hr />
        <div className="r"><b>Bill {b.bill_no}</b><span>{dateTime(b.created_at)}</span></div>
        <div className="r"><span>{b.mode === "dining" ? `Table ${b.table_no}` : MODE[b.mode]}</span><span>{b.orders.map((o) => shortId(o.id)).join(", ")}</span></div>
        {b.customer !== `Table ${b.table_no}` && <p>{b.customer}{b.phone && `, ${b.phone}`}</p>}
        <hr />
        <table>
          <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead>
          <tbody>{b.items.map((i, n) => <tr key={n}><td>{i.name}</td><td className="num">{i.qty}</td><td className="num">{i.price}</td><td className="num">{m(i.price * i.qty)}</td></tr>)}</tbody>
        </table>
        <hr />
        <div className="r"><span>Subtotal</span><span>{m(b.sub)}</span></div>
        {b.discount > 0 && <div className="r"><span>Discount</span><span>-{m(b.discount)}</span></div>}
        {b.gst > 0 && <>
          <div className="r"><span>CGST {b.gst_percent / 2}%</span><span>{m(b.gst / 2)}</span></div>
          <div className="r"><span>SGST {b.gst_percent / 2}%</span><span>{m(b.gst / 2)}</span></div>
        </>}
        <div className="r tot"><span>TOTAL</span><span>₹{m(b.total)}</span></div>
        {b.payments.length > 0 && <><hr />{b.payments.map((p) => (
          <div className="r" key={p.id}><span>{p.kind === "advance" ? "Advance" : p.kind === "refund" ? "Refund" : "Paid"} ({p.method})</span><span>{m(p.amount)}</span></div>))}</>}
        {b.balance > 0 && b.paid > 0 && <div className="r"><b>Balance</b><b>{m(b.balance)}</b></div>}
        <hr />
        <p className="c">{s.bill_footer}</p>
      </div>
      <PrintNow auto={!!auto} />
    </div>
  );
}
