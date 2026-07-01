import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { cleanInput } from '@/utils/myanmarNormalize';

export interface SearchOptions {
  type: 'name' | 'seat';
  term: string;
  region: string;
  gender: string;
  distinctionCount: string;
  distinctionSubjects: string[];
}

export interface StudentResult {
  region: string;
  seat_prefix: string;
  seat_number: string;
  student_name: string;
  distinctions: string[] | null;
}

export function useStudentSearch() {
  const [results, setResults] = useState<StudentResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (options: SearchOptions, page: number = 1, limit: number = 15) => {
    const cleanTerm = cleanInput(options.term);

    // Clear results and stop if the search term is empty
    if (!cleanTerm) {
      setResults([]);
      setTotalCount(0);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Direct Supabase Query (Production / Online Mode via free HTTPS RPC)
      if (supabase) {
        const { data, error: sbError } = await supabase.rpc('search_exam_results', {
          p_type: options.type,
          p_term: cleanTerm,
          p_region: options.region,
          p_gender: options.gender,
          p_distinction_count: options.distinctionCount === 'any' ? null : parseInt(options.distinctionCount),
          p_distinction_subjects: options.distinctionSubjects,
          p_page: page,
          p_limit: limit
        });

        if (sbError) {
          throw new Error(sbError.message);
        }

        const rawData = (data as any[]) || [];
        const total = rawData.length > 0 ? rawData[0].total_count : 0;
        const formatted = rawData.map(({ total_count, ...rest }) => rest);

        setResults(formatted as StudentResult[]);
        setTotalCount(total);
      } else {
        // 2. Offline Fallback (Local Development Mode via local API route)
        const queryParams = new URLSearchParams({
          type: options.type,
          term: cleanTerm,
          region: options.region,
          gender: options.gender,
          distinctionCount: options.distinctionCount,
          distinctionSubjects: options.distinctionSubjects.join(','),
          page: page.toString(),
          limit: limit.toString(),
        });

        const response = await fetch(`/api/search?${queryParams.toString()}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to fetch search results from server.');
        }

        setResults((data.results as StudentResult[]) || []);
        setTotalCount(data.totalCount || 0);
      }
    } catch (err: any) {
      console.error('Search hook error:', err);
      setError(err.message || 'An error occurred during search.');
      setResults([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, totalCount, loading, error, search };
}
