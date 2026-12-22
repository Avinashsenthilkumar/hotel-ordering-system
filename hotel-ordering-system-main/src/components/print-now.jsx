"use client";
import { useEffect } from "react";
export default function PrintNow({ auto }) {
  useEffect(() => {
    if (!auto) return;
    // Wait for the font and the logo, or the first print comes out half empty
    const imgs = [...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; }));
    Promise.all([document.fonts.ready, ...imgs]).then(() => window.print());
  }, [auto]);
  return <p className="no-print" style={{ marginTop: 20, textAlign: "center" }}><button className="b" onClick={() => window.print()}>Print</button></p>;
}
