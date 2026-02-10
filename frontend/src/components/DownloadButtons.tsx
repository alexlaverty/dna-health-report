import { getReportUrl } from '../api/client';

interface Props {
  jobId: string;
}

export function DownloadButtons({ jobId }: Props) {
  const reports = [
    {
      type: 'genetic' as const,
      label: 'Genetic Health Report',
      description: 'Full lifestyle/health genetics analysis with clinical context',
    },
    {
      type: 'disease' as const,
      label: 'Disease Risk Report',
      description: 'ClinVar pathogenic variants, carrier status, risk factors',
    },
    {
      type: 'protocol' as const,
      label: 'Health Protocol',
      description: 'Actionable supplement, diet, and lifestyle recommendations',
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600 mb-4">
        Download the raw markdown reports for offline reference or sharing with
        healthcare providers.
      </p>

      {reports.map((r) => (
        <a
          key={r.type}
          href={getReportUrl(jobId, r.type)}
          download
          className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors group"
        >
          <div>
            <div className="font-medium text-gray-900 group-hover:text-blue-700">
              {r.label}
            </div>
            <div className="text-sm text-gray-500">{r.description}</div>
          </div>
          <svg
            className="h-5 w-5 text-gray-400 group-hover:text-blue-600 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
            />
          </svg>
        </a>
      ))}
    </div>
  );
}
