import { CategoryAccordion } from './CategoryAccordion';
import type { AnalysisResults } from '../types';

interface Props {
  results: AnalysisResults;
}

export function ProtocolTab({ results }: Props) {
  const protocol = results.protocol;

  if (!protocol) {
    return (
      <p className="text-center py-12 text-gray-500">
        Protocol data not available.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Executive Summary</h3>

        {protocol.high_impact_lifestyle.length > 0 && (
          <div className="mb-3">
            <h4 className="text-sm font-medium text-red-700 mb-1">
              High-Impact Findings
            </h4>
            <ul className="text-sm text-gray-700 space-y-0.5">
              {protocol.high_impact_lifestyle.map((f, i) => (
                <li key={i}>
                  <span className="font-medium">{f.gene}</span> ({f.category}):{' '}
                  {f.description}
                </li>
              ))}
            </ul>
          </div>
        )}

        {protocol.affected.length > 0 && (
          <div className="mb-2">
            <h4 className="text-sm font-medium text-red-700 mb-1">
              Affected Status
            </h4>
            <ul className="text-sm text-gray-700 space-y-0.5">
              {protocol.affected.map((f, i) => (
                <li key={i}>
                  <span className="font-medium">{f.gene}</span>: {f.condition}{' '}
                  ({f.gold_stars}/4 stars)
                </li>
              ))}
            </ul>
          </div>
        )}

        {protocol.carriers.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-orange-700 mb-1">
              Carrier Status
            </h4>
            <ul className="text-sm text-gray-700 space-y-0.5">
              {protocol.carriers.map((f, i) => (
                <li key={i}>
                  <span className="font-medium">{f.gene}</span>: {f.condition}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Supplements */}
      {protocol.supplements.length > 0 && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">
            Supplement Recommendations
          </h3>
          <p className="text-xs text-gray-500 mb-2 italic">
            Discuss with healthcare provider before starting any supplements.
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Supplement
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Dose
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Reason
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {protocol.supplements.map((s, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{s.name}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{s.dose}</td>
                    <td className="px-3 py-2 text-gray-600">{s.reason}</td>
                    <td className="px-3 py-2 text-gray-500 text-xs">
                      {s.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dietary */}
      {protocol.dietary.length > 0 && (
        <CategoryAccordion
          title="Dietary Recommendations"
          count={protocol.dietary.length}
          defaultOpen
        >
          <ul className="space-y-2">
            {protocol.dietary.map((d, i) => (
              <li key={i} className="text-sm text-gray-700">
                {d}
              </li>
            ))}
          </ul>
        </CategoryAccordion>
      )}

      {/* Lifestyle */}
      {protocol.lifestyle.length > 0 && (
        <CategoryAccordion
          title="Lifestyle Recommendations"
          count={protocol.lifestyle.length}
          defaultOpen
        >
          <ul className="space-y-2">
            {protocol.lifestyle.map((l, i) => (
              <li key={i} className="text-sm text-gray-700">
                {l}
              </li>
            ))}
          </ul>
        </CategoryAccordion>
      )}

      {/* Monitoring */}
      {protocol.monitoring.length > 0 && (
        <CategoryAccordion
          title="Monitoring Recommendations"
          count={protocol.monitoring.length}
          defaultOpen
        >
          <ul className="space-y-2">
            {protocol.monitoring.map((m, i) => (
              <li key={i} className="text-sm text-gray-700">
                {m}
              </li>
            ))}
          </ul>
        </CategoryAccordion>
      )}

      {/* Drug-Gene Interactions */}
      {(protocol.pharmgkb_level1.length > 0 ||
        protocol.pharmgkb_level2.length > 0) && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">
            Drug-Gene Interactions
          </h3>
          <p className="text-xs text-red-600 mb-3 font-medium">
            Share this section with prescribing physicians.
          </p>

          {protocol.pharmgkb_level1.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Level 1 - Clinical Guidelines Exist
              </h4>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                  <thead className="bg-blue-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-blue-800">
                        Gene
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-blue-800">
                        Level
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-blue-800">
                        Drug(s)
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-blue-800">
                        Genotype
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {protocol.pharmgkb_level1.map((f, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-medium">{f.gene}</td>
                        <td className="px-3 py-2">{f.level}</td>
                        <td className="px-3 py-2 max-w-[200px] truncate">
                          {f.drugs}
                        </td>
                        <td className="px-3 py-2">
                          <code className="bg-gray-100 px-1 rounded text-xs">
                            {f.genotype}
                          </code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {protocol.pharmgkb_level2.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Level 2 - Moderate Evidence
              </h4>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                  <thead className="bg-purple-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-purple-800">
                        Gene
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-purple-800">
                        Level
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-purple-800">
                        Drug(s)
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-purple-800">
                        Genotype
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {protocol.pharmgkb_level2.map((f, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-medium">{f.gene}</td>
                        <td className="px-3 py-2">{f.level}</td>
                        <td className="px-3 py-2 max-w-[200px] truncate">
                          {f.drugs}
                        </td>
                        <td className="px-3 py-2">
                          <code className="bg-gray-100 px-1 rounded text-xs">
                            {f.genotype}
                          </code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Carrier Notes */}
      {protocol.carrier_notes.length > 0 && (
        <CategoryAccordion
          title="Carrier Status Notes"
          count={protocol.carrier_notes.length}
          defaultOpen
        >
          {protocol.carrier_notes.map((cn, i) => (
            <div key={i} className="text-sm">
              <span className="font-medium text-gray-900">{cn.gene}: </span>
              <span className="text-gray-700">{cn.note}</span>
            </div>
          ))}
        </CategoryAccordion>
      )}

      {/* Risk Factor Summary */}
      {Object.keys(protocol.risk_conditions).length > 0 && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">
            Risk Factor Summary
          </h3>
          <p className="text-xs text-gray-500 mb-2 italic">
            These variants indicate increased susceptibility, not certainty of
            disease.
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Condition
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">
                    Genes Involved
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {Object.entries(protocol.risk_conditions)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([condition, genes]) => (
                    <tr key={condition}>
                      <td className="px-3 py-2 font-medium">{condition}</td>
                      <td className="px-3 py-2 text-gray-600">
                        {genes.join(', ')}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
        <p className="font-medium">Disclaimer</p>
        <p className="mt-1">
          This protocol synthesizes genetic findings for informational purposes
          only. It is NOT a clinical diagnosis or medical advice. Consult
          healthcare providers before making medical decisions.
        </p>
      </div>
    </div>
  );
}
