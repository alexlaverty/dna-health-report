import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useJobStatus } from '../hooks/useJobStatus';

const STEP_LABELS: Record<string, string> = {
  pending: 'Preparing...',
  parsing_genome: 'Parsing genome file',
  loading_pharmgkb: 'Loading drug interaction database',
  analyzing_lifestyle: 'Analyzing lifestyle & health variants',
  scanning_clinvar: 'Scanning ClinVar disease database',
  generating_reports: 'Generating reports',
  complete: 'Complete!',
  failed: 'Failed',
};

export function ProgressPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { status, error } = useJobStatus(jobId);

  useEffect(() => {
    if (status?.status === 'complete') {
      const timer = setTimeout(() => navigate(`/dashboard/${jobId}`), 800);
      return () => clearTimeout(timer);
    }
  }, [status?.status, jobId, navigate]);

  const progressPct = Math.round((status?.progress ?? 0) * 100);
  const stepLabel = status ? STEP_LABELS[status.status] || status.status : 'Connecting...';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Analyzing Your Genome
          </h1>
          {status?.snp_count ? (
            <p className="mt-1 text-sm text-gray-500">
              {status.snp_count.toLocaleString()} SNPs loaded
            </p>
          ) : null}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {/* Progress bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">{stepLabel}</span>
              <span className="text-gray-500">{progressPct}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  status?.status === 'failed'
                    ? 'bg-red-500'
                    : status?.status === 'complete'
                      ? 'bg-green-500'
                      : 'bg-blue-600'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Step detail */}
          {status?.step_detail && (
            <p className="text-sm text-gray-500 text-center">
              {status.step_detail}
            </p>
          )}

          {/* Error state */}
          {(status?.status === 'failed' || error) && (
            <div className="mt-4">
              <div className="rounded-md bg-red-50 p-3 mb-3">
                <p className="text-sm text-red-700">
                  {status?.error || error || 'An error occurred'}
                </p>
              </div>
              <button
                onClick={() => navigate('/')}
                className="w-full rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Pipeline steps */}
          <div className="mt-6 space-y-2">
            {Object.entries(STEP_LABELS)
              .filter(([key]) => key !== 'complete' && key !== 'failed')
              .map(([key, label]) => {
                const statusOrder = [
                  'pending',
                  'parsing_genome',
                  'loading_pharmgkb',
                  'analyzing_lifestyle',
                  'scanning_clinvar',
                  'generating_reports',
                ];
                const currentIdx = statusOrder.indexOf(status?.status ?? '');
                const stepIdx = statusOrder.indexOf(key);
                const isDone = currentIdx > stepIdx || status?.status === 'complete';
                const isActive = currentIdx === stepIdx;

                return (
                  <div key={key} className="flex items-center gap-2 text-sm">
                    {isDone ? (
                      <svg className="h-4 w-4 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    ) : isActive ? (
                      <div className="h-4 w-4 shrink-0 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                    ) : (
                      <div className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300" />
                    )}
                    <span
                      className={
                        isDone
                          ? 'text-green-700'
                          : isActive
                            ? 'text-blue-700 font-medium'
                            : 'text-gray-400'
                      }
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
