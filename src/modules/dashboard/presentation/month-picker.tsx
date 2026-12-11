"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

export function MonthPicker({ month, label }: { month: string; label: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  };
  return <div className="month-picker-control">
    <span className="month-picker-label">{label}</span>
    <button className="month-picker-icon" type="button" aria-label="Selecionar outro mês" title="Selecionar outro mês" onClick={openPicker}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" /></svg></button>
    <input ref={inputRef} className="month-picker-input" type="month" aria-label={`Selecionar mês; atual: ${label}`} value={month} onChange={(event) => {
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) router.push(`/dashboard?month=${event.target.value}`);
    }} />
  </div>;
}
