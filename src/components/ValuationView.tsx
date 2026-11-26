import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bath,
  BedDouble,
  Car,
  CheckCircle2,
  Home,
  Info,
  Maximize2,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  BUILDING_TYPE_LABELS,
  DEFAULT_PROPERTY_INPUT,
  HOUSE_STYLE_LABELS,
  KITCHEN_QUALITY_LABELS,
  NEIGHBORHOODS,
  NEIGHBORHOOD_MAP,
  QUALITY_DESCRIPTIONS,
  VALID_NEIGHBORHOOD_CODES,
} from '../data/amesHousing';
import {
  BuildingType,
  HouseStyle,
  KitchenQuality,
  PredictionRecord,
  PropertyInput,
  ValuationMode,
  ValuationResult,
} from '../types';
import {
  calculateMortgage,
  formatNeighborhood,
  formatNumber,
  formatUsd,
  generateRandomPropertyInput,
  validatePropertyInput,
} from '../utils/valuationEngine';
import { predictProperty } from '../utils/mlApi';
import { AnimatedPrice } from './AnimatedPrice';
import { ArchitecturalVisual } from './ArchitecturalVisual';

interface ValuationViewProps {
  input: PropertyInput;
  onChangeInput: (next: PropertyInput) => void;
  latestRecord: PredictionRecord | null;
  onSavePrediction: (input: PropertyInput, result: ValuationResult) => void;
  autoTriggerRandomToken?: number;
}

type RandomTier = 'any' | 'Premier' | 'Upper-Mid' | 'Established' | 'Value';

const PROPERTY_PRESETS: { name: string; desc: string; patch: Partial<PropertyInput> }[] = [
  {
    name: 'North Ames Ranch',
    desc: '3 bd · 1.5 ba · 1,280 sf',
    patch: {
      Neighborhood: 'NAmes',
      OverallQual: 5,
      GrLivArea: 1280,
      TotalBsmtSF: 980,
      GarageCars: 1,
      BedroomAbvGr: 3,
      FullBath: 1,
      HalfBath: 1,
      LotArea: 9200,
      YearBuilt: 1962,
      YearRemodAdd: 1988,
      Fireplaces: 0,
      KitchenQual: 'TA',
      CentralAir: 'Y',
      BldgType: '1Fam',
      HouseStyle: '1Story',
      WoodDeckSF: 120,
      OpenPorchSF: 24,
    },
  },
  {
    name: 'College Creek Family',
    desc: '3 bd · 2.5 ba · 1,840 sf',
    patch: { ...DEFAULT_PROPERTY_INPUT },
  },
  {
    name: 'Northridge Heights Estate',
    desc: '4 bd · 3.5 ba · 2,680 sf',
    patch: {
      Neighborhood: 'NridgHt',
      OverallQual: 9,
      GrLivArea: 2680,
      TotalBsmtSF: 1620,
      GarageCars: 3,
      BedroomAbvGr: 4,
      FullBath: 3,
      HalfBath: 1,
      LotArea: 13400,
      YearBuilt: 2007,
      YearRemodAdd: 2015,
      Fireplaces: 2,
      KitchenQual: 'Ex',
      CentralAir: 'Y',
      BldgType: '1Fam',
      HouseStyle: '2Story',
      WoodDeckSF: 310,
      OpenPorchSF: 84,
    },
  },
];

