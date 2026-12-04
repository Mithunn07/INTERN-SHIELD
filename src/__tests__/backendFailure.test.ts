import { afterEach, describe, expect, it, vi } from 'vitest';

describe('11. Backend & Gemini API Failure Handling', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/supabase');
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('throws an explicit error when Supabase credentials are unavailable instead of simulating analysis', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');

    const { analyzeOfferWithBackend } = await import('@/services/analysisService');

    await expect(
      analyzeOfferWithBackend(
        'Congratulations! You have been selected for an internship at ExampleCorp with a monthly stipend.',
        'text'
      )
    ).rejects.toThrow(/Supabase credentials/i);
  });

  it('surfaces backend 503 Gemini failure cleanly without inventing results', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example-project.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-anon-key-placeholder');

    vi.doMock('@/lib/supabase', () => ({
      isSupabaseConfigured: true,
      supabaseConfig: {
        url: 'https://example-project.supabase.co',
        anonKey: 'public-anon-key-placeholder',
      },
      getSupabaseClient: () => ({
        auth: {
          getSession: async () => ({ data: { session: null } }),
        },
      }),
    }));

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({
          error: 'Gemini API key is not configured on the backend.',
        }),
      })
    );

    const { analyzeOfferWithBackend } = await import('@/services/analysisService');

    await expect(
      analyzeOfferWithBackend(
        'Congratulations! You have been selected for an internship at ExampleCorp with a monthly stipend.',
        'text'
      )
    ).rejects.toThrow(/Gemini API key is not configured/i);
  });
});
