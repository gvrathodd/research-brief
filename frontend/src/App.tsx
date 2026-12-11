import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoreMode, LiquidCoreCanvas } from "./components/LiquidCoreScene";
import { TiltCard } from "./components/SpatialHUD";

interface HealthData {
  ai: boolean;
  model: string;
  web_search: boolean;
}

interface RemovedClaim {
  reason: string;
  text: string;
}

interface ConsultedSource {
  url: string;
  title: string;
  publisher: string;
}

interface BriefResult {
  status: string;
  message?: string;
  seconds: number;
  consulted: ConsultedSource[];
  audit: {
    claims_kept: number;
    claims_drafted: number;
    removed: RemovedClaim[];
    source_problems: string[];
    sources_found: number;
  };
}

const STEPS = [
  "Planning the research",
  "Collecting sources",
  "Writing the draft",
  "Checking every number",
  "Checking claims against sources",
];

const EXAMPLES = [
  "Vietnam's economy",
  "Solid-state batteries",
  "Renewable energy in Germany",
  "Microfinance in Bangladesh",
];

export default function App() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [topic, setTopic] = useState("");
  const [urls, setUrls] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [briefHtml, setBriefHtml] = useState("");
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [resultMeta, setResultMeta] = useState<BriefResult | null>(null);
  const pollRef = useRef<number | null>(null);
  const topicInputRef = useRef<HTMLInputElement | null>(null);
  const outRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: HealthData) => setHealth(h))
      .catch(() => {});
    return () => {
      if (pollRef.current) window.clearTimeout(pollRef.current);
    };
  }, []);

  const coreMode: CoreMode = running ? "researching" : briefHtml ? "brief" : "idle";

  function poll(id: string) {
    fetch(`/api/jobs/${id}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Polling error");
        return j;
      })
      .then((j) => {
        if (j.state === "running") {
          setCurrentStep(j.step || "");
          pollRef.current = window.setTimeout(() => poll(id), 1000);
          return;
        }
        setRunning(false);
        if (j.state === "refused") {
          setNotice({ title: "Not researched.", body: j.error });
          return;
        }
        if (j.state === "error") throw new Error(j.error);
        const b = j.result as BriefResult;
        if (b.status === "unanswerable" || b.status === "insufficient") {
          setNotice({
            title: b.status === "unanswerable" ? "Can't be known yet." : "Not enough sources.",
            body: b.message || "",
          });
          return;
        }
        setJobId(id);
        setBriefHtml(j.html);
        setResultMeta(b);
        setTimeout(() => outRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
      })
      .catch((err) => {
        setRunning(false);
        setError(err instanceof Error ? err.message : "Failed to generate brief.");
      });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBriefHtml("");
    setNotice(null);
    setResultMeta(null);
    setRunning(true);
    setCurrentStep("");

    try {
      const r = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, urls }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Request failed");
      poll(j.job);
    } catch (err) {
      setRunning(false);
      setError(err instanceof Error ? err.message : "Failed to start job.");
    }
  }

  const activeIdx = STEPS.indexOf(currentStep);

  return (
    <div className="relative min-h-screen text-zinc-100">
      <LiquidCoreCanvas mode={coreMode} />

      <header className="no-print hud-glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-12 max-w-[1380px] items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <img src="/static/logo.svg" alt="" className="h-5 w-5 rounded-sm" />
            <span className="font-grotesk text-sm font-semibold tracking-tight text-white">
              Sourced
            </span>
            <span className="hidden font-mono text-[10px] tracking-[0.12em] text-zinc-500 sm:inline">
              / CLAIM-VERIFIED RESEARCH CORE
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-300">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health ? (health.ai ? "bg-emerald-400" : "bg-[#FF5500]") : "bg-zinc-500"
                }`}
              />
              {health
                ? health.ai
                  ? health.web_search
                    ? "AI + web search"
                    : "AI · open sources"
                  : "AI key missing"
                : "checking…"}
            </span>
            <a
              href="https://github.com/NeelMoradiya196/research-brief"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition-colors hover:border-[#FF5500]/60 hover:text-white"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 py-8 lg:px-8">
        {/* Top Asymmetric 12-Col Command Band */}
        <section className="no-print grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="hud-glass rounded-2xl p-6 lg:col-span-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF5500]">
              PROVENANCE ENGINE
            </span>
            <h1 className="mt-2 font-display text-4xl leading-[1.04] tracking-tight text-white sm:text-5xl">
              Research briefs that show their working.
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              Gathers Wikipedia, World Bank statistics, OpenAlex papers, and attached URLs—then
              checks every numeric claim against its cited passage and strips anything unverified.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 lg:col-span-7">
            <label htmlFor="topic" className="sr-only">
              Topic
            </label>
            <div className="dock-focus-ring hud-glass-elevated flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center sm:pl-4">
              <input
                ref={topicInputRef}
                id="topic"
                maxLength={300}
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic or question, e.g. Electric vehicles in Norway"
                className="min-h-[44px] flex-1 bg-transparent px-2 py-2 text-base text-white placeholder:text-zinc-500 focus:outline-none sm:min-h-0 sm:px-0 sm:text-sm"
              />
              <motion.button
                type="submit"
                disabled={running}
                whileTap={{ scale: 0.96 }}
                className="h-11 w-full shrink-0 rounded-xl bg-[#FF5500] px-5 font-mono text-xs font-semibold text-black transition-opacity disabled:cursor-progress disabled:opacity-50 sm:h-10 sm:w-auto"
              >
                {running ? "Synthesizing…" : "Write brief"}
              </motion.button>
            </div>

            {error && (
              <p role="alert" className="font-mono text-xs text-rose-400">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                Index
              </span>
              {EXAMPLES.map((ex) => (
                <motion.button
                  key={ex}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setTopic(ex);
                    topicInputRef.current?.focus();
                  }}
                  className="hud-glass rounded-lg px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-t-[#FF5500]/60 hover:text-white"
                >
                  {ex}
                </motion.button>
              ))}
            </div>

            <details className="hud-glass rounded-xl px-4 py-2.5">
              <summary className="min-h-[32px] cursor-pointer py-1 font-mono text-[11px] text-zinc-400 hover:text-white">
                Attach custom source URLs (up to 5)
              </summary>
              <textarea
                rows={3}
                value={urls}
                onChange={(e) => setUrls(e.target.value)}
                placeholder="https://…"
                className="mt-2.5 w-full rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-base text-zinc-100 placeholder:text-zinc-600 focus:border-[#FF5500] focus:outline-none sm:text-xs"
              />
            </details>

            {running && (
              <div className="hud-glass-elevated rounded-xl p-4" aria-live="polite">
                <ol className="space-y-1.5 font-mono text-xs">
                  {STEPS.map((s, k) => (
                    <li
                      key={s}
                      className={`flex items-center gap-3 ${
                        k < activeIdx
                          ? "text-emerald-400"
                          : k === activeIdx
                          ? "font-semibold text-[#FF5500]"
                          : "text-zinc-500"
                      }`}
                    >
                      <span>0{k + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </form>
        </section>

        {/* Main Output Stage */}
        <main className="mt-8" ref={outRef}>
          <AnimatePresence mode="wait">
            {notice && (
              <motion.div
                key="notice"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="hud-glass-elevated max-w-2xl rounded-xl border-l-4 border-l-[#FF5500] p-5 text-sm text-zinc-200"
              >
                <strong className="text-white">{notice.title}</strong> {notice.body}
              </motion.div>
            )}

            {!briefHtml && !notice && (
              <motion.section
                key="protocol"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="no-print mt-10 grid grid-cols-1 gap-4 md:grid-cols-3"
              >
                {[
                  [
                    "01 / GATHER",
                    "Open Provenance",
                    "Queries Wikipedia, closed-list World Bank series, OpenAlex abstracts, and custom URLs.",
                  ],
                  [
                    "02 / VERIFY",
                    "Numeric Grounding",
                    "Parses digits and spelled scales against cited excerpts; strips unsupported figures.",
                  ],
                  [
                    "03 / AUDIT",
                    "Removal Ledger",
                    "Logs every stripped sentence alongside Markdown, standalone HTML, and print output.",
                  ],
                ].map(([num, title, desc]) => (
                  <TiltCard key={num} className="p-5">
                    <span className="font-mono text-[10px] tracking-[0.12em] text-[#FF5500]">{num}</span>
                    <h2 className="mt-1.5 font-grotesk text-sm font-semibold text-white">{title}</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{desc}</p>
                  </TiltCard>
                ))}
              </motion.section>
            )}

            {briefHtml && (
              <motion.div
                key="brief"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
              >
                <div
                  id="out"
                  className="hud-glass-elevated rounded-2xl p-4 sm:p-8 lg:col-span-8 lg:p-10"
                  dangerouslySetInnerHTML={{ __html: briefHtml }}
                />

                <aside className="no-print space-y-4 lg:sticky lg:top-[72px] lg:col-span-4">
                  <div className="hud-glass rounded-xl p-4">
                    <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                      Export &amp; Print
                    </div>
                    <div className="space-y-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => window.print()}
                        className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-left font-mono text-xs text-zinc-100 hover:border-[#FF5500]"
                      >
                        Print / Save PDF
                      </motion.button>
                      {jobId && (
                        <>
                          <a
                            href={`/api/jobs/${jobId}/md`}
                            className="block w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-zinc-100 hover:border-[#FF5500]"
                          >
                            Download Markdown
                          </a>
                          <a
                            href={`/api/jobs/${jobId}/html`}
                            className="block w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-zinc-100 hover:border-[#FF5500]"
                          >
                            Download HTML
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  {resultMeta && (
                    <div className="hud-glass rounded-xl p-4 text-xs text-zinc-300">
                      <div className="font-mono text-[11px] font-semibold text-white">
                        Verification Audit · {resultMeta.audit.claims_kept}/
                        {resultMeta.audit.claims_drafted} kept · {resultMeta.audit.removed.length}{" "}
                        removed · {resultMeta.seconds} s
                      </div>
                      {resultMeta.audit.removed.length > 0 ? (
                        <ul className="mt-3 space-y-2 border-t border-white/[0.08] pt-3">
                          {resultMeta.audit.removed.map((x, i) => (
                            <li key={i} className="text-[11px] leading-relaxed">
                              <span className="font-mono text-rose-400">{x.reason}</span>
                              <div className="text-zinc-400">{x.text}</div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-[11px] text-zinc-400">No claims had to be removed.</p>
                      )}
                      {resultMeta.consulted.length > 0 && (
                        <div className="mt-3 border-t border-white/[0.08] pt-3">
                          <div className="mb-1 font-mono text-[10px] uppercase text-zinc-500">
                            Consulted but not cited
                          </div>
                          <ul className="space-y-1 text-[11px]">
                            {resultMeta.consulted.map((s, i) => (
                              <li key={i}>
                                <a
                                  href={s.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#FF8C52] hover:underline"
                                >
                                  {s.title}
                                </a>{" "}
                                · {s.publisher}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </aside>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
