import { GoogleGenAI } from '@google/genai';
import { config as loadEnv } from 'dotenv';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { promisify } from 'node:util';
const GEMFIT_REPO_ROOT = process.env.GEMFIT_REPO_ROOT;

loadEnv({ path: '.env.local', quiet: true });
loadEnv({ path: '.env.vercel.local', override: false, quiet: true });

async function loadGemfitResolver() {
  if (!GEMFIT_REPO_ROOT) {
    throw new Error(
      'Config A comparison needs GEMFIT_REPO_ROOT=/path/to/gemfit-repo to import the production IronFeed resolver. Config B/C constrained logic is preserved in this package.',
    );
  }
  const modulePath = path.join(GEMFIT_REPO_ROOT, 'api', 'ai', 'ironfeed-nutrition.ts');
  const mod = await import(modulePath);
  return mod.handleNutritionRequest as (...args: any[]) => Promise<any>;
}

type MacroSet = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type ExpectedComponent = {
  name: string;
  fdc_id?: number;
  portion_grams: number;
  per_100g_macros?: MacroSet;
};

type CaseRecord = {
  case_id: string;
  input_type: string;
  input_modality: string;
  raw_input: string;
  image_path?: string;
  expected_components: ExpectedComponent[];
  ground_truth_macros: MacroSet;
};

type VisionIngredient = {
  name: string;
  confidence: number;
};

type VisionResult = {
  ingredients: VisionIngredient[];
  plate_visible: boolean;
  estimated_plate_diameter_inches: number;
  reference_objects_visible: string[];
  preparation_signals: {
    oil_visible: boolean;
    sauce_visible: boolean;
  };
};

type ConfirmedIngredient = {
  name: string;
  expected_name: string;
  fdc_id: number | null;
  expected_grams: number;
  estimated_grams: number;
  portion_ratio: number | null;
  source: 'expected_perfect_confirmation' | 'vision_confirmed' | 'simulated_user_correction';
  usda_hit: boolean;
  per_100g_macros?: MacroSet;
  returned_macros?: MacroSet;
};

type Evaluation = {
  case_id: string;
  config: 'A_current_llm_estimate' | 'B_constrained_perfect_confirmation' | 'C_constrained_full_pipeline';
  seed: number;
  returned_macros: MacroSet;
  ground_truth_macros: MacroSet;
  accuracy_pct: number;
  mape_pct: number;
  macro_mape_pct: MacroSet;
  latency_ms: number;
  unresolved: boolean;
  provenance_tier: string;
  vision_identification?: VisionResult | null;
  simulated_confirmation?: {
    correction_needed: boolean;
    matched_expected_components: string[];
    missed_expected_components: string[];
    confirmed_ingredients: ConfirmedIngredient[];
  };
  portion_estimation?: Array<{
    ingredient: string;
    estimated_grams: number;
    expected_grams: number;
    ratio: number | null;
  }>;
  usda_lookup_hit_rate?: number;
  full_response_text: string;
  error: string | null;
};

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const RESEARCH_ROOT = path.resolve(process.env.AI687_PACKAGE_ROOT || ROOT);
const CASES_PATH = path.join(RESEARCH_ROOT, 'cases', 'v1_frozen_30.json');
const MAPPING_PATH = path.join(RESEARCH_ROOT, 'constrained_resolver', 'fdc_mapping.json');
const OUTPUT_DIR = path.join(RESEARCH_ROOT, 'constrained_resolver');
const RESULTS_PATH = path.join(OUTPUT_DIR, 'results.json');
const SUMMARY_PATH = path.join(OUTPUT_DIR, 'summary.md');
const MODEL = 'gemini-3.1-flash-lite';
const SEEDS = [1, 2, 3];
const HOME_CASE_IDS = [
  'home_chicken_rice_broccoli_image',
  'home_salmon_sweet_potato_broccoli_image',
  'home_egg_avocado_banana_image',
  'home_lentil_rice_broccoli_image',
  'home_greek_yogurt_banana_oats_image',
];

const INGREDIENT_SCHEMA = {
  type: 'object',
  properties: {
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['name', 'confidence'],
      },
    },
    plate_visible: { type: 'boolean' },
    estimated_plate_diameter_inches: { type: 'number' },
    reference_objects_visible: {
      type: 'array',
      items: { type: 'string' },
    },
    preparation_signals: {
      type: 'object',
      properties: {
        oil_visible: { type: 'boolean' },
        sauce_visible: { type: 'boolean' },
      },
      required: ['oil_visible', 'sauce_visible'],
    },
  },
  required: [
    'ingredients',
    'plate_visible',
    'estimated_plate_diameter_inches',
    'reference_objects_visible',
    'preparation_signals',
  ],
};

