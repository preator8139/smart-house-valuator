import { useEffect, useMemo, useState } from 'react';
import { Calculator, Menu } from 'lucide-react';
import { HistoryView } from './components/HistoryView';
import { OverviewView } from './components/OverviewView';
import { Sidebar } from './components/Sidebar';
import { TestDataLabView } from './components/TestDataLabView';
import { ValuationView } from './components/ValuationView';
import {
  DEFAULT_PROPERTY_INPUT,
  NEIGHBORHOOD_MAP,
  SAMPLE_KAGGLE_TEST_ROWS,
} from './data/amesHousing';
import {
  NavSection,
  PredictionRecord,
  PropertyInput,
  TestPropertyRow,
  ValuationResult,
} from './types';
import { auditTestRows } from './utils/valuationEngine';

const HISTORY_STORAGE_KEY = 'smart_house_valuator_history_v2';

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Overview',
  valuation: 'Property Valuation',
  'test-lab': 'Test Data Lab',
  history: 'Prediction History',
};

function loadInitialHistory(): PredictionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [randomTriggerToken, setRandomTriggerToken] = useState(0);

  const [propertyInput, setPropertyInput] = useState<PropertyInput>({
    ...DEFAULT_PROPERTY_INPUT,
  });
  const [history, setHistory] = useState<PredictionRecord[]>(loadInitialHistory);

  const [testRows, setTestRows] = useState<TestPropertyRow[]>(() =>
    SAMPLE_KAGGLE_TEST_ROWS.map((r) => ({ ...r }))
  );

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 100)));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  const testAudit = useMemo(() => auditTestRows(testRows), [testRows]);
  const totalTestIssues =
    testAudit.missingCellCount +
    testAudit.invalidNeighborhoodRows +
    testAudit.outlierRows;

  const handleSavePrediction = (input: PropertyInput, result: ValuationResult) => {
    const now = new Date();
    const record: PredictionRecord = {
      id: `pred-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now.toISOString(),
      createdDisplay: now.toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      input,
      result,
    };
    setHistory((prev) => [record, ...prev].slice(0, 100));
  };

  const handleQuickValueNeighborhood = (code: string) => {
    const meta = NEIGHBORHOOD_MAP[code];
    if (meta) {
      setPropertyInput((prev) => ({
        ...prev,
        Neighborhood: meta.code,
        OverallQual: meta.medianQuality,
        GrLivArea: meta.medianSqFt,
        LotArea: meta.medianLotArea,
        YearBuilt: meta.medianYearBuilt,
        YearRemodAdd: Math.max(meta.medianYearBuilt, prev.YearRemodAdd),
      }));
    }
    setActiveSection('valuation');
  };

  const handleQuickRandomSearch = () => {
    setActiveSection('valuation');
    setRandomTriggerToken((t) => t + 1);
  };

  const handleLoadIntoValuator = (input: PropertyInput) => {
    setPropertyInput({ ...input });
    setActiveSection('valuation');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111318]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        historyCount={history.length}
        testRowCount={testRows.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Workspace Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Minimal White Top Header */}
        <header className="sticky top-0 z-20 h-14 bg-white/90 backdrop-blur-md border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-600 hover:text-[#111318] hover:bg-neutral-100 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-neutral-400 whitespace-nowrap shrink-0">Smart House Valuator</span>
              <span className="text-neutral-300" aria-hidden="true">/</span>
              <span className="font-medium text-[#111318] truncate">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection('valuation')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111318] hover:bg-neutral-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5" />
            New Valuation
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1340px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
          {activeSection === 'overview' && (
            <OverviewView
              history={history}
              testRowCount={testRows.length}
              testIssueCount={totalTestIssues}
              onNavigate={setActiveSection}
              onQuickValueNeighborhood={handleQuickValueNeighborhood}
              onQuickRandomSearch={handleQuickRandomSearch}
            />
          )}

          {activeSection === 'valuation' && (
            <ValuationView
              input={propertyInput}
              onChangeInput={setPropertyInput}
              latestRecord={history[0] || null}
              onSavePrediction={handleSavePrediction}
              autoTriggerRandomToken={randomTriggerToken}
            />
          )}

          {activeSection === 'test-lab' && (
            <TestDataLabView
              rows={testRows}
              onChangeRows={setTestRows}
              onInspectRowInValuator={handleLoadIntoValuator}
            />
          )}

          {activeSection === 'history' && (
            <HistoryView
              history={history}
              onClearHistory={() => setHistory([])}
              onDeleteRecord={(id) =>
                setHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onLoadRecordIntoValuator={handleLoadIntoValuator}
              onGoToValuation={() => setActiveSection('valuation')}
            />
          )}
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-neutral-200 px-4 sm:px-8 py-4 text-xs text-neutral-500 flex flex-wrap items-center justify-between gap-2 bg-white">
          <span>Smart House Valuator · Ames Residential Property Valuation (USD)</span>
          <span>Machine-learning estimates for analytical use · Not a certified property appraisal</span>
        </footer>
      </div>
    </div>
  );
}
