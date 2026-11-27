import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  FileCheck,
  TrendingUp,
  FileText,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
} from 'lucide-react';
import { apiGet, errMsg } from '../../api/client';
import { Spinner, Callout, KV } from '../../components/ui';

interface Step {
  n: number;
  title: string;
  what: string;
  why: string;
  data: Record<string, any> | null;
  path: string | null;
}

const PILLARS = [
  { id: 1, label: 'Dataset & scenario', icon: Layers, range: [1, 2, 3] },
  { id: 2, label: 'Eligibility gating', icon: FileCheck, range: [4, 10] },
  { id: 3, label: 'Suitability scoring', icon: Cpu, range: [5] },
  { id: 4, label: 'CP-SAT optimizer', icon: Cpu, range: [6] },
  { id: 5, label: 'Counterfactual baseline', icon: TrendingUp, range: [7] },
  { id: 6, label: 'Audit & provenance', icon: FileText, range: [11, 12] },
  { id: 7, label: 'System boundaries', icon: AlertCircle, range: [13, 14] },
];

function getPillarForStep(stepNum: number) {
  return PILLARS.find((p) => p.range.includes(stepNum)) ?? PILLARS[0];
}

function getDataProvenance(stepNum: number): { label: string; tone: 'live' | 'fixture' | 'historical' | 'spec' } {
  if ([5, 6].includes(stepNum)) {
    return { label: 'Active solver record', tone: 'historical' };
  }
  if ([7, 8].includes(stepNum)) {
    return { label: 'Benchmark comparison', tone: 'historical' };
  }
  if ([1, 2, 3].includes(stepNum)) {
    return { label: 'Demonstration dataset snapshot', tone: 'fixture' };
  }
  if ([4, 10].includes(stepNum)) {
    return { label: 'Deterministic rule configuration', tone: 'spec' };
  }
  return { label: 'System specification', tone: 'spec' };
}

