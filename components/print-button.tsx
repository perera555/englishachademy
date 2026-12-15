"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return <button className="btn-outline" onClick={() => window.print()}>🖨 {label}</button>;
}
