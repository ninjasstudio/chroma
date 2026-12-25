import { chromium, devices } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  ignoreDefaultArgs: ["--mute-audio"],
  args: [
    "--autoplay-policy=user-gesture-required",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({
    ...devices["Pixel 7"],
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text());
  });
  await page.addInitScript(() => {
    window.audioPlayers = [];
    window.activeRenders = 0;
    window.maxRenders = 0;
    window.completedRenders = 0;
    window.OfflineAudioContext = class extends OfflineAudioContext {
      async startRendering() {
        window.maxRenders = Math.max(window.maxRenders, ++window.activeRenders);
        try {
          const data = await super.startRendering();
          if (window.blocked)
            await new Promise((resolve) => (window.resumeRender = resolve));
          return data;
        } finally {
          window.activeRenders--;
          window.completedRenders++;
        }
      }
    };
    window.liveContexts = 0;
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        window.liveContexts++;
      }
    };
    const Original = window.Audio;
    window.Audio = function (...args) {
      const node = new Original(...args);
      window.audioPlayers.push(node);
      return node;
    };
  });
  await page.goto(process.argv[2] || "http://localhost:3000/");
  page.setDefaultTimeout(20000);
  const toggle = page.getByRole("switch", { name: "Sound", exact: true });
  const running = () =>
    page.waitForFunction(() =>
      window.audioPlayers.some((p) => !p.paused && p.currentTime > 0.08),
    );
  const quiet = () =>
    page.waitForFunction(() =>
      window.audioPlayers.every(
        (p) =>
          p.paused &&
          !p.getAttribute("src") &&
          p.networkState === HTMLMediaElement.NETWORK_EMPTY &&
          p.readyState === HTMLMediaElement.HAVE_NOTHING,
      ),
    );
  await page.waitForSelector(".shade-wheel");
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  const intro = page.locator("audio");
  await page.waitForFunction(
    () =>
      document
        .querySelector(".pedal-toggle")
        ?.textContent.includes("Hear loop") ||
      document.querySelector("audio")?.currentTime > 0.1,
  );
  if (await page.getByText("Hear loop", { exact: true }).isVisible())
    await page.getByText("Hear loop", { exact: true }).tap();
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.12,
  );
  await intro.evaluate((a) => (a.currentTime = 4.25));
  await page.getByText("D Dominant 7", { exact: true }).first().waitFor();
  assert.equal(await page.evaluate(() => window.completedRenders), 0);
  await toggle.click();
  assert.equal(
    await intro.evaluate((a) => a.paused && !a.hasAttribute("src")),
    true,
  );
  await page.getByText("Next fifth", { exact: true }).click();
  await page.getByText("A Dominant 7", { exact: true }).first().waitFor();
  console.log(
    "Opening recording, synchronized pedal, mute and fifth movement passed",
  );
  await toggle.click();
  await running();
  const levels = await page.evaluate(async () => {
    const wave = await (await fetch(window.audioPlayers[0].src)).arrayBuffer();
    const pcm = new Int16Array(wave, 44);
    let peak = 0,
      jump = 0;
    for (let i = 1; i < pcm.length; i++) {
      peak = Math.max(peak, Math.abs(pcm[i]));
      jump = Math.max(jump, Math.abs(pcm[i] - pcm[i - 1]));
    }
    return { length: pcm.length, peak, jump };
  });
  console.log("Default chord", levels);
  assert.equal(levels.length, 3 * 48000);
  assert.ok(levels.peak > 2000 && levels.peak < 20000 && levels.jump < 1000);
  await quiet();
  console.log("Output released after chord");
  await toggle.click();
  await toggle.click();
  await running();
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  await button("Autoplay fifths").tap();
  await running();
  await page.getByText("E Dominant 7", { exact: true }).first().waitFor();
  await running();
  await button("Lock shape").tap();
  await quiet();
  await button("Raise root").tap();
  await page.getByText("F Dominant 7", { exact: true }).first().waitFor();
  await button("Piano A4").tap();
  await page.getByText("A Dominant 7", { exact: true }).first().waitFor();
  await button("Locked").tap();
  await running();
  console.log(
    "Fifths autoplay, tap interruption and locked root rotation passed",
  );
  // Hold a render in flight and change selections faster than it can finish.
  await page.evaluate(() => {
    window.blocked = true;
  });
  await page.keyboard.press("w");
  await page.waitForFunction(() => !!window.resumeRender);
  const before = await page.evaluate(() => window.completedRenders);
  for (const key of "setyjfd") await page.keyboard.press(key);
  await page.evaluate(() => {
    window.blocked = false;
    window.resumeRender();
    window.resumeRender = null;
  });
  await page.waitForFunction((n) => window.completedRenders >= n + 2, before);
  await running();
  assert.equal(await page.evaluate(() => window.maxRenders), 1);
  assert.equal(await page.evaluate(() => window.completedRenders), before + 2);
  console.log("Rapid changes coalesced into a single pending render");
  await page.evaluate(() => {
    window.blocked = true;
  });
  await page.keyboard.press("a");
  await page.waitForFunction(() => !!window.resumeRender);
  await toggle.click();
  await page.evaluate(() => {
    window.blocked = false;
    window.resumeRender();
  });
  await page.waitForFunction(() => window.activeRenders === 0);
  await quiet();
  await toggle.click();
  await page.getByRole("button", { name: "Ambient", exact: true }).click();
  await page.waitForFunction(() =>
    window.audioPlayers.some((p) => p.loop && p.currentTime > 4.2),
  );
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  await quiet();
  await page.waitForTimeout(3200);
  await quiet();
  assert.equal(await page.evaluate(() => window.liveContexts), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Repeated playback and ambient mute passed without opening a live AudioContext",
  );
} finally {
  await browser.close();
}
