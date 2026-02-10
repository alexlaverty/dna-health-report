import sys
import os
import csv
import json
import threading
import contextlib
from pathlib import Path
from datetime import datetime
from collections import defaultdict

from config import SCRIPTS_DIR, DATA_DIR, UPLOADS_DIR
from jobs import update_job, JobStatus
from history import append_history

# Add scripts to sys.path so we can import from them
sys.path.insert(0, str(SCRIPTS_DIR))


def run_analysis_background(job_id: str, genome_path: Path, subject_name: str = None):
    thread = threading.Thread(
        target=_run_pipeline,
        args=(job_id, genome_path, subject_name),
        daemon=True,
    )
    thread.start()


def _run_pipeline(job_id: str, genome_path: Path, subject_name: str = None):
    try:
        job_dir = UPLOADS_DIR / job_id
        devnull = open(os.devnull, "w")

        # Step 1: Parse genome
        update_job(job_id, status=JobStatus.PARSING_GENOME, progress=0.05,
                   step_detail="Parsing genome file...")
        from run_full_analysis import load_genome
        with contextlib.redirect_stdout(devnull):
            genome_by_rsid, genome_by_position = load_genome(genome_path)
        update_job(job_id, snp_count=len(genome_by_rsid), progress=0.10,
                   step_detail=f"Loaded {len(genome_by_rsid):,} SNPs")

        # Step 2: Load PharmGKB
        update_job(job_id, status=JobStatus.LOADING_PHARMGKB, progress=0.15,
                   step_detail="Loading drug-gene interaction database...")
        from run_full_analysis import load_pharmgkb
        with contextlib.redirect_stdout(devnull):
            pharmgkb = load_pharmgkb()
        update_job(job_id, progress=0.20,
                   step_detail=f"Loaded {len(pharmgkb):,} drug-gene interactions")

        # Step 3: Lifestyle/health analysis
        update_job(job_id, status=JobStatus.ANALYZING_LIFESTYLE, progress=0.25,
                   step_detail="Analyzing lifestyle and health variants...")
        from run_full_analysis import analyze_lifestyle_health
        with contextlib.redirect_stdout(devnull):
            health_results = analyze_lifestyle_health(genome_by_rsid, pharmgkb)
        update_job(job_id, progress=0.30,
                   step_detail=f"Found {len(health_results['findings'])} findings")

        # Step 4: ClinVar scan with progress
        update_job(job_id, status=JobStatus.SCANNING_CLINVAR, progress=0.30,
                   step_detail="Scanning ClinVar disease database...")
        disease_findings, disease_stats = _scan_clinvar_with_progress(
            job_id, genome_by_position
        )
        update_job(job_id, progress=0.85)

        # Step 5: Generate reports
        update_job(job_id, status=JobStatus.GENERATING_REPORTS, progress=0.85,
                   step_detail="Generating reports...")

        # Enrich lifestyle findings with clinical context
        enriched_findings = _enrich_findings(health_results["findings"])

        # Classify disease zygosity
        if disease_findings:
            from run_full_analysis import classify_zygosity
            for f in (disease_findings.get("pathogenic", []) +
                      disease_findings.get("likely_pathogenic", [])):
                status, desc = classify_zygosity(f)
                f["zygosity_status"] = status
                f["zygosity_description"] = desc

        # Extract protocol data
        protocol = _extract_protocol_data(health_results, disease_findings)

        # Build structured results JSON
        results = {
            "subject_name": subject_name,
            "summary": health_results["summary"],
            "lifestyle_findings": enriched_findings,
            "pharmgkb_findings": health_results["pharmgkb_findings"],
            "disease": {
                **disease_findings,
                "stats": disease_stats,
            } if disease_findings else None,
            "categories": sorted(set(f["category"] for f in health_results["findings"])),
            "pathways": _get_pathways(),
            "protocol": protocol,
        }

        # Save structured JSON
        results_path = job_dir / "results.json"
        with open(results_path, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2, default=str)

        # Generate markdown reports using existing functions
        from run_full_analysis import (
            generate_exhaustive_genetic_report,
            generate_disease_risk_report,
            generate_actionable_protocol,
        )

        with contextlib.redirect_stdout(devnull):
            generate_exhaustive_genetic_report(
                health_results, job_dir / "EXHAUSTIVE_GENETIC_REPORT.md", subject_name
            )
            if disease_findings:
                generate_disease_risk_report(
                    disease_findings, disease_stats, len(genome_by_rsid),
                    job_dir / "EXHAUSTIVE_DISEASE_RISK_REPORT.md", subject_name
                )
            generate_actionable_protocol(
                health_results, disease_findings,
                job_dir / "ACTIONABLE_HEALTH_PROTOCOL_V3.md", subject_name
            )

        completed_at = datetime.now()
        update_job(job_id, status=JobStatus.COMPLETE, progress=1.0,
                   step_detail="Analysis complete",
                   completed_at=completed_at)

        append_history({
            "job_id": job_id,
            "subject_name": subject_name,
            "created_at": datetime.now().isoformat(),
            "completed_at": completed_at.isoformat(),
            "snp_count": len(genome_by_rsid),
        })

        devnull.close()

    except Exception as e:
        import traceback
        traceback.print_exc()
        update_job(job_id, status=JobStatus.FAILED, error=str(e))


