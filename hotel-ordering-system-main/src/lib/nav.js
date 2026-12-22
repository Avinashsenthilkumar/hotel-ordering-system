"use client";
// Small stand-in for the react-router hooks the guest pages were written with.
// Page state (guest name, table, earlier orders) is kept in sessionStorage, so a refresh does not lose it.
import { useCallback, useMemo, useState } from "react";
import { useRouter, useParams as useNextParams, useSearchParams as useNextSearch } from "next/navigation";

const KEY = "guest-state";
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };

export function useNavigate() {
  const router = useRouter();
  return useCallback((to, { state, replace } = {}) => {
    try {
      if (state) sessionStorage.setItem(KEY, JSON.stringify(state));
      else sessionStorage.removeItem(KEY);
    } catch {}
    router[replace ? "replace" : "push"](to);
  }, [router]);
}
export function useLocation() {
  const [state] = useState(read);
  return useMemo(() => ({ state }), [state]);
}
export const useParams = () => useNextParams();
export const useSearchParams = () => [useNextSearch()];
