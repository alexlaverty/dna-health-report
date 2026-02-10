import { useState, useEffect } from 'react';
import { getJobStatus } from '../api/client';
import type { JobStatus } from '../types';

export function useJobStatus(jobId: string | undefined) {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;

    let active = true;

    const poll = setInterval(async () => {
      try {
        const s = await getJobStatus(jobId);
        if (!active) return;
        setStatus(s);
        if (s.status === 'complete' || s.status === 'failed') {
          clearInterval(poll);
        }
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Failed to fetch status');
        clearInterval(poll);
      }
    }, 1500);

    // Fetch immediately
    getJobStatus(jobId)
      .then((s) => active && setStatus(s))
      .catch((e) =>
        active && setError(e instanceof Error ? e.message : 'Failed to fetch status')
      );

    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [jobId]);

  return { status, error };
}
