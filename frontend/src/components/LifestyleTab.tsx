import { useState, useMemo } from 'react';
import { SearchFilter } from './SearchFilter';
import { CategoryAccordion } from './CategoryAccordion';
import { FindingCard } from './FindingCard';
import type { AnalysisResults } from '../types';

interface Props {
  results: AnalysisResults;
}

export function LifestyleTab({ results }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [magnitudeFilter, setMagnitudeFilter] = useState('all');

  const filtered = useMemo(() => {
    let findings = results.lifestyle_findings;

    if (search) {
      const q = search.toLowerCase();
      findings = findings.filter(
        (f) =>
          f.gene.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.rsid.toLowerCase().includes(q)
      );
    }

    if (category) {
      findings = findings.filter((f) => f.category === category);
    }

    if (magnitudeFilter === 'high') {
      findings = findings.filter((f) => f.magnitude >= 3);
    } else if (magnitudeFilter === 'moderate') {
      findings = findings.filter((f) => f.magnitude >= 2);
    }

    return findings;
  }, [results.lifestyle_findings, search, category, magnitudeFilter]);

  // Group by category
  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const f of filtered) {
      if (!map.has(f.category)) map.set(f.category, []);
      map.get(f.category)!.push(f);
    }
    // Sort categories, put those with higher max magnitude first
    return [...map.entries()].sort((a, b) => {
      const maxA = Math.max(...a[1].map((f) => f.magnitude));
      const maxB = Math.max(...b[1].map((f) => f.magnitude));
      return maxB - maxA;
    });
  }, [filtered]);

  return (
    <div>
      <SearchFilter
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        categories={results.categories}
        magnitudeFilter={magnitudeFilter}
        onMagnitudeChange={setMagnitudeFilter}
      />

      {filtered.length === 0 ? (
        <p className="text-gray-500 text-center py-8">
          No findings match your filters.
        </p>
      ) : (
        <div className="space-y-3">
          {grouped.map(([cat, findings]) => (
            <CategoryAccordion
              key={cat}
              title={cat}
              count={findings.length}
              defaultOpen={findings.some((f) => f.magnitude >= 3)}
            >
              {findings
                .sort((a, b) => b.magnitude - a.magnitude)
                .map((f) => (
                  <FindingCard key={f.rsid} finding={f} />
                ))}
            </CategoryAccordion>
          ))}
        </div>
      )}

      {/* PharmGKB section */}
      {results.pharmgkb_findings.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            Drug-Gene Interactions (PharmGKB)
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Level</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Gene</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Drug(s)</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Genotype</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Annotation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {results.pharmgkb_findings.map((f, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${
                          f.level.startsWith('1')
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {f.level}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium">{f.gene}</td>
                    <td className="px-3 py-2 max-w-[200px] truncate" title={f.drugs}>
                      {f.drugs}
                    </td>
                    <td className="px-3 py-2">
                      <code className="bg-gray-100 px-1 rounded text-xs">
                        {f.genotype}
                      </code>
                    </td>
                    <td className="px-3 py-2 max-w-[300px] text-gray-600 text-xs">
                      {f.annotation.length > 150
                        ? f.annotation.slice(0, 150) + '...'
                        : f.annotation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