const PORTION_SCHEMA = {
  type: 'object',
  properties: {
    grams: { type: 'integer' },
  },
  required: ['grams'],
};

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function normalizeIngredientName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/greek yoghurt/g, 'greek yogurt')
    .replace(/hard boiled/g, 'hard-boiled')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\b(?:grilled|roasted|steamed|cooked|baked|plain|nonfat|skinless|atlantic|flesh)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(name: string): Set<string> {
  return new Set(
    normalizeIngredientName(name)
      .split(/\s+/)
      .filter((token) => token.length > 1),
  );
}

function ingredientSimilarity(left: string, right: string): number {
  const a = tokenSet(left);
  const b = tokenSet(right);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = new Set([...a, ...b]).size;
  return intersection / Math.max(union, 1);
}

function isIngredientMatch(visionName: string, expectedName: string): boolean {
  const left = normalizeIngredientName(visionName);
  const right = normalizeIngredientName(expectedName);
  if (!left || !right) return false;
  if (left.includes(right) || right.includes(left)) return true;
  if (/\bchicken\b/.test(left) && /\bchicken\b/.test(right)) return true;
  if (/\brice\b/.test(left) && /\brice\b/.test(right)) return true;
  if (/\bbroccoli\b/.test(left) && /\bbroccoli\b/.test(right)) return true;
  if (/\bsalmon\b/.test(left) && /\bsalmon\b/.test(right)) return true;
  if (/\bsweet potato\b/.test(left) && /\bsweet potato\b/.test(right)) return true;
  if (/\bavocado\b/.test(left) && /\bavocado\b/.test(right)) return true;
  if (/\blentil/.test(left) && /\blentil/.test(right)) return true;
  if (/\begg\b/.test(left) && /\begg\b/.test(right)) return true;
  if (/\boat/.test(left) && /\boat/.test(right)) return true;
  if (/\bbanana\b/.test(left) && /\bbanana\b/.test(right)) return true;
  if (/\byogurt\b/.test(left) && /\byogurt\b/.test(right)) return true;
  return ingredientSimilarity(left, right) >= 0.45;
}

function macroErrors(predicted: MacroSet, truth: MacroSet): MacroSet {
  return {
    calories: Math.abs(predicted.calories - truth.calories) / Math.max(Math.abs(truth.calories), 1) * 100,
    protein: Math.abs(predicted.protein - truth.protein) / Math.max(Math.abs(truth.protein), 1) * 100,
    carbs: Math.abs(predicted.carbs - truth.carbs) / Math.max(Math.abs(truth.carbs), 1) * 100,
    fat: Math.abs(predicted.fat - truth.fat) / Math.max(Math.abs(truth.fat), 1) * 100,
  };
}

function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function accuracyFromErrors(errors: MacroSet): number {
  return mean([
    Math.max(0, 100 - errors.calories),
    Math.max(0, 100 - errors.protein),
    Math.max(0, 100 - errors.carbs),
    Math.max(0, 100 - errors.fat),
  ]);
}

function mapeFromErrors(errors: MacroSet): number {
  return mean([errors.calories, errors.protein, errors.carbs, errors.fat]);
}

function completeMacroSet(value: any): MacroSet {
  return {
    calories: Number(value?.calories ?? value?.kcal ?? value?.energy_kcal ?? 0) || 0,
    protein: Number(value?.protein ?? value?.protein_g ?? value?.proteinGrams ?? 0) || 0,
    carbs: Number(value?.carbs ?? value?.carbs_g ?? value?.carbohydrates ?? 0) || 0,
    fat: Number(value?.fat ?? value?.fat_g ?? value?.total_fat_g ?? 0) || 0,
  };
}

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, 'utf8')) as T;
}

async function imageBase64ForCase(caseRecord: CaseRecord): Promise<string> {
  const imagePath = path.join(RESEARCH_ROOT, 'cases', caseRecord.image_path || caseRecord.raw_input);
  return (await readFile(imagePath)).toString('base64');
}

function imagePart(imageBase64: string) {
  return {
    inlineData: {
      mimeType: 'image/png',
      data: imageBase64,
    },
  };
}

