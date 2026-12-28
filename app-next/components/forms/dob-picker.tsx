"use client";

import * as React from "react";

type Props = {
  name: string;
  label?: string;
  required?: boolean;
  defaultValue?: string; // ISO yyyy-mm-dd
  hint?: string;
  errors?: string[];
};

export function DobPicker({
  name,
  label = "Date of birth",
  required,
  defaultValue = "",
  hint,
  errors,
}: Props) {
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(defaultValue ?? "");
  const [day, setDay] = React.useState(parsed ? String(Number(parsed[3])) : "");
  const [month, setMonth] = React.useState(parsed ? String(Number(parsed[2])) : "");
  const [year, setYear] = React.useState(parsed ? parsed[1] : "");

  const value =
    day && month && year
      ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
      : "";

  const now = new Date();
  const thisYear = now.getFullYear();
  const years: number[] = [];
  for (let y = thisYear; y >= thisYear - 100; y--) years.push(y);

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const daysInMonth = (() => {
    const m = Number(month);
    const y = Number(year);
    if (!m || !y) return 31;
    return new Date(y, m, 0).getDate();
  })();

  const selectClass =
    "w-full px-3 py-3 bg-bg border border-border text-white focus:border-gold outline-none rounded-lg";

  return (
    <div className="block">
      <span className="block font-display text-xs tracking-wider text-gold uppercase mb-1.5">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </span>
      <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-2">
        <select
          value={day}
          onChange={(e) => setDay(e.target.value)}
          aria-label="Day"
          required={required}
          className={selectClass}
        >
          <option value="">Day</option>
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
            <option key={d} value={String(d)}>{d}</option>
          ))}
        </select>
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          aria-label="Month"
          required={required}
          className={selectClass}
        >
          <option value="">Month</option>
          {months.map((m, i) => (
            <option key={m} value={String(i + 1)}>{m}</option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          aria-label="Year"
          required={required}
          className={selectClass}
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>{y}</option>
          ))}
        </select>
      </div>
      <input type="hidden" name={name} value={value} />
      {hint && <span className="text-xs text-muted mt-1 block">{hint}</span>}
      {errors && (
        <span className="text-red-400 text-xs mt-1 block">{errors.join(", ")}</span>
      )}
    </div>
  );
}
