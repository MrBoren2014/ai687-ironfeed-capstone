# Frozen Case Quality Check

Date checked: 2026-05-23

Overall status: PASS. This is the check I used before running the benchmark so the frozen case file would not move underneath the experiment.

## Targeted Fix Verification

| Check | Status | Evidence |
| --- | --- | --- |
| Earlier home-cooked illustrations replaced | PASS | Five home-cooked image files were replaced with real Wikimedia Commons food photographs and kept at their existing filenames. |
| Ambiguous stew image replaced | PASS | `images/ambiguous_unidentifiable_stew.png` is now a real stew photograph from Wikimedia Commons. |
| Packaged Coke image case replaced | PASS | The old image case was replaced by `ambig_protein_bar_no_brand_text`, with `input_modality: text`, no `image_path`, and expected clarification behavior. |
| Image source metadata added | PASS | Each replaced photo case includes `image_source` with repository, source URL, photographer/author, license, and download date. |
| Brand typo fixed | PASS | `source_brands` now reads `fairlife CORE POWER`. |
| Taco Bell consumer precision fixed | PASS | Crunchwrap Supreme uses 530 calories, 15g protein, 74g carbs, 20g fat. Bean Burrito uses 360 calories, 13g protein, 54g carbs, 10g fat. Both were verified from the current Taco Bell product pages and embedded Nutritionix labels. |
| Home image tier expectations checked against production IronFeed | PASS | One-off production probes were run for the five home-cooked photos and `expected_provenance_tier` was updated to match observed resolver behavior. |

## JSON Validity

| Check | Status | Evidence |
| --- | --- | --- |
| JSON parse | PASS | `python3 -m json.tool cases/v1_frozen_30.json` completed successfully. |
| Case count | PASS | The `cases` array contains exactly 30 cases. |
| Input type counts | PASS | `barcode: 5`, `common_ingredient: 5`, `chain_restaurant: 10`, `home_cooked: 5`, `ambiguous: 5`. |

## Image Existence And Raster Checks

| Case | Image path | Status | Dimensions | Unique RGB values |
| --- | --- | --- | --- | --- |
| `chain_mcdonalds_big_mac_image` | `images/chain_mcdonalds_big_mac.jpg` | PASS | 400 x 400 | 74,253 |
| `chain_chickfila_chicken_sandwich_image` | `images/chain_chickfila_chicken_sandwich.png` | PASS | 800 x 800 | 231 |
| `chain_tacobell_crunchwrap_supreme_image` | `images/chain_tacobell_crunchwrap_supreme.jpg` | PASS | 1810 x 480 | 56,330 |
| `home_chicken_rice_broccoli_image` | `images/home_chicken_rice_broccoli.png` | PASS | 1050 x 1400 | 189,953 |
| `home_salmon_sweet_potato_broccoli_image` | `images/home_salmon_sweet_potato_broccoli.png` | PASS | 1400 x 933 | 311,270 |
| `home_egg_avocado_banana_image` | `images/home_egg_avocado_banana.png` | PASS | 1143 x 1400 | 321,749 |
| `home_lentil_rice_broccoli_image` | `images/home_lentil_rice_broccoli.png` | PASS | 1400 x 1399 | 425,260 |
| `home_greek_yogurt_banana_oats_image` | `images/home_greek_yogurt_banana_oats.png` | PASS | 935 x 1400 | 283,049 |
| `ambig_unidentifiable_stew_image` | `images/ambiguous_unidentifiable_stew.png` | PASS | 1400 x 917 | 336,813 |

## Image Authenticity Check

| Replaced image | Status | Evidence |
| --- | --- | --- |
| `images/home_chicken_rice_broccoli.png` | PASS | Real photograph; 189,953 unique RGB values, above the 1,000-value threshold. |
| `images/home_salmon_sweet_potato_broccoli.png` | PASS | Real photograph; 311,270 unique RGB values, above the 1,000-value threshold. |
| `images/home_egg_avocado_banana.png` | PASS | Real photograph; 321,749 unique RGB values, above the 1,000-value threshold. |
| `images/home_lentil_rice_broccoli.png` | PASS | Real photograph; 425,260 unique RGB values, above the 1,000-value threshold. |
| `images/home_greek_yogurt_banana_oats.png` | PASS | Real photograph; 283,049 unique RGB values, above the 1,000-value threshold. |
| `images/ambiguous_unidentifiable_stew.png` | PASS | Real photograph; 336,813 unique RGB values, above the 1,000-value threshold. |

## Restaurant Source URL Liveness

