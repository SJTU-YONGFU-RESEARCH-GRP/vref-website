# VREF LAB: Picowatt Voltage Reference Explorer

A static website for exploring published picowatt CMOS voltage references: how the 2T, SCM and hybrid architectures work, how 33 published papers compare, and what 90 related papers contribute.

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

Then open <http://localhost:8765/>. There is no build step and nothing is loaded from other sites.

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
- **Theme, contents drawer and tour:** adapted from [flip-flop-website](https://github.com/SJTU-YONGFU-RESEARCH-GRP/flip-flop-website), CC BY 4.0. Changes: fonts are bundled, unused styles are removed, and the scripts are rewritten for this data.
