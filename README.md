# Split Slider

Three interactive controls written in Svelte 5. The handle separates around the label and percentage so both stay readable. Short Web Audio clicks respond to the value. Volume controls the clicks, brightness adjusts the fill contrast, and vibration animates the phone icon. No device settings are changed.

Drag or tap the bar, use the arrow keys for single steps, or hold Shift for tens. Home and End jump to the limits. Toggle the speaker to silence feedback.

## Run locally

Use Node 22.23 or later. Run `npm ci`, then `npm run dev`. Add `?lang=tr` to switch to Turkish.

Run `npm test` for interaction tests and `npm run build` for static output.
