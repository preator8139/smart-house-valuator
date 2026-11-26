import { PropertyInput, ValuationResult } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

interface ApiPrediction {
  prediction: number;
  low_estimate: number;
  high_estimate: number;
  price_per_sqft: number;
  algorithm: string;
  validation_rmse: number;
}

function coreFeatures(input: PropertyInput) {
  return {
    OverallQual: input.OverallQual,
    GrLivArea: input.GrLivArea,
    GarageCars: input.GarageCars,
    TotalBsmtSF: input.TotalBsmtSF,
    Neighborhood: input.Neighborhood,
  };
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Backend request failed (${response.status})`);
  return data as T;
}

export async function predictProperty(input: PropertyInput): Promise<ValuationResult> {
  const data = await postJson<ApiPrediction>('/predict', coreFeatures(input));
  return {
    predictedPrice: data.prediction,
    core5Price: data.prediction,
    extendedAdjustment: 0,
    lowEstimate: data.low_estimate,
    highEstimate: data.high_estimate,
    pricePerSqFt: data.price_per_sqft,
    totalFinishedArea: input.GrLivArea,
    mode: 'core5',
    drivers: [],
  };
}

export async function predictBatch(inputs: PropertyInput[]): Promise<number[]> {
  const data = await postJson<{ predictions: number[] }>('/predict/batch', {
    records: inputs.map(coreFeatures),
  });
  return data.predictions;
}