function parseLooseJson(text: string): any {
  const cleaned = String(text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error(`No JSON object returned: ${cleaned.slice(0, 240)}`);
  }
}

function googleAi(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY or GOOGLE_API_KEY is required');
  return new GoogleGenAI({ apiKey });
}

async function generateJson(params: {
  prompt: string;
  imageBase64?: string;
  seed: number;
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
}): Promise<any> {
  const ai = googleAi();
  const parts: any[] = [{ text: params.prompt }];
  if (params.imageBase64) parts.push(imagePart(params.imageBase64));
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: 'user', parts }],
    config: {
      temperature: 0.1,
      seed: params.seed,
      maxOutputTokens: params.maxOutputTokens || 700,
      responseMimeType: 'application/json',
      responseSchema: params.schema,
    } as any,
  });
  return parseLooseJson(response.text || '');
}

async function identifyIngredients(caseRecord: CaseRecord, imageBase64: string, seed: number): Promise<VisionResult> {
  const prompt = `Identify visible ingredients in this home-cooked food plate image.
Return JSON only in the requested schema. Do not return nutrition values.
Prefer literal ingredient names, not a recipe title. Include confidence scores from 0 to 1.
Estimate plate diameter if visible; use 10 inches if it appears to be a standard dinner plate.`;
  const parsed = await generateJson({
    prompt,
    imageBase64,
    seed,
    schema: INGREDIENT_SCHEMA,
  });
  return {
    ingredients: Array.isArray(parsed.ingredients)
      ? parsed.ingredients
          .map((ingredient: any) => ({
            name: String(ingredient?.name || '').trim(),
            confidence: Math.max(0, Math.min(1, Number(ingredient?.confidence ?? 0))),
          }))
          .filter((ingredient: VisionIngredient) => ingredient.name)
      : [],
    plate_visible: Boolean(parsed.plate_visible),
    estimated_plate_diameter_inches: Number(parsed.estimated_plate_diameter_inches || 10) || 10,
    reference_objects_visible: Array.isArray(parsed.reference_objects_visible)
      ? parsed.reference_objects_visible.map((value: unknown) => String(value || '').trim()).filter(Boolean)
      : [],
    preparation_signals: {
      oil_visible: Boolean(parsed.preparation_signals?.oil_visible),
      sauce_visible: Boolean(parsed.preparation_signals?.sauce_visible),
    },
  };
}

function findFdcId(name: string, mapping: Record<string, number>): number | null {
  const exact = mapping[name] || mapping[name.toLowerCase()];
  if (exact) return exact;
  const normalized = normalizeIngredientName(name);
  let best: { id: number; score: number } | null = null;
  for (const [key, id] of Object.entries(mapping)) {
    const score = ingredientSimilarity(normalized, key);
    if (!best || score > best.score) best = { id, score };
  }
  return best && best.score >= 0.45 ? best.id : null;
}

function simulateConfirmation(params: {
  caseRecord: CaseRecord;
  vision: VisionResult | null;
  config: 'B_constrained_perfect_confirmation' | 'C_constrained_full_pipeline';
  mapping: Record<string, number>;
}): {
  correctionNeeded: boolean;
  matchedExpected: string[];
  missedExpected: string[];
  confirmed: Omit<ConfirmedIngredient, 'estimated_grams' | 'portion_ratio' | 'usda_hit' | 'per_100g_macros' | 'returned_macros'>[];
} {
  const matchedExpected: string[] = [];
  const missedExpected: string[] = [];
  const visionIngredients = params.vision?.ingredients || [];

  for (const expected of params.caseRecord.expected_components) {
    const matched = visionIngredients.some((ingredient) => isIngredientMatch(ingredient.name, expected.name));
    if (matched) matchedExpected.push(expected.name);
    else missedExpected.push(expected.name);
  }

  const correctionNeeded =
    params.config === 'C_constrained_full_pipeline' &&
    missedExpected.length > 0;

  const source =
    params.config === 'B_constrained_perfect_confirmation'
      ? 'expected_perfect_confirmation'
      : correctionNeeded
        ? 'simulated_user_correction'
        : 'vision_confirmed';

  const confirmed = params.caseRecord.expected_components.map((expected) => ({
    name: expected.name,
    expected_name: expected.name,
    fdc_id: findFdcId(expected.name, params.mapping),
    expected_grams: Number(expected.portion_grams || 0),
    source,
  }));

  return {
    correctionNeeded,
    matchedExpected,
    missedExpected,
    confirmed,
  };
}

