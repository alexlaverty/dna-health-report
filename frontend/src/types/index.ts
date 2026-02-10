export interface JobStatus {
  id: string;
  status:
    | 'pending'
    | 'parsing_genome'
    | 'loading_pharmgkb'
    | 'analyzing_lifestyle'
    | 'scanning_clinvar'
    | 'generating_reports'
    | 'complete'
    | 'failed';
  progress: number;
  step_detail: string;
  snp_count: number;
  error?: string;
}

export interface LifestyleFinding {
  rsid: string;
  gene: string;
  category: string;
  genotype: string;
  status: string;
  description: string;
  magnitude: number;
  note: string;
  mechanism?: string;
  implications: string[];
  actions: string[];
  interactions: string[];
  pathways: string[];
}

export interface PharmGKBFinding {
  rsid: string;
  gene: string;
  drugs: string;
  genotype: string;
  annotation: string;
  level: string;
  category: string;
}

export interface DiseaseFinding {
  chromosome: string;
  position: string;
  rsid: string;
  gene: string;
  ref: string;
  alt: string;
  user_genotype: string;
  is_homozygous: boolean;
  is_heterozygous: boolean;
  clinical_significance: string;
  review_status: string;
  gold_stars: number;
  traits: string;
  inheritance: string;
  zygosity_status?: string;
  zygosity_description?: string;
  hgvs_p: string;
  hgvs_c: string;
  molecular_consequence: string;
  xrefs: string;
}

export interface DiseaseResults {
  pathogenic: DiseaseFinding[];
  likely_pathogenic: DiseaseFinding[];
  risk_factor: DiseaseFinding[];
  drug_response: DiseaseFinding[];
  protective: DiseaseFinding[];
  other_significant: DiseaseFinding[];
  stats: Record<string, number>;
}

export interface ProtocolDiseaseItem {
  gene: string;
  condition: string;
  gold_stars: number;
  genotype: string;
  zygosity_status: string;
}

export interface Supplement {
  name: string;
  dose: string;
  reason: string;
  notes: string;
}

export interface CarrierNote {
  gene: string;
  note: string;
}

export interface ProtocolData {
  high_impact_lifestyle: { gene: string; category: string; description: string }[];
  affected: ProtocolDiseaseItem[];
  carriers: ProtocolDiseaseItem[];
  het_unknown: ProtocolDiseaseItem[];
  supplements: Supplement[];
  dietary: string[];
  lifestyle: string[];
  monitoring: string[];
  pharmgkb_level1: PharmGKBFinding[];
  pharmgkb_level2: PharmGKBFinding[];
  carrier_notes: CarrierNote[];
  risk_conditions: Record<string, string[]>;
  protective: { gene: string; condition: string }[];
}

export interface HistoryEntry {
  job_id: string;
  subject_name?: string;
  created_at: string;
  completed_at: string;
  snp_count: number;
}

export interface AnalysisResults {
  subject_name?: string;
  summary: {
    total_snps: number;
    analyzed_snps: number;
    high_impact: number;
    moderate_impact: number;
    low_impact: number;
  };
  lifestyle_findings: LifestyleFinding[];
  pharmgkb_findings: PharmGKBFinding[];
  disease?: DiseaseResults;
  categories: string[];
  pathways: Record<string, string[]>;
  protocol?: ProtocolData;
}
