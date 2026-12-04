import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEMO_SAMPLE_OFFERS, runLocalDemoAnalysis } from '@/services/demoAnalyzer';

describe('Local Heuristic Demo Mode & Modular Fallback', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/supabase');
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('scores the High-Risk Scam Sample accurately in local demo mode with verified excerpts', () => {
    const highRisk = DEMO_SAMPLE_OFFERS.find((s) => s.id === 'high-risk')!;
    const result = runLocalDemoAnalysis(highRisk.text, 'text');

    expect(result.analysis_mode).toBe('local-demo');
    expect(result.risk_level).toBe('High Risk');
    expect(result.risk_score).toBeGreaterThanOrEqual(60);
    expect(result.critical_warnings.length).toBeGreaterThanOrEqual(2);
    expect(result.flags.length).toBeGreaterThanOrEqual(5);
  });

  it('scores the Standard Offer Sample as Low Observed Risk without false positives', () => {
    const lowRisk = DEMO_SAMPLE_OFFERS.find((s) => s.id === 'low-risk')!;
    const result = runLocalDemoAnalysis(lowRisk.text, 'text');

    expect(result.analysis_mode).toBe('local-demo');
    expect(result.risk_level).toBe('Low Observed Risk');
    expect(result.risk_score).toBe(0);
    expect(result.critical_warnings).toHaveLength(0);
  });

  it('falls back seamlessly to local demo mode when analyze-offer Edge Function returns 404', async () => {
    vi.doMock('@/lib/supabase', () => ({
      isSupabaseConfigured: true,
      supabaseConfig: {
        url: 'https://example-project.supabase.co',
        anonKey: 'sb_publishable_demo',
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
        status: 404,
        json: async () => ({ code: 'NOT_FOUND', message: 'Requested function was not found' }),
      })
    );

    const { analyzeOffer } = await import('@/services/analysisService');
    const result = await analyzeOffer(DEMO_SAMPLE_OFFERS[0].text, 'text');

    expect(result.analysis_mode).toBe('local-demo');
    expect(result.risk_level).toBe('High Risk');
  });
});