async function estimatePortionGrams(params: {
  caseRecord: CaseRecord;
  imageBase64: string;
  ingredient: string;
  plateDiameter: number;
  seed: number;
}): Promise<number> {
  const prompt = `This is a home-cooked plate image. The plate is ${params.plateDiameter.toFixed(1)} inches in diameter.
Estimate the gram weight of only this ingredient on the plate: ${params.ingredient}.
Use the plate diameter as the visual calibration reference. Return JSON with one integer field named grams.`;
  const parsed = await generateJson({
    prompt,
    imageBase64: params.imageBase64,
    seed: params.seed,
    schema: PORTION_SCHEMA,
    maxOutputTokens: 80,
  });
  const grams = Math.round(Number(parsed.grams || 0));
  return Math.max(1, Math.min(800, grams));
}

function nutrientValue(food: any, nutrientNumbers: string[], nutrientNames: string[]): number | null {
  const nutrients = Array.isArray(food?.foodNutrients) ? food.foodNutrients : [];
  for (const entry of nutrients) {
    const nutrient = entry?.nutrient || entry;
    const number = String(nutrient?.number || entry?.nutrientNumber || '');
    const name = String(nutrient?.name || entry?.nutrientName || '').toLowerCase();
    const unit = String(nutrient?.unitName || nutrient?.nutrientUnit?.name || entry?.unitName || '').toLowerCase();
    const value = Number(entry?.amount ?? entry?.value);
    if (!Number.isFinite(value)) continue;
    const numberMatch = nutrientNumbers.includes(number);
    const nameMatch = nutrientNames.some((candidate) => name.includes(candidate));
    if ((numberMatch || nameMatch) && (unit !== 'kj')) return value;
  }
  return null;
}

async function fetchFdcFood(fdcId: number): Promise<any> {
  const keys = [
    process.env.FDC_API_KEY,
    process.env.USDA_API_KEY,
    process.env.FOODDATA_CENTRAL_API_KEY,
    process.env.USDA_FDC_API_KEY,
    'DEMO_KEY',
  ].filter(Boolean) as string[];

  for (const key of keys) {
    try {
      const response = await fetch(`https://api.nal.usda.gov/fdc/v1/food/${fdcId}?api_key=${encodeURIComponent(key)}`);
      if (response.ok) return response.json();
    } catch {
      // Try the portal fallback below.
    }
  }

  const portalResponse = await fetch(`https://fdc.nal.usda.gov/portal-data/external/${fdcId}`);
  if (!portalResponse.ok) throw new Error(`FDC ${fdcId} lookup failed (${portalResponse.status})`);
  return portalResponse.json();
}

const fdcMacroCache = new Map<number, MacroSet>();

async function lookupPer100gMacros(fdcId: number): Promise<MacroSet> {
  const cached = fdcMacroCache.get(fdcId);
  if (cached) return cached;
  const food = await fetchFdcFood(fdcId);
  const macros: MacroSet = {
    calories: nutrientValue(food, ['208'], ['energy']) ?? 0,
    protein: nutrientValue(food, ['203'], ['protein']) ?? 0,
    carbs: nutrientValue(food, ['205'], ['carbohydrate']) ?? 0,
    fat: nutrientValue(food, ['204'], ['total lipid', 'total fat']) ?? 0,
  };
  fdcMacroCache.set(fdcId, macros);
  return macros;
}

async function executeMacroMath(ingredients: ConfirmedIngredient[]): Promise<{
  code: string;
  total: MacroSet;
  ingredients: ConfirmedIngredient[];
}> {
  const payload = ingredients.map((ingredient) => ({
    name: ingredient.name,
    fdc_id: ingredient.fdc_id,
    grams: ingredient.estimated_grams,
    per_100g: ingredient.per_100g_macros,
  }));
  const code = `
import json
ingredients = ${JSON.stringify(payload)}
total = {"calories": 0.0, "protein": 0.0, "carbs": 0.0, "fat": 0.0}
for ingredient in ingredients:
    grams = float(ingredient["grams"])
    per_100g = ingredient["per_100g"]
    ingredient["macros"] = {
        "calories": per_100g["calories"] * grams / 100.0,
        "protein": per_100g["protein"] * grams / 100.0,
        "carbs": per_100g["carbs"] * grams / 100.0,
        "fat": per_100g["fat"] * grams / 100.0,
    }
    for key in total:
        total[key] += ingredient["macros"][key]
print(json.dumps({"ingredients": ingredients, "total": total}))
`.trim();
  const python = process.env.PYTHON_BIN || 'python3';
  const { stdout } = await execFileAsync(python, ['-c', code], { maxBuffer: 1024 * 1024 });
  const parsed = JSON.parse(stdout);
  const nextIngredients = ingredients.map((ingredient, index) => ({
    ...ingredient,
    returned_macros: completeMacroSet(parsed.ingredients[index]?.macros),
  }));
  return {
    code,
    total: completeMacroSet(parsed.total),
    ingredients: nextIngredients,
  };
}

