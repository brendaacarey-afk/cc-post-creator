import { Link } from "react-router";
import { FORMATS, type FormatDef } from "@/lib/formats";

function Frame({ f }: { f: FormatDef }) {
  const h = 64;
  const w = h * f.ratio;
  return (
    <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[12px] bg-oat-100">
      <div className="rounded-[4px] border-2 border-ink-950 bg-paper" style={{ width: w * 0.85, height: h * 0.85 }}>
        {f.maxSlides > 1 && f.chrome === "ig-feed" && (
          <div className="flex h-full items-end justify-center gap-[3px] pb-1.5">
            <span className="h-1 w-1 rounded-full bg-indigo-500" />
            <span className="h-1 w-1 rounded-full bg-ink-200" />
            <span className="h-1 w-1 rounded-full bg-ink-200" />
          </div>
        )}
      </div>
    </div>
  );
}

export function Home() {
  const groups: { label: string; items: FormatDef[] }[] = [
    { label: "Instagram", items: FORMATS.filter((f) => f.platform === "instagram") },
    { label: "Facebook", items: FORMATS.filter((f) => f.platform === "facebook") },
  ];
  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-24 pt-14 sm:px-8">
      <div className="max-w-2xl">
        <div className="eyebrow flex items-center gap-3">
          <span className="h-px w-5 bg-ink-600" />
          New mockup
        </div>
        <h1 className="mt-4 text-[clamp(32px,4.4vw,54px)] font-black leading-[1.05] tracking-[-0.02em]">
          Show clients exactly what will run.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-600">
          Pick a placement. Each one uses the right size and platform look, so the client reviews the ad as their customers
          will see it. Sizes follow the{" "}
          <a className="link" href="https://www.facebook.com/business/ads-guide" target="_blank" rel="noreferrer">
            Meta Ads Guide
          </a>
          .
        </p>
      </div>

      {groups.map((g) => (
        <section key={g.label} className="mt-12">
          <h2 className="eyebrow mb-4">{g.label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((f) => (
              <Link
                key={f.id}
                to={`/create/${f.id}`}
                className="card group flex gap-4 p-5 transition-transform hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-lg)]"
              >
                <Frame f={f} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold leading-snug">{f.name}</h3>
                    <span className="ml-auto font-mono text-xs font-semibold text-ink-600">{f.ratioLabel}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-600">{f.blurb}</p>
                  <span className="mt-3 inline-block text-sm font-semibold text-indigo-700 group-hover:underline">Start building →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