export function ValuationView({
  input,
  onChangeInput,
  latestRecord,
  onSavePrediction,
  autoTriggerRandomToken = 0,
}: ValuationViewProps) {
  const [mode, setMode] = useState<ValuationMode>('core5');
  const [isPredicting, setIsPredicting] = useState(false);
  const [specTab, setSpecTab] = useState<'core' | 'rooms' | 'structure'>('core');
  const [randomTier, setRandomTier] = useState<RandomTier>('any');
  const [errors, setErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<{
    input: PropertyInput;
    result: ValuationResult;
    timestamp: string;
  } | null>(
    latestRecord
      ? {
          input: latestRecord.input,
          result: latestRecord.result,
          timestamp: latestRecord.createdDisplay,
        }
      : null
  );

  // Interactive mortgage calculator state
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(6.5);
  const [loanTermYears, setLoanTermYears] = useState(30);

  const updateField = <K extends keyof PropertyInput>(key: K, value: PropertyInput[K]) => {
    setErrors([]);
    setStatusMessage(null);
    onChangeInput({ ...input, [key]: value });
  };

  const runValuationForInput = async (targetInput: PropertyInput, labelPrefix?: string) => {
    const validationErrors = validatePropertyInput(targetInput);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setStatusMessage(null);
      return;
    }
    setIsPredicting(true);
    let evaluated: ValuationResult;
    try {
      evaluated = await predictProperty(targetInput);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Could not reach the Python ML backend.']);
      setStatusMessage(null);
      setIsPredicting(false);
      return;
    }
    setIsPredicting(false);
    const nowLabel = new Date().toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setActiveResult({
      input: { ...targetInput },
      result: evaluated,
      timestamp: nowLabel,
    });
    onSavePrediction({ ...targetInput }, evaluated);
    setErrors([]);
    setStatusMessage(
      labelPrefix || 'Property valuation completed and saved to Prediction History.'
    );
  };

  const handleRandomSearch = async (tierOverride?: RandomTier) => {
    const chosenTier = tierOverride ?? randomTier;
    let randomProp = generateRandomPropertyInput(input.Neighborhood);

    if (chosenTier !== 'any') {
      const tierNeighborhoods = NEIGHBORHOODS.filter((n) => n.tier === chosenTier);
      const filtered = tierNeighborhoods.filter((n) => n.code !== input.Neighborhood);
      const pool = filtered.length > 0 ? filtered : tierNeighborhoods;
      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        // Generate a property tailored to the chosen tier neighborhood
        let attempts = 0;
        while (randomProp.Neighborhood !== picked.code && attempts < 60) {
          randomProp = generateRandomPropertyInput();
          attempts++;
        }
        if (randomProp.Neighborhood !== picked.code) {
          randomProp = {
            ...randomProp,
            Neighborhood: picked.code,
            OverallQual: Math.max(
              2,
              Math.min(10, Math.round(picked.medianQuality + (Math.random() - 0.5) * 2))
            ),
            GrLivArea:
              Math.round((picked.medianSqFt * (0.85 + Math.random() * 0.3)) / 10) * 10,
            LotArea:
              Math.round((picked.medianLotArea * (0.85 + Math.random() * 0.35)) / 50) * 50,
            YearBuilt: Math.max(
              1915,
              Math.min(2024, Math.round(picked.medianYearBuilt + (Math.random() - 0.5) * 14))
            ),
          };
        }
      }
    }

    onChangeInput(randomProp);
    runValuationForInput(
      randomProp,
      `Random property loaded in ${formatNeighborhood(randomProp.Neighborhood, true)} (${
        randomProp.BedroomAbvGr
      } bd, ${randomProp.FullBath}${randomProp.HalfBath > 0 ? '.5' : ''} ba, ${formatNumber(
        randomProp.GrLivArea
      )} sq ft) and valued instantly.`
    );
  };

  useEffect(() => {
    if (autoTriggerRandomToken > 0) {
      handleRandomSearch('any');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerRandomToken]);

  const neighborhoodMeta = NEIGHBORHOOD_MAP[input.Neighborhood] || NEIGHBORHOOD_MAP['CollgCr'];

  const mortgage = useMemo(() => {
    if (!activeResult) return null;
    return calculateMortgage(
      activeResult.result.predictedPrice,
      downPaymentPct,
      interestRate,
      loanTermYears,
      1.55
    );
  }, [activeResult, downPaymentPct, interestRate, loanTermYears]);

  const totalBathDisplay = `${input.FullBath}${input.HalfBath > 0 ? `.${input.HalfBath * 5}` : ''}`;

  return (
    <div className="space-y-8">
      {/* Page Header & Model Mode Segmented Control */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#8B6828]">Property Valuation Studio</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111318] mt-1">
            Configure Full Residential Specifications
          </h1>
          <p className="text-sm text-neutral-600 mt-1.5 max-w-2xl">
            Customize bedrooms, bathrooms, interior and basement space, garage capacity, lot size,
            and Ames neighborhood—or use Random Search to discover and value properties instantly.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-neutral-100 border border-neutral-200 self-start"
          role="group"
          aria-label="Valuation model mode"
        >
          <button
            type="button"
            disabled
            className="px-3.5 py-1.5 rounded-md text-xs font-medium text-neutral-400 cursor-not-allowed"
            title="A full-feature model has not been trained yet"
          >
            Full Property Model (not trained)
          </button>
          <button
            type="button"
            onClick={() => setMode('core5')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'core5'
                ? 'bg-white text-[#111318] shadow-xs'
                : 'text-neutral-600 hover:text-[#111318]'
            }`}
          >
            Core 5 ML Model
          </button>
        </div>
      </div>

      {/* Random Search & Presets Action Strip */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Random Search Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRandomSearch()}
            disabled={isPredicting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#E5C57B]" />
            Random Search
          </button>

          <select
            value={randomTier}
            onChange={(e) => setRandomTier(e.target.value as RandomTier)}
            aria-label="Random search market tier"
            className="rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-2 text-xs text-neutral-700 focus:outline-none focus:border-neutral-900"
          >
            <option value="any">Any Ames Tier</option>
            <option value="Premier">Premier Estates</option>
            <option value="Upper-Mid">Upper-Mid Family</option>
            <option value="Established">Established Classic</option>
            <option value="Value">Value / Starter</option>
          </select>

          <span className="hidden sm:inline text-neutral-300" aria-hidden="true">|</span>

          <div className="flex flex-wrap items-center gap-1.5">
            {PROPERTY_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  onChangeInput({ ...input, ...preset.patch });
                  setStatusMessage(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-xs text-neutral-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-medium text-[#111318]">{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onChangeInput({ ...DEFAULT_PROPERTY_INPUT });
            setErrors([]);
            setStatusMessage(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-[#111318] transition-colors whitespace-nowrap shrink-0 self-start xl:self-auto cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset defaults
        </button>
      </section>

      {/* Main Split: Interactive Form (Left) + Live Architectural Snapshot (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Property Specification Form */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-6">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 border border-neutral-200/80 overflow-x-auto">
            {[
              { id: 'core' as const, label: '01. Core Valuation Specs' },
              { id: 'rooms' as const, label: '02. Bedrooms, Baths & Interior' },
              { id: 'structure' as const, label: '03. Lot, Age & Outdoor' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSpecTab(tab.id)}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  specTab === tab.id
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-neutral-600 hover:text-[#111318]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {specTab === 'core' && (
            <div className="space-y-6">
              {/* Overall Quality */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="overall-qual" className="text-sm font-medium text-[#111318]">
                    Overall Material &amp; Finish Quality
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#8B6828] tabular-nums">
                    {input.OverallQual} / 10 · {QUALITY_DESCRIPTIONS[input.OverallQual]}
                  </span>
                </div>
                <input
                  id="overall-qual"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={input.OverallQual}
                  onChange={(e) => updateField('OverallQual', Number(e.target.value))}
                  className="minimal-slider"
                />
                <div className="flex justify-between text-[11px] font-mono text-neutral-400 mt-1.5">
                  <span>1 Very Poor</span>
                  <span>5 Average</span>
                  <span>10 Very Excellent</span>
                </div>
              </div>

              {/* Neighborhood */}
              <div>
                <label htmlFor="neighborhood-select" className="block text-sm font-medium text-[#111318] mb-2">
                  Ames Neighborhood
                </label>
                <select
                  id="neighborhood-select"
                  value={input.Neighborhood}
                  onChange={(e) => updateField('Neighborhood', e.target.value)}
                  className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
                >
                  {VALID_NEIGHBORHOOD_CODES.map((code) => (
                    <option key={code} value={code}>
                      {formatNeighborhood(code, true)}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-neutral-500 mt-1.5">{neighborhoodMeta.summary}</p>
              </div>

              {/* Living Area & Basement Area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gr-liv-area" className="block text-sm font-medium text-[#111318] mb-2">
                    Above-Grade Living Area (sq ft)
                  </label>
                  <input
                    id="gr-liv-area"
                    type="number"
                    min={200}
                    max={15000}
                    step={25}
                    value={input.GrLivArea}
                    onChange={(e) => updateField('GrLivArea', Number(e.target.value) || 0)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                  <p className="text-[11px] text-neutral-500 mt-1">Kaggle feature: GrLivArea</p>
                </div>

                <div>
                  <label htmlFor="total-bsmt-sf" className="block text-sm font-medium text-[#111318] mb-2">
                    Total Basement Area (sq ft)
                  </label>
                  <input
                    id="total-bsmt-sf"
                    type="number"
                    min={0}
                    max={10000}
                    step={25}
                    value={input.TotalBsmtSF}
                    onChange={(e) => updateField('TotalBsmtSF', Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                  <p className="text-[11px] text-neutral-500 mt-1">Enter 0 if no basement (TotalBsmtSF)</p>
                </div>
              </div>

              {/* Garage Capacity */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-[#111318]">Garage Capacity (Cars)</label>
                  <span className="font-mono text-sm font-semibold text-[#8B6828]">
                    {input.GarageCars} {input.GarageCars === 1 ? 'car' : 'cars'}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => updateField('GarageCars', num)}
                      className={`py-2 rounded-lg font-mono text-sm font-medium transition-colors cursor-pointer ${
                        input.GarageCars === num
                          ? 'bg-[#111318] text-white'
                          : 'bg-neutral-50 border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {specTab === 'rooms' && (
            <div className="space-y-6">
              {/* Bedrooms */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-[#111318]">Bedrooms Above Grade</label>
                  <span className="font-mono text-sm font-semibold text-[#8B6828]">
                    {input.BedroomAbvGr} {input.BedroomAbvGr === 1 ? 'Bedroom' : 'Bedrooms'}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateField('BedroomAbvGr', n)}
                      className={`py-2 rounded-lg font-mono text-sm transition-colors cursor-pointer ${
                        input.BedroomAbvGr === n
                          ? 'bg-[#111318] text-white font-semibold'
                          : 'bg-neutral-50 border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full & Half Bathrooms */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-[#111318]">Full Bathrooms</label>
                    <span className="font-mono text-xs text-[#8B6828]">{input.FullBath} full</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateField('FullBath', n)}
                        className={`py-2 rounded-lg font-mono text-sm transition-colors cursor-pointer ${
                          input.FullBath === n
                            ? 'bg-[#111318] text-white font-semibold'
                            : 'bg-neutral-50 border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-[#111318]">Half Bathrooms</label>
                    <span className="font-mono text-xs text-[#8B6828]">{input.HalfBath} half</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateField('HalfBath', n)}
                        className={`py-2 rounded-lg font-mono text-sm transition-colors cursor-pointer ${
                          input.HalfBath === n
                            ? 'bg-[#111318] text-white font-semibold'
                            : 'bg-neutral-50 border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Kitchen Quality & Fireplaces */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="kitchen-qual" className="block text-sm font-medium text-[#111318] mb-2">
                    Kitchen Finish Quality
                  </label>
                  <select
                    id="kitchen-qual"
                    value={input.KitchenQual}
                    onChange={(e) => updateField('KitchenQual', e.target.value as KitchenQuality)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
                  >
                    {(Object.keys(KITCHEN_QUALITY_LABELS) as KitchenQuality[]).map((code) => (
                      <option key={code} value={code}>
                        {code} — {KITCHEN_QUALITY_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#111318] mb-2">Fireplaces</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateField('Fireplaces', n)}
                        className={`py-2.5 rounded-lg font-mono text-sm transition-colors cursor-pointer ${
                          input.Fireplaces === n
                            ? 'bg-[#111318] text-white font-semibold'
                            : 'bg-neutral-50 border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Central Air */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                <div>
                  <p className="text-sm font-medium text-[#111318]">Central Air Conditioning</p>
                  <p className="text-xs text-neutral-500">Whole-home climate control (CentralAir)</p>
                </div>
                <div className="inline-flex p-1 rounded-lg bg-neutral-100 border border-neutral-200">
                  {(['Y', 'N'] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateField('CentralAir', val)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        input.CentralAir === val
                          ? 'bg-white text-[#111318] shadow-xs'
                          : 'text-neutral-600 hover:text-[#111318]'
                      }`}
                    >
                      {val === 'Y' ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'core5' && (
                <div className="flex items-start gap-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    The live prediction uses the trained Python Gradient Boosting model and its five features only. Other property details update the visual display but do not change this model's prediction.
                  </span>
                </div>
              )}
            </div>
          )}

          {specTab === 'structure' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="lot-area" className="block text-sm font-medium text-[#111318] mb-2">
                    Lot Area (sq ft)
                  </label>
                  <input
                    id="lot-area"
                    type="number"
                    min={1000}
                    max={250000}
                    step={250}
                    value={input.LotArea}
                    onChange={(e) => updateField('LotArea', Number(e.target.value) || 0)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                </div>
                <div>
                  <label htmlFor="year-built" className="block text-sm font-medium text-[#111318] mb-2">
                    Year Built
                  </label>
                  <input
                    id="year-built"
                    type="number"
                    min={1872}
                    max={2026}
                    value={input.YearBuilt}
                    onChange={(e) => {
                      const yr = Number(e.target.value) || 1980;
                      onChangeInput({
                        ...input,
                        YearBuilt: yr,
                        YearRemodAdd: Math.max(input.YearRemodAdd, yr),
                      });
                    }}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                </div>
                <div>
                  <label htmlFor="year-remod" className="block text-sm font-medium text-[#111318] mb-2">
                    Last Remodeled
                  </label>
                  <input
                    id="year-remod"
                    type="number"
                    min={input.YearBuilt}
                    max={2026}
                    value={input.YearRemodAdd}
                    onChange={(e) => updateField('YearRemodAdd', Number(e.target.value) || input.YearBuilt)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bldg-type" className="block text-sm font-medium text-[#111318] mb-2">
                    Property Type
                  </label>
                  <select
                    id="bldg-type"
                    value={input.BldgType}
                    onChange={(e) => updateField('BldgType', e.target.value as BuildingType)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
                  >
                    {Object.entries(BUILDING_TYPE_LABELS).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="house-style" className="block text-sm font-medium text-[#111318] mb-2">
                    Architectural Style
                  </label>
                  <select
                    id="house-style"
                    value={input.HouseStyle}
                    onChange={(e) => updateField('HouseStyle', e.target.value as HouseStyle)}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
                  >
                    {Object.entries(HOUSE_STYLE_LABELS).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wood-deck" className="block text-sm font-medium text-[#111318] mb-2">
                    Wood Deck Area (sq ft)
                  </label>
                  <input
                    id="wood-deck"
                    type="number"
                    min={0}
                    max={2500}
                    step={20}
                    value={input.WoodDeckSF}
                    onChange={(e) => updateField('WoodDeckSF', Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                </div>
                <div>
                  <label htmlFor="open-porch" className="block text-sm font-medium text-[#111318] mb-2">
                    Open Porch Area (sq ft)
                  </label>
                  <input
                    id="open-porch"
                    type="number"
                    min={0}
                    max={1500}
                    step={10}
                    value={input.OpenPorchSF}
                    onChange={(e) => updateField('OpenPorchSF', Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
                  />
                </div>
              </div>
            </div>
          )}

          {errors.length > 0 && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3.5 space-y-1">
              {errors.map((err) => (
                <p key={err} className="text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {err}
                </p>
              ))}
            </div>
          )}

          {statusMessage && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              {statusMessage}
            </div>
          )}

          {/* Primary Valuation CTA + Secondary Random Search CTA */}
          <div className="pt-2 border-t border-neutral-200 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => void runValuationForInput(input)}
              disabled={isPredicting}
              className="flex-1 py-3.5 px-6 rounded-xl bg-[#111318] hover:bg-neutral-800 text-white font-display font-bold text-sm tracking-wide transition-colors cursor-pointer"
            >
              ESTIMATE PROPERTY VALUE
            </button>
            <button
              type="button"
              onClick={() => void handleRandomSearch()}
            disabled={isPredicting}
              className="py-3.5 px-5 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-300 text-[#111318] font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="h-4 w-4 text-[#8B6828]" />
              Random Search
            </button>
          </div>
          <p className="text-[11px] text-neutral-500 text-center -mt-3">
            {mode === 'core5'
              ? 'Core 5-feature Kaggle schema: OverallQual, GrLivArea, GarageCars, TotalBsmtSF, Neighborhood'
              : 'Python Gradient Boosting prediction using the five trained Kaggle features'}
          </p>
        </div>

        {/* Right: Live Property Summary & Architectural Elevation */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111318]">Live Property Profile</h2>
            <span className="text-xs font-mono text-[#8B6828]">
              {HOUSE_STYLE_LABELS[input.HouseStyle]}
            </span>
          </div>

          <ArchitecturalVisual input={input} compact />

          {/* Clean 4-Metric Real Estate Fact Strip */}
          <div className="grid grid-cols-4 gap-2 pt-1 text-center">
            <div className="py-2.5 rounded-lg bg-neutral-50 border border-neutral-200/80">
              <BedDouble className="h-3.5 w-3.5 text-[#8B6828] mx-auto mb-1" />
              <div className="font-mono text-sm font-semibold text-[#111318] tabular-nums">
                {input.BedroomAbvGr}
              </div>
              <div className="text-[11px] text-neutral-500">Beds</div>
            </div>
            <div className="py-2.5 rounded-lg bg-neutral-50 border border-neutral-200/80">
              <Bath className="h-3.5 w-3.5 text-[#8B6828] mx-auto mb-1" />
              <div className="font-mono text-sm font-semibold text-[#111318] tabular-nums">
                {totalBathDisplay}
              </div>
              <div className="text-[11px] text-neutral-500">Baths</div>
            </div>
            <div className="py-2.5 rounded-lg bg-neutral-50 border border-neutral-200/80">
              <Maximize2 className="h-3.5 w-3.5 text-[#8B6828] mx-auto mb-1" />
              <div className="font-mono text-sm font-semibold text-[#111318] tabular-nums">
                {formatNumber(input.GrLivArea)}
              </div>
              <div className="text-[11px] text-neutral-500">Sq Ft</div>
            </div>
            <div className="py-2.5 rounded-lg bg-neutral-50 border border-neutral-200/80">
              <Car className="h-3.5 w-3.5 text-[#8B6828] mx-auto mb-1" />
              <div className="font-mono text-sm font-semibold text-[#111318] tabular-nums">
                {input.GarageCars}
              </div>
              <div className="text-[11px] text-neutral-500">Garage</div>
            </div>
          </div>

          <div className="divide-y divide-neutral-100 text-xs">
            {[
              ['Neighborhood', formatNeighborhood(input.Neighborhood, true)],
              ['Overall Quality', `${input.OverallQual}/10 — ${QUALITY_DESCRIPTIONS[input.OverallQual]}`],
              [
                'Total Indoor Space',
                `${formatNumber(input.GrLivArea + input.TotalBsmtSF)} sq ft (${formatNumber(
                  input.TotalBsmtSF
                )} bsmt)`,
              ],
              [
                'Lot Dimensions',
                `${formatNumber(input.LotArea)} sq ft (${(input.LotArea / 43560).toFixed(2)} acres)`,
              ],
              ['Built / Remodeled', `${input.YearBuilt} / ${input.YearRemodAdd}`],
              [
                'Kitchen & HVAC',
                `${KITCHEN_QUALITY_LABELS[input.KitchenQual].split(' ')[0]} · Central Air ${
                  input.CentralAir === 'Y' ? 'Yes' : 'No'
                }`,
              ],
              [
                'Fireplaces & Outdoor',
                `${input.Fireplaces} fireplace · ${formatNumber(
                  input.WoodDeckSF + input.OpenPorchSF
                )} sf deck/porch`,
              ],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-neutral-500">{label}</span>
                <span className="font-medium text-[#111318] text-right font-mono tabular-nums">
                  {val}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-neutral-200/80 text-xs text-neutral-500 flex items-center justify-between">
            <span>
              {input.Neighborhood} historical median ({neighborhoodMeta.salesCount} sales)
            </span>
            <span className="font-mono font-semibold text-[#8B6828] tabular-nums">
              {formatUsd(neighborhoodMeta.medianPrice)}
            </span>
          </div>
        </div>
      </div>

      {/* Valuation Results Showcase */}
      {activeResult ? (
        <section className="bg-white border border-neutral-300 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-xs font-medium text-[#8B6828]">
                Estimated Property Sale Price · USD (
                {activeResult.result.mode === 'core5'
                  ? 'Core 5-Feature Model'
                  : 'Full Property Model'}
                )
              </p>
              <div className="text-4xl sm:text-5xl font-bold text-[#111318] tracking-tight">
                <AnimatedPrice value={activeResult.result.predictedPrice} animate={true} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 font-mono tabular-nums">
                <span>
                  Approx. validation-error band: {formatUsd(activeResult.result.lowEstimate)} –{' '}
                  {formatUsd(activeResult.result.highEstimate)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatUsd(activeResult.result.pricePerSqFt)} / living sq ft</span>
                <span aria-hidden="true">·</span>
                <span>{activeResult.timestamp}</span>
              </div>

              {activeResult.result.mode === 'extended' && (
                <div className="pt-2 text-xs text-neutral-600 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
                  <span>Core 5-feature baseline: {formatUsd(activeResult.result.core5Price)}</span>
                  <span
                    className={
                      activeResult.result.extendedAdjustment >= 0
                        ? 'text-emerald-700 font-medium'
                        : 'text-rose-700 font-medium'
                    }
                  >
                    Room/Lot/Finish adjustment:{' '}
                    {activeResult.result.extendedAdjustment >= 0 ? '+' : ''}
                    {formatUsd(activeResult.result.extendedAdjustment)}
                  </span>
                </div>
              )}

              <div className="pt-3 text-xs text-neutral-600 leading-relaxed border-t border-neutral-200">
                <strong className="text-[#111318]">Estimate Disclaimer:</strong> This figure is an
                automated machine-learning estimate modeled on historical Kaggle House Prices (Ames,
                Iowa) residential sales in <strong>USD</strong>. It is intended for analytical
                exploration only and is not a certified property appraisal.
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#111318]">
                  Key Valuation Drivers vs. Ames Average
                </h3>
                <span className="text-[11px] text-neutral-500">Impact in USD</span>
              </div>

              <div className="space-y-2.5">
                {activeResult.result.drivers.length === 0 ? (
                  <p className="text-xs leading-5 text-neutral-500 bg-neutral-50 rounded-lg p-3">
                    Feature-level attribution is not calculated by this model endpoint yet. The displayed estimate is the actual Python Gradient Boosting prediction.
                  </p>
                ) : activeResult.result.drivers.slice(0, 6).map((driver) => {
                  const maxAbs = Math.max(
                    ...activeResult.result.drivers.map((d) => Math.abs(d.impactUsd)),
                    10000
                  );
                  const pct = Math.min(100, (Math.abs(driver.impactUsd) / maxAbs) * 100);
                  const isPos = driver.impactUsd >= 0;
                  return (
                    <div key={driver.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-neutral-700">{driver.label}</span>
                        <span
                          className={`font-mono tabular-nums font-medium ${
                            isPos ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isPos ? '+' : ''}
                          {formatUsd(driver.impactUsd)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isPos ? 'bg-[#111318]' : 'bg-neutral-400'}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Mortgage Estimator */}
          {mortgage && (
            <div className="pt-6 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#111318]">
                    Monthly Payment &amp; Affordability Calculator
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Estimated financing for {formatUsd(activeResult.result.predictedPrice)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Down Payment %</label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      step={5}
                      value={downPaymentPct}
                      onChange={(e) =>
                        setDownPaymentPct(Math.max(0, Math.min(80, Number(e.target.value) || 0)))
                      }
                      className="w-full rounded-lg bg-white border border-neutral-300 px-2.5 py-2 font-mono text-xs tabular-nums text-[#111318]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Interest Rate %</label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      step={0.125}
                      value={interestRate}
                      onChange={(e) =>
                        setInterestRate(Math.max(0.5, Math.min(15, Number(e.target.value) || 0)))
                      }
                      className="w-full rounded-lg bg-white border border-neutral-300 px-2.5 py-2 font-mono text-xs tabular-nums text-[#111318]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Loan Term</label>
                    <select
                      value={loanTermYears}
                      onChange={(e) => setLoanTermYears(Number(e.target.value))}
                      className="w-full rounded-lg bg-white border border-neutral-300 px-2 py-2 font-mono text-xs text-[#111318]"
                    >
                      <option value={15}>15 yr</option>
                      <option value={20}>20 yr</option>
                      <option value={30}>30 yr</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="py-3 px-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <span className="text-[11px] text-neutral-500">Est. Total / mo</span>
                  <div className="font-mono text-lg font-bold text-[#8B6828] tabular-nums mt-1">
                    {formatUsd(mortgage.totalMonthly)}
                  </div>
                </div>
                <div className="py-3 px-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <span className="text-[11px] text-neutral-500">Principal &amp; Int.</span>
                  <div className="font-mono text-base font-semibold text-[#111318] tabular-nums mt-1">
                    {formatUsd(mortgage.principalAndInterest)}
                  </div>
                </div>
                <div className="py-3 px-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <span className="text-[11px] text-neutral-500">Tax &amp; Insurance</span>
                  <div className="font-mono text-base font-semibold text-[#111318] tabular-nums mt-1">
                    {formatUsd(mortgage.propertyTaxMonthly + mortgage.insuranceMonthly)}
                  </div>
                </div>
                <div className="py-3 px-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <span className="text-[11px] text-neutral-500">Down Payment</span>
                  <div className="font-mono text-base font-semibold text-[#111318] tabular-nums mt-1">
                    {formatUsd(mortgage.downPayment)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-neutral-200 rounded-2xl p-6 flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-neutral-100 border border-neutral-200 flex items-center justify-center text-[#111318] shrink-0">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111318]">Ready to Estimate</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Adjust your property details above and click <strong>ESTIMATE PROPERTY VALUE</strong>—or
              click <strong>Random Search</strong> to explore a randomized Ames residence immediately.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
