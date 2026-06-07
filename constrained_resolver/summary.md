# Constrained Resolver Pilot

Run timestamp: 2026-05-23T20:35:43.480Z

I ran this as a separate pilot after the main 30-case benchmark. It does not change production GemFit/IronFeed routing. The point was to test whether home-cooked plate accuracy improves when the model is constrained to identify/measure food and USDA handles the macro math.

| Config | Mean accuracy | Mean MAPE | Coverage | Calories MAPE | Protein MAPE | Carbs MAPE | Fat MAPE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Config A: current IronFeed image path | 41.4% | 79.5% | 0.0% | 51.3% | 74.1% | 50.4% | 142.4% |
| Config B: constrained, perfect ingredients | 76.3% | 23.7% | 100.0% | 20.5% | 31.2% | 17.3% | 25.9% |
| Config C: constrained full pipeline | 76.3% | 23.7% | 100.0% | 20.5% | 31.2% | 17.3% | 25.9% |

## Config C Diagnostics

- Vision case all-ingredients matched rate: 80.0%
- Vision ingredient match rate: 93.3%
- Simulated correction rate: 20.0%
- Mean portion absolute error: 33.6%
- USDA lookup hit rate: 100.0%

## Interpretation

Config C cleared the 60% success threshold at 76.3% mean accuracy. The constrained flow closed a big part of the home-cooked plate gap by separating ingredient confirmation, plate-calibrated portion estimation, and deterministic USDA math.

Config B and Config C landed at the same mean accuracy, so the remaining error is mostly portion estimation, not ingredient identification. That points to a product direction: confirm the ingredients, make portion estimation easier for the user, then compute from USDA instead of asking the model to invent the whole answer.

## Production Imports

- `api/ai/ironfeed-nutrition.ts` is imported only for Config A current-behavior comparison.
- The constrained resolver implementation does not modify or import production resolver internals for Config B/C.

Raw results: `constrained_resolver/results.json`
