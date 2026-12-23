# Scope of verification

The supplied panel, controller and engine were reviewed against the player. This kit replaces the old player as a unit. The React adapter depends on three private app helpers from the supplied component. Full repository, authentication, real chat/call output and database access were not part of the input.

- Strict TypeScript checks passed for components and examples against React 19 types and stand-in declarations for the three existing host modules. Verify those exports in the actual project.
- Chromium ran the React core and admin component with the actual shared WebGL player, Roselle ZIP and sample MP3. Checked one active iframe, disabled Nod, Thinking → Happy, changing follow and gaze range, transparent scene, no generated audio level from a boolean, positive audio and jaw measurements during playback, voice level returning to zero on pause, and admin save callback.
- Node tests cover three ZIPs, corrupted data, invalid settings, a mock authorization and version boundary, signal analysis and timed mouth shapes.
- No actual host build, production deployment, server database change, real customer call, mobile device or provider integration has been verified. Use QA.md for those checks.
