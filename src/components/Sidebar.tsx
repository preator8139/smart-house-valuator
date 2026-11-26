import {
  Building2,
  Calculator,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  historyCount: number;
  testRowCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'valuation', label: 'Property Valuation', icon: Calculator },
  { id: 'test-lab', label: 'Test Data Lab', icon: FileSpreadsheet },
  { id: 'history', label: 'Prediction History', icon: Clock },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  historyCount,
  testRowCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-neutral-200 text-[#111318]">
      {/* Minimal Brand Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111318] text-white">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-[#111318] truncate">
              Smart House Valuator
            </div>
            <div className="text-[11px] text-neutral-500 truncate">
              Ames Housing · USD
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Focused 4-Item Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#E5C57B]' : 'text-neutral-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'history' && historyCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-neutral-300' : 'text-neutral-400'
                  }`}
                >
                  {historyCount}
                </span>
              )}
              {item.id === 'test-lab' && testRowCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-neutral-300' : 'text-neutral-400'
                  }`}
                >
                  {testRowCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer Summary */}
      <div className="px-6 py-4 border-t border-neutral-200/80 text-xs text-neutral-500 space-y-2">
        <div className="flex items-center justify-between">
          <span>Model Engine</span>
          <span className="font-medium text-emerald-700">Ready</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Ames Dataset</span>
          <span className="font-mono tabular-nums text-neutral-800">1,460 sales</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Target Currency</span>
          <span className="font-mono text-neutral-800">USD ($)</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-neutral-950/35 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
