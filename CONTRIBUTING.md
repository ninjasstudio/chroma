# Contributing to CHROMA

Issues and pull requests are welcome. Please open an issue to discuss large changes before beginning work. For bugs, include a small reproduction, browser, device and expected behavior.

1. Fork the repository and create a branch from main.
2. Use Node 24 and run `npm ci`, then `npm run dev`.
3. Keep changes focused. Add tests for pitch, tuning, geometry or color calculations. For visual changes, check keyboard access, reduced motion, touch and narrow screens. Include before and after captures in your pull request.
4. Run `npm test` and `npm run build`. Open a pull request against main and describe what you checked.

Use only assets you have permission to distribute and include their provenance. Keep audio opt-in. Please keep all discussion constructive and respectful.

For audio changes, run the production preview and use `CHROMIUM_PATH=/path/to/chrome npm run test:audio` in another terminal. The test uses mobile emulation, forces a slow render, checks that only the newest request survives, and verifies that natural completion and mute both unload the player. A physical Android device is still needed for speaker and driver checks.
