import { useMemo } from 'react';
import { CategoryAccordion } from './CategoryAccordion';
import { GoldStarRating } from './GoldStarRating';
import type { AnalysisResults, DiseaseFinding } from '../types';

interface Props {
  results: AnalysisResults;
}

function SummaryCard({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <div className={`rounded-lg p-3 ${color}`}>
      <div className="text-2xl font-bold">{count}</div>
      <div className="text-sm">{label}</div>
    </div>
  );
}

function DiseaseRow({ finding }: { finding: DiseaseFinding }) {
  const firstTrait = finding.traits
    ? finding.traits.split(';')[0].trim()
    : 'Unknown';

  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-gray-100 last:border-0">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-gray-900">
            {finding.gene || 'Unknown gene'}
          </span>
          <span className="text-xs text-gray-400 font-mono">{finding.rsid}</span>
          {finding.zygosity_status && (
            <span
              className={`text-xs rounded px-1.5 py-0.5 font-semibold ${
                finding.zygosity_status === 'AFFECTED'
                  ? 'bg-red-100 text-red-800'
                  : finding.zygosity_status === 'CARRIER'
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-gray-100 text-gray-700'
              }`}
            >
              {finding.zygosity_status}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-600 mt-0.5">{firstTrait}</p>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
          <span>
            Genotype:{' '}
            <code className="bg-gray-100 px-1 rounded font-bold">
              {finding.user_genotype}
            </code>
          </span>
          <span>
            {finding.is_homozygous ? 'Homozygous' : 'Heterozygous'}
          </span>
          {finding.inheritance && (
            <span className="text-gray-400">{finding.inheritance}</span>
          )}
        </div>
      </div>
      <GoldStarRating stars={finding.gold_stars} />
    </div>
  );
}

export function DiseaseRiskTab({ results }: Props) {
  const disease = results.disease;

  const classified = useMemo(() => {
    if (!disease) return { affected: [], carriers: [], hetUnknown: [] };

    const affected: DiseaseFinding[] = [];
    const carriers: DiseaseFinding[] = [];
    const hetUnknown: DiseaseFinding[] = [];

    for (const f of [
      ...disease.pathogenic,
      ...disease.likely_pathogenic,
    ]) {
      if (f.zygosity_status === 'AFFECTED') affected.push(f);
      else if (f.zygosity_status === 'CARRIER') carriers.push(f);
      else hetUnknown.push(f);
    }

    // Sort by gold_stars descending
    const sort = (a: DiseaseFinding, b: DiseaseFinding) =>
      b.gold_stars - a.gold_stars || (a.gene || '').localeCompare(b.gene || '');
    affected.sort(sort);
    carriers.sort(sort);
    hetUnknown.sort(sort);

    return { affected, carriers, hetUnknown };
  }, [disease]);

  if (!disease) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>ClinVar disease analysis was not run.</p>
        <p className="text-sm mt-1">
          Make sure clinvar_alleles.tsv is present in the data directory.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        <SummaryCard
          label="Pathogenic"
          count={classified.affected.length}
          color="bg-red-50 text-red-800"
        />
        <SummaryCard
          label="Carrier"
          count={classified.carriers.length}
          color="bg-orange-50 text-orange-800"
        />
        <SummaryCard
          label="Risk Factors"
          count={disease.risk_factor.length}
          color="bg-blue-50 text-blue-800"
        />
        <SummaryCard
          label="Drug Response"
          count={disease.drug_response.length}
          color="bg-purple-50 text-purple-800"
        />
        <SummaryCard
          label="Protective"
          count={disease.protective.length}
          color="bg-green-50 text-green-800"
        />
      </div>

      <div className="space-y-3">
        {classified.affected.length > 0 && (
          <CategoryAccordion
            title="Pathogenic - Affected Status"
            count={classified.affected.length}
            defaultOpen
          >
            {classified.affected.map((f, i) => (
              <DiseaseRow key={i} finding={f} />
            ))}
          </CategoryAccordion>
        )}

        {classified.carriers.length > 0 && (
          <CategoryAccordion
            title="Carrier Status (Recessive)"
            count={classified.carriers.length}
            defaultOpen
          >
            <p className="text-sm text-gray-500 mb-2">
              Carrier only - no personal symptoms expected, but reproductive
              implications.
            </p>
            {classified.carriers.map((f, i) => (
              <DiseaseRow key={i} finding={f} />
            ))}
          </CategoryAccordion>
        )}

        {classified.hetUnknown.length > 0 && (
          <CategoryAccordion
            title="Heterozygous - Inheritance Unclear"
            count={classified.hetUnknown.length}
          >
            {classified.hetUnknown.map((f, i) => (
              <DiseaseRow key={i} finding={f} />
            ))}
          </CategoryAccordion>
        )}

        {disease.risk_factor.length > 0 && (
          <CategoryAccordion
            title="Risk Factors"
            count={disease.risk_factor.length}
          >
            {disease.risk_factor
              .sort((a, b) => b.gold_stars - a.gold_stars)
              .slice(0, 50)
              .map((f, i) => (
                <DiseaseRow key={i} finding={f} />
              ))}
            {disease.risk_factor.length > 50 && (
              <p className="text-xs text-gray-400 pt-2">
                Showing 50 of {disease.risk_factor.length} risk factors.
              </p>
            )}
          </CategoryAccordion>
        )}

        {disease.drug_response.length > 0 && (
          <CategoryAccordion
            title="Drug Response Variants"
            count={disease.drug_response.length}
          >
            {disease.drug_response
              .sort((a, b) => b.gold_stars - a.gold_stars)
              .slice(0, 30)
              .map((f, i) => (
                <DiseaseRow key={i} finding={f} />
              ))}
          </CategoryAccordion>
        )}

        {disease.protective.length > 0 && (
          <CategoryAccordion
            title="Protective Variants"
            count={disease.protective.length}
          >
            {disease.protective.map((f, i) => (
              <DiseaseRow key={i} finding={f} />
            ))}
          </CategoryAccordion>
        )}
      </div>

      {/* Stats */}
      <div className="mt-6 text-xs text-gray-400 text-center">
        ClinVar entries scanned: {disease.stats.total_clinvar?.toLocaleString()}{' '}
        | Matched: {disease.stats.matched?.toLocaleString()}
      </div>
    </div>
  );
}
