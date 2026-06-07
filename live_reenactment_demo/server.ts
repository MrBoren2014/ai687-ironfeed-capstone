import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateDemoCase } from './live_pipeline.ts';

const __filename = fileURLToPath(import.meta.url);
const DEMO_DIR = path.dirname(__filename);
const RESEARCH_ROOT = path.resolve(DEMO_DIR, '..');
const CASES_DIR = path.join(RESEARCH_ROOT, 'cases');
const PORT = Number(process.env.AI687_DEMO_PORT || process.env.PORT || 4177);

const allowedCases = new Set([
  'barcode_simply_asia_thai_peanut_noodle_0737628064502',
  'usda_chicken_rice_broccoli',
  'chain_mcdonalds_big_mac_image',
  'home_greek_yogurt_banana_oats_image',
  'ambig_unidentifiable_stew_image',
]);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Tiny by design: frozen images, one HTML page, one live API endpoint.
// No GemFit app routes are mounted in this package.
app.use('/cases', express.static(CASES_DIR, {
  etag: false,
  maxAge: 0,
}));
app.use(express.static(DEMO_DIR, {
  etag: false,
  maxAge: 0,
}));

app.get('/', (_req, res) => {
  res.sendFile(path.join(DEMO_DIR, 'ironfeed_demo_live.html'));
});

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    mode: 'live-ai687-demo',
    allowed_cases: Array.from(allowedCases),
  });
});

app.post('/api/run-case', async (req, res) => {
  const caseId = String(req.body?.caseId || '');
  const seed = Number(req.body?.seed || 1);
  if (!allowedCases.has(caseId)) {
    res.status(400).json({ error: `Case is not enabled for the live demo: ${caseId}` });
    return;
  }

  try {
    const payload = await evaluateDemoCase(caseId, Number.isFinite(seed) ? seed : 1);
    res.setHeader('Cache-Control', 'no-store');
    res.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({
      error: message,
      case_id: caseId,
      mode: 'live',
    });
  }
});

app.listen(PORT, () => {
  console.log(`[AI687 demo] http://localhost:${PORT}`);
  console.log('[AI687 demo] POST /api/run-case calls live Gemini/IronFeed pipelines');
});
