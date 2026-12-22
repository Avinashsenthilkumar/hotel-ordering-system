"use client";
import { createContext, useContext } from "react";
const Ctx = createContext({ hotel_name: "Restaurant", gst_percent: 5 });
export const useSettings = () => useContext(Ctx);
export const SettingsProvider = ({ value, children }) => <Ctx value={value}>{children}</Ctx>;
