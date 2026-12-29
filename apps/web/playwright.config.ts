import { createHash } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Each checkout gets its own port, so sessions in different worktrees don't collide.
const hash = createHash("sha256")
	.update(import.meta.dirname)
	.digest();
const port = 20000 + (hash.readUInt16BE() % 10000);
const url = `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: "tests/e2e",
	// Not *.spec.ts: `bun test` would run those too.
	testMatch: "*.e2e.ts",
	// Each test has its own browser context, so tests in one file can run side by side too.
	fullyParallel: true,
	// Half the usual number on a 12-core machine, because memory runs out before cores do. CI keeps the default.
	workers: process.env.CI ? undefined : 3,
	forbidOnly: Boolean(process.env.CI),
	reporter: "list",
	use: { baseURL: url },
	projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
	webServer: {
		// Astro moves its preview to the background when an agent runs it: Playwright then stops with "exited
		// early", and the server stays behind. --ignore-lock keeps it in front, so it ends with the tests.
		command: `bun tests/e2e/build.ts && bun run preview --ignore-lock --host 127.0.0.1 --port ${port}`,
		url,
		reuseExistingServer: false,
	},
});
