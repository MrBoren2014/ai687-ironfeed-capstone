#!/usr/bin/env python3
import argparse
import json
import math
import os
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

try:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
except Exception:  # pragma: no cover - handled at runtime
    matplotlib = None
    plt = None


ROOT = Path.cwd()
RESEARCH_ROOT = Path(os.environ.get("AI687_PACKAGE_ROOT", ROOT))
CASES_PATH = RESEARCH_ROOT / "cases" / "v1_frozen_30.json"
ANALYSIS_DIR = RESEARCH_ROOT / "analysis"
FIGURES_DIR = RESEARCH_ROOT / "figures"
SUMMARY_PATH = ANALYSIS_DIR / "v1_summary.json"
TABLES_PATH = ANALYSIS_DIR / "tables.md"
FAILURE_PATH = ANALYSIS_DIR / "failure_cases.md"
REPRO_PATH = ANALYSIS_DIR / "reproducibility_notes.md"
CAPTIONS_PATH = FIGURES_DIR / "captions.md"
README_PATH = RESEARCH_ROOT / "README.md"

PIPELINES = ["A_plain_gemini", "B_gemini_grounded", "C_ironfeed"]
PIPELINE_LABELS = {
    "A_plain_gemini": "Plain Gemini",
    "B_gemini_grounded": "Gemini + Search",
    "C_ironfeed": "IronFeed",
}
INPUT_TYPE_LABELS = {
    "barcode": "barcode",
    "common_ingredient": "common ingredient",
    "chain_restaurant": "chain restaurant",
    "home_cooked": "home-cooked",
    "ambiguous": "ambiguous",
}
MACROS = ["calories", "protein", "carbs", "fat"]
T_CRIT_95_DF2 = 4.303
PRIOR_V4_ACCURACY = {
    "C_ironfeed": 84.4,
    "B_gemini_grounded": 60.0,
    "A_plain_gemini": 44.9,
}


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def write_text(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def write_json(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def roundn(value, digits=3):
    if value is None:
        return None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    return round(float(value), digits)


def finite(value):
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except Exception:
        return None


def macro_value(record, macro):
    return finite((record.get("returned_macros") or {}).get(macro))


def truth_value(case, macro):
    return finite((case.get("ground_truth_macros") or {}).get(macro))


def complete_macros(record):
    return all(macro_value(record, macro) is not None for macro in MACROS)


def has_truth(case):
    return bool(case.get("ground_truth_macros")) and all(truth_value(case, macro) is not None for macro in MACROS)


def pct_error(pred, actual):
    if actual is None or pred is None:
        return None
    if abs(actual) < 1e-9:
        if abs(pred) < 1e-9:
            return 0.0
        return None
    return abs(pred - actual) / abs(actual) * 100


def macro_errors(record, case, penalize_missing=True):
    errors = {}
    for macro in MACROS:
        actual = truth_value(case, macro)
        pred = macro_value(record, macro)
        error = pct_error(pred, actual)
        if error is None and actual is not None and abs(actual) < 1e-9:
            errors[macro] = None
        elif error is None and penalize_missing:
            errors[macro] = 100.0
        else:
            errors[macro] = error
    return errors


def record_mape(record, case, penalize_missing=True):
    if not has_truth(case):
        return None
    errors = [v for v in macro_errors(record, case, penalize_missing).values() if v is not None]
    if not errors:
        return None
    return sum(errors) / len(errors)


def record_accuracy_pct(record, case):
    if not has_truth(case):
        return None
    errors = macro_errors(record, case, penalize_missing=True)
    values = []
    for macro in MACROS:
        error = errors.get(macro)
        if error is None:
            continue
        values.append(max(0.0, 100.0 - error))
    if not values:
        return None
    return sum(values) / len(values)


def is_near_exact(record, case):
    if not has_truth(case) or record.get("unresolved") or not complete_macros(record):
        return False
    for macro in MACROS:
        actual = truth_value(case, macro)
        pred = macro_value(record, macro)
        if actual is None or pred is None:
            return False
        if abs(actual) < 1e-9:
            if abs(pred - actual) > 1.0:
                return False
        elif abs(pred - actual) / abs(actual) > 0.05:
            return False
    return True


def ci95(values):
    values = [float(v) for v in values if v is not None and math.isfinite(float(v))]
    if not values:
        return {"mean": None, "ci95": None, "low": None, "high": None, "n": 0, "seed_values": []}
    mean = sum(values) / len(values)
    if len(values) <= 1:
        margin = 0.0
    else:
        variance = sum((v - mean) ** 2 for v in values) / (len(values) - 1)
        margin = T_CRIT_95_DF2 * math.sqrt(variance) / math.sqrt(len(values))
    return {
        "mean": roundn(mean, 4),
        "ci95": roundn(margin, 4),
        "low": roundn(mean - margin, 4),
        "high": roundn(mean + margin, 4),
        "n": len(values),
        "seed_values": [roundn(v, 4) for v in values],
    }


def fmt_ci(metric, suffix="", digits=1):
    mean = metric.get("mean")
    margin = metric.get("ci95")
    if mean is None:
        return "n/a"
    return f"{mean:.{digits}f} +/- {margin:.{digits}f}{suffix}"


def case_lookup():
    payload = load_json(CASES_PATH)
    return {case["case_id"]: case for case in payload["cases"]}


def base_case_id(record):
    if record.get("source_case_id"):
        return record["source_case_id"]
    return str(record["case_id"]).split("::")[0]


def seed_metric(records, cases, pipeline, seed, input_type=None, tier=None, pass_name=None):
    selected = [
        r
        for r in records
        if r.get("pipeline") == pipeline
        and int(r.get("seed", -1)) == int(seed)
        and (input_type is None or r.get("input_type") == input_type)
        and (pass_name is None or r.get("repeat_pass") == pass_name)
        and (tier is None or r.get("returned_provenance_tier") == tier)
    ]
    truth_records = [r for r in selected if has_truth(cases.get(base_case_id(r), {}))]
    all_mape = [
        record_mape(r, cases[base_case_id(r)], penalize_missing=True)
        for r in truth_records
    ]
    all_mape = [v for v in all_mape if v is not None]
    all_accuracy = [
        record_accuracy_pct(r, cases[base_case_id(r)])
        for r in truth_records
    ]
    all_accuracy = [v for v in all_accuracy if v is not None]
    numeric_answered = [r for r in selected if complete_macros(r) and not r.get("unresolved")]
    near_exact = [r for r in truth_records if is_near_exact(r, cases[base_case_id(r)])]
    latency_values = [finite(r.get("latency_ms")) for r in selected]
    cost_values = [finite(r.get("estimated_cost_usd")) for r in selected]
    latency_values = [v for v in latency_values if v is not None]
    cost_values = [v for v in cost_values if v is not None]
    macro_mape = {}
    for macro in MACROS:
        values = []
        for r in truth_records:
            case = cases[base_case_id(r)]
            error = macro_errors(r, case, penalize_missing=True).get(macro)
            if error is not None:
                values.append(error)
        macro_mape[macro] = sum(values) / len(values) if values else None
    mean_mape = sum(all_mape) / len(all_mape) if all_mape else None
    mean_accuracy = sum(all_accuracy) / len(all_accuracy) if all_accuracy else None
    return {
        "evaluation_count": len(selected),
        "truth_evaluation_count": len(truth_records),
        "accuracy_pct": mean_accuracy,
        "overall_mape_pct": mean_mape,
        "macro_mape_pct": macro_mape,
        "coverage_rate_pct": 100.0 * len(numeric_answered) / len(selected) if selected else None,
        "near_exact_rate_pct": 100.0 * len(near_exact) / len(truth_records) if truth_records else None,
        "mean_latency_ms": sum(latency_values) / len(latency_values) if latency_values else None,
        "median_latency_ms": float(np.median(latency_values)) if latency_values else None,
        "mean_cost_usd": sum(cost_values) / len(cost_values) if cost_values else None,
    }


def aggregate_pipeline_metrics(records, cases, input_type=None, tier=None, pass_name=None):
    output = {}
    for pipeline in PIPELINES:
        seed_metrics = [seed_metric(records, cases, pipeline, seed, input_type, tier, pass_name) for seed in [1, 2, 3]]
        output[pipeline] = {
            "evaluation_count": sum(m["evaluation_count"] for m in seed_metrics),
            "truth_evaluation_count": sum(m["truth_evaluation_count"] for m in seed_metrics),
            "accuracy_pct": ci95([m["accuracy_pct"] for m in seed_metrics]),
            "overall_mape_pct": ci95([m["overall_mape_pct"] for m in seed_metrics]),
            "coverage_rate_pct": ci95([m["coverage_rate_pct"] for m in seed_metrics]),
            "near_exact_rate_pct": ci95([m["near_exact_rate_pct"] for m in seed_metrics]),
            "mean_latency_ms": ci95([m["mean_latency_ms"] for m in seed_metrics]),
            "median_latency_ms": ci95([m["median_latency_ms"] for m in seed_metrics]),
            "mean_cost_usd": ci95([m["mean_cost_usd"] for m in seed_metrics]),
            "macro_mape_pct": {
                macro: ci95([m["macro_mape_pct"].get(macro) for m in seed_metrics])
                for macro in MACROS
            },
        }
    return output


def tier_metrics(records, cases):
    c_records = [r for r in records if r.get("pipeline") == "C_ironfeed"]
    tiers = sorted(set(r.get("returned_provenance_tier") or "none" for r in c_records))
    output = {}
    for tier in tiers:
        selected = [r for r in c_records if (r.get("returned_provenance_tier") or "none") == tier]
        truth_records = [r for r in selected if has_truth(cases.get(base_case_id(r), {}))]
        mapes = [record_mape(r, cases[base_case_id(r)], True) for r in truth_records]
        mapes = [v for v in mapes if v is not None]
        near = [r for r in truth_records if is_near_exact(r, cases[base_case_id(r)])]
        correct = [
            r
            for r in selected
            if (r.get("returned_provenance_tier") or "none")
            == (cases.get(base_case_id(r), {}).get("expected_provenance_tier") or "none")
        ]
        output[tier] = {
            "evaluation_count": len(selected),
            "case_count": len(set(base_case_id(r) for r in selected)),
            "mape_pct": roundn(sum(mapes) / len(mapes), 4) if mapes else None,
            "near_exact_rate_pct": roundn(100 * len(near) / len(truth_records), 4) if truth_records else None,
            "tier_label_correctness_rate_pct": roundn(100 * len(correct) / len(selected), 4) if selected else None,
        }
    return output


def tier_label_correctness(records, cases):
    selected = [r for r in records if r.get("pipeline") == "C_ironfeed"]
    if not selected:
        return None
    correct = [
        r
        for r in selected
        if (r.get("returned_provenance_tier") or "none")
        == (cases.get(base_case_id(r), {}).get("expected_provenance_tier") or "none")
    ]
    return 100.0 * len(correct) / len(selected)


def calibration_check(tiers):
    required = ["exact_official", "corroborated_web", "llm_estimate"]
    missing = [tier for tier in required if tiers.get(tier, {}).get("mape_pct") is None]
    if missing:
        return {
            "passed": False,
            "reason": f"Missing numeric MAPE for tier(s): {', '.join(missing)}",
        }
    values = [tiers[tier]["mape_pct"] for tier in required]
    passed = values[0] < values[1] < values[2]
    return {
        "passed": passed,
        "order": dict(zip(required, values)),
        "reason": "exact_official < corroborated_web < llm_estimate" if passed else "Calibration monotonicity violated",
    }


def prior_comparison(pipeline_metrics):
    output = {}
    for pipeline, prior in PRIOR_V4_ACCURACY.items():
        observed = pipeline_metrics.get(pipeline, {}).get("accuracy_pct", {}).get("mean")
        swing = None if observed is None else observed - prior
        output[pipeline] = {
            "prior_v4_accuracy_pct": prior,
            "observed_accuracy_pct": observed,
            "swing_pp": roundn(swing, 3) if swing is not None else None,
            "flagged_gt_5pp": swing is not None and abs(swing) > 5,
            "possible_explanation": (
                "Likely due to live web/model/source changes, image-photo replacement, or production resolver behavior on frozen cases."
                if swing is not None and abs(swing) > 5
                else None
            ),
        }
    return output


def table_6_1(metrics):
    lines = [
        "## Table 6.1. Headline comparison",
        "",
        "| Pipeline | Accuracy | MAPE | Coverage | Near-exact | Mean latency | Mean cost |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for pipeline in PIPELINES:
        m = metrics[pipeline]
        lines.append(
            "| {label} | {acc} | {mape} | {coverage} | {near} | {latency} | {cost} |".format(
                label=PIPELINE_LABELS[pipeline],
                acc=fmt_ci(m["accuracy_pct"], "%"),
                mape=fmt_ci(m["overall_mape_pct"], "%"),
                coverage=fmt_ci(m["coverage_rate_pct"], "%"),
                near=fmt_ci(m["near_exact_rate_pct"], "%"),
                latency=fmt_ci(m["mean_latency_ms"], " ms", digits=0),
                cost=fmt_ci(m["mean_cost_usd"], " USD", digits=5),
            )
        )
    return "\n".join(lines)


def table_6_2(input_metrics):
    lines = [
        "## Table 6.2. Per-input-type breakdown",
        "",
        "| Input type | Pipeline | Accuracy | MAPE |",
        "| --- | --- | ---: | ---: |",
    ]
    for input_type in ["barcode", "common_ingredient", "chain_restaurant", "home_cooked", "ambiguous"]:
        for pipeline in PIPELINES:
            m = input_metrics[input_type][pipeline]
            lines.append(
                f"| {INPUT_TYPE_LABELS[input_type]} | {PIPELINE_LABELS[pipeline]} | {fmt_ci(m['accuracy_pct'], '%')} | {fmt_ci(m['overall_mape_pct'], '%')} |"
            )
    return "\n".join(lines)


def table_6_3(tiers):
    lines = [
        "## Table 6.3. IronFeed tier calibration",
        "",
        "| Tier | Case count | MAPE | Near-exact rate | Tier label correctness rate |",
        "| --- | ---: | ---: | ---: | ---: |",
    ]
    for tier in ["exact_official", "corroborated_web", "llm_estimate", "unresolved", "none"]:
        if tier not in tiers:
            continue
        row = tiers[tier]
        mape = "n/a" if row["mape_pct"] is None else f"{row['mape_pct']:.1f}%"
        near = "n/a" if row["near_exact_rate_pct"] is None else f"{row['near_exact_rate_pct']:.1f}%"
        corr = "n/a" if row["tier_label_correctness_rate_pct"] is None else f"{row['tier_label_correctness_rate_pct']:.1f}%"
        lines.append(f"| `{tier}` | {row['case_count']} | {mape} | {near} | {corr} |")
    return "\n".join(lines)


def make_tables(metrics, input_metrics, tiers):
    text = "\n\n".join([table_6_1(metrics), table_6_2(input_metrics), table_6_3(tiers)])
    text += "\n\nNote. Values are mean +/- 95% CI across three seeds. Three seeds support variance reporting only and are not sufficient for statistical significance claims.\n"
    write_text(TABLES_PATH, text)


def ensure_matplotlib():
    if plt is None:
        raise RuntimeError("matplotlib is not installed. Install matplotlib before generating Task 5 figures.")


def plot_bar_with_ci(labels, means, cis, title, ylabel, path, color="#3B82F6"):
    ensure_matplotlib()
    fig, ax = plt.subplots(figsize=(7.2, 4.8))
    x = np.arange(len(labels))
    ax.bar(x, means, yerr=cis, color=color, edgecolor="#111827", linewidth=0.6, capsize=5)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, rotation=0)
    ax.set_ylabel(ylabel)
    ax.set_title(title)
    ax.grid(axis="y", color="#E5E7EB", linewidth=0.8)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(path, dpi=300)
    plt.close(fig)


def make_figures(metrics, input_metrics, warm_records, cases, tiers):
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    labels = [PIPELINE_LABELS[p] for p in PIPELINES]
    means = [metrics[p]["accuracy_pct"]["mean"] or 0 for p in PIPELINES]
    cis = [metrics[p]["accuracy_pct"]["ci95"] or 0 for p in PIPELINES]
    plot_bar_with_ci(
        labels,
        means,
        cis,
        "Overall Accuracy by Pipeline",
        "Accuracy (%)",
        FIGURES_DIR / "figure_2_overall_accuracy.png",
        "#2563EB",
    )

    ensure_matplotlib()
    input_types = ["barcode", "common_ingredient", "chain_restaurant", "home_cooked", "ambiguous"]
    fig, ax = plt.subplots(figsize=(9.2, 5.2))
    x = np.arange(len(input_types))
    width = 0.24
    colors = ["#64748B", "#0F766E", "#DC2626"]
    for i, pipeline in enumerate(PIPELINES):
        values = [input_metrics[t][pipeline]["accuracy_pct"]["mean"] or 0 for t in input_types]
        ax.bar(x + (i - 1) * width, values, width, label=PIPELINE_LABELS[pipeline], color=colors[i], edgecolor="#111827", linewidth=0.4)
    ax.set_xticks(x)
    ax.set_xticklabels([INPUT_TYPE_LABELS[t] for t in input_types], rotation=20, ha="right")
    ax.set_ylabel("Accuracy (%)")
    ax.set_title("Accuracy by Input Type")
    ax.grid(axis="y", color="#E5E7EB", linewidth=0.8)
    ax.legend(frameon=False)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(FIGURES_DIR / "figure_3_accuracy_by_input_type.png", dpi=300)
    plt.close(fig)

    repeat_latency = defaultdict(lambda: {"cold": [], "warm": []})
    for record in warm_records:
        if record.get("repeat_pass") in ("cold", "warm"):
            val = finite(record.get("latency_ms"))
            if val is not None:
                repeat_latency[record["pipeline"]][record["repeat_pass"]].append(val)
    fig, ax = plt.subplots(figsize=(8.2, 4.8))
    x = np.arange(len(PIPELINES))
    width = 0.34
    cold_values = [np.mean(repeat_latency[p]["cold"]) if repeat_latency[p]["cold"] else 0 for p in PIPELINES]
    warm_values = [np.mean(repeat_latency[p]["warm"]) if repeat_latency[p]["warm"] else 0 for p in PIPELINES]
    ax.bar(x - width / 2, cold_values, width, label="Cold pass", color="#475569", edgecolor="#111827", linewidth=0.4)
    ax.bar(x + width / 2, warm_values, width, label="Warm pass", color="#14B8A6", edgecolor="#111827", linewidth=0.4)
    ax.set_xticks(x)
    ax.set_xticklabels([PIPELINE_LABELS[p] for p in PIPELINES])
    ax.set_ylabel("Latency (ms)")
    ax.set_title("Repeat-Meal Latency: Cold vs Warm")
    ax.grid(axis="y", color="#E5E7EB", linewidth=0.8)
    ax.legend(frameon=False)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(FIGURES_DIR / "figure_4_repeat_latency_cold_vs_warm.png", dpi=300)
    plt.close(fig)

    tier_labels = [tier for tier in ["exact_official", "corroborated_web", "llm_estimate", "unresolved"] if tier in tiers]
    tier_values = [tiers[tier]["mape_pct"] or 0 for tier in tier_labels]
    plot_bar_with_ci(
        tier_labels,
        tier_values,
        [0 for _ in tier_values],
        "Pipeline C MAPE by Provenance Tier",
        "MAPE (%)",
        FIGURES_DIR / "figure_5_ironfeed_tier_mape.png",
        "#0F766E",
    )

    captions = """# Figure Captions

Figure 2. Overall macro accuracy by pipeline for the 30-case cold-start benchmark. Error bars show 95% confidence intervals across three seeds.

Figure 3. Macro accuracy by input type and pipeline for the 30-case cold-start benchmark.

Figure 4. Mean latency for repeat-meal cold and warm passes by pipeline.

Figure 5. Mean absolute percentage error for Pipeline C grouped by returned IronFeed provenance tier.
"""
    write_text(CAPTIONS_PATH, captions)


def classify_failure(record, case, near_exact, tier_correct):
    if case.get("expected_outcome") == "clarification_request" and not record.get("clarification_triggered"):
        return "Clarification not triggered when expected"
    if case.get("expected_outcome") == "unresolved" and not record.get("unresolved"):
        return "Resolved when unresolved was expected"
    if record.get("unresolved") and has_truth(case):
        return "Unresolved when resolution was possible"
    if not tier_correct:
        return "Tier mislabeling (right macros, wrong tier assigned)" if near_exact else "Tier mislabeling"
    if "disagreement" in case["case_id"]:
        return "Provenance disagreement (sources should have agreed but did not)"
    if record.get("error") or "timeout" in str(record.get("full_response_text", "")).lower():
        return "Source page changed or unavailable"
    if case.get("input_type") in ("home_cooked", "common_ingredient"):
        return "Wrong portion estimate"
    if case.get("input_type") in ("barcode", "chain_restaurant"):
        return "Wrong food identification"
    return "Wrong portion estimate"


def make_failure_cases(cold_records, warm_records, cases):
    records = [r for r in cold_records + warm_records if r.get("pipeline") == "C_ironfeed"]
    grouped_records = defaultdict(list)
    for record in records:
        case = cases.get(base_case_id(record))
        if not case:
            continue
        near = is_near_exact(record, case)
        tier_correct = (record.get("returned_provenance_tier") or "none") == (
            case.get("expected_provenance_tier") or "none"
        )
        if near and tier_correct:
            continue
        mode = classify_failure(record, case, near, tier_correct)
        grouped_records[(mode, base_case_id(record), record.get("repeat_pass") or "cold_start")].append(record)

    c_repeat = [r for r in warm_records if r.get("pipeline") == "C_ironfeed"]
    cold_repeat = [r for r in c_repeat if r.get("repeat_pass") == "cold"]
    warm_repeat = [r for r in c_repeat if r.get("repeat_pass") == "warm"]
    cold_near = [r for r in cold_repeat if is_near_exact(r, cases.get(base_case_id(r), {}))]
    warm_near = [r for r in warm_repeat if is_near_exact(r, cases.get(base_case_id(r), {}))]
    cold_rate = 100 * len(cold_near) / len(cold_repeat) if cold_repeat else 0
    warm_rate = 100 * len(warm_near) / len(warm_repeat) if warm_repeat else 0
    preset_note = (
        f"Pipeline C repeat near-exact rate was {cold_rate:.1f}% on cold repeat passes and {warm_rate:.1f}% on warm repeat passes. "
        "Warm-pass drift is reported as a finding when saved-preset clarification or resolver nondeterminism changes the numeric outcome."
    )

    sections = ["# Pipeline C Failure Cases", "", preset_note, ""]
    grouped = defaultdict(list)
    for (mode, case_id, pass_name), case_records in sorted(grouped_records.items()):
        case = cases[case_id]
        seeds = sorted(int(r.get("seed")) for r in case_records)
        tiers = sorted(set(str(r.get("returned_provenance_tier") or "none") for r in case_records))
        mapes = [record_mape(r, case, True) for r in case_records]
        mapes = [m for m in mapes if m is not None]
        mean_mape = sum(mapes) / len(mapes) if mapes else None
        example = case_records[0].get("returned_macros") or {}
        pass_label = " (cold-start)" if pass_name == "cold_start" else f" ({pass_name})"
        seed_label = ",".join(str(seed) for seed in seeds)
        mape_label = "n/a" if mean_mape is None else f"{roundn(mean_mape, 1)}%"
        line = (
            f"- `{case_id}`{pass_label}, seeds {seed_label}: returned tier(s) {', '.join(f'`{tier}`' for tier in tiers)}, "
            f"expected `{case.get('expected_provenance_tier')}`; mean MAPE {mape_label}; "
            f"example returned macros {example}."
        )
        grouped[mode].append(line)

    for mode in [
        "Wrong food identification",
        "Wrong portion estimate",
        "Tier mislabeling (right macros, wrong tier assigned)",
        "Tier mislabeling",
        "Source page changed or unavailable",
        "Clarification not triggered when expected",
        "Unresolved when resolution was possible",
        "Resolved when unresolved was expected",
        "Provenance disagreement (sources should have agreed but did not)",
    ]:
        sections.append(f"## {mode}")
        sections.append("")
        if grouped.get(mode):
            sections.extend(grouped[mode])
        else:
            sections.append("- None observed.")
        sections.append("")
    write_text(FAILURE_PATH, "\n".join(sections))


def key_for_repro(record):
    return (
        record.get("run_kind"),
        base_case_id(record),
        record.get("repeat_pass") or "",
        record.get("pipeline"),
        int(record.get("seed", -1)),
    )


def macro_delta_pct(first, second, macro):
    a = macro_value(first, macro)
    b = macro_value(second, macro)
    if a is None and b is None:
        return 0.0
    if a is None or b is None:
        return 100.0
    return abs(b - a) / max(abs(a), 1.0) * 100


def infer_nondeterminism(record):
    pipeline = record.get("pipeline")
    if pipeline == "B_gemini_grounded":
        return "Google Search grounding variance or model stochasticity"
    if pipeline == "A_plain_gemini":
        return "Model stochasticity despite fixed seed"
    if pipeline == "C_ironfeed":
        if record.get("input_type") == "chain_restaurant":
            return "Live restaurant page/parser variance or model/provider stochasticity"
        if record.get("input_modality") == "image":
            return "Vision analysis, preset cache behavior, or model/provider stochasticity"
        return "Live source lookup or model/provider stochasticity"
    return "Unknown"


def make_repro_notes(primary_records, repro_records):
    primary = {key_for_repro(r): r for r in primary_records}
    repro = {key_for_repro(r): r for r in repro_records}
    all_keys = sorted(set(primary) | set(repro))
    flagged = []
    for key in all_keys:
        a = primary.get(key)
        b = repro.get(key)
        if not a or not b:
            flagged.append((key, "missing evaluation in one run", "Run completion or file mismatch"))
            continue
        macro_deltas = {macro: macro_delta_pct(a, b, macro) for macro in MACROS}
        max_delta = max(macro_deltas.values())
        status_changed = (
            bool(a.get("unresolved")) != bool(b.get("unresolved"))
            or bool(a.get("clarification_triggered")) != bool(b.get("clarification_triggered"))
            or (a.get("returned_provenance_tier") or None) != (b.get("returned_provenance_tier") or None)
        )
        if max_delta > 1.0 or status_changed:
            flagged.append((key, macro_deltas, infer_nondeterminism(a), status_changed))

    lines = [
        "# Reproducibility Notes",
        "",
        f"Compared {len(all_keys)} evaluation keys across the primary and reproducibility runs.",
        f"Flagged {len(flagged)} evaluations with >1% macro drift, changed unresolved/clarification status, changed tier, or missing run records.",
        "",
    ]
    if not flagged:
        lines.append("No >1% differences were observed.")
    else:
        lines.extend([
            "| Run kind | Case | Pass | Pipeline | Seed | Difference | Likely source |",
            "| --- | --- | --- | --- | ---: | --- | --- |",
        ])
        for item in flagged:
            key, delta, source, *rest = item
            if isinstance(delta, str):
                diff = delta
            else:
                diff = ", ".join(f"{m} {delta[m]:.1f}%" for m in MACROS)
                if rest and rest[0]:
                    diff += "; status/tier changed"
            lines.append(
                f"| {key[0]} | `{key[1]}` | {key[2] or '-'} | {PIPELINE_LABELS.get(key[3], key[3])} | {key[4]} | {diff} | {source} |"
            )
    write_text(REPRO_PATH, "\n".join(lines) + "\n")
    return {"compared_evaluations": len(all_keys), "flagged_evaluations": len(flagged)}


def write_readme(summary, raw_paths):
    headline = summary["cold_start_30"]["pipelines"]
    lines = [
        "# AI687 IronFeed Capstone",
        "",
        "This repo contains my AI687 IronFeed nutrition-resolution benchmark: frozen cases, raw results, analysis outputs, a constrained-resolver pilot, a small live demo, and the final demo video.",
        "",
        "It is separate from the production GemFit app. Nothing here deploys app code or changes production routing.",
        "",
        "## Start Here",
        "",
        "- Final demo video: `deliverables/AI687_IronFeed_Capstone_Demo.mp4`",
        "- Headline summary: `analysis/v1_summary.json`",
        "- Results tables: `analysis/tables.md`",
        "- Frozen benchmark cases: `cases/v1_frozen_30.json`",
        "- Constrained resolver pilot: `constrained_resolver/summary.md`",
        "",
        "## Raw Results",
        "",
        f"- Primary cold run: `{raw_paths.get('cold')}`",
        f"- Primary repeat/warm run: `{raw_paths.get('warm')}`",
    ]
    if raw_paths.get("repro_cold"):
        lines.append(f"- Reproducibility cold run: `{raw_paths.get('repro_cold')}`")
    if raw_paths.get("repro_warm"):
        lines.append(f"- Reproducibility repeat/warm run: `{raw_paths.get('repro_warm')}`")
    lines.extend(
        [
            "",
            "## Frozen Inputs",
            "",
            "- Frozen 30-case benchmark: `cases/v1_frozen_30.json`",
            "- Repeat 10-case benchmark: `cases/v1_repeat_10.json`",
            "- Case quality check: `cases/v1_quality_check.md`",
            "- Case images: `cases/images/`",
            "",
            "## Harness Scripts",
            "",
            "- Experiment runner: `scripts/run_experiment.ts`",
            "- Analysis generator: `scripts/analyze_results.py`",
            "",
            "## Live Reenactment Demo",
            "",
            "The live wrapper lives with the research harness instead of the production app:",
            "",
            "- Demo server: `live_reenactment_demo/server.ts`",
            "- Live API adapter: `live_reenactment_demo/live_pipeline.ts`",
            "- Static shell: `live_reenactment_demo/ironfeed_demo_live.html`",
            "- Selected five-case data: `live_reenactment_demo/live_demo_cases.json`",
            "",
            "Run it locally:",
            "",
            "```bash",
            "npm run demo",
            "```",
            "",
            "Then open `http://localhost:4177/ironfeed_demo_live.html`.",
            "",
            "The wrapper calls live APIs on every run. Pipeline A is Gemini without tools, Pipeline B is Gemini with Google Search grounding, and Pipeline C uses source-backed research adapters plus the constrained resolver for the home-cooked photo lane.",
            "",
            "## Analysis Artifacts",
            "",
            "- Summary metrics: `analysis/v1_summary.json`",
            "- Results tables: `analysis/tables.md`",
            "- Failure cases: `analysis/failure_cases.md`",
            "- Reproducibility notes: `analysis/reproducibility_notes.md`",
            "- Figures: `figures/figure_2_overall_accuracy.png`, `figures/figure_3_accuracy_by_input_type.png`, `figures/figure_4_repeat_latency_cold_vs_warm.png`, `figures/figure_5_ironfeed_tier_mape.png`",
            "- Figure captions: `figures/captions.md`",
            "",
            "## Key Findings",
            "",
        ]
    )
    for pipeline in PIPELINES:
        metric = headline[pipeline]
        lines.append(
            f"- {PIPELINE_LABELS[pipeline]}: accuracy {fmt_ci(metric['accuracy_pct'], '%')}, MAPE {fmt_ci(metric['overall_mape_pct'], '%')}, coverage {fmt_ci(metric['coverage_rate_pct'], '%')}."
        )
    calibration = summary["pipeline_c_calibration"]["monotonicity_check"]
    prior = summary["cold_start_30"]["prior_v4_comparison"]
    flagged = [
        f"{PIPELINE_LABELS[pipeline]} {details['swing_pp']:+.1f} pp"
        for pipeline, details in prior.items()
        if details.get("flagged_gt_5pp")
    ]
    repro = summary.get("reproducibility") or {}
    lines.extend(
        [
            "",
            f"- IronFeed calibration monotonicity: {'PASS' if calibration.get('passed') else 'FAIL'} ({calibration.get('reason')}).",
            f"- V4 swing flags over 5 percentage points: {', '.join(flagged) if flagged else 'none'}.",
            f"- Reproducibility comparison flagged {repro.get('flagged_evaluations', 'n/a')} of {repro.get('compared_evaluations', 'n/a')} evaluations with >1% drift or status/tier changes.",
            "- Confidence intervals are across three seeds only; they describe variance and are not statistical significance claims.",
            "",
            "## Constrained Resolver Experiment",
            "",
            "Exploratory research-only implementation: `constrained_resolver/`.",
            "",
            "- Results: `constrained_resolver/results.json`",
            "- Summary: `constrained_resolver/summary.md`",
            "- Runner: `constrained_resolver/run_constrained_resolver.ts`",
            "- USDA mapping: `constrained_resolver/fdc_mapping.json`",
            "",
            "This is exploratory, not part of the main 30-case benchmark. It supports the capstone finding that user confirmation plus calibrated portions plus deterministic USDA math can close much of the home-cooked image gap without web search.",
            "",
            "Only the final MP4 is included for the demo video. Video build source, dependency folders, and scratch notes are not part of this public repo.",
        ]
    )
    write_text(README_PATH, "\n".join(lines) + "\n")


def rel_to_research(path_value):
    if not path_value:
        return None
    path = Path(path_value)
    if not path.is_absolute():
        path = (ROOT / path).resolve()
    return str(path.relative_to(RESEARCH_ROOT))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cold", required=True)
    parser.add_argument("--warm", required=True)
    parser.add_argument("--repro-cold")
    parser.add_argument("--repro-warm")
    parser.add_argument("--write-readme", action="store_true")
    args = parser.parse_args()

    cases = case_lookup()
    cold_payload = load_json(args.cold)
    warm_payload = load_json(args.warm)
    cold_records = cold_payload.get("evaluations", [])
    warm_records = warm_payload.get("evaluations", [])

    ANALYSIS_DIR.mkdir(parents=True, exist_ok=True)
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    pipeline_metrics = aggregate_pipeline_metrics(cold_records, cases)
    input_metrics = {
        input_type: aggregate_pipeline_metrics(cold_records, cases, input_type=input_type)
        for input_type in ["barcode", "common_ingredient", "chain_restaurant", "home_cooked", "ambiguous"]
    }
    tiers = tier_metrics(cold_records, cases)
    calibration = calibration_check(tiers)
    repeat_cold_metrics = aggregate_pipeline_metrics(warm_records, cases, pass_name="cold")
    repeat_warm_metrics = aggregate_pipeline_metrics(warm_records, cases, pass_name="warm")
    prior = prior_comparison(pipeline_metrics)

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "raw_result_paths": {
            "cold": rel_to_research(args.cold),
            "warm": rel_to_research(args.warm),
            "repro_cold": rel_to_research(args.repro_cold),
            "repro_warm": rel_to_research(args.repro_warm),
        },
        "method_notes": [
            "MAPE and accuracy are computed over numeric ground-truth cases; missing/unresolved numeric answers are penalized as 100% macro error for headline MAPE.",
            "Accuracy is the mean bounded per-macro closeness score, max(0, 100 - absolute percentage error), rather than max(0, 100 - aggregate MAPE). This prevents a few extreme misses from collapsing a pipeline with numeric responses to literal zero while preserving MAPE separately.",
            "Macros with zero ground truth are skipped for MAPE division and checked with a 1g absolute tolerance for near-exact.",
            "Three seeds provide variance estimates only and are not sufficient for statistical significance claims.",
        ],
        "cold_start_30": {
            "pipelines": pipeline_metrics,
            "per_input_type": input_metrics,
            "prior_v4_comparison": prior,
        },
        "pipeline_c_calibration": {
            "tier_distribution": dict(Counter(r.get("returned_provenance_tier") or "none" for r in cold_records if r.get("pipeline") == "C_ironfeed")),
            "per_tier": tiers,
            "tier_label_correctness_rate_pct": roundn(tier_label_correctness(cold_records, cases), 4),
            "monotonicity_check": calibration,
        },
        "repeat_10": {
            "cold_pass": repeat_cold_metrics,
            "warm_pass": repeat_warm_metrics,
        },
    }

    if args.repro_cold and args.repro_warm:
        repro_cold = load_json(args.repro_cold).get("evaluations", [])
        repro_warm = load_json(args.repro_warm).get("evaluations", [])
        summary["reproducibility"] = make_repro_notes(cold_records + warm_records, repro_cold + repro_warm)

    write_json(SUMMARY_PATH, summary)
    make_tables(pipeline_metrics, input_metrics, tiers)
    make_figures(pipeline_metrics, input_metrics, warm_records, cases, tiers)
    make_failure_cases(cold_records, warm_records, cases)
    if args.write_readme:
        write_readme(summary, summary["raw_result_paths"])

    print(f"Wrote {SUMMARY_PATH}")
    print(f"Wrote {TABLES_PATH}")
    print(f"Wrote {FAILURE_PATH}")
    print(f"Wrote figures to {FIGURES_DIR}")
    if args.repro_cold and args.repro_warm:
        print(f"Wrote {REPRO_PATH}")
    if args.write_readme:
        print(f"Wrote {README_PATH}")


if __name__ == "__main__":
    main()
