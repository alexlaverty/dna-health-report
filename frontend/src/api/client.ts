import type { JobStatus, AnalysisResults, HistoryEntry } from '../types';

const BASE = '/api';

export async function uploadGenome(
  file: File,
  subjectName?: string
): Promise<{ job_id: string }> {
  const form = new FormData();
  form.append('genome', file);
  if (subjectName) form.append('subject_name', subjectName);

  const res = await fetch(`${BASE}/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'Upload failed');
  }
  return res.json();
}

export async function getJobStatus(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${BASE}/jobs/${jobId}`);
  if (!res.ok) throw new Error('Job not found');
  return res.json();
}

export async function getResults(jobId: string): Promise<AnalysisResults> {
  const res = await fetch(`${BASE}/results/${jobId}`);
  if (!res.ok) throw new Error('Results not found');
  return res.json();
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const res = await fetch(`${BASE}/history`);
  if (!res.ok) return [];
  return res.json();
}

export function getReportUrl(
  jobId: string,
  report: 'genetic' | 'disease' | 'protocol'
): string {
  return `${BASE}/reports/${jobId}/${report}`;
}
