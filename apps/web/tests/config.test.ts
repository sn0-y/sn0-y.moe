import { expect, test } from "bun:test";
import config from "../astro.config.mjs";

test("the site builds to static files, without a server", () => {
	expect(config.output).toBe("static");
	expect(config.adapter).toBeUndefined();
});