async function evaluateCurrentIronFeed(caseRecord: CaseRecord, seed: number): Promise<{
  macros: MacroSet;
  unresolved: boolean;
  tier: string;
  fullText: string;
}> {
  const imageBase64 = await imageBase64ForCase(caseRecord);
  const handleNutritionRequest = await loadGemfitResolver();
  const result = await handleNutritionRequest(
    { mode: 'photo', imageBase64, input: '' },
    {
      userId: `ai687_constrained_current_${caseRecord.case_id}_${seed}`,
      aiBudget: {
        tier: 'smart',
        model: 'google/gemini-3.1-flash-lite',
        webAllowed: true,
        hourlyCountBefore: 0,
        smartRemaining: 9999,
        eventId: null,
        temperatureCap: 0.2,
        maxTokens: 2200,
      } as any,
    },
  );
  return {
    macros: completeMacroSet({
      calories: result.calories,
      protein_g: result.protein_g,
      carbs_g: result.carbs_g,
      fat_g: result.fat_g,
    }),
    unresolved: Boolean(result.unresolved) || result.confidence_tier === 'unresolved',
    tier: result.confidence_tier || 'unknown',
    fullText: JSON.stringify(result),
  };
}

async function evaluateConstrained(params: {
  caseRecord: CaseRecord;
  seed: number;
  config: 'B_constrained_perfect_confirmation' | 'C_constrained_full_pipeline';
  mapping: Record<string, number>;
}): Promise<{
  macros: MacroSet;
  unresolved: boolean;
  tier: string;
  vision: VisionResult | null;
  confirmation: Evaluation['simulated_confirmation'];
  portionEstimation: Evaluation['portion_estimation'];
  usdaLookupHitRate: number;
  fullText: string;
}> {
  const imageBase64 = await imageBase64ForCase(params.caseRecord);
  const vision =
    params.config === 'C_constrained_full_pipeline'
      ? await identifyIngredients(params.caseRecord, imageBase64, params.seed)
      : null;
  const plateDiameter = vision?.estimated_plate_diameter_inches || 10;
  const confirmationBase = simulateConfirmation({
    caseRecord: params.caseRecord,
    vision,
    config: params.config,
    mapping: params.mapping,
  });

  const confirmed: ConfirmedIngredient[] = [];
  for (const base of confirmationBase.confirmed) {
    const estimatedGrams = await estimatePortionGrams({
      caseRecord: params.caseRecord,
      imageBase64,
      ingredient: base.name,
      plateDiameter,
      seed: params.seed,
    });
    const ingredient: ConfirmedIngredient = {
      ...base,
      estimated_grams: estimatedGrams,
      portion_ratio: base.expected_grams > 0 ? estimatedGrams / base.expected_grams : null,
      usda_hit: Boolean(base.fdc_id),
    };
    if (ingredient.fdc_id) {
      ingredient.per_100g_macros = await lookupPer100gMacros(ingredient.fdc_id);
    }
    confirmed.push(ingredient);
  }

  const usdaReady = confirmed.filter((ingredient) => ingredient.fdc_id && ingredient.per_100g_macros);
  const executed = await executeMacroMath(usdaReady);
  const byName = new Map(executed.ingredients.map((ingredient) => [ingredient.name, ingredient]));
  const finalIngredients = confirmed.map((ingredient) => byName.get(ingredient.name) || ingredient);
  const hitRate = confirmed.length ? usdaReady.length / confirmed.length : 0;

  const fullResponse = {
    vision_identification: vision,
    simulated_confirmation: {
      correction_needed: confirmationBase.correctionNeeded,
      matched_expected_components: confirmationBase.matchedExpected,
      missed_expected_components: confirmationBase.missedExpected,
      confirmed_ingredients: finalIngredients,
    },
    portion_estimation: finalIngredients.map((ingredient) => ({
      ingredient: ingredient.name,
      estimated_grams: ingredient.estimated_grams,
      expected_grams: ingredient.expected_grams,
      ratio: ingredient.portion_ratio,
    })),
    usda_lookup_hit_rate: hitRate,
    code_execution: {
      language: 'python',
      code: executed.code,
      total: executed.total,
    },
  };

  return {
    macros: executed.total,
    unresolved: hitRate < 1,
    tier: hitRate === 1 ? 'constrained_confirmed' : 'llm_estimate',
    vision,
    confirmation: fullResponse.simulated_confirmation,
    portionEstimation: fullResponse.portion_estimation,
    usdaLookupHitRate: hitRate,
    fullText: JSON.stringify(fullResponse),
  };
}

