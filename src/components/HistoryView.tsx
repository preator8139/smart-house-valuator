import { useMemo, useState } from 'react';
import { ArrowUpRight, Calculator, Download, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PredictionRecord, PropertyInput } from '../types';
import { formatNumber, formatUsd, triggerCsvDownload } from '../utils/valuationEngine';

interface HistoryViewProps {
  history: PredictionRecord[];
  onClearHistory: () => void;
  onDeleteRecord: (id: string) => void;
  onLoadRecordIntoValuator: (input: PropertyInput) => void;
  onGoToValuation: () => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D1D5DB',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#111318',
};

export function HistoryView({
  history,
  onClearHistory,
  onDeleteRecord,
  onLoadRecordIntoValuator,
  onGoToValuation,
}: HistoryViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const effectiveSelectedIds = useMemo(() => {
    const valid = selectedIds.filter((id) => history.some((h) => h.id === id));
    if (valid.length >= 2) return valid;
    return history.slice(0, Math.min(3, history.length)).map((h) => h.id);
  }, [selectedIds, history]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const base = prev.length > 0 ? prev : effectiveSelectedIds;
      if (base.includes(id)) {
        return base.filter((x) => x !== id);
      }
      if (base.length >= 4) return [...base.slice(1), id];
      return [...base, id];
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'PredictedPriceUSD',
      'Mode',
      'Neighborhood',
      'OverallQual',
      'Bedrooms',
      'FullBath',
      'HalfBath',
      'GrLivArea',
      'TotalBsmtSF',
      'GarageCars',
      'LotArea',
      'YearBuilt',
    ];
    const lines = [headers.join(',')];
    for (const r of history) {
      lines.push(
        [
          `"${r.createdDisplay}"`,
          r.result.predictedPrice,
          r.result.mode,
          r.input.Neighborhood,
          r.input.OverallQual,
          r.input.BedroomAbvGr,
          r.input.FullBath,
          r.input.HalfBath,
          r.input.GrLivArea,
          r.input.TotalBsmtSF,
          r.input.GarageCars,
          r.input.LotArea,
          r.input.YearBuilt,
        ].join(',')
      );
    }
    triggerCsvDownload('smart_house_valuator_history.csv', lines.join('\n'));
  };

  if (history.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium text-[#8B6828]">Prediction Ledger</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111318] mt-1">
            Prediction History &amp; Scenario Comparison
          </h1>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center space-y-4">
          <p className="text-base font-display font-semibold text-[#111318]">
            No Saved Valuations Yet
          </p>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Every estimate you run in the Property Valuation Studio—including Random Search
            discoveries—is automatically recorded here for side-by-side comparison.
          </p>
          <button
            type="button"
            onClick={onGoToValuation}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white font-medium text-sm transition-colors cursor-pointer"
          >
            <Calculator className="h-4 w-4" />
            Estimate First Property
          </button>
        </div>
      </div>
    );
  }

  const prices = history.map((h) => h.result.predictedPrice);
  const avgPrice = prices.reduce((s, v) => s + v, 0) / prices.length;
  const maxPrice = Math.max(...prices);
  const avgPpsf = history.reduce((s, h) => s + h.result.pricePerSqFt, 0) / history.length;

  const trendData = [...history].reverse().map((h, i) => ({
    index: `#${i + 1}`,
    price: h.result.predictedPrice,
  }));

  const comparedRecords = history.filter((h) => effectiveSelectedIds.includes(h.id));
  const comparisonChartData = comparedRecords.map((r, i) => ({
    label: `S${i + 1} · ${r.input.Neighborhood}`,
    price: r.result.predictedPrice,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#8B6828]">Prediction Ledger</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111318] mt-1">
            Prediction History &amp; Comparison
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Review past estimates, reload any property into the studio, or compare up to 4 scenarios.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-neutral-50 border border-neutral-300 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#8B6828]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-rose-50 border border-neutral-300 hover:border-rose-300 text-xs font-medium text-neutral-700 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Recorded Valuations</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            {history.length}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Average Estimate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#8B6828]">
            {formatUsd(avgPrice)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Highest Estimate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            {formatUsd(maxPrice)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Avg Price / Living Sq Ft</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            {formatUsd(avgPpsf)}
          </p>
        </div>
      </div>

      {/* Full History Ledger Table */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#111318]">Saved Valuations</h2>
          <span className="text-xs text-neutral-500">Select rows to compare side by side</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-medium text-neutral-500">
                <th className="py-3 px-4">Compare</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3">Neighborhood</th>
                <th className="py-3 px-3">Layout</th>
                <th className="py-3 px-3 text-right">Living Area</th>
                <th className="py-3 px-3 text-right">Basement</th>
                <th className="py-3 px-3 text-right">Garage</th>
                <th className="py-3 px-3 text-right">Quality</th>
                <th className="py-3 px-3 text-right">Predicted (USD)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {history.map((item) => {
                const isSelected = effectiveSelectedIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-neutral-50 transition-colors ${
                      isSelected ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        aria-label={`Select prediction from ${item.createdDisplay}`}
                        className="accent-[#111318] h-3.5 w-3.5 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3 text-neutral-500 whitespace-nowrap">
                      {item.createdDisplay}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#111318] whitespace-nowrap">
                      {item.input.Neighborhood}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                      {item.input.BedroomAbvGr} bd · {item.input.FullBath}
                      {item.input.HalfBath > 0 ? '.5' : ''} ba
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700">
                      {formatNumber(item.input.GrLivArea)} sf
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-500">
                      {formatNumber(item.input.TotalBsmtSF)} sf
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-500">
                      {item.input.GarageCars}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700">
                      {item.input.OverallQual}/10
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#8B6828] whitespace-nowrap">
                      {formatUsd(item.result.predictedPrice)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadRecordIntoValuator(item.input)}
                          title="Load into Valuation Studio"
                          className="p-1.5 rounded hover:bg-neutral-100 text-neutral-500 hover:text-[#111318] cursor-pointer"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(item.id)}
                          title="Remove from history"
                          className="p-1.5 rounded hover:bg-rose-50 text-neutral-400 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trend & Side-by-Side Comparison */}
      {history.length >= 2 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#111318]">Valuation Trend</h2>
            <p className="text-xs text-neutral-500 mt-0.5 mb-4">
              Chronological estimated USD sale price across saved evaluations
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 14, left: -4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis
                    dataKey="index"
                    tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#D1D5DB' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                    tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value) => [formatUsd(Number(value ?? 0)), 'Estimate']}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#111318"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#8B6828', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#111318]">
                Side-by-Side Scenario Comparison
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Comparing {comparedRecords.length} selected properties across space, rooms, and price
              </p>
            </div>

            {comparedRecords.length >= 2 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {comparedRecords.map((rec, idx) => (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-neutral-500">
                        <span>Scenario {idx + 1}</span>
                        <span className="font-mono text-[#111318]">{rec.input.Neighborhood}</span>
                      </div>
                      <div className="font-mono text-lg font-bold text-[#8B6828] tabular-nums">
                        {formatUsd(rec.result.predictedPrice)}
                      </div>
                      <div className="pt-2 border-t border-neutral-200 space-y-1 text-neutral-600 font-mono tabular-nums">
                        <div>
                          {rec.input.BedroomAbvGr} bd · {rec.input.FullBath}
                          {rec.input.HalfBath > 0 ? '.5' : ''} ba
                        </div>
                        <div>Living: {formatNumber(rec.input.GrLivArea)} sf</div>
                        <div>Basement: {formatNumber(rec.input.TotalBsmtSF)} sf</div>
                        <div>Lot: {formatNumber(rec.input.LotArea)} sf</div>
                        <div>
                          Quality: {rec.input.OverallQual}/10 · {rec.input.GarageCars} gar
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={comparisonChartData}
                      margin={{ top: 8, right: 12, left: -4, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#4B5563', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={{ stroke: '#D1D5DB' }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                        tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(value) => [formatUsd(Number(value ?? 0)), 'Estimated SalePrice']}
                      />
                      <Bar dataKey="price" fill="#111318" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <p className="text-xs text-neutral-500">
                Check at least two properties in the table above to compare them side by side.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