def _scan_clinvar_with_progress(job_id: str, genome_by_position: dict):
    """ClinVar scan with progress reporting.

    Re-implements the loop from run_full_analysis.load_clinvar_and_analyze
    with update_job() calls every 10K rows.
    """
    clinvar_path = DATA_DIR / "clinvar_alleles.tsv"
    if not clinvar_path.exists():
        update_job(job_id, step_detail="ClinVar file not found, skipping disease analysis")
        return None, None

    ESTIMATED_TOTAL = 341_000

    findings = {
        "pathogenic": [],
        "likely_pathogenic": [],
        "risk_factor": [],
        "drug_response": [],
        "protective": [],
        "other_significant": [],
    }
    stats = {
        "total_clinvar": 0,
        "matched": 0,
        "pathogenic_matched": 0,
        "likely_pathogenic_matched": 0,
    }

    with open(clinvar_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter="\t")
        for row in reader:
            stats["total_clinvar"] += 1

            if stats["total_clinvar"] % 10_000 == 0:
                pct = 0.30 + (stats["total_clinvar"] / ESTIMATED_TOTAL) * 0.55
                update_job(
                    job_id, progress=min(pct, 0.85),
                    step_detail=f"ClinVar: scanned {stats['total_clinvar']:,} / ~{ESTIMATED_TOTAL:,} variants"
                )

            chrom = row["chrom"]
            pos = row["pos"]
            pos_key = f"{chrom}:{pos}"

            if pos_key not in genome_by_position:
                continue

            stats["matched"] += 1
            user_data = genome_by_position[pos_key]
            user_genotype = user_data["genotype"]
            ref_allele = row["ref"]
            alt_allele = row["alt"]
            clinical_sig = row["clinical_significance"].lower()

            # Only process true SNPs (skip indels)
            if len(ref_allele) != 1 or len(alt_allele) != 1:
                continue

            has_variant = alt_allele in user_genotype
            is_homozygous = user_genotype == alt_allele + alt_allele
            is_heterozygous = has_variant and not is_homozygous
            has_ref_only = user_genotype == ref_allele + ref_allele

            if has_ref_only or not has_variant:
                continue

            finding = {
                "chromosome": chrom,
                "position": pos,
                "rsid": user_data["rsid"],
                "gene": row["symbol"],
                "ref": ref_allele,
                "alt": alt_allele,
                "user_genotype": user_genotype,
                "is_homozygous": is_homozygous,
                "is_heterozygous": is_heterozygous,
                "clinical_significance": row["clinical_significance"],
                "review_status": row["review_status"],
                "gold_stars": int(row["gold_stars"]) if row["gold_stars"] else 0,
                "traits": row["all_traits"],
                "inheritance": row.get("inheritance_modes", ""),
                "hgvs_p": row.get("hgvs_p", ""),
                "hgvs_c": row.get("hgvs_c", ""),
                "molecular_consequence": row.get("molecular_consequence", ""),
                "xrefs": row.get("xrefs", ""),
            }

            if "pathogenic" in clinical_sig and "likely" not in clinical_sig and "conflict" not in clinical_sig:
                findings["pathogenic"].append(finding)
                stats["pathogenic_matched"] += 1
            elif "likely pathogenic" in clinical_sig or "likely_pathogenic" in clinical_sig:
                findings["likely_pathogenic"].append(finding)
                stats["likely_pathogenic_matched"] += 1
            elif "risk factor" in clinical_sig or "risk_factor" in clinical_sig:
                findings["risk_factor"].append(finding)
            elif "drug response" in clinical_sig or "drug_response" in clinical_sig:
                findings["drug_response"].append(finding)
            elif "protective" in clinical_sig:
                findings["protective"].append(finding)
            elif "association" in clinical_sig or "affects" in clinical_sig:
                findings["other_significant"].append(finding)

    update_job(
        job_id,
        step_detail=f"ClinVar complete: {stats['total_clinvar']:,} scanned, "
                    f"{stats['pathogenic_matched']} pathogenic, "
                    f"{len(findings['risk_factor'])} risk factors"
    )

    return findings, stats


