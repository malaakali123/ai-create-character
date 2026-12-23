# Iris tracking update

Install the complete public/ts-mesh folder and matching components together. Revalidate the asset cache. The uploaded character ZIP contains no JavaScript. Uploading it alone cannot upgrade an older player. The studio's separate Standalone export carries its own renderer and requires re-export to update.

## Per-character controls

Use the existing authenticated settings route. Add these six nullable numeric properties to any allowlist or schema in the host app. Absent keys should inherit from the character or player. Preserve explicit zero values. Keep other admin fields when saving. All six keys are supported by MeshAdmin, the server controls validator, the ZIP reader and the player.

```ts
actor.configure({
  follow: true, eyesOnly: true,
  gazeLeft: 75, gazeRight: 75, gazeUp: 65, gazeDown: 65,
  rangeX: 1.45, rangeY: 1.2,
  sensitivity: 1.35, response: 1, deadZone: 3, returnAfter: 0,
  gazeDrift: 0
})
```

- Limits are percentages from 0 to 100 in screen directions. A zero locks that direction for cursor, manual poses and scripted glances. Use four zeros for a complete gaze lock. A separate blink remains available.
- The horizontal and vertical travel multipliers run from 0 to 2. Wide uses 2 on both and all four limits at 100. The tighter eye always constrains travel. Diagonal input follows an ellipse.
- The center dead zone runs from 0 to 20 percent. Idle glances run from 0 to 100 percent and default to off. Return delay is 0 to 8 seconds. Zero keeps the previous target. Switching follow off stops pointer control. Scripted glances in moods can still play.
- Iris only keeps the head independent of pointer tracking. Animations can still nod, blink and breathe. For a stationary test choose Face only, Neutral, idle glances 0 and disable the move loop.
- Run node tests/gaze.mjs and node tests/verify.mjs. With a test ZIP compare actor.getState()?.iris?.offset at left, right, top and bottom. Positive pixel offsets go right and down. Confirm all four saved values survive refresh and character switching. Check tracking over both same-origin panels and through a half blink.
- Existing data ZIPs without iris calibration use a best-fit estimate. For unusual eye shapes align iris center and radius for each eye in the Creator under Iris & brows and re-export the data ZIP. Use the 9-direction preview in Eye tracking, then Resume automatic gaze. Only tuning values persist. Test poses are temporary.

## Editable iris contours

The updated Creator places the center and radius in built/layers.json under eyes[i].iris. An optional eyes[i].irisEdge array stores 12 radial factors in clockwise order, starting at the rightmost point in image space. Never strip this metadata or recompress the embedded .mavatar. Older files without these fields still load. Use the engine.js provided with this kit to render the edited outline. Purge stale cached versions of the renderer when rolling out this change.

Open Edit irises in the Creator. Detect both estimates the centers and sizes on the current source. The mint center moves the whole selection. Purple handles adjust its edge. Use Lid opening if the selection is clipped inside the colored eye. The gold line must follow the lower eyelid. Check both gaze directions, up, down and a blink. Save draft before exporting. Compare the same poses in the host app after upload. The settings API controls motion limits independently of the embedded shape.