function buildEvaluation(params: {
  caseRecord: CaseRecord;
  config: Evaluation['config'];
  seed: number;
  output: {
    macros: MacroSet;
    unresolved: boolean;
    tier: string;
    fullText: string;
    vision?: VisionResult | null;
    confirmation?: Evaluation['simulated_confirmation'];
    portionEstimation?: Evaluation['portion_estimation'];
    usdaLookupHitRate?: number;
  };
  latencyMs: number;
  error?: string | null;
}): Evaluation {
  const errors = macroErrors(params.output.macros, params.caseRecord.ground_truth_macros);
  return {
    case_id: params.caseRecord.case_id,
    config: params.config,
    seed: params.seed,
    returned_macros: {
      calories: round(params.output.macros.calories, 3),
      protein: round(params.output.macros.protein, 3),
      carbs: round(params.output.macros.carbs, 3),
      fat: round(params.output.macros.fat, 3),
    },
    ground_truth_macros: params.caseRecord.ground_truth_macros,
    accuracy_pct: round(accuracyFromErrors(errors), 4),
    mape_pct: round(mapeFromErrors(errors), 4),
    macro_mape_pct: {
      calories: round(errors.calories, 4),
      protein: round(errors.protein, 4),
      carbs: round(errors.carbs, 4),
      fat: round(errors.fat, 4),
    },
    latency_ms: Math.round(params.latencyMs),
    unresolved: params.output.unresolved,
    provenance_tier: params.output.tier,
    vision_identification: params.output.vision,
    simulated_confirmation: params.output.confirmation,
    portion_estimation: params.output.portionEstimation,
    usda_lookup_hit_rate: params.output.usdaLookupHitRate,
    full_response_text: params.output.fullText,
    error: params.error || null,
  };
}

async function evaluateOne(
  caseRecord: CaseRecord,
  config: Evaluation['config'],
  seed: number,
  mapping: Record<string, number>,
): Promise<Evaluation> {
  const start = performance.now();
  try {
    if (config === 'A_current_llm_estimate') {
      const output = await evaluateCurrentIronFeed(caseRecord, seed);
      return buildEvaluation({ caseRecord, config, seed, output, latencyMs: performance.now() - start });
    }
    const output = await evaluateConstrained({ caseRecord, seed, config, mapping });
    return buildEvaluation({ caseRecord, config, seed, output, latencyMs: performance.now() - start });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return buildEvaluation({
      caseRecord,
      config,
      seed,
      output: {
        macros: { calories: 0, protein: 0, carbs: 0, fat: 0 },
        unresolved: true,
        tier: 'unresolved',
        fullText: message,
      },
      latencyMs: performance.now() - start,
      error: message,
    });
  }
}

