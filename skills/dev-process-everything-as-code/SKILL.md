---
name: dev-process-everything-as-code
description: Use when creating reproducible asset pipelines from text, such as palette grids, layouts or localized cards. Keep ordinary build and application changes with their existing owners.
---

# Everything as Code

Prefer text-authored assets when reviewable source, repeatable generation, or systematic variation materially helps the requested artifact. Preserve established native authoring tools when they better support visual or audio quality. Do not replace an asset pipeline merely to make everything code.

1. Define the authored source, generated output, and canonical style or palette owner.
2. Reuse an existing format and generator before adding a custom one.
3. Make generation reproducible with explicit versions, configuration, and seeds where needed.
4. Validate malformed input and the project's relevant output constraints.
5. Render or play the generated artifact in its actual consumer.

Check legibility, visual or audio fidelity, localization, and delivery size where affected. Keep source and output ownership explicit. Do not hand-edit generated files. Route build-budget enforcement to the existing gate rather than creating a parallel pipeline.

For a palette grid, reject unknown colors and uneven rows before replacing a good output. Regenerate from a clean input twice and compare decoded pixels when encoder metadata varies. Change one palette entry and check that only the intended regions change.

Report the source of truth, regeneration command, invalid-input behavior and consumer checks. Identify any fidelity or playback checks left unverified.

Adapted from the [tibo.dog development thread](https://x.com/poteto/status/2117043478140276847), which used text-authored sprites and synthesized music. Choose formats for the current artifact.
