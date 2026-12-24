# WEED User Assessment Guide publication checklist

## Completed in `feature/review_before_publication`

- [x] Replace the Findings introduction with wording that distinguishes manual entry, approved technical-team imports and user review.
- [x] Remove the register-formatting TODO; the legend already explains active colour roles and older static fills.
- [x] Replace role-specific terminology in the guide Markdown with “user”.
- [x] Standardize the three pending RDM screenshot paths under `images/map_assessment/rdm/`.

## Outstanding before publication

- [x] Keep the existing Assessment Register, Findings, Quantitative Results and Reference Review screenshots. The user confirmed these details may remain visible.
- [x] Restore RDM navigation images using the existing `rdm_home.png` and `rdm_validation_tab.png` screenshots.
- [x] Restore the RDM validation configuration image using the existing `rdm_validation_settings.png` screenshot.
- [ ] Add an RDM reference-point review screenshot at `images/map_assessment/rdm/rdm_reference_point.png`.
- [x] Recheck the embedded RDM image paths.
- [ ] Preview the RDM guide after the remaining reference-point screenshot is added.

Use authentic screenshots from the relevant tools. The user has approved retaining the current register screenshots as they are. All nine RDM images currently in the image folder are now embedded in the guide; a separate screenshot showing an individual reference point being inspected is still outstanding.

## GitHub issue drafts — not submitted

Requested reviewer/assignee: [`@irmccallum`](https://github.com/irmccallum). The GitHub issue connector returned HTTP 403, and the user asked to leave these issues as drafts.

### Draft 1 — Add an RDM reference-point review screenshot

**Body:**

The user guide is missing one authentic RDM screenshot. Please capture and add it under `images/map_assessment/rdm/`:

1. `rdm_reference_point.png` — show the interface used to inspect or review an individual reference point.

Keep the interface state consistent with the instructions in `assessment_guide/reference_data_module.md`. The other RDM screenshot placeholders were replaced with existing images from the RDM image folder.

### Draft 2 — Complete final image-path and rendered-guide review

**Body:**

After the pending RDM reference-point screenshot is added, complete the publication pass for the user guide:

- Verify every relative image path and internal Markdown link.
- Preview the affected guide pages with the new images.
- Check that the screenshots match the current written steps and captions.

Keep the existing Assessment Register, Findings, Quantitative Results and Reference Review screenshots in place, as approved by the user.