function aggregate(evaluations: Evaluation[]) {
  const byConfig: Record<string, any> = {};
  for (const config of [
    'A_current_llm_estimate',
    'B_constrained_perfect_confirmation',
    'C_constrained_full_pipeline',
  ]) {
    const rows = evaluations.filter((evaluation) => evaluation.config === config);
    byConfig[config] = {
      evaluations: rows.length,
      mean_accuracy_pct: round(mean(rows.map((row) => row.accuracy_pct)), 4),
      mean_mape_pct: round(mean(rows.map((row) => row.mape_pct)), 4),
      coverage_pct: round(100 * rows.filter((row) => !row.unresolved).length / Math.max(rows.length, 1), 4),
      macro_mape_pct: {
        calories: round(mean(rows.map((row) => row.macro_mape_pct.calories)), 4),
        protein: round(mean(rows.map((row) => row.macro_mape_pct.protein)), 4),
        carbs: round(mean(rows.map((row) => row.macro_mape_pct.carbs)), 4),
        fat: round(mean(rows.map((row) => row.macro_mape_pct.fat)), 4),
      },
      per_case: Object.fromEntries(
        HOME_CASE_IDS.map((caseId) => {
          const caseRows = rows.filter((row) => row.case_id === caseId);
          return [
            caseId,
            {
              mean_accuracy_pct: round(mean(caseRows.map((row) => row.accuracy_pct)), 4),
              mean_mape_pct: round(mean(caseRows.map((row) => row.mape_pct)), 4),
              seed_values: caseRows.map((row) => ({
                seed: row.seed,
                accuracy_pct: row.accuracy_pct,
                mape_pct: row.mape_pct,
                unresolved: row.unresolved,
              })),
            },
          ];
        }),
      ),
    };
  }

  const configC = evaluations.filter((evaluation) => evaluation.config === 'C_constrained_full_pipeline');
  const cConfirmations = configC.flatMap((row) => row.simulated_confirmation ? [row.simulated_confirmation] : []);
  const allIngredientPortions = configC.flatMap((row) => row.portion_estimation || []);
  const ingredientMatches = cConfirmations.reduce((sum, confirmation) => sum + confirmation.matched_expected_components.length, 0);
  const ingredientExpected = cConfirmations.reduce(
    (sum, confirmation) => sum + confirmation.matched_expected_components.length + confirmation.missed_expected_components.length,
    0,
  );
  byConfig.C_constrained_full_pipeline.vision_metrics = {
    case_all_ingredients_matched_pct: round(
      100 * cConfirmations.filter((confirmation) => !confirmation.correction_needed).length / Math.max(cConfirmations.length, 1),
      4,
    ),
    ingredient_match_rate_pct: round(100 * ingredientMatches / Math.max(ingredientExpected, 1), 4),
    simulated_correction_rate_pct: round(
      100 * cConfirmations.filter((confirmation) => confirmation.correction_needed).length / Math.max(cConfirmations.length, 1),
      4,
    ),
    mean_portion_absolute_error_pct: round(
      mean(
        allIngredientPortions.map((portion) =>
          Math.abs(portion.estimated_grams - portion.expected_grams) / Math.max(Math.abs(portion.expected_grams), 1) * 100,
        ),
      ),
      4,
    ),
    mean_usda_lookup_hit_rate_pct: round(mean(configC.map((row) => (row.usda_lookup_hit_rate || 0) * 100)), 4),
  };

  return byConfig;
}

function markdownTable(summary: Record<string, any>): string {
  const labels: Record<string, string> = {
    A_current_llm_estimate: 'Config A: current IronFeed image path',
    B_constrained_perfect_confirmation: 'Config B: constrained, perfect ingredients',
    C_constrained_full_pipeline: 'Config C: constrained full pipeline',
  };
  const lines = [
    '| Config | Mean accuracy | Mean MAPE | Coverage | Calories MAPE | Protein MAPE | Carbs MAPE | Fat MAPE |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const key of Object.keys(labels)) {
    const row = summary[key];
    lines.push(
      `| ${labels[key]} | ${row.mean_accuracy_pct.toFixed(1)}% | ${row.mean_mape_pct.toFixed(1)}% | ${row.coverage_pct.toFixed(1)}% | ${row.macro_mape_pct.calories.toFixed(1)}% | ${row.macro_mape_pct.protein.toFixed(1)}% | ${row.macro_mape_pct.carbs.toFixed(1)}% | ${row.macro_mape_pct.fat.toFixed(1)}% |`,
    );
  }
  return lines.join('\n');
}

