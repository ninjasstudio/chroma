# CHROMA® — The Geometry of Sound

[Explore CHROMA](https://ninjasstudio.github.io/chroma/) · [Releases](https://github.com/ninjasstudio/chroma/releases) · [CI](https://github.com/ninjasstudio/chroma/actions/workflows/pipeline.yml)

Use Node 24 and run `npm ci` followed by `npm run dev`. Build with `npm run build`, serve the generated dist directory with `npm run preview`, and run the music and color tests with `npm test`.

## Explore

- CHROMA opens in Spectrum with the Shades mask following an original Sound recording over a C3 pedal. The displayed modes are compatible color palettes for each recorded chord. Sound is enabled by default. If the browser blocks autoplay, the visual loop continues and **Hear loop** starts the recording. Interacting elsewhere stops the loop and keeps the current voicing. **C pedal** restarts it. Reduced motion starts paused.
- In Harmony or Spectrum, **▶ Fifths** auditions the current chord in each of the twelve keys. The cycle repeats every 38.4 seconds. Tap anywhere or press a key to stop on the current shape. Muting before starting gives a visual-only tour.
- **Lock shape** moves the root, key and shades together. Choose a new root on the piano or wheel, use the arrows to step a semitone, or drag the background on a circular pitch map. Each sector follows the current map’s interval. Unlock to edit individual tones. These controls are unavailable on the harmonic series diagram.
- Harmony offers a silent tour of extended chords in the selected key. The inner ring shows the scale. Choose a miniature shape to inspect it, or pause and resume the tour. Reduced motion starts paused.
- Change the key independently of the chord root. With the key filter on, chord edits keep the current root when all notes fit, otherwise they move to the first matching scale degree. From C major, selecting Minor gives D minor and Dominant 7 gives G7. Direct piano and wheel edits remain unrestricted.
- **Spectrum → Shades** opens a seven-ring OKLCH wheel. Select a color to add or recolor a pitch, or select a marked swatch again to remove it. Mask the chord to isolate its sectors. Isolate fifth replaces the selection with a perfect fifth, and Next fifth moves the whole selection and key by seven semitones while carrying each shade along. Export saves the adjusted palette.
- In Spectrum, select a key swatch to explore its chord. Rotate the floral study to exchange background and accent colors. Open **Fifths star → Compare fifths** and drag to 12 to see the gap between pure and tempered tuning.

- Select notes on the wheel or piano. The computer keys A W S E D F T G Y H U J K cover one octave. Sustain latches note selections. Drag a selected node to replace a pitch. Drag the background to rotate.
- Open the chord name to transpose, invert, choose extensions, and add snapshots to a progression. The geometry selector switches diagrams.
- Use Sound to mute or Play chord to audition a selection. Use the waveform icon for volume and optional Web MIDI input on a secure origin. Ambient loops the current voicing.
- Spectrum exports a JSON palette. RGB uses normalized linear-light addition. Pigment mode approximates subtractive mixing with geometric mean reflectance. OKLCH uses mean lightness and chroma and a chroma-weighted circular hue.
- Physics visualizes ideal waves at reduced animation speed. Play pair auditions the two pitches using the same sampled instrument as Harmony. The spectrum is an illustration of fundamental frequencies with illustrative amplitudes.
- The instrument uses an original sustained middle C from Sound. The sample is a phase-aligned mono excerpt with a 250 ms crossfade at the loop boundary. CHROMA prepares each voicing offline and plays it as a single WAV in the browser’s native media player. Mute unloads the media resource and cancels any pending playback. Pitch classes share colors across octaves by artistic convention.

## Visualizing pitch

The canvas assigns a separate oscillator to each selected pitch. The visual clock advances at 1/1024 of the audio frequency so that octaves move at a 2:1 ratio. Notes enter and decay independently. Their waves interfere along the perimeter and displace a field of up to 4,600 particles. Pitch hues are an artistic mapping. Reduced motion freezes time while keeping the diagram interactive.

## Color and tuning

Inspired by [Jeremy and Ben Wakelin’s discussion on Lighting Mentor](https://www.youtube.com/watch?v=MKaPet3T6Ws), the 16-band study divides an octave into linear frequency increments of 1/16. Red, green, blue and pink mark 1, 5/4, 3/2 and 7/4. The comparison diagram projects these colors onto logarithmic angles so equal ratios subtend equal angles. Two pure fifths fold to 9/8, shown in yellow. Twelve pure fifths divided by seven octaves give 531441/524288, about 23.46 cents sharp. Twelve equal-tempered fifths of 700 cents close exactly. These palettes are artistic conventions, not physical conversions between sound and light.

## Contributions and releases

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). CI runs tests and builds on pull requests and pushes to main. The main build deploys to GitHub Pages. Pushing a version tag such as `v1.0.0` produces a GitHub release containing a ZIP of the static site. Serve the extracted files from any HTTP server.
