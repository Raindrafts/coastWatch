// In-process port of the FastAPI keyword classifier (apps/ai/main.py).
// Used whenever the Python AI service is unreachable (e.g. on Netlify), so
// every report still receives an explainable classification.
import { AIHazardType } from '@coastwatch/contracts';

export const CLASSIFIER_VERSION = '0.1.0-keyword-heuristics';

const HAZARD_KEYWORDS: Record<string, string[]> = {
  coastal_flooding: [
    'flood', 'flooding', 'submerged', 'high tide', 'water surge', 'overflow', 'inundation', 'water level rising'
  ],
  high_waves: [
    'high wave', 'rough sea', 'heavy surf', 'swell', 'breakers', 'tsunami', 'dangerous wave', 'giant waves'
  ],
  oil_spill: [
    'oil spill', 'petroleum', 'slick', 'crude oil', 'fuel leak', 'tar balls', 'chemical sheen'
  ],
  coastal_erosion: [
    'erosion', 'cliff collapse', 'sand washing away', 'beach loss', 'rockfall', 'shoreline retreat'
  ],
  marine_debris: [
    'debris', 'plastic waste', 'ghost net', 'garbage on beach', 'trash', 'discarded fishing gear', 'rubbish'
  ]
};

export interface ClassificationResult {
  hazardType: AIHazardType;
  confidence: number;
  keywords: string[];
  explanation: string;
  needsReview: boolean;
  modelVersion: string;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function classifyHazard(rawText: string): ClassificationResult {
  const text = rawText.toLowerCase();

  const matches = Object.entries(HAZARD_KEYWORDS)
    .map(([hazard, words]) => ({
      hazard,
      found: words.filter(kw => new RegExp(`\\b${escapeRegex(kw)}\\b`).test(text))
    }))
    .filter(m => m.found.length > 0)
    .sort((a, b) => b.found.length - a.found.length);

  if (matches.length === 0) {
    return {
      hazardType: 'unknown',
      confidence: 0.1,
      keywords: [],
      explanation: 'No matching coastal hazard signals detected in report description.',
      needsReview: true,
      modelVersion: CLASSIFIER_VERSION
    };
  }

  const best = matches[0];
  const confidence = Math.min(0.95, 0.6 + (best.found.length - 1) * 0.15);
  const ambiguous = matches.length > 1 && matches[0].found.length === matches[1].found.length;

  return {
    hazardType: best.hazard as AIHazardType,
    confidence: Math.round(confidence * 100) / 100,
    keywords: best.found,
    explanation: ambiguous
      ? `Ambiguous content: signals match both ${matches[0].hazard} and ${matches[1].hazard}.`
      : `Detected ${best.hazard.replace('_', ' ')} based on matching terms: ${best.found.join(', ')}.`,
    needsReview: ambiguous || confidence < 0.75,
    modelVersion: CLASSIFIER_VERSION
  };
}
