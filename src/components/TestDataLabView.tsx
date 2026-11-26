import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  NEIGHBORHOOD_MAP,
  SAMPLE_KAGGLE_TEST_ROWS,
  VALID_NEIGHBORHOOD_CODES,
} from '../data/amesHousing';
import { PropertyInput, TestPropertyRow, ValuationMode } from '../types';
import { predictBatch } from '../utils/mlApi';
import {
  auditTestRows,
  capOutliersInTestRows,
  exportKaggleSubmissionCsv,
  exportModifiedTestCsv,
  fixNeighborhoodCodes,
  formatNumber,
  formatUsd,
  getRowIssues,
  imputeMissingTestRows,
  parseTestCsvText,
  testRowToPropertyInput,
  triggerCsvDownload,
} from '../utils/valuationEngine';

interface TestDataLabViewProps {
  rows: TestPropertyRow[];
  onChangeRows: (rows: TestPropertyRow[]) => void;
  onInspectRowInValuator: (input: PropertyInput) => void;
}

export function TestDataLabView({
  rows,
  onChangeRows,
  onInspectRowInValuator,
}: TestDataLabViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceFilename, setSourceFilename] = useState<string>('sample_kaggle_test.csv (Built-in)');
  const [mode, setMode] = useState<ValuationMode>('core5');
  const [isBatchPredicting, setIsBatchPredicting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'issues' | 'modified'>('all');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<string>('ALL');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const audit = useMemo(() => auditTestRows(rows), [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterMode === 'issues' && getRowIssues(row).length === 0) return false;
      if (filterMode === 'modified' && !row._modified) return false;
      if (neighborhoodFilter !== 'ALL' && row.Neighborhood !== neighborhoodFilter) return false;
      if (q) {
        const hay = `${row.Id} ${row.Neighborhood} ${row.HouseStyle} ${row.KitchenQual}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filterMode, neighborhoodFilter, searchQuery]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visibleRows = filteredRows.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const predictedValues = useMemo(
    () =>
      rows
        .map((r) => r.predictedPrice)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
        .sort((a, b) => a - b),
    [rows]
  );

  const predictionHistogram = useMemo(() => {
    if (predictedValues.length === 0) return [];
    const min = predictedValues[0];
    const max = predictedValues[predictedValues.length - 1];
    const binCount = 8;
    const step = Math.max(15000, Math.ceil((max - min) / binCount / 5000) * 5000);
    const start = Math.floor(min / 10000) * 10000;
    const bins = Array.from({ length: binCount }, (_, idx) => {
      const low = start + idx * step;
      return {
        range: `$${Math.round(low / 1000)}k`,
        count: 0,
      };
    });
    for (const val of predictedValues) {
      const idx = Math.min(binCount - 1, Math.max(0, Math.floor((val - start) / step)));
      bins[idx].count++;
    }
    return bins;
  }, [predictedValues]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseTestCsvText(String(reader.result || ''));
        if (parsed.length === 0) {
          setNotice({
            type: 'error',
            text: 'No valid rows found. Ensure the CSV includes standard Kaggle columns (Id, Neighborhood, OverallQual, GrLivArea, etc.).',
          });
          return;
        }
        onChangeRows(parsed);
        setSourceFilename(file.name);
        setPage(0);
        setNotice({
          type: 'success',
          text: `Loaded ${parsed.length.toLocaleString()} rows from ${file.name}.`,
        });
      } catch {
        setNotice({ type: 'error', text: 'Could not parse the uploaded CSV file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCellChange = <K extends keyof TestPropertyRow>(
    rowId: string,
    field: K,
    value: TestPropertyRow[K]
  ) => {
    onChangeRows(
      rows.map((r) => {
        if (r._rowId !== rowId) return r;
        const updated: TestPropertyRow = { ...r, [field]: value, _modified: true };
        // A changed row must be batch-predicted again by the Python model.
        updated.predictedPrice = null;
        return updated;
      })
    );
  };

  const handleAddRow = () => {
    const nextId = rows.reduce((max, r) => Math.max(max, r.Id), 1460) + 1;
    const newRow: TestPropertyRow = {
      _rowId: `new-${Date.now()}`,
      Id: nextId,
      Neighborhood: 'CollgCr',
      OverallQual: 7,
      GrLivArea: 1750,
      TotalBsmtSF: 980,
      GarageCars: 2,
      BedroomAbvGr: 3,
      FullBath: 2,
      HalfBath: 1,
      LotArea: 9500,
      YearBuilt: 2005,
      YearRemodAdd: 2005,
      Fireplaces: 1,
      KitchenQual: 'Gd',
      CentralAir: 'Y',
      BldgType: '1Fam',
      HouseStyle: '2Story',
      WoodDeckSF: 150,
      OpenPorchSF: 40,
      _modified: true,
    };
    onChangeRows([newRow, ...rows]);
    setPage(0);
    setNotice({ type: 'success', text: `Added new property row Id ${nextId}.` });
  };

  const handleDeleteRow = (rowId: string) => {
    onChangeRows(rows.filter((r) => r._rowId !== rowId));
  };

  const handleRunBatchPredict = async () => {
    if (rows.length === 0) return;
    setIsBatchPredicting(true);
    try {
      const predictions = await predictBatch(rows.map(testRowToPropertyInput));
      const scored = rows.map((row, index) => ({ ...row, predictedPrice: predictions[index] }));
      onChangeRows(scored);
      setNotice({ type: 'success', text: `Python Gradient Boosting predicted ${scored.length.toLocaleString()} properties.` });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Python batch prediction failed.' });
    } finally {
      setIsBatchPredicting(false);
    }
  };

  const handleFixNeighborhoods = () => {
    onChangeRows(fixNeighborhoodCodes(rows));
    setNotice({
      type: 'success',
      text: 'Standardized neighborhood codes (e.g., "Names" corrected to "NAmes").',
    });
  };

  const handleImputeMissing = () => {
    onChangeRows(imputeMissingTestRows(rows));
    setNotice({
      type: 'success',
      text: 'Imputed missing numeric cells with column medians and categorical cells with standard defaults.',
    });
  };

  const handleCapOutliers = () => {
    onChangeRows(capOutliersInTestRows(rows, 4000));
    setNotice({
      type: 'success',
      text: 'Capped extreme GrLivArea (> 4,000 sf) and LotArea (> 35,000 sf) outliers.',
    });
  };

  const handleResetSample = () => {
    onChangeRows(SAMPLE_KAGGLE_TEST_ROWS.map((r) => ({ ...r })));
    setSourceFilename('sample_kaggle_test.csv (Built-in)');
    setFilterMode('all');
    setNeighborhoodFilter('ALL');
    setSearchQuery('');
    setPage(0);
    setNotice({ type: 'success', text: 'Reset to built-in 20-row Kaggle test.csv sample.' });
  };

  const missingEntries = Object.entries(audit.missingByColumn).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#8B6828]">Test Data Lab · CSV Workbench</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111318] mt-1">
            Analyze, Modify &amp; Batch-Value <span className="font-mono text-[#8B6828]">test.csv</span>
          </h1>
          <p className="text-sm text-neutral-600 mt-1.5 max-w-2xl">
            Upload your Kaggle <span className="font-mono text-neutral-900">test.csv</span> or work with the
            loaded sample. Repair missing values and typos, edit bedrooms, bathrooms, and space inline,
            run batch USD valuations, and export cleaned files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white font-medium text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Upload test.csv
          </button>
          <button
            type="button"
            onClick={handleResetSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white hover:bg-neutral-50 border border-neutral-300 text-xs text-neutral-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample
          </button>
        </div>
      </div>

      {/* Audit KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Active Dataset</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111318]">
            {formatNumber(audit.totalRows)} rows
          </p>
          <p className="text-[11px] text-neutral-500 truncate mt-1">{sourceFilename}</p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Missing Values</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              audit.missingCellCount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatNumber(audit.missingCellCount)} cells
          </p>
          <p className="text-[11px] text-neutral-500 truncate mt-1">
            {missingEntries.length > 0
              ? missingEntries
                  .slice(0, 3)
                  .map(([k, v]) => `${k} (${v})`)
                  .join(' · ')
              : 'No missing values detected'}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">Neighborhood Typos</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              audit.invalidNeighborhoodRows > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatNumber(audit.invalidNeighborhoodRows)} rows
          </p>
          <p className="text-[11px] text-neutral-500 mt-1">
            {audit.invalidNeighborhoodRows > 0
              ? 'e.g. "Names" instead of "NAmes"'
              : 'All codes match Kaggle schema'}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <p className="text-xs text-neutral-500">High-Area Outliers</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              audit.outlierRows > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatNumber(audit.outlierRows)} rows
          </p>
          <p className="text-[11px] text-neutral-500 mt-1">GrLivArea &gt; 4,000 or Lot &gt; 35k sf</p>
        </div>
      </section>

      {/* Automated Cleaning & Batch Execution Action Bar */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFixNeighborhoods}
              disabled={audit.invalidNeighborhoodRows === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 disabled:opacity-45 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8B6828]" />
              Fix Neighborhood Codes ({audit.invalidNeighborhoodRows})
            </button>

            <button
              type="button"
              onClick={handleImputeMissing}
              disabled={audit.missingCellCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 disabled:opacity-45 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8B6828]" />
              Impute Missing Values ({audit.missingCellCount})
            </button>

            <button
              type="button"
              onClick={handleCapOutliers}
              disabled={audit.outlierRows === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 disabled:opacity-45 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
              Cap Outliers ({audit.outlierRows})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mode}
              onChange={() => setMode('core5')}
              aria-label="Batch valuation model mode"
              className="rounded-lg bg-white border border-neutral-300 px-3 py-2 text-xs text-[#111318] focus:outline-none focus:border-[#111318]"
            >
              <option value="core5">Python Gradient Boosting · Core 5</option>
            </select>

            <button
              type="button"
              onClick={() => void handleRunBatchPredict()}
              disabled={isBatchPredicting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {isBatchPredicting ? 'Predicting...' : `Batch Predict All (${rows.length})`}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200/70 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Property Row
            </button>
            <button
              type="button"
              onClick={() =>
                triggerCsvDownload('modified_test.csv', exportModifiedTestCsv(rows))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200/70 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#8B6828]" />
              Export Modified test.csv
            </button>
            <button
              type="button"
              onClick={() =>
                triggerCsvDownload('submission.csv', exportKaggleSubmissionCsv(rows, mode))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200/70 text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              Export Kaggle submission.csv
            </button>
          </div>

          {notice && (
            <div
              className={`text-xs flex items-center gap-1.5 ${
                notice.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* Batch Prediction Summary Strip */}
      {predictedValues.length > 0 && (
        <section className="bg-white border border-neutral-300 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <p className="text-xs text-[#8B6828] font-medium">Batch Valuation Distribution</p>
              <h2 className="font-display text-lg font-bold text-[#111318] mt-0.5">
                {predictedValues.length.toLocaleString()} Properties Scored (USD)
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-neutral-500">Median Predicted</span>
                <div className="font-mono text-lg font-semibold text-[#8B6828] tabular-nums mt-0.5">
                  {formatUsd(predictedValues[Math.floor(predictedValues.length / 2)])}
                </div>
              </div>
              <div>
                <span className="text-neutral-500">Mean Predicted</span>
                <div className="font-mono text-lg font-semibold text-[#111318] tabular-nums mt-0.5">
                  {formatUsd(
                    predictedValues.reduce((s, v) => s + v, 0) / predictedValues.length
                  )}
                </div>
              </div>
              <div>
                <span className="text-neutral-500">Minimum</span>
                <div className="font-mono text-sm text-neutral-700 tabular-nums mt-0.5">
                  {formatUsd(predictedValues[0])}
                </div>
              </div>
              <div>
                <span className="text-neutral-500">Maximum</span>
                <div className="font-mono text-sm text-neutral-700 tabular-nums mt-0.5">
                  {formatUsd(predictedValues[predictedValues.length - 1])}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={predictionHistogram} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="range"
                  tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#D1D5DB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#111318',
                  }}
                />
                <Bar dataKey="count" name="Properties" fill="#111318" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar + Editable Data Grid */}
      <section className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Id, neighborhood, style..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-[#111318] placeholder:text-neutral-400 focus:outline-none focus:border-[#111318]"
              />
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-neutral-100 border border-neutral-200">
              {(
                [
                  ['all', `All (${rows.length})`],
                  ['issues', `Issues (${rows.filter((r) => getRowIssues(r).length > 0).length})`],
                  ['modified', `Modified (${rows.filter((r) => r._modified).length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setFilterMode(id);
                    setPage(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === id
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-neutral-600 hover:text-[#111318]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              value={neighborhoodFilter}
              onChange={(e) => {
                setNeighborhoodFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by neighborhood"
              className="rounded-lg bg-white border border-neutral-200 px-2.5 py-1.5 text-xs text-neutral-700 focus:outline-none focus:border-[#111318]"
            >
              <option value="ALL">All Neighborhoods</option>
              {VALID_NEIGHBORHOOD_CODES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-neutral-500">Click any cell to edit values inline</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-medium text-neutral-500">
                <th className="py-3 px-3 whitespace-nowrap">Id</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Neighborhood</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Qual</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Beds</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Full Ba</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Living sf</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Bsmt sf</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Garage</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Lot sf</th>
                <th className="py-3 px-2 whitespace-nowrap text-right">Year</th>
                <th className="py-3 px-2 whitespace-nowrap">Kitchen</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Audit</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">Est. Price (USD)</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-10 text-center text-neutral-500">
                    No rows match your current filter.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const issues = getRowIssues(row);
                  const badNeigh = !row.Neighborhood || !NEIGHBORHOOD_MAP[row.Neighborhood];
                  return (
                    <tr
                      key={row._rowId}
                      className={`hover:bg-neutral-50 transition-colors ${
                        row._modified ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="py-2 px-3 font-mono tabular-nums text-neutral-500">
                        {row.Id}
                      </td>

                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.Neighborhood}
                          onChange={(e) =>
                            handleCellChange(row._rowId, 'Neighborhood', e.target.value)
                          }
                          aria-label={`Neighborhood for Id ${row.Id}`}
                          className={`w-24 px-2 py-1 rounded bg-white border font-mono text-xs focus:outline-none focus:border-[#111318] ${
                            badNeigh
                              ? 'border-rose-400 text-rose-700 bg-rose-50/50'
                              : 'border-neutral-200 text-[#111318]'
                          }`}
                        />
                      </td>

                      {(
                        [
                          ['OverallQual', 1, 10, 'w-14'],
                          ['BedroomAbvGr', 0, 10, 'w-14'],
                          ['FullBath', 0, 6, 'w-14'],
                          ['GrLivArea', 200, 15000, 'w-20'],
                          ['TotalBsmtSF', 0, 10000, 'w-20'],
                          ['GarageCars', 0, 5, 'w-14'],
                          ['LotArea', 1000, 250000, 'w-22'],
                          ['YearBuilt', 1872, 2026, 'w-18'],
                        ] as const
                      ).map(([field, min, max, widthCls]) => {
                        const val = row[field];
                        const isMissing = val === null;
                        const isOutlier = field === 'GrLivArea' && val !== null && val > 4000;
                        return (
                          <td key={field} className="py-1.5 px-1.5 text-right">
                            <input
                              type="number"
                              min={min}
                              max={max}
                              placeholder="NA"
                              value={val === null ? '' : val}
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                handleCellChange(
                                  row._rowId,
                                  field,
                                  raw === '' ? null : Number(raw)
                                );
                              }}
                              aria-label={`${field} for Id ${row.Id}`}
                              className={`${widthCls} px-1.5 py-1 rounded bg-white border text-right font-mono tabular-nums text-xs focus:outline-none focus:border-[#111318] ${
                                isMissing
                                  ? 'border-amber-400 text-amber-800 bg-amber-50/60 placeholder:text-amber-600'
                                  : isOutlier
                                  ? 'border-amber-400 text-amber-800 bg-amber-50/40'
                                  : 'border-neutral-200 text-[#111318]'
                              }`}
                            />
                          </td>
                        );
                      })}

                      <td className="py-1.5 px-1.5">
                        <select
                          value={row.KitchenQual || ''}
                          onChange={(e) =>
                            handleCellChange(row._rowId, 'KitchenQual', e.target.value)
                          }
                          aria-label={`Kitchen quality for Id ${row.Id}`}
                          className={`w-16 px-1.5 py-1 rounded bg-white border font-mono text-xs focus:outline-none focus:border-[#111318] ${
                            !row.KitchenQual
                              ? 'border-amber-400 text-amber-800 bg-amber-50/60'
                              : 'border-neutral-200 text-[#111318]'
                          }`}
                        >
                          <option value="">NA</option>
                          <option value="Ex">Ex</option>
                          <option value="Gd">Gd</option>
                          <option value="TA">TA</option>
                          <option value="Fa">Fa</option>
                        </select>
                      </td>

                      <td className="py-2 px-2.5 whitespace-nowrap">
                        {issues.length === 0 ? (
                          <span className="text-emerald-700 font-medium">Clean</span>
                        ) : (
                          <span className="text-amber-700 font-medium" title={issues.join(', ')}>
                            {issues[0]}
                            {issues.length > 1 ? ` +${issues.length - 1}` : ''}
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#8B6828] whitespace-nowrap">
                        {typeof row.predictedPrice === 'number'
                          ? formatUsd(row.predictedPrice)
                          : '—'}
                      </td>

                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectRowInValuator(testRowToPropertyInput(row))}
                            title="Load into Valuation Studio"
                            className="p-1.5 rounded hover:bg-neutral-100 text-neutral-500 hover:text-[#111318] transition-colors cursor-pointer"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row._rowId)}
                            title="Delete row"
                            className="p-1.5 rounded hover:bg-rose-50 text-neutral-400 hover:text-rose-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredRows.length > pageSize && (
          <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Showing {safePage * pageSize + 1}–
              {Math.min((safePage + 1) * pageSize, filteredRows.length)} of {filteredRows.length}{' '}
              rows
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 rounded bg-white border border-neutral-200 disabled:opacity-40 text-[#111318] cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="font-mono tabular-nums">
                {safePage + 1} / {pageCount}
              </span>
              <button
                type="button"
                disabled={safePage >= pageCount - 1}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                className="px-3 py-1 rounded bg-white border border-neutral-200 disabled:opacity-40 text-[#111318] cursor-pointer disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
