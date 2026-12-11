# Banan AI — development framework

Three independent user workspaces: Design & Analysis; Site Supervision; Construction. Common services: references, media, project data, exports. Public beta only; no official compliance certification.

## Current v1.3 beta
- Design: seismic and beam labs, elementary geometry and load/quantity tools; two-column raw spectrum TXT.
- Supervision: topic-specific inspections, observed discrepancy statuses, local dated records and CSV discrepancy register.
- Construction: topic-specific operation steps, educational sketches, preparation records and issue export.
- Shared: regulations index, publication 55 catalog, motion catalog and approved clips workflow.

## Next milestones for owner review
1. Verify official edition, exact clause, table, applicability and source URL for each regulatory datum. Use owner's approved Uupload sources; never publish private links without consent.
2. Design: extract and compare system coefficients with Banan_2800v5_ETABS_v1.3 workbook; independent numerical benchmarks and regression tests; verify ETABS import. Add verified steel shapes, loading and member checks.
3. Supervision: project/stage/visit IDs, photo attachments stored locally with export and retention control, issue ownership, corrective-action history; professional review of legal report wording.
4. Construction: approved correct/incorrect diagrams, sequence animations, pre-pour and concealed-work checklists, safe-work plans; no automatic authorization of site activities.
5. Shared: versioned schemas, accessible mobile controls, project backup/import, print layout and actual XLSX output; browser tests; release changelog.
6. Media: use MOTION-GUIDE.md; only owner-approved media and valid playback URLs.

## Release gates
Check calculation units, reference scope, invalid inputs, benchmark cases, accessibility, mobile layout, offline fallback and export round-trip. Mark unverified features educational. Keep original project files unchanged. Never include credentials or private project data in the public repository.

## Collaboration
Dot and other contributors should read this guide and MOTION-GUIDE.md, use branches and pull requests when feasible, avoid parallel edits to the same file, record test evidence and request owner review before publishing protected or licensed content. Verify connector access in the actual Dot session; this guide does not grant permissions.

## v1.4 desktop workspace
Shared desktop.css and desktop.js provide sidebar navigation and wide-screen layouts on the six core pages at viewport widths >=1100px. Existing mobile layouts and calculation engines are retained. Browser rendering and regression tests remain release gates.

## v1.8 — Office previews and offline navigation
- The Engineering File Center reads DOCX text and counts tables. XLSX/XLSM list worksheet names and preview the first worksheet. Outputs are local, bounded, and read-only. There is no formula evaluation, macro execution, chart rendering, or conversion of displayed Excel number formats.
- The service worker stores a fixed first-party offline shell, including Office preview assets. A live event or OTP still needs a network connection; no offline registration or live link is shown.
- Next gates: validate file samples with more templates, add a sheet selector and larger data exports, and connect SMS and live events to a real backend only after credentials and an approved registration/privacy workflow are available.
