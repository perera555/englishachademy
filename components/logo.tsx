import { BRAND, CREST } from "@/lib/brand";

/** University-style crest. */
export function Crest({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={(size * 140) / 120} viewBox="0 0 120 140" className={className} role="img" aria-label={`${BRAND.name} crest`}>
      <defs>
        <linearGradient id="ema-shield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b4fb3" /><stop offset="1" stopColor={BRAND.navy} /></linearGradient>
      </defs>
      <path d={CREST.laurelLeft} fill="#b7791f" opacity=".85" />
      <path d={CREST.laurelRight} fill="#b7791f" opacity=".85" />
      <path d={CREST.shield} fill={BRAND.gold} />
      <path d={CREST.inner} fill="url(#ema-shield)" />
      <path d={CREST.star} fill={BRAND.gold} />
      <path d={CREST.bookLeft} fill="#ffffff" />
      <path d={CREST.bookRight} fill="#eef2ff" />
      <text x="60" y="118" textAnchor="middle" fontSize="13" fontWeight="700" fill={BRAND.gold} fontFamily="Georgia, serif" letterSpacing="2">EMA</text>
    </svg>
  );
}

/** Crest + wordmark for headers. */
export function Logo({ size = 36, subtitle = true, light = false }: { size?: number; subtitle?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Crest size={size} />
      <span className="leading-tight">
        <span className={`block font-serif text-[1.05rem] font-bold tracking-wide ${light ? "text-white" : "text-brand-ink"}`}>English Master Academy</span>
        {subtitle && <span className={`block text-[10px] font-semibold uppercase tracking-[0.2em] ${light ? "text-amber-200" : "text-amber-600"}`}>{BRAND.motto}</span>}
      </span>
    </span>
  );
}

/** Large centred letterhead used on result sheets and reports. */
export function Letterhead({ title }: { title: string }) {
  return (
    <div className="mb-4 flex flex-col items-center border-b-2 border-amber-400 pb-3 text-center">
      <Crest size={64} />
      <div className="mt-1 font-serif text-xl font-bold tracking-wide text-brand-ink">ENGLISH MASTER ACADEMY</div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-600">{BRAND.motto}</div>
      <div className="mt-2 text-sm font-semibold uppercase tracking-wide text-slate-600">{title}</div>
    </div>
  );
}
