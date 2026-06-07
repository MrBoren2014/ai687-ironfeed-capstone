# Reproducibility Notes

I compared 450 evaluation keys across the primary and reproducibility runs.
Flagged 135 evaluations with >1% macro drift, changed unresolved/clarification status, changed tier, or missing run records.

| Run kind | Case | Pass | Pipeline | Seed | Difference | Likely source |
| --- | --- | --- | --- | ---: | --- | --- |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | Gemini + Search | 1 | calories 18.2%, protein 40.0%, carbs 6.2%, fat 25.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | Gemini + Search | 2 | calories 18.2%, protein 40.0%, carbs 11.8%, fat 25.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | Gemini + Search | 3 | calories 16.7%, protein 0.0%, carbs 25.0%, fat 11.8%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | IronFeed | 1 | calories 24.9%, protein 30.7%, carbs 18.0%, fat 45.2% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | IronFeed | 2 | calories 24.9%, protein 30.7%, carbs 18.0%, fat 45.2% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_acai_bowl_web_disagreement_text` | - | IronFeed | 3 | calories 24.9%, protein 30.7%, carbs 18.0%, fat 45.2% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | Gemini + Search | 1 | calories 5.3%, protein 11.1%, carbs 0.0%, fat 16.7% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | Gemini + Search | 2 | calories 0.0%, protein 0.0%, carbs 0.0%, fat 0.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | Gemini + Search | 3 | calories 4.8%, protein 10.0%, carbs 9.1%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | IronFeed | 1 | calories 0.0%, protein 2.8%, carbs 2.4%, fat 5.9% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | IronFeed | 2 | calories 4.8%, protein 2.9%, carbs 4.8%, fat 11.1% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_protein_bar_no_brand_text` | - | IronFeed | 3 | calories 0.0%, protein 3.0%, carbs 2.4%, fat 5.6% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_salad_text_clarification` | - | IronFeed | 2 | calories 21.1%, protein 33.3%, carbs 33.3%, fat 20.0% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_salad_text_clarification` | - | IronFeed | 3 | calories 0.0%, protein 0.0%, carbs 16.7%, fat 0.0% | Live source lookup or model/provider stochasticity |
| cold_start_30 | `ambig_turkey_sandwich_text_clarification` | - | Gemini + Search | 1 | calories 4.4%, protein 21.4%, carbs 11.8%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_turkey_sandwich_text_clarification` | - | Gemini + Search | 3 | calories 0.0%, protein 21.4%, carbs 8.6%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_unidentifiable_stew_image` | - | Gemini + Search | 1 | calories 0.0%, protein 14.3%, carbs 9.1%, fat 6.2% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_unidentifiable_stew_image` | - | Gemini + Search | 2 | calories 4.6%, protein 0.0%, carbs 18.2%, fat 6.2% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `ambig_unidentifiable_stew_image` | - | IronFeed | 2 | calories 95.5%, protein 125.0%, carbs 103.3%, fat 87.9%; status/tier changed | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `barcode_quest_cookies_cream_bar_0888849000029` | - | Gemini + Search | 1 | calories 5.0%, protein 0.0%, carbs 4.8%, fat 12.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `barcode_quest_cookies_cream_bar_0888849000029` | - | Gemini + Search | 2 | calories 5.0%, protein 0.0%, carbs 4.8%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `barcode_simply_asia_thai_peanut_noodle_0737628064502` | - | Gemini + Search | 1 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `barcode_simply_asia_thai_peanut_noodle_0737628064502` | - | Gemini + Search | 3 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_chickfila_chicken_sandwich_image` | - | Gemini + Search | 1 | calories 2.3%, protein 3.4%, carbs 4.8%, fat 5.6% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_chickfila_chicken_sandwich_image` | - | Gemini + Search | 3 | calories 2.3%, protein 3.4%, carbs 4.8%, fat 5.6% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_chickfila_chicken_sandwich_image` | - | IronFeed | 1 | calories 4.5%, protein 3.6%, carbs 2.5%, fat 5.3% | Live restaurant page/parser variance or model/provider stochasticity |
| cold_start_30 | `chain_chickfila_chicken_sandwich_image` | - | IronFeed | 2 | calories 4.5%, protein 3.6%, carbs 2.5%, fat 5.3% | Live restaurant page/parser variance or model/provider stochasticity |
| cold_start_30 | `chain_chipotle_chicken_bowl_text` | - | Gemini + Search | 1 | calories 3.7%, protein 19.0%, carbs 14.1%, fat 12.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_chipotle_chicken_bowl_text` | - | Gemini + Search | 2 | calories 3.7%, protein 19.0%, carbs 14.1%, fat 12.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_chipotle_chicken_bowl_text` | - | Gemini + Search | 3 | calories 4.4%, protein 19.0%, carbs 14.1%, fat 12.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_mcdonalds_big_mac_image` | - | Gemini + Search | 1 | calories 1.7%, protein 0.0%, carbs 2.2%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_mcdonalds_big_mac_image` | - | Gemini + Search | 2 | calories 1.7%, protein 0.0%, carbs 2.2%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_mcdonalds_big_mac_image` | - | Gemini + Search | 3 | calories 1.7%, protein 0.0%, carbs 2.2%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_starbucks_caramel_protein_latte_text` | - | Gemini + Search | 2 | calories 15.6%, protein 25.9%, carbs 13.2%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_subway_turkey_breast_6in_text` | - | Gemini + Search | 1 | calories 0.0%, protein 0.0%, carbs 13.0%, fat 14.3% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_subway_turkey_breast_6in_text` | - | Gemini + Search | 2 | calories 0.0%, protein 0.0%, carbs 15.2%, fat 42.9% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_subway_turkey_breast_6in_text` | - | Gemini + Search | 3 | calories 0.0%, protein 0.0%, carbs 13.0%, fat 14.3% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_bean_burrito_text` | - | Gemini + Search | 1 | calories 11.4%, protein 10.3%, carbs 2.7%, fat 20.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_bean_burrito_text` | - | Gemini + Search | 2 | calories 0.0%, protein 0.0%, carbs 0.0%, fat 10.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_bean_burrito_text` | - | Gemini + Search | 3 | calories 8.9%, protein 11.0%, carbs 4.3%, fat 18.7% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_crunchwrap_supreme_image` | - | Gemini + Search | 1 | calories 0.0%, protein 6.7%, carbs 1.4%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_crunchwrap_supreme_image` | - | Gemini + Search | 2 | calories 0.0%, protein 6.2%, carbs 38.5%, fat 25.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `chain_tacobell_crunchwrap_supreme_image` | - | Gemini + Search | 3 | calories 0.0%, protein 0.0%, carbs 1.4%, fat 5.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_egg_avocado_banana_image` | - | Gemini + Search | 1 | calories 17.4%, protein 0.0%, carbs 10.5%, fat 41.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_egg_avocado_banana_image` | - | Gemini + Search | 2 | calories 8.7%, protein 5.5%, carbs 0.0%, fat 15.4% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_egg_avocado_banana_image` | - | Gemini + Search | 3 | calories 8.7%, protein 9.1%, carbs 21.1%, fat 30.8% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_egg_avocado_banana_image` | - | IronFeed | 1 | calories 5.2%, protein 1.6%, carbs 2.5%, fat 8.3% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `home_egg_avocado_banana_image` | - | IronFeed | 2 | calories 5.4%, protein 1.6%, carbs 2.6%, fat 9.0% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `home_greek_yogurt_banana_oats_image` | - | Gemini + Search | 1 | calories 16.7%, protein 14.3%, carbs 23.6%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_greek_yogurt_banana_oats_image` | - | Gemini + Search | 3 | calories 7.9%, protein 14.3%, carbs 15.4%, fat 28.6% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_lentil_rice_broccoli_image` | - | Gemini + Search | 2 | calories 8.2%, protein 8.6%, carbs 8.7%, fat 7.1% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_lentil_rice_broccoli_image` | - | IronFeed | 1 | calories 9.7%, protein 3.7%, carbs 15.7%, fat 8.6% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `home_lentil_rice_broccoli_image` | - | IronFeed | 3 | calories 9.7%, protein 3.7%, carbs 15.7%, fat 8.6% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `home_salmon_sweet_potato_broccoli_image` | - | Gemini + Search | 1 | calories 0.0%, protein 0.0%, carbs 6.2%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_salmon_sweet_potato_broccoli_image` | - | Gemini + Search | 2 | calories 11.5%, protein 10.5%, carbs 7.1%, fat 18.2% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `home_salmon_sweet_potato_broccoli_image` | - | IronFeed | 3 | calories 5.9%, protein 3.1%, carbs 27.6%, fat 0.4% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| cold_start_30 | `usda_chicken_rice_broccoli` | - | Gemini + Search | 1 | calories 5.4%, protein 0.0%, carbs 4.0%, fat 12.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_chicken_rice_broccoli` | - | Gemini + Search | 2 | calories 23.1%, protein 4.6%, carbs 11.1%, fat 100.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_chicken_rice_broccoli` | - | Gemini + Search | 3 | calories 6.7%, protein 0.0%, carbs 2.0%, fat 14.3% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_eggs_sweet_potato_broccoli` | - | Gemini + Search | 1 | calories 6.2%, protein 16.1%, carbs 1.5%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_eggs_sweet_potato_broccoli` | - | Gemini + Search | 2 | calories 10.9%, protein 6.1%, carbs 0.0%, fat 23.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_eggs_sweet_potato_broccoli` | - | Gemini + Search | 3 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_greek_yogurt_banana_oats` | - | Gemini + Search | 1 | calories 2.7%, protein 4.2%, carbs 1.6%, fat 33.3% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_greek_yogurt_banana_oats` | - | Gemini + Search | 2 | calories 2.7%, protein 4.2%, carbs 1.6%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_greek_yogurt_banana_oats` | - | Gemini + Search | 3 | calories 2.7%, protein 4.2%, carbs 3.1%, fat 0.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_lentil_rice_avocado_bowl` | - | Gemini + Search | 1 | calories 9.0%, protein 11.3%, carbs 11.9%, fat 10.0% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_lentil_rice_avocado_bowl` | - | Gemini + Search | 3 | calories 11.9%, protein 42.7%, carbs 15.0%, fat 6.2% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_salmon_sweet_potato_broccoli` | - | Gemini + Search | 1 | calories 16.5%, protein 10.0%, carbs 6.7%, fat 23.5% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_salmon_sweet_potato_broccoli` | - | Gemini + Search | 2 | calories 0.0%, protein 0.0%, carbs 6.7%, fat 5.9% | Google Search grounding variance or model stochasticity |
| cold_start_30 | `usda_salmon_sweet_potato_broccoli` | - | Gemini + Search | 3 | calories 16.5%, protein 7.3%, carbs 9.1%, fat 23.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | cold | Gemini + Search | 1 | calories 42.9%, protein 36.4%, carbs 18.4%, fat 87.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | cold | Gemini + Search | 2 | calories 1.6%, protein 0.0%, carbs 7.9%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | cold | IronFeed | 1 | calories 32.8%, protein 12.3%, carbs 68.3%, fat 8.1% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | cold | IronFeed | 2 | calories 24.7%, protein 10.9%, carbs 40.6%, fat 7.5% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | warm | Gemini + Search | 1 | calories 42.9%, protein 59.1%, carbs 18.4%, fat 87.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | warm | Gemini + Search | 2 | calories 1.6%, protein 0.0%, carbs 7.9%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_chicken_rice_broccoli_image` | warm | IronFeed | 2 | calories 24.7%, protein 10.9%, carbs 40.6%, fat 7.5% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | Gemini + Search | 1 | calories 10.5%, protein 0.0%, carbs 11.8%, fat 22.2% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | Gemini + Search | 2 | calories 0.0%, protein 7.7%, carbs 0.0%, fat 4.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | Gemini + Search | 3 | calories 0.0%, protein 3.8%, carbs 9.5%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | IronFeed | 1 | calories 5.4%, protein 1.6%, carbs 2.6%, fat 9.0% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | IronFeed | 2 | calories 5.2%, protein 1.6%, carbs 2.5%, fat 8.3% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | cold | IronFeed | 3 | calories 5.4%, protein 1.6%, carbs 2.6%, fat 9.0% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | Gemini + Search | 1 | calories 0.0%, protein 0.0%, carbs 10.5%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | Gemini + Search | 2 | calories 0.0%, protein 7.7%, carbs 0.0%, fat 4.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | Gemini + Search | 3 | calories 0.5%, protein 0.0%, carbs 0.0%, fat 7.1% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | IronFeed | 1 | calories 5.2%, protein 1.6%, carbs 2.5%, fat 8.3% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | IronFeed | 2 | calories 5.4%, protein 1.6%, carbs 2.6%, fat 9.0% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_egg_avocado_banana_image` | warm | IronFeed | 3 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | cold | Gemini + Search | 1 | calories 10.5%, protein 0.0%, carbs 16.1%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | cold | Gemini + Search | 2 | calories 20.0%, protein 16.7%, carbs 30.9%, fat 0.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | cold | Gemini + Search | 3 | calories 20.0%, protein 6.7%, carbs 44.0%, fat 10.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | cold | IronFeed | 3 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | warm | Gemini + Search | 1 | calories 10.5%, protein 0.0%, carbs 16.1%, fat 12.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | warm | Gemini + Search | 2 | calories 23.5%, protein 6.7%, carbs 44.0%, fat 0.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | warm | Gemini + Search | 3 | calories 20.0%, protein 16.7%, carbs 30.9%, fat 0.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_greek_yogurt_banana_oats_image` | warm | IronFeed | 3 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_lentil_rice_broccoli_image` | cold | IronFeed | 1 | calories 8.9%, protein 3.5%, carbs 13.6%, fat 7.9% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_lentil_rice_broccoli_image` | cold | IronFeed | 3 | calories 8.9%, protein 3.5%, carbs 13.6%, fat 7.9% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_lentil_rice_broccoli_image` | warm | IronFeed | 2 | calories 9.7%, protein 3.7%, carbs 15.7%, fat 8.6% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | cold | Gemini + Search | 1 | calories 10.3%, protein 9.5%, carbs 6.7%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | cold | Gemini + Search | 2 | calories 10.3%, protein 9.5%, carbs 6.7%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | cold | Gemini + Search | 3 | calories 10.3%, protein 9.5%, carbs 12.5%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | cold | IronFeed | 2 | calories 5.9%, protein 3.1%, carbs 27.6%, fat 0.4% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | cold | IronFeed | 3 | calories 5.6%, protein 3.0%, carbs 21.6%, fat 0.4% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | warm | Gemini + Search | 1 | calories 10.3%, protein 9.5%, carbs 6.7%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | warm | Gemini + Search | 2 | calories 10.3%, protein 9.5%, carbs 6.7%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | warm | Gemini + Search | 3 | calories 10.3%, protein 9.5%, carbs 12.5%, fat 15.4% | Google Search grounding variance or model stochasticity |
| repeat_10 | `home_salmon_sweet_potato_broccoli_image` | warm | IronFeed | 1 | calories 5.9%, protein 3.1%, carbs 27.6%, fat 0.4% | Vision analysis, preset cache behavior, or model/provider stochasticity |
| repeat_10 | `usda_chicken_rice_broccoli` | cold | Gemini + Search | 1 | calories 20.9%, protein 4.6%, carbs 8.9%, fat 75.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_chicken_rice_broccoli` | cold | Gemini + Search | 3 | calories 14.0%, protein 3.0%, carbs 11.1%, fat 75.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_chicken_rice_broccoli` | warm | Gemini + Search | 1 | calories 6.6%, protein 4.6%, carbs 8.9%, fat 25.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_chicken_rice_broccoli` | warm | Gemini + Search | 3 | calories 2.2%, protein 1.5%, carbs 0.0%, fat 0.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | cold | Gemini + Search | 1 | calories 100.0%, protein 100.0%, carbs 100.0%, fat 100.0%; status/tier changed | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | cold | Gemini + Search | 2 | calories 1.1%, protein 0.0%, carbs 5.6%, fat 13.3% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | cold | Gemini + Search | 3 | calories 9.8%, protein 8.0%, carbs 1.9%, fat 4.8% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | warm | Gemini + Search | 1 | calories 10.9%, protein 0.0%, carbs 0.0%, fat 40.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | warm | Gemini + Search | 2 | calories 1.1%, protein 0.0%, carbs 5.6%, fat 13.3% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_eggs_sweet_potato_broccoli` | warm | Gemini + Search | 3 | calories 4.9%, protein 12.6%, carbs 2.1%, fat 5.7% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | cold | Gemini + Search | 1 | calories 19.7%, protein 4.2%, carbs 17.7%, fat 100.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | cold | Gemini + Search | 2 | calories 5.6%, protein 8.3%, carbs 0.0%, fat 100.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | cold | Gemini + Search | 3 | calories 19.7%, protein 16.7%, carbs 9.7%, fat 100.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | warm | Gemini + Search | 1 | calories 4.2%, protein 8.3%, carbs 3.2%, fat 50.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | warm | Gemini + Search | 2 | calories 5.6%, protein 8.3%, carbs 0.0%, fat 100.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_greek_yogurt_banana_oats` | warm | Gemini + Search | 3 | calories 2.8%, protein 4.2%, carbs 3.2%, fat 100.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | cold | Gemini + Search | 1 | calories 19.8%, protein 17.6%, carbs 25.8%, fat 0.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | cold | Gemini + Search | 2 | calories 0.0%, protein 9.7%, carbs 2.8%, fat 5.9% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | cold | Gemini + Search | 3 | calories 0.0%, protein 10.2%, carbs 0.4%, fat 7.0% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | warm | Gemini + Search | 1 | calories 16.7%, protein 20.0%, carbs 26.4%, fat 5.9% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | warm | Gemini + Search | 2 | calories 0.0%, protein 9.7%, carbs 2.8%, fat 5.9% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_lentil_rice_avocado_bowl` | warm | Gemini + Search | 3 | calories 10.4%, protein 15.3%, carbs 16.4%, fat 9.1% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_salmon_sweet_potato_broccoli` | cold | Gemini + Search | 2 | calories 16.5%, protein 10.0%, carbs 6.7%, fat 23.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_salmon_sweet_potato_broccoli` | cold | Gemini + Search | 3 | calories 16.5%, protein 10.0%, carbs 6.7%, fat 23.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_salmon_sweet_potato_broccoli` | warm | Gemini + Search | 2 | calories 16.5%, protein 10.0%, carbs 6.7%, fat 23.5% | Google Search grounding variance or model stochasticity |
| repeat_10 | `usda_salmon_sweet_potato_broccoli` | warm | Gemini + Search | 3 | calories 16.5%, protein 10.0%, carbs 6.7%, fat 23.5% | Google Search grounding variance or model stochasticity |
