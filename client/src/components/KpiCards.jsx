import { AlertTriangle, CheckCircle2, Clock, Layers, ShieldAlert } from 'lucide-react';

export function KpiCards({ summary }) {
  const total = summary?.total ?? 0;
  const resolved = summary?.resolved ?? 0;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const cards = [
    {
      label: 'Total Items',
      value: total,
      sub: `${summary?.incidents ?? 0} incidents · ${summary?.tasks ?? 0} tasks`,
      icon: Layers,
      accent: 'text-slate-200 bg-slate-800/80',
    },
    {
      label: 'Open',
      value: summary?.open ?? 0,
      sub: 'Awaiting triage or pickup',
      icon: AlertTriangle,
      accent: 'text-indigo-300 bg-indigo-950/80',
    },
    {
      label: 'In Progress',
      value: summary?.inProgress ?? 0,
      sub: 'Actively being worked on',
      icon: Clock,
      accent: 'text-amber-300 bg-amber-950/80',
    },
    {
      label: 'Resolved',
      value: resolved,
      sub: `${resolutionRate}% completion rate`,
      icon: CheckCircle2,
      accent: 'text-emerald-300 bg-emerald-950/80',
    },
    {
      label: 'Critical Active',
      value: summary?.criticalActive ?? 0,
      sub: 'Unresolved critical severity',
      icon: ShieldAlert,
      accent:
        (summary?.criticalActive ?? 0) > 0
          ? 'text-rose-300 bg-rose-950/90'
          : 'text-slate-400 bg-slate-800/60',
    },
  ];

  return (
    <section aria-label="Operational metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{card.label}</span>
              <span className={`rounded-lg p-1.5 ${card.accent}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{card.value}</p>
            <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}
