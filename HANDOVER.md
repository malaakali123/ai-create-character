# Tsukinagi release handover

Base repository malaakali123/ai-create-character at d4f6c21. This is a local source distribution. Git history, credentials and scratch data are excluded. Start with STUDIO-RELEASE.md for installation, Vercel, environment variables, runtime generation and test commands. GUIDE-ROMAN-URDU.md covers portrait creation.

## Progress

- [x] Reviewed the existing creator, mesh generation, detection, trusted player, ag-kit and upstream MIT notice. Kept original assets and character routes.
- [x] Reproduced closure artifacts with the original lid renderer. Added local shading and texture interpolation, lash coverage, separate edge controls, hair restoration, mask and original overlay, precision brushes, zoom, pan and imported artwork alignment. Compare the seven eye studies at five openings. Petal and Stella preserve the existing painted lids as controls.
- [x] Kept Fresh Scan separate from registered fits. Added confidence feedback and small mouth handling. Use manual anchors if review is requested.
- [x] Added editable backups, local autosave, duplication, per-eye repair metadata, motion controls, voice priority and video framing. The compact archive bakes the visual edits. Retain .tsproj for editing.
- [x] Synchronized trusted runtime copies and added validation and browser regression scripts. See TEST-RESULTS.md for evidence collected during development.
- [ ] Finish client review on actual new portraits, production devices and the separate chatbot. Check real Japanese, Korean and English reply streams, interruptions, long calls, thermal performance and mobile touch.
- [ ] Run narration export on a browser supporting H.264 and AAC, check timing and cancellation, then deploy to a Vercel preview with protected server routes. No paid endpoint was invoked.

## Visual review

Examine the outer corner of Yuzu, the fringe around Leo and the screen-left eye of Fresh Scan Petal. Fine tips can merge with the hair, partial closure can simplify lashes, and automatic fitting can leave marks at the edge. Use Cover lash only on leftover ink and Restore hair on the intersecting strand. Check both eyes at half closure and in the shipped player before accepting. Painted lids or a matching closed portrait are preferable for dense overlap. Automatic accessory and shoulder inference is approximate. A flattened image cannot supply an independent layer behind each moving object. Default to Face only for a retained scene. Comfort still needs subjective client approval.

## Reproduction and rollback

Use the tests listed in STUDIO-RELEASE.md on an isolated localhost origin. For slow software WebGL, run one case at a time with QA_NAMES and increase QA_TIMEOUT in milliseconds. Run tests/eyes_browser.py with an output directory and optional portrait stems. Use tests/player_browser.py on the resulting downloads. Re-run both whenever changing lid code because sprites are baked at export. Keep the source portrait, editable backup and previous ZIP for each character. Restore the prior player and adapter as a unit if needed. No database migration or remote deployment was performed.