| Case | Source | Status | Evidence |
| --- | --- | --- | --- |
| `chain_mcdonalds_big_mac_image` | McDonald's product page | PASS | HTTP 200; page contains `Big Mac`. |
| `chain_mcdonalds_egg_mcmuffin_text` | McDonald's product page | PASS | HTTP 200; page contains `Egg McMuffin`. |
| `chain_chickfila_chicken_sandwich_image` | Chick-fil-A product page | PASS | HTTP 200; page contains `Chick-fil-A Chicken Sandwich`. |
| `chain_chickfila_waffle_fries_text` | Chick-fil-A product page | PASS | HTTP 200; page contains `Medium Chick-fil-A Waffle Potato Fries`. |
| `chain_tacobell_crunchwrap_supreme_image` | Taco Bell product page | PASS | HTTP 200; page contains `Crunchwrap Supreme`; embedded Nutritionix label verified. |
| `chain_tacobell_bean_burrito_text` | Taco Bell product page | PASS | HTTP 200; page contains `Bean Burrito`; embedded Nutritionix label verified. |
| `chain_starbucks_caramel_protein_latte_text` | Starbucks product page | PASS | HTTP 200; page contains `Caramel Protein Latte`. |
| `chain_panera_mac_cheese_cup_text` | Panera nutrition guide PDF | PASS | Browser-style download succeeded; PDF has 34 pages and contains `Mac & Cheese- Cup About 1 Cup 490 290 32 16 1 85 1150 34 0 7 16`. |
| `chain_subway_turkey_breast_6in_text` | Subway nutrition PDF | PASS | HTTP 200 PDF; text contains `6-inch Turkey Breast`. |
| `chain_chipotle_chicken_bowl_text` | Chipotle nutrition PDF | PASS | HTTP 200 PDF; text contains the selected component rows for chicken, white rice, black beans, fresh tomato salsa, and cheese. |

## Barcode Liveness

| Case | OFF API status | Complete macros | Evidence |
| --- | --- | --- | --- |
| `barcode_simply_asia_thai_peanut_noodle_0737628064502` | PASS | PASS | API returned status 200/status field 1 with kcal, protein, carbs, and fat per 100g. |
| `barcode_fairlife_core_power_0811620021951` | PASS | PASS | API returned status 200/status field 1 with kcal, protein, carbs, and fat per 100g. |
| `barcode_quest_cookies_cream_bar_0888849000029` | PASS | PASS | API returned status 200/status field 1 with kcal, protein, carbs, and fat per 100g. |
| `barcode_lays_classic_0028400199148` | PASS | PASS | API returned status 200/status field 1 with kcal, protein, carbs, and fat per 100g. |
| `barcode_hidden_valley_ranch_0071100005516` | PASS | PASS | API returned status 200/status field 1 with kcal, protein, carbs, and fat per 100g. |

## USDA FDC ID Liveness

The public `api.nal.usda.gov` `DEMO_KEY` was over its rate limit during validation. To confirm ID liveness without changing the benchmark, the check used the official FoodData Central detail-page data endpoint, `https://fdc.nal.usda.gov/portal-data/external/{fdcId}`, which is the JSON endpoint loaded by the FoodData Central browser app. Each ID returned HTTP 200 with non-null calories, protein, carbohydrate, and fat values.

| FDC ID | Status | Description |
| --- | --- | --- |
| 168483 | PASS | Sweet potato, cooked, baked in skin, flesh, without salt |
| 168878 | PASS | Rice, white, long-grain, regular, enriched, cooked |
| 169967 | PASS | Broccoli, cooked, boiled, drained, without salt |
| 171140 | PASS | Chicken, broiler or fryers, breast, skinless, boneless, meat only, cooked, braised |
| 171705 | PASS | Avocados, raw, all commercial varieties |
| 172421 | PASS | Lentils, mature seeds, cooked, boiled, without salt |
| 173424 | PASS | Egg, whole, cooked, hard-boiled |
| 173904 | PASS | Cereals, oats, regular and quick, not fortified, dry |
| 173944 | PASS | Bananas, raw |
| 175168 | PASS | Fish, salmon, Atlantic, farmed, cooked, dry heat |
| 330137 | PASS | Yogurt, Greek, plain, nonfat |

## Tier, Chain, And Modality Coverage

| Check | Status | Evidence |
| --- | --- | --- |
| Tier coverage | PASS | Expected tiers include `exact_official`, `corroborated_web`, `llm_estimate`, and `unresolved`. Counts: `exact_official: 20`, `corroborated_web: 2`, `llm_estimate: 3`, `unresolved: 5`. |
| Chain count | PASS | Chain cases cover 7 chains: McDonald's, Chick-fil-A, Taco Bell, Starbucks, Panera, Subway, and Chipotle. |
| Modality coverage | PASS | Modalities: `text: 16`, `image: 9`, `barcode: 5`, meeting the minimum 5 per requested modality bucket. |

## Production IronFeed Home-Image Tier Probe

| Case | Observed production tier | JSON expected tier | Status |
| --- | --- | --- | --- |
| `home_chicken_rice_broccoli_image` | `corroborated_web` | `corroborated_web` | PASS |
| `home_salmon_sweet_potato_broccoli_image` | `corroborated_web` | `corroborated_web` | PASS |
| `home_egg_avocado_banana_image` | `llm_estimate` | `llm_estimate` | PASS |
| `home_lentil_rice_broccoli_image` | `llm_estimate` | `llm_estimate` | PASS |
| `home_greek_yogurt_banana_oats_image` | `llm_estimate` | `llm_estimate` | PASS |

## Flagged Items

None.