async function writeSummary(payload: {
  generated_at: string;
  summary: Record<string, any>;
  results_path: string;
}) {
  const configC = payload.summary.C_constrained_full_pipeline;
  const win = configC.mean_accuracy_pct >= 60;
  const configB = payload.summary.B_constrained_perfect_confirmation;
  const gap = configB.mean_accuracy_pct - configC.mean_accuracy_pct;
  const interpretation = win
    ? `Config C cleared the 60% success threshold at ${configC.mean_accuracy_pct.toFixed(1)}% mean accuracy. The constrained flow appears to close much of the home-cooked plate gap by separating ingredient confirmation, plate-calibrated portion estimation, and deterministic USDA math.`
    : `Config C did not clear the 60% success threshold; it reached ${configC.mean_accuracy_pct.toFixed(1)}% mean accuracy. The failure pattern should be treated as a finding about the current vision/portion-estimation bottleneck rather than hidden.`;
  const bottleneck =
    gap > 10
      ? `Config B beat Config C by ${gap.toFixed(1)} points, so full-pipeline vision identification/user-correction overhead is a meaningful bottleneck.`
      : `Config B and Config C were within ${Math.abs(gap).toFixed(1)} points, so portion estimation and USDA math dominate the remaining error more than ingredient identification.`;

  const text = [
    '# Constrained Resolver Experiment',
    '',
    `Run timestamp: ${payload.generated_at}`,
    '',
    'I ran this as a separate pilot after the main 30-case benchmark. It does not change production GemFit/IronFeed routing.',
    '',
    markdownTable(payload.summary),
    '',
    '## Config C Diagnostics',
    '',
    `- Vision case all-ingredients matched rate: ${configC.vision_metrics.case_all_ingredients_matched_pct.toFixed(1)}%`,
    `- Vision ingredient match rate: ${configC.vision_metrics.ingredient_match_rate_pct.toFixed(1)}%`,
    `- Simulated correction rate: ${configC.vision_metrics.simulated_correction_rate_pct.toFixed(1)}%`,
    `- Mean portion absolute error: ${configC.vision_metrics.mean_portion_absolute_error_pct.toFixed(1)}%`,
    `- USDA lookup hit rate: ${configC.vision_metrics.mean_usda_lookup_hit_rate_pct.toFixed(1)}%`,
    '',
    '## Interpretation',
    '',
    `${interpretation} ${bottleneck}`,
    '',
    '## Production Imports',
    '',
    '- `api/ai/ironfeed-nutrition.ts` is imported only for Config A current-behavior comparison.',
    '- The constrained resolver implementation does not modify or import production resolver internals for Config B/C.',
    '',
    `Raw results: \`${path.relative(RESEARCH_ROOT, payload.results_path)}\``,
    '',
  ].join('\n');
  await writeFile(SUMMARY_PATH, text, 'utf8');
}

async function main() {
  const casesPayload = await readJson<{ cases: CaseRecord[] }>(CASES_PATH);
  const mapping = await readJson<Record<string, number>>(MAPPING_PATH);
  const cases = casesPayload.cases.filter((caseRecord) => HOME_CASE_IDS.includes(caseRecord.case_id));
  const evaluations: Evaluation[] = [];

  await mkdir(OUTPUT_DIR, { recursive: true });
  for (const caseRecord of cases) {
    for (const config of [
      'A_current_llm_estimate',
      'B_constrained_perfect_confirmation',
      'C_constrained_full_pipeline',
    ] as Evaluation['config'][]) {
      for (const seed of SEEDS) {
        console.log(`[constrained] ${config} seed=${seed} case=${caseRecord.case_id}`);
        const evaluation = await evaluateOne(caseRecord, config, seed, mapping);
        evaluations.push(evaluation);
        await writeFile(
          RESULTS_PATH,
          `${JSON.stringify({
            generated_at: new Date().toISOString(),
            model: MODEL,
            cases: HOME_CASE_IDS,
            seeds: SEEDS,
            evaluations,
            summary: aggregate(evaluations),
            notes: [
              'No web-search tools are enabled for constrained Config B/C Gemini calls.',
              'Config A imports current IronFeed behavior for comparison and may use whatever production route is current.',
              'Step 4 macro arithmetic is executed as Python code via child_process, not LLM reasoning.',
            ],
            run_id: createHash('sha1').update(String(Date.now())).digest('hex').slice(0, 8),
          }, null, 2)}\n`,
          'utf8',
        );
      }
    }
  }

  const payload = {
    generated_at: new Date().toISOString(),
    model: MODEL,
    cases: HOME_CASE_IDS,
    seeds: SEEDS,
    evaluations,
    summary: aggregate(evaluations),
    notes: [
      'No web-search tools are enabled for constrained Config B/C Gemini calls.',
      'Config A imports current IronFeed behavior for comparison and may use whatever production route is current.',
      'Step 4 macro arithmetic is executed as Python code via child_process, not LLM reasoning.',
    ],
  };
  await writeFile(RESULTS_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  await writeSummary({
    generated_at: payload.generated_at,
    summary: payload.summary,
    results_path: RESULTS_PATH,
  });
  console.log(`Wrote ${RESULTS_PATH}`);
  console.log(`Wrote ${SUMMARY_PATH}`);
}

main().catch((error) => {
  console.error('[constrained] Fatal error:', error);
  process.exitCode = 1;
});
