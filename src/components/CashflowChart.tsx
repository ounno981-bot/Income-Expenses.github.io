import { useMemo, useState } from 'react';
import type { CurrencyCode, Transaction } from '../types/ledger';
import { formatMoney, fromUsd, toUsd } from '../utils/format';

interface CashflowChartProps {
  transactions: Transaction[];
  monthKey: string;
  displayCurrency: CurrencyCode;
  exchangeRate: number;
}

interface DayPoint {
  day: number;
  dateKey: string;
  income: number;
  expense: number;
}

export function CashflowChart({
  transactions,
  monthKey,
  displayCurrency,
  exchangeRate,
}: CashflowChartProps) {
  const [hoveredDay, setHoveredDay] = useState<DayPoint | null>(null);

  const { days, maxVal } = useMemo(() => {
    const [yStr, mStr] = monthKey.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const totalDays = new Date(year, month, 0).getDate();

    const map = new Map<number, { incomeUsd: number; expenseUsd: number }>();
    for (let d = 1; d <= totalDays; d++) {
      map.set(d, { incomeUsd: 0, expenseUsd: 0 });
    }

    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      const dayNum = Number(tx.date.slice(8, 10));
      const slot = map.get(dayNum);
      if (!slot) continue;
      const usdVal = toUsd(tx.amount, tx.currency, exchangeRate);
      if (tx.type === 'income') {
        slot.incomeUsd += usdVal;
      } else {
        slot.expenseUsd += usdVal;
      }
    }

    const points: DayPoint[] = [];
    let peak = 0;
    for (let d = 1; d <= totalDays; d++) {
      const slot = map.get(d)!;
      const income = fromUsd(slot.incomeUsd, displayCurrency, exchangeRate);
      const expense = fromUsd(slot.expenseUsd, displayCurrency, exchangeRate);
      if (income > peak) peak = income;
      if (expense > peak) peak = expense;
      points.push({
        day: d,
        dateKey: `${monthKey}-${String(d).padStart(2, '0')}`,
        income,
        expense,
      });
    }

    return {
      days: points,
      maxVal: peak > 0 ? peak : displayCurrency === 'USD' ? 100 : 400000,
    };
  }, [transactions, monthKey, displayCurrency, exchangeRate]);

  const width = 760;
  const height = 230;
  const padLeft = 12;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const step = chartW / days.length;
  const barW = Math.max(3, Math.min(9, step * 0.34));

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            <span>ចំណូលប្រចាំថ្ងៃ</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-red-600" />
            <span>ចំណាយប្រចាំថ្ងៃ</span>
          </span>
        </div>
        {hoveredDay ? (
          <div className="font-num flex items-center gap-3 text-xs text-slate-700">
            <span className="font-medium text-slate-900">ថ្ងៃទី {hoveredDay.day}</span>
            <span className="text-emerald-700">
              +{formatMoney(hoveredDay.income, displayCurrency)}
            </span>
            <span className="text-red-700">
              -{formatMoney(hoveredDay.expense, displayCurrency)}
            </span>
          </div>
        ) : (
          <span className="text-slate-400">ដាក់ទស្សន៍ទ្រនិចលើថ្ងៃនីមួយៗដើម្បីមើលលម្អិត</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[520px] select-none"
          role="img"
          aria-label="ក្រាហ្វិកចំណូល និងចំណាយប្រចាំថ្ងៃ"
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + chartH * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
            );
          })}

          <line
            x1={padLeft}
            x2={width - padRight}
            y1={padTop + chartH}
            y2={padTop + chartH}
            stroke="#cbd5e1"
          />

          {days.map((pt, idx) => {
            const groupX = padLeft + idx * step + step / 2;
            const incH = pt.income > 0 ? Math.max(3, (pt.income / maxVal) * chartH) : 0;
            const expH = pt.expense > 0 ? Math.max(3, (pt.expense / maxVal) * chartH) : 0;
            const isHovered = hoveredDay?.day === pt.day;
            const showLabel = pt.day === 1 || pt.day % 5 === 0 || pt.day === days.length;

            return (
              <g
                key={pt.day}
                onMouseEnter={() => setHoveredDay(pt)}
                onMouseLeave={() => setHoveredDay(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + idx * step}
                  y={padTop}
                  width={step}
                  height={chartH + padBottom}
                  fill={isHovered ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                  rx={3}
                />

                {incH > 0 && (
                  <rect
                    x={groupX - barW - 1}
                    y={padTop + chartH - incH}
                    width={barW}
                    height={incH}
                    fill="#16A34A"
                    rx={2}
                    opacity={hoveredDay && !isHovered ? 0.55 : 1}
                  />
                )}

                {expH > 0 && (
                  <rect
                    x={groupX + 1}
                    y={padTop + chartH - expH}
                    width={barW}
                    height={expH}
                    fill="#DC2626"
                    rx={2}
                    opacity={hoveredDay && !isHovered ? 0.55 : 1}
                  />
                )}

                {showLabel && (
                  <text
                    x={groupX}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill={isHovered ? '#0f172a' : '#64748b'}
                    className="font-num"
                  >
                    {pt.day}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
