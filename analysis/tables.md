## Table 6.1. Headline comparison

| Pipeline | Accuracy | MAPE | Coverage | Near-exact | Mean latency | Mean cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Plain Gemini | 70.3 +/- 0.4% | 105.9 +/- 1.2% | 96.7 +/- 0.0% | 12.0 +/- 0.0% | 1440 +/- 225 ms | 0.00040 +/- 0.00000 USD |
| Gemini + Search | 78.4 +/- 4.7% | 45.5 +/- 5.8% | 94.4 +/- 4.8% | 37.3 +/- 11.5% | 3692 +/- 3673 ms | 0.02340 +/- 0.02460 USD |
| IronFeed | 87.8 +/- 1.2% | 16.2 +/- 1.2% | 77.8 +/- 4.8% | 61.3 +/- 5.7% | 15589 +/- 1133 ms | 0.00140 +/- 0.00000 USD |

## Table 6.2. Per-input-type breakdown

| Input type | Pipeline | Accuracy | MAPE |
| --- | --- | ---: | ---: |
| barcode | Plain Gemini | 32.0 +/- 4.1% | 345.8 +/- 18.8% |
| barcode | Gemini + Search | 74.5 +/- 1.7% | 31.4 +/- 11.2% |
| barcode | IronFeed | 100.0 +/- 0.0% | 0.0 +/- 0.0% |
| common ingredient | Plain Gemini | 86.4 +/- 0.2% | 13.6 +/- 0.2% |
| common ingredient | Gemini + Search | 83.1 +/- 27.0% | 16.9 +/- 27.0% |
| common ingredient | IronFeed | 99.8 +/- 0.0% | 0.2 +/- 0.0% |
| chain restaurant | Plain Gemini | 92.5 +/- 0.2% | 7.5 +/- 0.2% |
| chain restaurant | Gemini + Search | 95.5 +/- 1.4% | 4.5 +/- 1.4% |
| chain restaurant | IronFeed | 97.3 +/- 0.6% | 2.7 +/- 0.6% |
| home-cooked | Plain Gemini | 47.9 +/- 3.1% | 155.0 +/- 16.9% |
| home-cooked | Gemini + Search | 43.6 +/- 3.4% | 170.1 +/- 6.1% |
| home-cooked | IronFeed | 44.8 +/- 4.7% | 75.2 +/- 4.7% |
| ambiguous | Plain Gemini | n/a | n/a |
| ambiguous | Gemini + Search | n/a | n/a |
| ambiguous | IronFeed | n/a | n/a |

## Table 6.3. IronFeed tier calibration

| Tier | Case count | MAPE | Near-exact rate | Tier label correctness rate |
| --- | ---: | ---: | ---: | ---: |
| `exact_official` | 21 | 1.4% | 76.7% | 98.4% |
| `corroborated_web` | 1 | n/a | n/a | 0.0% |
| `llm_estimate` | 2 | n/a | n/a | 0.0% |
| `unresolved` | 7 | 75.2% | 0.0% | 25.0% |

Note. Values are mean +/- 95% CI across three seeds. Three seeds support variance reporting only and are not sufficient for statistical significance claims.
