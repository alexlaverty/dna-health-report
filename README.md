# dna-health-report
A local-first web app that analyzes Ancestry raw data to generate actionable health, disease risk, and supplement reports.

### Prerequisites Download Required Data Files

The analysis requires these files in `data/`:

1. **genome.txt** - Your Ancestry.com.au raw DNA data download
2. **clinvar_alleles.tsv** - ClinVar variant database
3. **clinical_annotations.tsv** - PharmGKB annotations
4. **clinical_ann_alleles.tsv** - PharmGKB allele data

Run the download script to fetch the PharmGKB reference files (2–4) automatically:

```
bash scripts/download_data.sh
```

If the automated download fails (PharmGKB may require a free account), the script prints manual instructions.

## Get Started

```
docker compose up
```

browse front end :

<http://localhost:3000/>

Drag and drop the Ancestry text file into the drag and drop box, give the report a name then click Analyze Genome.


