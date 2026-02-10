import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getResults } from '../api/client';
import { LifestyleTab } from '../components/LifestyleTab';
import { DiseaseRiskTab } from '../components/DiseaseRiskTab';
import { ProtocolTab } from '../components/ProtocolTab';
import { DownloadButtons } from '../components/DownloadButtons';
import type { AnalysisResults } from '../types';

const TABS = [
  { key: 'lifestyle', label: 'Lifestyle & Health' },
  { key: 'disease', label: 'Disease Risk' },
  { key: 'protocol', label: 'Protocol' },
  { key: 'downloads', label: 'Downloads' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function DashboardPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [results, setResults] = useState<AnalysisResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('lifestyle');

  useEffect(() => {
    if (!jobId) return;
    getResults(jobId)
      .then(setResults)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load results'));
  }, [jobId]);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
          >
            Back to Upload
          </button>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 mx-auto rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <p className="mt-3 text-gray-500">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Genetic Health Report
              </h1>
              {results.subject_name && (
                <p className="text-sm text-gray-500">{results.subject_name}</p>
              )}
            </div>
            <button
              onClick={() => navigate('/')}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              New Analysis
            </button>
          </div>

          {/* Summary bar */}
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <span className="text-gray-600">
              <span className="font-semibold">
                {results.summary.total_snps.toLocaleString()}
              </span>{' '}
              SNPs
            </span>
            <span className="text-gray-600">
              <span className="font-semibold">
                {results.summary.analyzed_snps}
              </span>{' '}
              analyzed
            </span>
            {results.summary.high_impact > 0 && (
              <span className="text-red-600 font-medium">
                {results.summary.high_impact} high impact
              </span>
            )}
            {results.summary.moderate_impact > 0 && (
              <span className="text-amber-600">
                {results.summary.moderate_impact} moderate
              </span>
            )}
            <span className="text-gray-500">
              {results.pharmgkb_findings.length} drug interactions
            </span>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4">
          <nav className="flex gap-6" aria-label="Tabs">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab content */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'lifestyle' && <LifestyleTab results={results} />}
        {activeTab === 'disease' && <DiseaseRiskTab results={results} />}
        {activeTab === 'protocol' && <ProtocolTab results={results} />}
        {activeTab === 'downloads' && <DownloadButtons jobId={jobId!} />}
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-6 text-center text-xs text-gray-400">
        For informational purposes only. Not a clinical diagnosis.
      </footer>
    </div>
  );
}
