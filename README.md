# AI687 IronFeed Capstone

This is my AI687 capstone research repo for the IronFeed nutrition-resolution experiment. GemFit/IronFeed is the production system I tested, but this folder is not the production app. I kept the research harness, frozen cases, raw results, analysis outputs, constrained-resolver pilot, live five-case demo, and final demo video together here so the work can be reviewed or rerun cleanly.

## Start Here

- Final demo video: `deliverables/AI687_IronFeed_Capstone_Demo.mp4`
- Headline summary: `analysis/v1_summary.json`
- Results tables: `analysis/tables.md`
- Frozen benchmark cases: `cases/v1_frozen_30.json`
- Constrained resolver pilot: `constrained_resolver/summary.md`

## Main Result

Corrected 30-case benchmark, averaged across three seeds:

| Pipeline | Accuracy | MAPE | Coverage | Near-exact |
| --- | ---: | ---: | ---: | ---: |
| Plain Gemini | 70.3 +/- 0.4% | 105.9 +/- 1.2% | 96.7% | 12.0% |
| Gemini + Search | 78.4 +/- 4.7% | 45.5 +/- 5.8% | 94.4% | 37.3% |
| IronFeed | 87.8 +/- 1.2% | 16.2 +/- 1.2% | 77.8% | 61.3% |

IronFeed does not win every single meal. It wins overall because it routes different inputs through better evidence paths: barcodes through Open Food Facts, weighed ingredients through USDA math, restaurant items through official nutrition sources, and weak or ambiguous cases through clarification/unresolved behavior when the evidence is not strong enough.

## Home-Cooked Plate Finding

The standard image fallback is still the weak lane. I added a research-only constrained resolver to test whether home-cooked plate accuracy improves when the system breaks the job into smaller steps: identify ingredients, confirm them, estimate portions from the plate/photo, then calculate macros from USDA values.

Five frozen home-cooked image cases:

| Configuration | Mean accuracy | MAPE | Coverage |
| --- | ---: | ---: | ---: |
| Current IronFeed image path | 41.4% | 79.5% | 0.0% |
| Constrained, perfect ingredients | 76.3% | 23.7% | 100.0% |
| Constrained, full pipeline | 76.3% | 23.7% | 100.0% |

That is the most useful follow-up result from the project. It suggests the next real product improvement is not "make the model guess harder," but constrain the workflow so the model identifies and measures while USDA handles the nutrition math.

## What Is In This Repo

- `cases/`: frozen benchmark inputs and the real food images used by image cases.
- `results/`: corrected primary run and reproducibility run outputs.
- `analysis/`: summary JSON, results tables, failure notes, and reproducibility notes.
- `figures/`: charts and captions.
- `constrained_resolver/`: research-only constrained resolver pilot and results.
- `live_reenactment_demo/`: small local web demo that runs five frozen examples through the three live paths.
- `scripts/`: benchmark runner, analysis script, and secret scanner.
- `deliverables/`: final demo video.

Only the final MP4 is included for the demo video.

## Run Checks

```bash
npm install
npm run check
npm run check:secrets
```

`npm run check` validates the frozen case JSON and live demo case JSON. `npm run check:secrets` scans the repo for obvious API key values before committing.

## Run The Live Demo

Create a local `.env.local` file or point to an existing private env file:

```bash
GEMINI_API_KEY=your_key_here
```

Then run:

```bash
npm run demo
```

Open:

```text
http://localhost:4177/ironfeed_demo_live.html
```

The demo runs:

- Pipeline A: Gemini 3.1 Flash Lite with no tools.
- Pipeline B: Gemini 3.1 Flash Lite with Google Search grounding enabled.
- Pipeline C: the IronFeed research path used for this capstone package.

No API keys or `.env` files should be committed.

## Notes

- The benchmark uses three seeds. That is enough to report variance, but not enough to claim statistical significance.
- The frozen cases were kept fixed after validation.
- Failures are included in the raw results and notes. I did not cherry-pick them out.
