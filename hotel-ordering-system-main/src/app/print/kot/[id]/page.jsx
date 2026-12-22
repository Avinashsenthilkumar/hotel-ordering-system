import { redirect } from "next/navigation";
import { getUser } from "@/lib/server";
import { getOrder } from "@/lib/orders";
import { dateTime, shortId, MODE } from "@/lib/format";
import PrintNow from "@/components/print-now";

export default async function Kot({ params, searchParams }) {
  const user = await getUser();
  if (!user || user.role === "monitor") redirect("/staff");
  const { copy, auto } = await searchParams;
  const o = await getOrder((await params).id);
  return (
    <div className="paper-page"><style>{"@page{size:80mm auto;margin:0 4mm}"}</style>
      <div className="paper kot">
        <h1>KITCHEN SLIP</h1>
        {Number(copy) > 1 && <p className="c"><b>DUPLICATE (copy {Number(copy)})</b></p>}
        <hr />
        <p className="huge">{o.mode === "dining" ? `TABLE ${o.table_no}` : MODE[o.mode].toUpperCase()}</p>
        <p className="huge">{shortId(o.id)}</p>
        <div className="r"><span>{dateTime(o.confirmed_at || o.created_at)}</span><span>{o.staff_name || "Guest order"}</span></div>
        {o.due_at && <p><b>Needed by: {dateTime(o.due_at)}</b></p>}
        <hr />
        <table><tbody>{o.items.map((i) => <tr key={i.id}><td>{i.name}</td><td className="num">x {i.qty}</td></tr>)}</tbody></table>
        <hr />
        {o.note && <p><b>Note: {o.note}</b></p>}
        <p className="c">Total items: {o.items.reduce((s, i) => s + i.qty, 0)}</p>
      </div>
      <PrintNow auto={!!auto} />
    </div>
  );
}
