import { useState } from 'react';
import { MagnitudeBadge } from './MagnitudeBadge';
import type { LifestyleFinding } from '../types';

interface Props {
  finding: LifestyleFinding;
}

export function FindingCard({ finding }: Props) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails =
    finding.mechanism ||
    finding.implications.length > 0 ||
    finding.actions.length > 0;

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <MagnitudeBadge magnitude={finding.magnitude} />
            <span className="font-semibold text-gray-900">{finding.gene}</span>
            <span className="text-xs text-gray-400 font-mono">
              {finding.rsid}
            </span>
            <span className="text-xs text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
              {finding.category}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-sm">
            <span className="text-gray-500">Genotype:</span>
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-bold">
              {finding.genotype}
            </code>
            <span className="text-gray-400">|</span>
            <span className="text-gray-700">{finding.status}</span>
          </div>
          <p className="mt-1 text-sm text-gray-600">{finding.description}</p>
          {finding.note && (
            <p className="mt-1 text-xs text-gray-400 italic">{finding.note}</p>
          )}
        </div>

        {hasDetails && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="shrink-0 text-sm text-blue-600 hover:text-blue-800"
          >
            {expanded ? 'Less' : 'More'}
          </button>
        )}
      </div>

      {expanded && hasDetails && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-3 text-sm">
          {finding.mechanism && (
            <div>
              <h4 className="font-medium text-gray-700">Mechanism</h4>
              <p className="text-gray-600">{finding.mechanism}</p>
            </div>
          )}
          {finding.implications.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-700">Implications</h4>
              <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                {finding.implications.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          )}
          {finding.actions.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-700">Recommended Actions</h4>
              <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                {finding.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          {finding.interactions.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-700">Interactions</h4>
              <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                {finding.interactions.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {finding.pathways.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-gray-500 text-xs">Pathways:</span>
              {finding.pathways.map((p) => (
                <span
                  key={p}
                  className="text-xs bg-blue-50 text-blue-700 rounded px-1.5 py-0.5"
                >
                  {p}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
