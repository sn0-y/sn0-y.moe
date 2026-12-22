// @ts-check
import preact from "@astrojs/preact";
import { defineConfig } from "astro/config";

export default defineConfig({
	site: "https://sn0-y.moe",
	output: "static",
	integrations: [preact()],
});
