import { ArrowRight, Calculator, Clock, FileSpreadsheet, Shuffle } from 'lucide-react';
import { DEFAULT_PROPERTY_INPUT, NEIGHBORHOODS } from '../data/amesHousing';
import { NavSection, PredictionRecord, PropertyInput } from '../types';
import { formatNeighborhood, formatNumber, formatUsd } from '../utils/valuationEngine';
import { ArchitecturalVisual } from './ArchitecturalVisual';

interface OverviewViewProps {
  history: PredictionRecord[];
  testRowCount: number;
  testIssueCount: number;
  onNavigate: (section: NavSection) => void;
  onQuickValueNeighborhood: (neighborhoodCode: string) => void;
  onQuickRandomSearch: () => void;
}

export function OverviewView({
  history,
  testRowCount,
  testIssueCount,
  onNavigate,
  onQuickValueNeighborhood,
  onQuickRandomSearch,
}: OverviewViewProps) {
  const latest = history[0] || null;

  const featuredNeighborhoods = [...NEIGHBORHOODS]
    .sort((a, b) => b.medianPrice - a.medianPrice)
    .slice(0, 6);

  const heroPreviewInput: PropertyInput = latest ? latest.input : DEFAULT_PROPERTY_INPUT;

  return (
    <div className="space-y-8">
      {/* Minimal Architectural Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-neutral-200 rounded-2xl p-7 sm:p-9">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#8B6828] tracking-wide">
              Residential Valuation Studio · Ames Housing USD
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] leading-[1.12]">
              Minimalist Real Estate Valuation &amp; Test Data Lab
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-2xl">
              Estimate residential sale prices with complete property details—bedrooms, bathrooms,
              living space, basement footprint, garage capacity, and lot size—explore instant random
              properties, and clean or batch-score Kaggle <span className="font-mono text-neutral-900">test.csv</span> files.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('valuation')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="h-4 w-4" />
              Property Valuation
            </button>
            <button
              type="button"
              onClick={onQuickRandomSearch}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-900 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="h-4 w-4 text-[#8B6828]" />
              Random Property Search
            </button>
            <button
              type="button"
              onClick={() => onNavigate('test-lab')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-neutral-500" />
              Test Data Lab
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-neutral-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-3">
            <span>{latest ? 'Latest Valuated Property' : 'Sample Property Elevation'}</span>
            <span className="font-mono font-medium text-[#8B6828]">
              {latest ? formatUsd(latest.result.predictedPrice) : 'Ames Benchmark'}
            </span>
          </div>
          <ArchitecturalVisual input={heroPreviewInput} />
          <div className="mt-4 pt-3.5 border-t border-neutral-200/80 flex items-center justify-between text-xs text-neutral-600">
            <span className="truncate">{formatNeighborhood(heroPreviewInput.Neighborhood, true)}</span>
            <span className="font-mono tabular-nums text-neutral-900 shrink-0 ml-3">
              {heroPreviewInput.BedroomAbvGr} bd · {heroPreviewInput.FullBath}
              {heroPreviewInput.HalfBath > 0 ? '.5' : ''} ba · {formatNumber(heroPreviewInput.GrLivArea)} sf
            </span>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Model Engine</p>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-700">Online</p>
          <p className="mt-1 text-xs text-neutral-500">Core 5-feature + Full-spec modes</p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Training Reference</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            1,460
          </p>
          <p className="mt-1 text-xs text-neutral-500">Ames sales across 25 neighborhoods</p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Test Data Queue</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            {formatNumber(testRowCount)} rows
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {testIssueCount > 0
              ? `${testIssueCount} data issues ready for repair`
              : 'All loaded rows clean & validated'}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Latest Estimate</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#8B6828]">
            {latest ? formatUsd(latest.result.predictedPrice) : '—'}
          </p>
          <p className="mt-1 text-xs text-neutral-500 truncate">
            {latest
              ? `${latest.input.Neighborhood} · ${latest.createdDisplay}`
              : 'Run a valuation to record'}
          </p>
        </div>
      </section>

      {/* Main Content Split: Recent Activity & Focused Workspace Navigation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200/80">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111318]">Recent Valuations</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Latest residential estimates saved in your session
              </p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[#8B6828] hover:text-[#111318] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-neutral-600">
                No property valuations recorded yet. Configure a property or try Random Search to see
                an instant USD estimate.
              </p>
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('valuation')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111318] hover:bg-neutral-800 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  Open Valuation Studio
                </button>
                <button
                  type="button"
                  onClick={onQuickRandomSearch}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-neutral-50 border border-neutral-300 text-xs font-medium text-neutral-800 transition-colors cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#8B6828]" />
                  Random Search
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] font-medium text-neutral-500">
                    <th className="py-3 pr-4">Date &amp; Time</th>
                    <th className="py-3 pr-4">Neighborhood</th>
                    <th className="py-3 pr-4">Layout</th>
                    <th className="py-3 pr-4 text-right">Living Area</th>
                    <th className="py-3 pr-4 text-right">Quality</th>
                    <th className="py-3 text-right">Estimate (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {history.slice(0, 6).map((item) => (
                    <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-3 pr-4 text-xs text-neutral-500 whitespace-nowrap">
                        {item.createdDisplay}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#111318] whitespace-nowrap">
                        {item.input.Neighborhood}
                      </td>
                      <td className="py-3 pr-4 text-xs text-neutral-600 font-mono tabular-nums whitespace-nowrap">
                        {item.input.BedroomAbvGr} bd / {item.input.FullBath}
                        {item.input.HalfBath > 0 ? '.5' : ''} ba
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                        {formatNumber(item.input.GrLivArea)} sf
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-neutral-700">
                        {item.input.OverallQual}/10
                      </td>
                      <td className="py-3 text-right font-mono font-semibold tabular-nums text-[#8B6828] whitespace-nowrap">
                        {formatUsd(item.result.predictedPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Focused Workspace Links */}
        <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111318]">Workspace</h2>
            <p className="text-xs text-neutral-500 mt-0.5 mb-5">
              Streamlined real-estate estimation and CSV workflow tools
            </p>

            <div className="divide-y divide-neutral-200/80">
              {[
                {
                  id: 'valuation' as NavSection,
                  title: 'Property Valuation Studio',
                  desc: 'Bedrooms, bathrooms, space, random search, and mortgage estimator',
                  icon: Calculator,
                },
                {
                  id: 'test-lab' as NavSection,
                  title: 'Test Data Lab (test.csv)',
                  desc: 'Audit missing values, edit rows inline, batch predict & export',
                  icon: FileSpreadsheet,
                },
                {
                  id: 'history' as NavSection,
                  title: 'Prediction History',
                  desc: 'Compare saved property valuations side by side or export CSV',
                  icon: Clock,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="w-full py-3.5 flex items-start gap-3.5 text-left group cursor-pointer"
                  >
                    <Icon className="h-4 w-4 text-[#8B6828] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#111318] group-hover:text-[#8B6828] transition-colors">
                        {item.title}
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-neutral-400 group-hover:text-[#111318] mt-0.5 shrink-0 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-neutral-200/80 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-neutral-500">Ames Median</span>
              <div className="font-mono font-semibold text-[#111318] tabular-nums mt-0.5">$163,000</div>
            </div>
            <div>
              <span className="text-neutral-500">Ames Mean</span>
              <div className="font-mono font-semibold text-[#111318] tabular-nums mt-0.5">$180,921</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Neighborhoods */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-neutral-200/80">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111318]">
              Ames Neighborhood Benchmarks
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Select a neighborhood to pre-fill the Valuation Studio with its typical dimensions
            </p>
          </div>
          <span className="text-xs text-neutral-400">Historical median SalePrice (USD)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-5 mt-5">
          {featuredNeighborhoods.map((n) => (
            <div
              key={n.code}
              className="flex flex-col justify-between py-3 border-b border-neutral-100 last:border-b-0"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-sm font-semibold text-[#111318]">
                  {n.name}{' '}
                  <span className="font-mono text-xs text-neutral-400 font-normal">({n.code})</span>
                </h3>
                <span className="font-mono text-sm font-semibold text-[#8B6828] tabular-nums shrink-0">
                  {formatUsd(n.medianPrice)}
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">{n.summary}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
                <span className="font-mono tabular-nums">
                  {formatNumber(n.medianSqFt)} sf · Qual {n.medianQuality}/10 · {n.salesCount} sales
                </span>
                <button
                  type="button"
                  onClick={() => onQuickValueNeighborhood(n.code)}
                  className="text-[#111318] hover:text-[#8B6828] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Value here
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