export default function AdminJudge() {
  const nav = useNavigate();
  const [steps, setSteps] = useState<Step[]>([]);
  const [activeStepNum, setActiveStepNum] = useState<number>(1);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Step[]>('/admin/judge/steps');
        setSteps(res ?? []);
        if (res && res.length > 0) {
          setActiveStepNum(res[0].n);
        }
      } catch (e) {
        setErr(errMsg(e));
      }
      setLoading(false);
    })();
  }, []);

  const filteredSteps = steps.filter((s) => {
    if (activeFilter === 'SOLVER') return [5, 6, 7, 8].includes(s.n);
    if (activeFilter === 'GATES') return [1, 2, 3, 4, 10].includes(s.n);
    if (activeFilter === 'AUDIT') return [9, 11, 12, 13, 14].includes(s.n);
    return true;
  });

  const activeStep = steps.find((s) => s.n === activeStepNum) ?? filteredSteps[0] ?? steps[0];
  const activePillar = activeStep ? getPillarForStep(activeStep.n) : PILLARS[0];
  const activeProvenance = activeStep ? getDataProvenance(activeStep.n) : getDataProvenance(1);

  const currentIndex = filteredSteps.findIndex((s) => s.n === activeStep?.n);
  const prevStep = currentIndex > 0 ? filteredSteps[currentIndex - 1] : null;
  const nextStep = currentIndex < filteredSteps.length - 1 ? filteredSteps[currentIndex + 1] : null;

  return (
    <div className="space-y-6">
      {/* 1. Header with architectural context */}
      <header className="border-b border-[var(--na-border)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="font-display text-[length:var(--na-text-h1)] font-semibold leading-[var(--na-leading-tight)] text-[var(--na-ink-primary)]">
              Judge evaluation walkthrough
            </h1>
            <p className="mt-1 max-w-3xl text-[length:var(--na-text-body-sm)] text-[var(--na-ink-secondary)]">
              Evidence-backed walkthrough of NextAlloc’s 7-pillar decision architecture, hard eligibility gates, CP-SAT global optimization, and counterfactual auditability.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--na-anchor)] px-3 py-1 text-[length:var(--na-text-caption)] font-medium text-[var(--na-anchor-ink)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--na-signal)]" aria-hidden="true" />
              14-Stage Verification
            </span>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--na-border)] pt-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Step categories">
            {[
              ['ALL', 'All 14 evaluation stages'],
              ['SOLVER', 'CP-SAT solver & baseline lift'],
              ['GATES', 'Eligibility & NOC gates'],
              ['AUDIT', 'Audit trail & boundaries'],
            ].map(([val, label]) => {
              const active = activeFilter === val;
              return (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveFilter(val);
                    const matching = steps.filter((s) => {
                      if (val === 'SOLVER') return [5, 6, 7, 8].includes(s.n);
                      if (val === 'GATES') return [1, 2, 3, 4, 10].includes(s.n);
                      if (val === 'AUDIT') return [9, 11, 12, 13, 14].includes(s.n);
                      return true;
                    });
                    if (matching.length > 0 && !matching.some((s) => s.n === activeStepNum)) {
                      setActiveStepNum(matching[0].n);
                    }
                  }}
                  className={`min-h-[36px] rounded-[var(--na-radius-sm)] px-3 py-1.5 text-[length:var(--na-text-caption)] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--na-anchor)] text-[var(--na-anchor-ink)] font-semibold'
                      : 'text-[var(--na-ink-secondary)] hover:bg-[var(--na-stone)] hover:text-[var(--na-ink-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-secondary)] tabular-nums">
            Stage {activeStep ? activeStep.n : 1} of 14
          </div>
        </div>
      </header>

      {err && <Callout tone="warn">{err}</Callout>}

      {loading ? (
        <Spinner label="Loading walkthrough narrative…" />
      ) : (
        /* Focused Process Workspace (Master-Detail Layout) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Master Process Navigator (Left Column: 4 cols) */}
          <aside
            aria-label="Evaluation stage navigator"
            className="flex flex-col rounded-[var(--na-radius-lg)] border border-[var(--na-border)] bg-[var(--na-surface)] lg:col-span-4"
          >
            <div className="border-b border-[var(--na-border)] px-4 py-3">
              <span className="text-[length:var(--na-text-caption)] font-semibold uppercase tracking-wider text-[var(--na-ink-secondary)]">
                Evaluation Sequence
              </span>
            </div>

            <nav className="divide-y divide-[var(--na-border)] overflow-y-auto max-h-[640px]">
              {filteredSteps.map((s) => {
                const isSelected = activeStep?.n === s.n;
                const pillar = getPillarForStep(s.n);

                return (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => setActiveStepNum(s.n)}
                    className={`flex w-full items-start gap-3 p-3.5 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'border-l-[3px] border-l-[var(--na-accent)] bg-[var(--na-surface-raised)] text-[var(--na-ink-primary)] font-medium'
                        : 'text-[var(--na-ink-secondary)] hover:bg-[var(--na-well)] hover:text-[var(--na-ink-primary)]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--na-radius-sm)] font-display text-[12px] font-bold tabular-nums ${
                        isSelected
                          ? 'bg-[var(--na-anchor)] text-[var(--na-anchor-ink)]'
                          : 'bg-[var(--na-stone)] text-[var(--na-ink-primary)]'
                      }`}
                    >
                      {s.n}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[length:var(--na-text-body-sm)] font-medium">
                        {s.title}
                      </div>
                      <div className="mt-0.5 truncate text-[length:var(--na-text-caption)] text-[var(--na-ink-tertiary)]">
                        {pillar.label}
                      </div>
                    </div>
                    {isSelected && (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--na-accent-ink)]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Focused Stage Workspace (Right Column: 8 cols) */}
          <main
            aria-label="Active stage workspace"
            className="flex flex-col justify-between rounded-[var(--na-radius-lg)] border border-[var(--na-border)] bg-[var(--na-surface)] p-6 lg:col-span-8"
          >
            {activeStep ? (
              <div className="space-y-6">
                {/* Stage Header */}
                <div className="border-b border-[var(--na-border)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--na-radius-sm)] bg-[var(--na-stone)] px-2.5 py-1 text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-primary)]">
                      {React.createElement(activePillar.icon, { className: 'h-3.5 w-3.5 text-[var(--na-accent-ink)]' })}
                      {activePillar.label}
                    </span>

                    {/* Source-Aware Provenance Badge */}
                    <span className="inline-flex items-center rounded-full border border-[var(--na-border)] bg-[var(--na-well)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--na-ink-secondary)]">
                      {activeProvenance.label}
                    </span>
                  </div>

                  <h2 className="mt-2.5 font-display text-[length:var(--na-text-h2)] font-semibold tracking-tight text-[var(--na-ink-primary)]">
                    Step {activeStep.n}: {activeStep.title}
                  </h2>
                </div>

                {/* Editorial Two-Column Synthesis (Replaces nested cards with fine dividers) */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--na-border)]">
                  <div className="space-y-1.5">
                    <h3 className="text-[length:var(--na-text-caption)] font-semibold uppercase tracking-wider text-[var(--na-ink-secondary)]">
                      Engine Operation
                    </h3>
                    <p className="text-[length:var(--na-text-body-sm)] leading-[var(--na-leading-relaxed)] text-[var(--na-ink-primary)]">
                      {activeStep.what}
                    </p>
                  </div>

                  <div className="space-y-1.5 md:pl-6 pt-4 md:pt-0">
                    <h3 className="text-[length:var(--na-text-caption)] font-semibold uppercase tracking-wider text-[var(--na-accent-ink)]">
                      Fairness & Governance Rationale
                    </h3>
                    <p className="text-[length:var(--na-text-body-sm)] leading-[var(--na-leading-relaxed)] text-[var(--na-ink-primary)]">
                      {activeStep.why}
                    </p>
                  </div>
                </div>

                {/* Telemetry & Parameters Table */}
                <div className="border-t border-[var(--na-border)] pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-[length:var(--na-text-caption)] font-semibold uppercase tracking-wider text-[var(--na-ink-secondary)]">
                      Verification Evidence & Parameters
                    </h3>
                  </div>

                  {activeStep.data && Object.keys(activeStep.data).length > 0 ? (
                    <div className="rounded-[var(--na-radius-md)] border border-[var(--na-border)] bg-[var(--na-well)] p-4">
                      <div className="grid grid-cols-1 divide-y divide-[var(--na-border)] sm:grid-cols-2 sm:divide-y-0 sm:gap-4">
                        {Object.entries(activeStep.data).map(([k, v]) => {
                          const displayKey = k === 'sihProblem'
                            ? 'Allocation Domain'
                            : k
                                .replace(/([A-Z])/g, ' $1')
                                .replace(/^./, (c) => c.toUpperCase());
                          const valStr = String(v).replace(/SIH25033\s*[—–-]?\s*/gi, '');
                          const isOptimal = valStr === 'OPTIMAL';
                          const isFeasible = valStr === 'FEASIBLE';
                          const isInfeasible = valStr === 'INFEASIBLE';
                          return (
                            <div key={k} className="py-1">
                              <KV
                                k={displayKey}
                                v={
                                  isOptimal || isFeasible || isInfeasible ? (
                                    <span
                                      className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-mono font-medium ${
                                        isOptimal
                                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold'
                                          : isFeasible
                                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold'
                                            : 'bg-red-500/15 text-red-800 dark:text-red-300 font-semibold'
                                      }`}
                                    >
                                      {valStr}
                                    </span>
                                  ) : (
                                    <span className="font-[family-name:var(--na-font-mono)] text-[13px] text-[var(--na-ink-primary)]">
                                      {valStr}
                                    </span>
                                  )
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-[var(--na-radius-md)] border border-[var(--na-border)] bg-[var(--na-well)] p-4 text-[13px] text-[var(--na-ink-secondary)] italic">
                      Conceptual architectural boundary: constraints established prior to optimizer invocation.
                    </p>
                  )}
                </div>

                {/* Technical Path Action */}
                {activeStep.path && (
                  <div className="border-t border-[var(--na-border)] pt-4">
                    <button
                      type="button"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--na-radius-md)] bg-[var(--na-anchor)] px-4 py-2 text-[length:var(--na-text-body-sm)] font-semibold text-[var(--na-anchor-ink)] transition-colors hover:bg-[var(--na-anchor-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--na-focus)]"
                      onClick={() => nav(activeStep.path!)}
                    >
                      <Compass className="h-4 w-4" aria-hidden="true" />
                      <span>Inspect live section ({activeStep.path})</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ) : null}

            {/* Stage Pagination Controls */}
            <div className="mt-8 flex items-center justify-between border-t border-[var(--na-border)] pt-4">
              <button
                type="button"
                disabled={!prevStep}
                onClick={() => prevStep && setActiveStepNum(prevStep.n)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--na-radius-sm)] px-3 text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-secondary)] transition-colors hover:bg-[var(--na-stone)] hover:text-[var(--na-ink-primary)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous step
              </button>

              <button
                type="button"
                disabled={!nextStep}
                onClick={() => nextStep && setActiveStepNum(nextStep.n)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--na-radius-sm)] bg-[var(--na-stone)] px-4 text-[length:var(--na-text-caption)] font-semibold text-[var(--na-ink-primary)] transition-colors hover:bg-[var(--na-border)] disabled:opacity-40"
              >
                Next step
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
