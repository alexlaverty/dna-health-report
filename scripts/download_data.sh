#!/usr/bin/env bash
set -euo pipefail

# Download required PharmGKB reference data into data/
# Idempotent: skips files that already exist

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)/data"

CLINICAL_ZIP_URL="https://api.pharmgkb.org/v1/download/file/data/clinicalAnnotations.zip"
CLINVAR_GZ_URL="https://api.pharmgkb.org/v1/download/file/data/clinvarAlleles.tsv.gz"

REQUIRED_FILES=(
  "clinical_annotations.tsv"
  "clinical_ann_alleles.tsv"
  "clinvar_alleles.tsv"
)

# ---------- helpers ----------

fail() { echo "ERROR: $*" >&2; exit 1; }

check_deps() {
  command -v curl  >/dev/null 2>&1 || fail "curl is required but not found. Install it and retry."
  command -v unzip >/dev/null 2>&1 || fail "unzip is required but not found. Install it and retry."
  command -v gunzip >/dev/null 2>&1 || fail "gunzip is required but not found. Install it and retry."
}

# ---------- download functions ----------

download_clinical_annotations() {
  local zip_file="$DATA_DIR/_clinicalAnnotations.zip"

  echo "Downloading clinical annotations zip..."
  if ! curl -fSL -o "$zip_file" "$CLINICAL_ZIP_URL"; then
    rm -f "$zip_file"
    echo ""
    echo "  Download failed. PharmGKB may require a free account."
    echo "  Manual steps:"
    echo "    1. Visit https://www.pharmgkb.org/downloads"
    echo "    2. Download 'Clinical Annotations' (clinicalAnnotations.zip)"
    echo "    3. Extract clinical_annotations.tsv and clinical_ann_alleles.tsv into data/"
    echo ""
    return 1
  fi

  echo "Extracting clinical_annotations.tsv and clinical_ann_alleles.tsv..."
  unzip -o -j "$zip_file" "clinical_annotations.tsv" "clinical_ann_alleles.tsv" -d "$DATA_DIR"
  rm -f "$zip_file"
}

download_clinvar_alleles() {
  local gz_file="$DATA_DIR/_clinvarAlleles.tsv.gz"

  echo "Downloading clinvar alleles..."
  if ! curl -fSL -o "$gz_file" "$CLINVAR_GZ_URL"; then
    rm -f "$gz_file"
    echo ""
    echo "  Download failed. PharmGKB may require a free account."
    echo "  Manual steps:"
    echo "    1. Visit https://www.pharmgkb.org/downloads"
    echo "    2. Download 'ClinVar Alleles' (clinvarAlleles.tsv.gz)"
    echo "    3. Extract clinvar_alleles.tsv into data/"
    echo ""
    return 1
  fi

  echo "Extracting clinvar_alleles.tsv..."
  gunzip -f "$gz_file"
  mv "$DATA_DIR/_clinvarAlleles.tsv" "$DATA_DIR/clinvar_alleles.tsv"
}

# ---------- main ----------

check_deps
mkdir -p "$DATA_DIR"

echo "Data directory: $DATA_DIR"
echo ""

# Track what needs downloading
need_clinical=false
need_clinvar=false

if [[ ! -f "$DATA_DIR/clinical_annotations.tsv" ]] || [[ ! -f "$DATA_DIR/clinical_ann_alleles.tsv" ]]; then
  need_clinical=true
else
  echo "SKIP  clinical_annotations.tsv (already exists)"
  echo "SKIP  clinical_ann_alleles.tsv  (already exists)"
fi

if [[ ! -f "$DATA_DIR/clinvar_alleles.tsv" ]]; then
  need_clinvar=true
else
  echo "SKIP  clinvar_alleles.tsv       (already exists)"
fi

# Download what's missing
errors=0

if $need_clinical; then
  download_clinical_annotations || errors=$((errors + 1))
fi

if $need_clinvar; then
  download_clinvar_alleles || errors=$((errors + 1))
fi

# Final summary
echo ""
echo "=== Summary ==="
for f in "${REQUIRED_FILES[@]}"; do
  if [[ -f "$DATA_DIR/$f" ]]; then
    echo "  OK      $f"
  else
    echo "  MISSING $f"
  fi
done

if [[ $errors -gt 0 ]]; then
  echo ""
  echo "Some downloads failed. See manual instructions above."
  exit 1
fi

echo ""
echo "All reference data files are present."
