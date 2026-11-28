export type DosageForm = 
  | 'TABLET' 
  | 'CAPSULE' 
  | 'SYRUP' 
  | 'INJECTION' 
  | 'OINTMENT' 
  | 'INHALER' 
  | 'DROPS' 
  | 'RESPULES';

export type DrugSchedule = 'OTC' | 'SCHEDULE_H' | 'SCHEDULE_H1' | 'SCHEDULE_X';

export interface MedicineProduct {
  id: string;
  brandName: string;
  brandNameHi?: string;
  brandNameGu?: string;
  genericComposition: string;
  genericCompositionHi?: string;
  genericCompositionGu?: string;
  strength: string;
  dosageForm: DosageForm;
  packSize: string;
  unitsPerPack: number;
  mrp: number;
  discountedPrice?: number;
  manufacturer: string;
  barcode: string;
  rxRequired: boolean;
  schedule: DrugSchedule;
  isDpcoCapped: boolean;
  dpcoCeilingPrice?: number;
  storageConditions: string;
  therapeuticCategory: string;
  description: string;
  searchKeywords?: string[];
  transliterations?: string[];
}

export type SuggestionType = 'EXACT' | 'COMPOSITION' | 'ALTERNATIVE';

export interface SearchSuggestionItem {
  medicine: MedicineProduct;
  type: SuggestionType;
  matchField: 'brand' | 'generic' | 'strength' | 'barcode' | 'manufacturer';
  matchedText: string;
  similarityScore: number;
}

export interface GroupedSuggestions {
  exactMatches: SearchSuggestionItem[];
  compositionMatches: SearchSuggestionItem[];
  alternatives: SearchSuggestionItem[];
  totalCount: number;
}

export interface SearchFilters {
  dosageForms?: DosageForm[];
  rxRequired?: boolean;
  schedule?: DrugSchedule[];
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  manufacturer?: string[];
}

export type SortOption = 
  | 'RELEVANCE' 
  | 'PRICE_ASC' 
  | 'PRICE_DESC' 
  | 'NAME_ASC';

export interface ComparisonComparisonItem {
  product: MedicineProduct;
  normalizedPricePerUnit: number;
}

export interface ComparisonAnalysis {
  items: ComparisonComparisonItem[];
  sameSalt: boolean;
  sameStrength: boolean;
  sameFormulation: boolean;
  warnings: string[];
  priceDiffPercent?: number;
  cheapestProductId?: string;
}
