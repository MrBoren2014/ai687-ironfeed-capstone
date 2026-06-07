# Failure Case Notes

I kept this file for the limitations section. It lists places where Pipeline C missed near-exact accuracy, returned the wrong tier, or behaved differently than the frozen case expectation.

Pipeline C repeat near-exact rate was 50.0% on cold repeat passes and 50.0% on warm repeat passes. Warm-pass drift is treated as a finding when saved-preset clarification or resolver nondeterminism changes the numeric outcome.

## Wrong food identification

- `chain_chickfila_chicken_sandwich_image` (cold-start), seeds 1,2: returned tier(s) `exact_official`, expected `exact_official`; mean MAPE 4.1%; example returned macros {'calories': 440, 'protein': 28, 'carbs': 40, 'fat': 19}.
- `chain_chipotle_chicken_bowl_text` (cold-start), seeds 1,2,3: returned tier(s) `exact_official`, expected `exact_official`; mean MAPE 2.4%; example returned macros {'calories': 630, 'protein': 50, 'carbs': 63, 'fat': 20.5}.
- `chain_subway_turkey_breast_6in_text` (cold-start), seeds 1,2,3: returned tier(s) `exact_official`, expected `exact_official`; mean MAPE 14.5%; example returned macros {'calories': 280, 'protein': 18, 'carbs': 41, 'fat': 4}.
- `chain_tacobell_bean_burrito_text` (cold-start), seeds 1,2,3: returned tier(s) `exact_official`, expected `exact_official`; mean MAPE 3.2%; example returned macros {'calories': 350, 'protein': 13, 'carbs': 54, 'fat': 9}.
- `chain_tacobell_crunchwrap_supreme_image` (cold-start), seeds 1,2,3: returned tier(s) `exact_official`, expected `exact_official`; mean MAPE 3.9%; example returned macros {'calories': 530, 'protein': 16, 'carbs': 71, 'fat': 21}.

## Wrong portion estimate

- `ambig_turkey_sandwich_text_clarification` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 132.5, 'protein': 4.5, 'carbs': 24.5, 'fat': 1.6}.
- `ambig_unidentifiable_stew_image` (cold-start), seeds 1,2: returned tier(s) `unresolved`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 212, 'protein': 7.2, 'carbs': 39.2, 'fat': 2.5600000000000005}.

## Tier mislabeling (right macros, wrong tier assigned)

- None observed.

## Tier mislabeling

- `ambig_salad_text_clarification` (cold-start), seeds 1,2,3: returned tier(s) `llm_estimate`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 190, 'protein': 3, 'carbs': 12, 'fat': 14}.
- `home_greek_yogurt_banana_oats_image` (cold), seeds 3: returned tier(s) `corroborated_web`, expected `llm_estimate`; mean MAPE 80.9%; example returned macros {'calories': 365, 'protein': 13.5, 'carbs': 55, 'fat': 10}.
- `home_greek_yogurt_banana_oats_image` (warm), seeds 3: returned tier(s) `exact_official`, expected `llm_estimate`; mean MAPE 80.9%; example returned macros {'calories': 365, 'protein': 13.5, 'carbs': 55, 'fat': 10}.

## Source page changed or unavailable

- None observed.

## Clarification not triggered when expected

- `ambig_protein_bar_no_brand_text` (cold-start), seeds 1,2,3: returned tier(s) `corroborated_web`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 205, 'protein': 18, 'carbs': 20.5, 'fat': 8.5}.

## Unresolved when resolution was possible

- `home_chicken_rice_broccoli_image` (cold), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 42.8%; example returned macros {'calories': 243.1, 'protein': 27.945000000000004, 'carbs': 23.79, 'fat': 3.2650000000000006}.
- `home_chicken_rice_broccoli_image` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 42.8%; example returned macros {'calories': 243.1, 'protein': 27.945000000000004, 'carbs': 23.79, 'fat': 3.2650000000000006}.
- `home_chicken_rice_broccoli_image` (warm), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 37.6%; example returned macros {'calories': 243.1, 'protein': 27.945000000000004, 'carbs': 23.79, 'fat': 3.2650000000000006}.
- `home_egg_avocado_banana_image` (cold), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 45.7%; example returned macros {'calories': 556.2, 'protein': 23.6, 'carbs': 48.08, 'fat': 32.48}.
- `home_egg_avocado_banana_image` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 45.7%; example returned macros {'calories': 586.42, 'protein': 23.978, 'carbs': 49.324, 'fat': 35.413999999999994}.
- `home_egg_avocado_banana_image` (warm), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 47.9%; example returned macros {'calories': 586.42, 'protein': 23.978, 'carbs': 49.324, 'fat': 35.413999999999994}.
- `home_greek_yogurt_banana_oats_image` (cold), seeds 1,2: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 100.0%; example returned macros {'calories': 0, 'protein': 0, 'carbs': 0, 'fat': 0}.
- `home_greek_yogurt_banana_oats_image` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 100.0%; example returned macros {'calories': 0, 'protein': 0, 'carbs': 0, 'fat': 0}.
- `home_greek_yogurt_banana_oats_image` (warm), seeds 1,2: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 100.0%; example returned macros {'calories': 0, 'protein': 0, 'carbs': 0, 'fat': 0}.
- `home_lentil_rice_broccoli_image` (cold), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 178.0%; example returned macros {'calories': 635.9, 'protein': 58.620000000000005, 'carbs': 76.99999999999999, 'fat': 8.56}.
- `home_lentil_rice_broccoli_image` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 163.7%; example returned macros {'calories': 579.5, 'protein': 56.54, 'carbs': 66.53999999999999, 'fat': 7.880000000000001}.
- `home_lentil_rice_broccoli_image` (warm), seeds 1,2,3: returned tier(s) `unresolved`, expected `llm_estimate`; mean MAPE 163.7%; example returned macros {'calories': 579.5, 'protein': 56.54, 'carbs': 66.53999999999999, 'fat': 7.880000000000001}.
- `home_salmon_sweet_potato_broccoli_image` (cold), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 21.9%; example returned macros {'calories': 457.5, 'protein': 34.919999999999995, 'carbs': 25.720000000000002, 'fat': 23.669999999999995}.
- `home_salmon_sweet_potato_broccoli_image` (cold-start), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 23.6%; example returned macros {'calories': 457.5, 'protein': 34.919999999999995, 'carbs': 25.720000000000002, 'fat': 23.669999999999995}.
- `home_salmon_sweet_potato_broccoli_image` (warm), seeds 1,2,3: returned tier(s) `unresolved`, expected `corroborated_web`; mean MAPE 23.6%; example returned macros {'calories': 432.1, 'protein': 33.86, 'carbs': 20.16, 'fat': 23.57}.

## Resolved when unresolved was expected

- `ambig_acai_bowl_web_disagreement_text` (cold-start), seeds 1,2,3: returned tier(s) `llm_estimate`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 312.5, 'protein': 5.4799999999999995, 'carbs': 61.440000000000005, 'fat': 6.84}.
- `ambig_unidentifiable_stew_image` (cold-start), seeds 3: returned tier(s) `exact_official`, expected `unresolved`; mean MAPE n/a; example returned macros {'calories': 414.5, 'protein': 16.2, 'carbs': 79.7, 'fat': 4.8100000000000005}.

## Provenance disagreement (sources should have agreed but did not)

- None observed.
