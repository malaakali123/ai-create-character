# Test results

Runtime parity and all nine Node scripts passed. The captured output follows below. Browser runs used Chromium with software WebGL. These results cover development iterations, including exports made before the final hair and voice refinements. They are not a full rerun of every scenario on one frozen build.

## Actual Creator downloads in bytes

| Portrait | Registered Smart Fit | Fresh Scan |
| --- | ---: | ---: |
| Momo | 3,710,228 | 3,693,051 |
| Leo | 2,776,445 | 2,852,171 |
| Yuzu | 3,722,901 | 3,752,615 |
| Roselle | 3,896,618 | 3,757,130 |
| Petal | 3,668,736 | 3,760,928 |
| Stella | 3,392,015 | 3,659,769 |
| Mirei | 3,988,897 | 3,719,402 |

All fourteen downloads passed archive integrity and size checks. Smart Mirei and Roselle exceed the approximate 3.8 MB target. Fresh Stella initially stopped at uncertain fitting and passed after a small-mouth fitting change. Fresh Scan bypassed preset recognition. Chibi and Amber were additional bundled detector probes. No external unseen client dataset was supplied.

## Browser evidence

- Momo draft save and reload retained different left and right settings and brush values through export. Copy, undo, redo, reset and Rehearse mounting passed. Petal imported a matching closed portrait and switched back to local lids.
- The matte test passed original scene, ear protection, stroke priority, smile and ZIP checks. The React fixture exercised a single trusted player, audio response, pause, follow, reaction, background and admin save. Full production, real calls, paid services, hardware mobile performance and multilingual speech accuracy remain unverified.
- The seven comparison sheets show calibrated geometry. The player grids use downloaded archives with five eye openings, four gaze targets and smile, talk and laugh parameters. These are visual samples. No automated assertion guarantees perfect occlusion, corner blending or pixel parity. White reflections, overlapping hair and thin lash tips need human review.
- Momo video used the trusted renderer, example voice and FFmpeg at 720 × 720, 24 fps, 180 frames with AAC. Browser-native custom narration encoding has separate codec requirements.
- The following trusted-player captures completed by the reporting cutoff. Any absent case remains unconfirmed. Separate longer scan and extended backup UI runs are excluded from pass counts.

```
PASS Momo-repair.zip 3721566
PASS fresh-mirei.zip 3719402
PASS fresh-petal.zip 3760928
PASS fresh-stella.zip 3659769
PASS smart-momo.zip 3710228
PASS smart-leo.zip 2776445
PASS smart-yuzu.zip 3722901
PASS smart-roselle.zip 3896618
PASS smart-petal.zip 3668736
```

## Automated suite

```
Runtime parity verified
tests/companion.mjs
Validated Roselle 3677448
Validated Roselle · Starlight 3949131
Passed mood, auth, validation and mocked provider tests
tests/creator.mjs
Passed timed phones, moods, fitting geometry, settings and Roselle package checks
tests/lid-guard.mjs
PASS eyelid repair and 512 drag cases
tests/mirei.mjs
PASS Mirei · original artwork, layer data, movement limits, voice poses and ZIP 3685574
tests/petal.mjs
PASS Petal · original artwork, layer data, movement limits, voice poses and ZIP 3668684
tests/portable.mjs
PASS editable project roundtrip, corruption, isolated eyes, admin bounds and motion
tests/scan.mjs
Momo 3486693
Leo 2681835
Yuzu 3784943
Roselle 3723901
Passed detector asset integrity, rejection and four exported ZIP tests.
ag-kit/tests/gaze.mjs
PASS four limits, diagonal, asymmetric eyes, origin, dead zone, validation
PASS editable contour, lower edge and legacy fallback
ag-kit/tests/verify.mjs
Petal 3668684
Mirei 3685574
Roselle 3677448
Koharu 3663120
PASS · ZIP integrity, settings validation, authorization boundary, version conflict, audio and cues
All passed
```
