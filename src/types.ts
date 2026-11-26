export type NavSection =
  | 'overview'
  | 'valuation'
  | 'test-lab'
  | 'history';

export type ValuationMode = 'extended' | 'core5';

export type KitchenQuality = 'Ex' | 'Gd' | 'TA' | 'Fa';
export type BuildingType = '1Fam' | 'TwnhsE' | 'Twnhs' | 'Duplex' | '2fmCon';
export type HouseStyle = '1Story' | '2Story' | '1.5Fin' | 'SLvl' | 'SFoyer';

export interface PropertyInput {
  // Core 5 Kaggle ML model features (exact schema of best_model.joblib)
  OverallQual: number;
  GrLivArea: number;
  GarageCars: number;
  TotalBsmtSF: number;
  Neighborhood: string;

  // Extended Real Estate Property Details
  BedroomAbvGr: number;
  FullBath: number;
  HalfBath: number;
  LotArea: number;
  YearBuilt: number;
  YearRemodAdd: number;
  Fireplaces: number;
  KitchenQual: KitchenQuality;
  CentralAir: 'Y' | 'N';
  BldgType: BuildingType;
  HouseStyle: HouseStyle;
  WoodDeckSF: number;
  OpenPorchSF: number;
}

export interface ValueDriver {
  label: string;
  impactUsd: number;
  category: 'core' | 'extended';
}

export interface ValuationResult {
  predictedPrice: number;
  core5Price: number;
  extendedAdjustment: number;
  lowEstimate: number;
  highEstimate: number;
  pricePerSqFt: number;
  totalFinishedArea: number;
  mode: ValuationMode;
  drivers: ValueDriver[];
}

export interface PredictionRecord {
  id: string;
  createdAt: string;
  createdDisplay: string;
  input: PropertyInput;
  result: ValuationResult;
  label?: string;
}

export interface NeighborhoodMeta {
  code: string;
  name: string;
  tier: 'Premier' | 'Upper-Mid' | 'Established' | 'Value';
  medianPrice: number;
  meanPrice: number;
  medianSqFt: number;
  medianQuality: number;
  medianLotArea: number;
  medianYearBuilt: number;
  salesCount: number;
  logEffect: number;
  summary: string;
}

export interface TrainingProperty {
  Id: number;
  OverallQual: number;
  GrLivArea: number;
  GarageCars: number;
  TotalBsmtSF: number;
  Neighborhood: string;
  BedroomAbvGr: number;
  FullBath: number;
  HalfBath: number;
  LotArea: number;
  YearBuilt: number;
  YearRemodAdd: number;
  Fireplaces: number;
  KitchenQual: KitchenQuality;
  CentralAir: 'Y' | 'N';
  SalePrice: number;
}

export interface TestPropertyRow {
  _rowId: string;
  Id: number;
  Neighborhood: string;
  OverallQual: number | null;
  GrLivArea: number | null;
  TotalBsmtSF: number | null;
  GarageCars: number | null;
  BedroomAbvGr: number | null;
  FullBath: number | null;
  HalfBath: number | null;
  LotArea: number | null;
  YearBuilt: number | null;
  YearRemodAdd: number | null;
  Fireplaces: number | null;
  KitchenQual: string;
  CentralAir: string;
  BldgType: string;
  HouseStyle: string;
  WoodDeckSF: number | null;
  OpenPorchSF: number | null;
  predictedPrice?: number | null;
  _modified?: boolean;
  _extraColumns?: Record<string, string>;
}

export interface AuditSummary {
  totalRows: number;
  missingCellCount: number;
  missingByColumn: Record<string, number>;
  invalidNeighborhoodRows: number;
  outlierRows: number;
  cleanRowCount: number;
}

export interface AppSettings {
  animateCounter: boolean;
  showFullNeighborhoodNames: boolean;
  defaultValuationMode: ValuationMode;
  defaultDownPaymentPct: number;
  defaultInterestRate: number;
  defaultLoanTermYears: number;
  defaultPropertyTaxRate: number;
}