def _enrich_findings(findings: list) -> list:
    """Enrich lifestyle findings with clinical context and pathway data."""
    from generate_exhaustive_report import get_clinical_context, get_related_pathways

    enriched = []
    for f in findings:
        ctx = get_clinical_context(f["gene"], f["status"])
        enriched_f = {
            **f,
            "mechanism": ctx["mechanism"] if ctx else None,
            "implications": ctx.get("implications", []) if ctx else [],
            "actions": ctx.get("actions", []) if ctx else [],
            "interactions": ctx.get("interactions", []) if ctx else [],
            "pathways": get_related_pathways(f["gene"]),
        }
        enriched.append(enriched_f)
    return enriched


def _get_pathways() -> dict:
    from generate_exhaustive_report import PATHWAYS
    return PATHWAYS


def _extract_protocol_data(health_results: dict, disease_findings: dict) -> dict:
    """Extract structured protocol data mirroring generate_actionable_protocol logic."""
    findings_dict = {f["gene"]: f for f in health_results["findings"]}

    # Classify disease findings
    affected = []
    carriers = []
    het_unknown = []

    if disease_findings:
        for f in (disease_findings.get("pathogenic", []) +
                  disease_findings.get("likely_pathogenic", [])):
            inheritance = f.get("inheritance", "").lower()
            if f.get("is_homozygous"):
                affected.append(f)
            elif f.get("is_heterozygous"):
                if "recessive" in inheritance:
                    carriers.append(f)
                elif "dominant" in inheritance:
                    affected.append(f)
                else:
                    het_unknown.append(f)

    # Supplements
    supplements = []

    if "MTHFR" in findings_dict and findings_dict["MTHFR"]["magnitude"] >= 2:
        supplements.append({
            "name": "Methylfolate (L-5-MTHF)",
            "dose": "400-800mcg daily",
            "reason": "MTHFR variant reduces folic acid conversion",
            "notes": "Avoid synthetic folic acid. Start low if slow COMT.",
        })
        supplements.append({
            "name": "Methylcobalamin (B12)",
            "dose": "1000mcg sublingual",
            "reason": "Supports methylation cycle",
            "notes": "Prefer methylcobalamin over cyanocobalamin",
        })

    if "MTRR" in findings_dict and findings_dict["MTRR"]["magnitude"] >= 2:
        if not any("B12" in s["name"] for s in supplements):
            supplements.append({
                "name": "Methylcobalamin (B12)",
                "dose": "1000-5000mcg sublingual",
                "reason": "MTRR variant impairs B12 recycling",
                "notes": "May need higher doses than typical",
            })

    if "GC" in findings_dict and findings_dict["GC"].get("status") == "low":
        supplements.append({
            "name": "Vitamin D3",
            "dose": "2000-5000 IU daily",
            "reason": "Genetically low vitamin D binding protein",
            "notes": "Take with fat. Test 25-OH-D after 2-3 months. Target 40-60 ng/mL.",
        })
        supplements.append({
            "name": "Vitamin K2 (MK-7)",
            "dose": "100-200mcg daily",
            "reason": "Synergistic with D3 for calcium metabolism",
            "notes": "Optional but recommended with high-dose D3",
        })

    if "FADS1" in findings_dict and findings_dict["FADS1"].get("status") == "low_conversion":
        supplements.append({
            "name": "Fish Oil or Algae Oil (EPA/DHA)",
            "dose": "1-2g EPA+DHA daily",
            "reason": "Poor conversion from plant omega-3s (ALA)",
            "notes": "Direct marine source required. Flax/chia insufficient.",
        })

    if "COMT" in findings_dict and findings_dict["COMT"].get("status") == "slow":
        supplements.append({
            "name": "Magnesium Glycinate",
            "dose": "300-400mg evening",
            "reason": "Supports COMT function, calming effect",
            "notes": "Glycinate form preferred for bioavailability and sleep",
        })

    if "PEMT" in findings_dict:
        supplements.append({
            "name": "Choline (Phosphatidylcholine or CDP-Choline)",
            "dose": "250-500mg daily",
            "reason": "PEMT variant increases dietary choline requirement",
            "notes": "Eggs are excellent food source (2 eggs = ~300mg)",
        })

    if "BCMO1" in findings_dict and findings_dict["BCMO1"].get("status") == "reduced":
        supplements.append({
            "name": "Preformed Vitamin A or Cod Liver Oil",
            "dose": "2500-5000 IU (as retinol)",
            "reason": "Poor conversion from beta-carotene",
            "notes": "Get from food (liver, eggs) or supplement. Avoid excess.",
        })

    if "IL6" in findings_dict and findings_dict["IL6"].get("status") == "high":
        supplements.append({
            "name": "Omega-3 (EPA/DHA)",
            "dose": "2-3g daily",
            "reason": "Higher baseline inflammation (IL-6)",
            "notes": "Anti-inflammatory. Consider curcumin as well.",
        })

    # Dietary recommendations
    dietary = []

    if "APOA2" in findings_dict and findings_dict["APOA2"].get("status") == "sensitive":
        dietary.append("Limit saturated fat (<7% calories): APOA2 variant links sat fat intake to weight gain.")

    if "MTHFR" in findings_dict and findings_dict["MTHFR"]["magnitude"] >= 2:
        dietary.append("Emphasize folate-rich foods: Leafy greens, legumes, liver. Avoid folic acid-fortified processed foods.")

    if "IL6" in findings_dict:
        dietary.append("Anti-inflammatory diet: Omega-3 rich fish, colorful vegetables, minimize processed foods.")

    if "MCM6/LCT" in findings_dict and "intolerant" in findings_dict["MCM6/LCT"].get("status", ""):
        dietary.append("Lactose intolerance: May tolerate small amounts or fermented dairy. Ensure calcium from other sources.")

    if "HLA-DQA1" in findings_dict:
        dietary.append("Celiac risk (HLA-DQ2.5): No preventive gluten-free diet needed. If GI symptoms, get celiac antibody testing while still eating gluten.")

    caffeine_issues = []
    if "CYP1A2" in findings_dict and findings_dict["CYP1A2"].get("status") in ["slow", "intermediate"]:
        caffeine_issues.append("slow metabolizer")
    if "ADORA2A" in findings_dict and findings_dict["ADORA2A"].get("status") == "anxiety_prone":
        caffeine_issues.append("anxiety-prone")
    if "COMT" in findings_dict and findings_dict["COMT"].get("status") == "slow":
        caffeine_issues.append("slow COMT")
    if caffeine_issues:
        dietary.append(f"Caffeine caution ({', '.join(caffeine_issues)}): Limit to morning only. Consider green tea or alternatives.")

    if "HFE" in findings_dict:
        dietary.append("Iron awareness (HFE carrier): Don't supplement iron unless deficiency confirmed.")

    # Lifestyle recommendations
    lifestyle = []

    if "COMT" in findings_dict and findings_dict["COMT"].get("status") == "slow":
        lifestyle.append("Stress management is critical: Slow COMT means catecholamines build up under stress. Daily meditation, breathwork, adequate sleep.")

    if "BDNF" in findings_dict and findings_dict["BDNF"]["magnitude"] >= 2:
        lifestyle.append("Exercise is essential: BDNF variant reduces activity-dependent brain growth factor. Physical activity is one of the strongest natural BDNF boosters.")

    if "ACTN3" in findings_dict:
        status = findings_dict["ACTN3"].get("status", "")
        if status == "endurance":
            lifestyle.append("Training style (ACTN3 endurance): Genetics favor endurance/aerobic training.")
        elif status == "power":
            lifestyle.append("Training style (ACTN3 power): Genetics favor explosive/strength training.")
        else:
            lifestyle.append("Training style (ACTN3 mixed): Versatile profile - respond well to both power and endurance training.")

    if "ARNTL" in findings_dict:
        lifestyle.append("Circadian rhythm support (ARNTL): Strong morning light exposure, consistent sleep/wake times, blue light reduction in evening.")

    bp_genes = ["AGTR1", "ACE", "AGT", "GNB3"]
    bp_findings = [findings_dict[g] for g in bp_genes if g in findings_dict]
    if len(bp_findings) >= 2:
        lifestyle.append("Blood pressure focus: Multiple BP-related variants. Regular monitoring, sodium restriction, DASH diet, 150+ min/week aerobic exercise.")

    if "MC1R" in findings_dict:
        lifestyle.append("Sun protection (MC1R): Accelerated skin aging variant. Daily SPF 30+, topical retinoids.")

    # Monitoring recommendations
    monitoring = []

    if "MTHFR" in findings_dict and findings_dict["MTHFR"]["magnitude"] >= 2:
        monitoring.append("Homocysteine: Annually. Target <10 umol/L.")

    if "MTRR" in findings_dict and findings_dict["MTRR"]["magnitude"] >= 2:
        monitoring.append("B12 + Methylmalonic acid (MMA): For functional B12 status.")

    if "GC" in findings_dict:
        monitoring.append("25-OH Vitamin D: After 2-3 months supplementation, then annually. Target 40-60 ng/mL.")

    if any(g in findings_dict for g in ["AGTR1", "ACE", "AGT", "GNB3"]):
        monitoring.append("Blood pressure: Home monitoring recommended.")

    if "HFE" in findings_dict:
        monitoring.append("Ferritin/iron panel: Every 1-2 years.")

    if "TCF7L2" in findings_dict and findings_dict["TCF7L2"]["magnitude"] >= 2:
        monitoring.append("Fasting glucose or HbA1c: Annually. TCF7L2 diabetes risk variant.")

    # Risk factor conditions
    risk_conditions = {}
    if disease_findings:
        for f in disease_findings.get("risk_factor", []):
            traits = f.get("traits", "").lower()
            gene = f.get("gene", "Unknown")
            if "hypertension" in traits:
                risk_conditions.setdefault("Hypertension", []).append(gene)
            elif "diabetes" in traits:
                risk_conditions.setdefault("Diabetes", []).append(gene)
            elif "macular degeneration" in traits:
                risk_conditions.setdefault("Macular Degeneration", []).append(gene)
            elif "thrombosis" in traits or "thromboembolism" in traits:
                risk_conditions.setdefault("Thrombosis/Clotting", []).append(gene)
            elif "obesity" in traits:
                risk_conditions.setdefault("Obesity", []).append(gene)
            elif "cancer" in traits or "carcinoma" in traits:
                risk_conditions.setdefault("Cancer Risk", []).append(gene)

        # Deduplicate genes per condition
        for cond in risk_conditions:
            risk_conditions[cond] = list(set(g for g in risk_conditions[cond] if g))[:5]

    # PharmGKB by level
    level_1 = [f for f in health_results["pharmgkb_findings"] if f["level"] in ["1A", "1B"]]
    level_2 = [f for f in health_results["pharmgkb_findings"] if f["level"] in ["2A", "2B"]]

    # Carrier notes
    carrier_notes_map = {
        "CFTR": "Cystic Fibrosis: Carriers may have ~10% reduced lung function. Increased risk of pancreatitis. Genetic counseling if planning pregnancy.",
        "HBB": "Sickle Cell Trait: Generally asymptomatic. Possible complications at extreme altitude. Stay hydrated during intense exercise.",
        "GBA": "Gaucher Disease: Carriers have increased Parkinson's risk (5-8x). Awareness of early Parkinson's symptoms.",
        "SERPINA1": "Alpha-1 Antitrypsin: Carriers have ~60% normal AAT levels. Avoid smoking. Consider AAT level testing.",
    }

    all_carrier_genes = [f["gene"].upper() for f in carriers + het_unknown if f.get("gene")]
    carrier_notes = []
    for gene, note in carrier_notes_map.items():
        if gene in all_carrier_genes:
            carrier_notes.append({"gene": gene, "note": note})

    # Format affected/carriers for JSON
    def _format_disease_item(f):
        return {
            "gene": f.get("gene", ""),
            "condition": f["traits"].split(";")[0] if f.get("traits") else "Unknown",
            "gold_stars": f.get("gold_stars", 0),
            "genotype": f.get("user_genotype", ""),
            "zygosity_status": f.get("zygosity_status", ""),
        }

    return {
        "high_impact_lifestyle": [
            {"gene": f["gene"], "category": f["category"], "description": f["description"]}
            for f in health_results["findings"] if f["magnitude"] >= 3
        ],
        "affected": [_format_disease_item(f) for f in affected],
        "carriers": [_format_disease_item(f) for f in carriers],
        "het_unknown": [_format_disease_item(f) for f in het_unknown],
        "supplements": supplements,
        "dietary": dietary,
        "lifestyle": lifestyle,
        "monitoring": monitoring,
        "pharmgkb_level1": level_1,
        "pharmgkb_level2": level_2[:15],
        "carrier_notes": carrier_notes,
        "risk_conditions": risk_conditions,
        "protective": [
            {
                "gene": f.get("gene", ""),
                "condition": f["traits"].split(";")[0] if f.get("traits") else "Protective effect",
            }
            for f in (disease_findings.get("protective", []) if disease_findings else [])
        ],
    }
