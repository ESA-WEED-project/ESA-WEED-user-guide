# WEED User Assessment Guide publication checklist

## Completed in `feature/review_before_publication`

- [x] Replace the Findings introduction with wording that distinguishes manual entry, approved technical-team imports and user review.
- [x] Remove the register-formatting TODO; the legend already explains active colour roles and older static fills.
- [x] Replace role-specific terminology in the guide Markdown with “user”.
- [x] Standardize the three pending RDM screenshot paths under `images/map_assessment/rdm/`.

## Outstanding before publication

- [x] Keep the existing Assessment Register, Findings, Quantitative Results and Reference Review screenshots. The user confirmed these details may remain visible.
- [ ] Add an RDM navigation screenshot at `images/map_assessment/rdm/rdm_navigation_current.png`.
- [ ] Add an RDM validation configuration screenshot at `images/map_assessment/rdm/rdm_assessment_validation.png`.
- [ ] Add an RDM reference-point review screenshot at `images/map_assessment/rdm/rdm_reference_point.png`.
- [ ] Recheck all image paths and preview the Markdown after the screenshots are updated.

Use authentic screenshots from the relevant tools. The user has approved retaining the current register screenshots as they are. The three RDM screenshots are not present in the image folder and remain outstanding.

## GitHub issue drafts — not submitted

Requested reviewer/assignee: [`@irmccallum`](https://github.com/irmccallum). The GitHub issue connector returned HTTP 403, and the user asked to leave these issues as drafts.

### Draft 1 — Add the three missing RDM screenshots to the user guide

**Body:**

The user guide is missing three authentic RDM screenshots. Please capture and add them under `images/map_assessment/rdm/`:

1. `rdm_navigation_current.png` — show the RDM sign-in or signed-in navigation with **Validation** visible.
2. `rdm_assessment_validation.png` — show the validation configuration, including the relevant model, typology, validation method and selected map footprints.
3. `rdm_reference_point.png` — show the interface used to inspect or review an individual reference point.

Keep the interface state consistent with the instructions in `assessment_guide/reference_data_module.md`. These image paths are already documented as pending placeholders.

### Draft 2 — Complete final image-path and rendered-guide review

**Body:**

After the three pending RDM screenshots are added, complete the publication pass for the user guide:

- Verify every relative image path and internal Markdown link.
- Preview the affected guide pages with the new images.
- Check that the screenshots match the current written steps and captions.

Keep the existing Assessment Register, Findings, Quantitative Results and Reference Review screenshots in place, as approved by the user.
