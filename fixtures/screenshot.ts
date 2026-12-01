export function screenshotManifest() {
  return {
    schemaVersion: 1,
    kind: "releaseproof-screenshot-collection",
    context: {
      revision: "a".repeat(40),
      scenario: { id: "home", routeLabel: "/", state: "ready" },
      environment: {
        browser: "chromium",
        browserVersion: "test",
        runner: "synthetic",
        viewport: { width: 4, height: 4, deviceScaleFactor: 1 },
        locale: "en",
        theme: "light",
        toolVersion: "1.65.1",
        settingsFingerprint: "fixture",
      },
      capture: {
        tool: "playwright",
        toolVersion: "1.65.1",
        fontsFingerprint: "b".repeat(64),
        animations: "disabled",
        caret: "hide",
        scale: "css",
        fullPage: true,
      },
    },
    collectedAt: "2026-12-01T00:00:00.000Z",
    image: {
      path: "image.png",
      sha256: "c".repeat(64),
      format: "png",
      width: 4,
      height: 4,
    },
    masks: [
      { id: "clock", reason: "Dynamic clock", x: 0, y: 0, width: 1, height: 1 },
    ],
  };
}
