# Rotor Lab

A standalone, build-free beginner course on motors, drivers, transmissions, and encoders. The lesson pages use hash URLs, so deep links work on static hosts without rewrite rules. The course runs without a CDN or JavaScript dependencies.

## Run locally

From `motors-lab`, run:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [the local course](http://127.0.0.1:8080/). Serve it over HTTP so the browser can load its JavaScript modules.

Choose **Start part tour** to play the first animation straight from the assembled view. Use **Explode view** and **Part spacing** to inspect the assembly yourself. Advance to the next part, replay a scene, or select a part directly from the part list. **Reassemble** returns to the original simulation.

After each **Quick check**, **Part practice** asks you to name the outlined part and match it to its job. Each round covers every part in a shuffled order.

## Publish later

- **Vercel** — Use `motors-lab` as the project root and the **Other** framework preset. The files need no install or build step.
- **GitHub Pages** — Publish the contents of `motors-lab` as the root of a separate Pages site, or include the whole folder in a static Pages artifact to serve it at `/motors-lab/`. The final-project site workflow is separate.

## Source layout

- `src/lessons.js` defines the lessons, part descriptions, and lesson questions.
- `src/app.js` owns navigation, lesson layout, and progress saved in the learner’s browser.
- `src/lab.js` owns model controls, camera input, and teaching simulations.
- `src/models.js` defines the individual motor, drivetrain, and encoder models.
- `src/part-views.js` defines the group offsets and frames the exploded assembly.
- `src/part-story.js` defines the timed model actions and teaching cues for every part.
- `src/part-practice.js` runs the visual identification exercise using the clues and job descriptions in `src/practice-content.js`.
- `src/geometry.js` supplies mesh primitives, orthographic projection, and Canvas rendering.
- `src/quiz.js` provides the shared question component and final challenge.

The original lecture scans serve as references for the brushed motor and optical encoders. The interactive models use original, simplified geometry and illustrative values.
