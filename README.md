# BLDC motor control for an electric scooter

Interactive page for my part of a five-person project at Mondragon Unibertsitatea (2025-26): measurement boards, motor characterisation, and the current and speed control of a BLDC hub motor on an STM32.

Live: https://perumendibil.github.io/bldc-drive/

## Main page

- `index.html`, `site.css`: the page and its motion. The text sections appear once, when they arrive on screen; the two pinned scenes (the motor and the Hall sensors) are driven by the scroll.
- `page.js`: reveals, charts and the gain bench. It imports the model from `sim.js`. On arrival the gain moves up once until the loop is unstable and comes back; any touch or key stops it.
- `diagram.js`: the block diagram of the drive. It measures the boxes to draw the wires, builds itself once and sends the signal round twice. Blue boxes are my work, grey boxes were given.
- `motor.js`: the hub motor in 3D (three.js). It is an illustrative drawing: 30 magnets and 3 Hall sensors as in the real motor, the rest not to scale. If WebGL is not available, `assets/motor-open.webp` takes its place.
- `vendor/three.module.min.js`: three.js r170, MIT licence.
- `sim.js`: motor and control-loop model with the measured parameters (annex E of the project report). It is the single source of the numbers; `studio/check-model.mjs` checks it.
- `assets/`: real material, plus two renders of the 3D drawing (`og-motor.jpg`, the link preview, and `motor-open.webp`).
  - `fig-tau-scope.webp`, `fig-kem-scope.jpg`: oscilloscope captures of the τ and K<sub>em</sub> measurements.
  - `fig-bode-filter-matlab.webp`, `fig-current-response.webp`, `fig-speed-response.webp`: MATLAB and Simulink figures.
  - `boards.jpg`, `scooter.jpg`: photos of the measurement boards and of the finished scooter.
  - `og-card.png`: link preview of the previous version.

## Kept for the studio renders

- `video/index.html`: the 20-second summary was retired in November 2026; the page now redirects to the main page, so old links keep working.
- `charts.js`, `rotor.js`, `style.css` and the files in `media/`: used by the studio files that rendered the old video and carousel.

No build step: static files. To see it locally, serve the folder (`python -m http.server`): the page uses JavaScript modules, which browsers do not load from `file://`.

Peru Mendivil · [LinkedIn](https://www.linkedin.com/in/perumendivil)
