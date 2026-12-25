# VREF LAB: Picowatt Voltage Reference Explorer

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-green?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by/4.0/)

A static website for exploring published picowatt CMOS voltage references: how the 2T, SCM and hybrid architectures work, how 33 published papers compare, and what 90 related papers contribute.

**Live site:** <https://sjtu-yongfu-research-grp.github.io/vref-website/>

If this site helps your work, please [cite the review paper](#citation) behind it.

## Table of contents

- [Sections](#sections)
- [Run it locally](#run-it-locally)
- [Files](#files)
- [About the data](#about-the-data)
- [Credits and licence](#credits-and-licence)
- [Citation](#citation)

## Sections

- **Fundamentals:** temperature compensation, subthreshold operation, the three architectures with schematics and equations, and a guide to the specs.
- **Design Database:** 35 entries from 33 papers. Search, filter by type or technique, sort, compare up to three, and export CSV.
- **Trade-offs:** scatter charts with selectable axes and a Pareto line over measured designs.
- **Architecture & Literature:** family timelines, technique applicability, publication history and a searchable list of 90 papers. Each paper has a summary page (`paper.html?id=...`).

## Run it locally

The pages load JSON over HTTP, so opening `index.html` as a file will not work.

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/>. There is no build step. The only thing loaded from another site is the star count, from the GitHub API.

## Files

| Path | Contents |
| --- | --- |
| `index.html`, `paper.html` | Main page and paper summary page |
| `common.js`, `charts.js`, `app.js`, `paper.js`, `tour.js` | Shared helpers, charts, main page, summary page, guided tour |
| `data/designs.json` | Specs for the 35 entries |
| `data/papers.json`, `data/digests.json` | Bibliography and summaries for the 90 papers |
| `data/schematics.json` | Source figure and notes for each schematic |
| `figures/` | Schematics and illustration drawn for this site; `figures/schematics/` has one per paper in the database |
| `vendor/` | KaTeX, Inter and JetBrains Mono, with their licences |
| `CITATION.bib` | BibTeX entry for the review paper |

The JSON files and figures are generated. Change their sources rather than editing them by hand.

The Star button in `index.html` and `paper.html` links to `SJTU-YONGFU-RESEARCH-GRP/vref-website`. Change both if the repository has another name.

## About the data

- Specs come from Table 2 of the review cited below. Each value records whether it is simulated. PSRR is at 100 Hz unless a frequency is given.
- A missing value (`null`) means the paper does not report it. It is never treated as zero.
- The Pareto line uses measured values only.
- The schematics are redrawn from the figure named beside each one, often simplified. Check the original paper for sizes and full detail.
- Paper summaries are AI-assisted. Check the original paper before relying on them.

## Credits and licence

Content is licensed under [CC BY 4.0](LICENSE), except for the third-party files in `vendor/`.

- **Specs, equations and ratings:** K. K. Cheah et al., "Picowatt CMOS Voltage References for IoT Applications: A Review of Architectures, Compensation Techniques, and Performance Tradeoffs," *Integrated Circuits and Systems*, 2026, [doi:10.23919/ICS.2026.3717584](https://doi.org/10.23919/ICS.2026.3717584), CC BY 4.0.

## Citation

If you use this site or its data, please cite the review paper. The entry is also in [`CITATION.bib`](CITATION.bib).

```bibtex
@article{cheah2026picowatt,
  author  = {Cheah, Kian Kit and Wang, Chao and Yang, Feng and Jin, Yilun and Hou, Yuting and Ramiah, Harikrishnan and Zeng, Yanhan and Li, Yongfu},
  title   = {Picowatt {CMOS} Voltage References for {IoT} Applications: A Review of Architectures, Compensation Techniques, and Performance Tradeoffs},
  journal = {Integrated Circuits and Systems},
  year    = {2026},
  issn    = {2995-1976},
  doi     = {10.23919/ICS.2026.3717584},
  note    = {Early access}
}
```
