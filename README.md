# CHROMA® — The Geometry of Sound

[Explore CHROMA](https://ninjasstudio.github.io/chroma/) · [Releases](https://github.com/ninjasstudio/chroma/releases) · [CI](https://github.com/ninjasstudio/chroma/actions/workflows/pipeline.yml)

Use Node 24 and run `npm ci` followed by `npm run dev`. Build with `npm run build`, serve the generated dist directory with `npm run preview`, and run the music and color tests with `npm test`.

## Explore

- Select notes on the wheel or piano. The computer keys A W S E D F T G Y H U J K cover one octave. Sustain latches note selections. Drag a selected node to replace a pitch. Drag the background to rotate.
- Open the chord name to transpose, invert, choose extensions, and add snapshots to a progression. The geometry selector switches diagrams.
- Sound starts off. Play chord enables playback. Use the waveform icon for volume and optional Web MIDI input on a secure origin. Ambient loops the current voicing.
- Spectrum exports a JSON palette. RGB uses normalized linear-light addition. Pigment mode approximates subtractive mixing with geometric mean reflectance. OKLCH uses mean lightness and chroma and a chroma-weighted circular hue.
- Physics visualizes ideal waves at reduced animation speed. Play pair auditions the two pitches using the same sampled instrument as Harmony. The spectrum is an illustration of fundamental frequencies with illustrative amplitudes.
- The instrument uses an original sustained middle C from Sound. The sample is a phase-aligned mono excerpt with a 250 ms crossfade at the loop boundary. CHROMA prepares each voicing offline and plays it as a single WAV in the browser’s native media player. Mute unloads the media resource and cancels any pending playback. Pitch classes share colors across octaves by artistic convention.

## Visualizing pitch

The canvas assigns a separate oscillator to each selected pitch. The visual clock advances at 1/1024 of the audio frequency so that octaves move at a 2:1 ratio. Notes enter and decay independently. Their waves interfere along the perimeter and displace a field of up to 4,600 particles. Pitch hues are an artistic mapping. Reduced motion freezes time while keeping the diagram interactive.

## Contributions and releases

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). CI runs tests and builds on pull requests and pushes to main. The main build deploys to GitHub Pages. Pushing a version tag such as `v1.0.0` produces a GitHub release containing a ZIP of the static site. Serve the extracted files from any HTTP server.
