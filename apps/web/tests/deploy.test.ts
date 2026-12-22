import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("the image serves the static build with nginx", () => {
	const dockerfile = read("Dockerfile");
	expect(dockerfile).toContain("bun install --frozen-lockfile");
	expect(dockerfile).toContain(
		"COPY --from=build /app/apps/web/dist /usr/share/nginx/html",
	);
	expect(dockerfile).toContain("EXPOSE 80");
	// Every base image names a version, so a rebuild gets the same tools.
	for (const [, image] of dockerfile.matchAll(/^FROM (\S+)/gm)) {
		expect(image).toMatch(/:\d/);
	}
});

test("the bun image matches the repo's bun version", () => {
	const { packageManager } = JSON.parse(read("package.json"));
	const version = packageManager.replace("bun@", "");
	expect(read("Dockerfile")).toMatch(
		new RegExp(`^FROM oven/bun:${version.replaceAll(".", "\\.")}(\\s|$)`, "m"),
	);
});

test("env files never reach the image builder", () => {
	const ignored = read(".dockerignore").split("\n");
	expect(ignored).toContain("**/.env");
	expect(ignored).toContain("**/.env.*");
});

test("nginx listens on the port Dokploy routes to", () => {
	expect(read("deploy/nginx.conf")).toContain("listen 80;");
});

test("nginx redirects stay relative behind the HTTPS proxy", () => {
	expect(read("deploy/nginx.conf")).toContain("absolute_redirect off;");
});
