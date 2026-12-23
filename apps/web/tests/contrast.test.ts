import { expect, test } from "bun:test";
import { homeSheets, projectSheets } from "../src/components/deep-sheets";

// The four themes as the page sees them. Reads the CSS, not tokens.json, because the CSS is what ships.
const css = await Bun.file(
	new URL("../../../docs/design-system/tokens.css", import.meta.url),
).text();

const deepCss = await Bun.file(
	new URL("../src/styles/deep.css", import.meta.url),
).text();

type Rgb = [number, number, number];

function tokens(theme: string): Map<string, string> {
	const block = css.match(
		new RegExp(`\\[data-theme="${theme}"\\]\\{([^}]*)\\}`),
	)?.[1];
	if (!block) throw new Error(`${theme} is not in tokens.css`);
	return new Map(
		[...block.matchAll(/--([\w-]+):([^;]+);/g)].map((m) => [
			String(m[1]),
			String(m[2]),
		]),
	);
}

/** The colour as it looks on top of `under`, for the glass tokens that let the page through. */
function solid(value: string, under: Rgb = [0, 0, 0]): Rgb {
	const hex = value.match(/^#(..)(..)(..)$/);
	if (hex) {
		return hex.slice(1).map((part) => Number.parseInt(part, 16)) as Rgb;
	}
	const parts = value
		.match(/^rgba\((.+)\)$/)?.[1]
		?.split(",")
		.map(Number);
	if (parts?.length !== 4) throw new Error(`Can't read the colour ${value}`);
	const alpha = parts[3] as number;
	return under.map(
		(channel, i) => (parts[i] as number) * alpha + channel * (1 - alpha),
	) as Rgb;
}

function luminance(colour: Rgb): number {
	const [r, g, b] = colour.map((channel) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	}) as Rgb;
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
	const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [
		number,
		number,
	];
	return (high + 0.05) / (low + 0.05);
}

const text = [
	["ink", "ground"],
	["ink-muted", "ground"],
	["link", "ground"],
	["danger", "ground"],
	["ground", "ink"],
	["ground", "link"],
	["on-accent", "accent"],
	["on-thumb", "thumb"],
	["ink", "surface"],
	["ink-muted", "surface"],
	["ink", "ice"],
	["ink-muted", "ice"],
] as const;

test("the contrast formula gives the WCAG reference values", () => {
	expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
	expect(contrast([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2);
});

for (const theme of ["frozen", "frozen-dark", "live", "live-dark"]) {
	const token = tokens(theme);
	const read = (name: string, under?: Rgb) => {
		const value = token.get(name);
		if (!value) throw new Error(`--${name} is not in ${theme}`);
		return solid(value, under);
	};

	test(`${theme}: text is at least 4.5:1`, () => {
		const low = text
			.map(([fg, bg]) => ({ fg, bg, ratio: contrast(read(fg), read(bg)) }))
			.filter(({ ratio }) => ratio < 4.5);
		expect(low).toEqual([]);
	});

	test(`${theme}: menu text is at least 4.5:1 on its glass`, () => {
		for (const under of ["ground", "ice"]) {
			const glass = read("glass-menu", read(under));
			expect(contrast(read("ink"), glass)).toBeGreaterThanOrEqual(4.5);
		}
	});

	test(`${theme}: text is at least 4.5:1 on a sheet under the page, and beside it`, () => {
		const see = Number(
			deepCss.match(
				new RegExp(`\\[data-theme="${theme}"\\] \\{\\s*--sheet-see: ([\\d.]+)`),
			)?.[1],
		);
		// As in deep.css. The sheet nearest to the page is the easiest to see.
		const nearest = Math.min(
			...[...homeSheets, ...projectSheets].map(({ depth }) => depth),
		);
		const alpha = see * (1.25 - nearest * 0.6);
		expect(alpha).toBeGreaterThan(0.3);
		expect(alpha).toBeLessThanOrEqual(0.5);

		const over = (top: Rgb, under: Rgb) =>
			top.map((c, i) => c * alpha + (under[i] as number) * (1 - alpha)) as Rgb;
		const ice = ["sheet", "sheet-under", "sheet-crack"]
			.filter((name) => token.get(name) !== "transparent")
			.map((name) => read(name));
		// Sheets can lie on each other where the page is short. The lower one counts with its surface: its cracks
		// are hairlines, and two of them only cross in a point.
		const water = ["ground", "deep-1", "deep-2"].map((name) => read(name));
		const one = water.flatMap((under) => ice.map((top) => over(top, under)));
		const lower = water.flatMap((under) =>
			ice.slice(0, 2).map((top) => over(top, under)),
		);
		const two = lower.flatMap((under) => ice.map((top) => over(top, under)));
		const lowest = (name: string, on: Rgb[]) =>
			Math.min(...on.map((colour) => contrast(read(name), colour)));
		for (const name of ["ink", "ink-muted", "link", "danger"]) {
			expect(lowest(name, [...water, ...one]), name).toBeGreaterThanOrEqual(
				4.5,
			);
		}
		for (const name of ["ink", "ink-muted", "link"]) {
			expect(lowest(name, two), name).toBeGreaterThanOrEqual(4.5);
		}
		expect(lowest("line-strong", [...water, ...one])).toBeGreaterThanOrEqual(3);
	});

	test(`${theme}: control edges are at least 3:1`, () => {
		expect(
			contrast(read("line-strong"), read("ground")),
		).toBeGreaterThanOrEqual(3);
	});
}
