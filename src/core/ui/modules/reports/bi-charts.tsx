"use client";

import { formatCents } from "@/core/modules/finance/money";

export interface MonthlyCashflowChartRow {
  month: string;
  realizedInflowCents: string;
  realizedOutflowCents: string;
}

export function MonthlyCashflowChart({
  rows,
}: {
  rows: readonly MonthlyCashflowChartRow[];
}) {
  const recent = rows.slice(-6);
  if (recent.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-ink-muted">
        Sem movimentacao financeira registrada para exibir grafico.
      </p>
    );
  }

  const parsed = recent.map((r) => ({
    month: r.month,
    inflow: Number(r.realizedInflowCents),
    outflow: Number(r.realizedOutflowCents),
  }));
  const maxVal = Math.max(
    1,
    ...parsed.flatMap((p) => [p.inflow, p.outflow]),
  );

  const width = 560;
  const height = 180;
  const chartBottom = 148;
  const chartTop = 18;
  const usableHeight = chartBottom - chartTop;
  const groupWidth = width / parsed.length;
  const barWidth = Math.min(26, groupWidth * 0.28);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-positive" />
          Entradas realizadas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-danger/80" />
          Saidas realizadas
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Fluxo mensal realizado de entradas e saidas"
        className="h-44 w-full overflow-visible"
      >
        <line
          x1="0"
          y1={chartBottom}
          x2={width}
          y2={chartBottom}
          stroke="currentColor"
          className="text-border"
          strokeWidth="1"
        />
        {parsed.map((item, idx) => {
          const cx = idx * groupWidth + groupWidth / 2;
          const inH = Math.max(2, (item.inflow / maxVal) * usableHeight);
          const outH = Math.max(2, (item.outflow / maxVal) * usableHeight);
          return (
            <g key={item.month}>
              <rect
                x={cx - barWidth - 3}
                y={chartBottom - inH}
                width={barWidth}
                height={inH}
                rx="3"
                className="fill-positive"
              >
                <title>
                  {item.month} Entradas: {formatCents(BigInt(Math.round(item.inflow)))}
                </title>
              </rect>
              <rect
                x={cx + 3}
                y={chartBottom - outH}
                width={barWidth}
                height={outH}
                rx="3"
                className="fill-danger/80"
              >
                <title>
                  {item.month} Saidas: {formatCents(BigInt(Math.round(item.outflow)))}
                </title>
              </rect>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-ink-muted font-mono text-[10px]"
              >
                {item.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HorizontalMetricBars({
  items,
  emptyLabel,
}: {
  items: ReadonlyArray<{
    id: string;
    label: string;
    valueLabel: string;
    percent: number;
  }>;
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return <p className="py-4 text-xs text-ink-muted">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const clamped = Math.max(0, Math.min(100, item.percent));
        return (
          <div key={item.id} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-ink">{item.label}</span>
              <span className="shrink-0 font-mono text-ink-muted">
                {item.valueLabel} ({clamped.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${clamped}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
