// The picture of the leak tracing demo, and what a visitor can do to a copy of it.
import {
	HEIGHT,
	mark,
	type Pixels,
	random,
	recolour,
	reveal,
	WIDTH,
} from "./rules";

export type Change = "shrink" | "compress" | "recolour" | "crop";

const SHRINK_TO = 0.3;
const JPEG_QUALITY = 0.35;
/** The part a crop keeps. */
const CROP = { left: 132, top: 60, width: 216, height: 168 };

type Pen = CanvasRenderingContext2D;

export function penOf(canvas: HTMLCanvasElement): Pen {
	// The pixels are read back after each change, so the browser should keep them where that is quick.
	const pen = canvas.getContext("2d", { willReadFrequently: true });
	if (!pen) throw new Error("This browser can't draw on a canvas.");
	return pen;
}

function newPen(width = WIDTH, height = HEIGHT): Pen {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return penOf(canvas);
}

export const pixelsOf = (pen: Pen): Pixels =>
	pen.getImageData(0, 0, WIDTH, HEIGHT).data as Pixels;

const show = (pen: Pen, pixels: Pixels) =>
	pen.putImageData(new ImageData(pixels, WIDTH, HEIGHT), 0, 0);

/** Fills the shape between the points. */
function fill(pen: Pen, colour: string, points: [x: number, y: number][]) {
	pen.fillStyle = colour;
	pen.beginPath();
	for (const [x, y] of points) pen.lineTo(x, y);
	pen.closePath();
	pen.fill();
}

function disc(pen: Pen, colour: string, x: number, y: number, radius: number) {
	pen.fillStyle = colour;
	pen.beginPath();
	pen.arc(x, y, radius, 0, 2 * Math.PI);
	pen.fill();
}

const steps = (from: number, to: number, by: number) =>
	Array.from({ length: (to - from) / by + 1 }, (_, i) => from + i * by);

/** An ice tower at night. Made up for this site: it is from nobody's game. The still is a picture of it. */
export function drawScene(): Pixels {
	const pen = newPen();
	const next = random(11);

	const sky = pen.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(0, "#0d2350");
	sky.addColorStop(0.55, "#2f7fb0");
	sky.addColorStop(1, "#b9ecf2");
	pen.fillStyle = sky;
	pen.fillRect(0, 0, WIDTH, HEIGHT);

	for (let star = 0; star < 70; star++) {
		pen.fillStyle = `rgba(255,255,255,${0.2 + next() * 0.6})`;
		pen.fillRect(next() * WIDTH, next() * 130, 1.6, 1.6);
	}

	// Northern lights
	const across = steps(0, WIDTH, 6);
	for (const [i, colour] of [
		"rgba(120,255,226,.17)",
		"rgba(120,200,255,.16)",
		"rgba(190,170,255,.13)",
	].entries()) {
		fill(pen, colour, [
			...across.map((x): [number, number] => [
				x,
				60 + i * 22 + Math.sin(x / 52 + i * 1.7) * 16,
			]),
			...across
				.toReversed()
				.map((x): [number, number] => [
					x,
					104 + i * 20 + Math.sin(x / 60 + i) * 14,
				]),
		]);
	}
	disc(pen, "#eafcff", 372, 58, 22);

	for (const { colour, y, peak, seed } of [
		{ colour: "#3b6f9f", y: 170, peak: 66, seed: 5 },
		{ colour: "#27507f", y: 206, peak: 54, seed: 8 },
		{ colour: "#d6f3f7", y: 240, peak: 34, seed: 21 },
	]) {
		const height = random(seed);
		fill(pen, colour, [
			[0, HEIGHT],
			...steps(0, WIDTH + 24, 24).map((x): [number, number] => [
				x,
				y - height() * peak,
			]),
			[WIDTH, HEIGHT],
		]);
	}

	// The tower, its windows and its light
	fill(pen, "#122a55", [
		[210, 226],
		[216, 112],
		[232, 78],
		[248, 112],
		[254, 226],
	]);
	pen.fillStyle = "#7ff0ff";
	pen.fillRect(228, 126, 8, 20);
	pen.fillRect(228, 164, 8, 14);
	disc(pen, "#7ff0ff", 232, 72, 7);

	for (let floe = 0; floe < 9; floe++) {
		const x = next() * WIDTH;
		const y = 238 + next() * 34;
		const size = 12 + next() * 26;
		fill(pen, "#f4fdff", [
			[x, y],
			[x + size, y - size * 0.5],
			[x + size * 1.7, y],
			[x + size, y + 7],
		]);
	}

	// Somebody looking at it
	pen.fillStyle = "#0b1c3f";
	pen.fillRect(286, 214, 7, 22);
	disc(pen, "#0b1c3f", 289.5, 209, 6);

	return pixelsOf(pen);
}

/** Saves the picture as a JPEG of low quality and opens it again. */
async function compressed(canvas: HTMLCanvasElement) {
	const picture = new Image();
	picture.src = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
	await picture.decode();
	return picture;
}

/** One tester's copy, after everything that was done to it. */
export async function leak(
	original: Pixels,
	tester: number,
	changes: ReadonlySet<Change>,
): Promise<Pixels> {
	const copy = mark(original, tester);
	const pen = newPen();
	show(pen, changes.has("recolour") ? recolour(copy) : copy);

	let picture: HTMLCanvasElement | HTMLImageElement = pen.canvas;
	if (changes.has("shrink")) {
		const small = newPen(
			Math.floor(WIDTH * SHRINK_TO),
			Math.floor(HEIGHT * SHRINK_TO),
		);
		small.imageSmoothingQuality = "high";
		small.drawImage(picture, 0, 0, small.canvas.width, small.canvas.height);
		picture = small.canvas;
	}
	if (changes.has("compress")) picture = await compressed(picture);

	const result = newPen();
	result.imageSmoothingQuality = "high";
	if (changes.has("crop")) {
		const { left, top, width, height } = CROP;
		result.beginPath();
		result.rect(left, top, width, height);
		result.clip();
	}
	result.drawImage(picture, 0, 0, WIDTH, HEIGHT);
	return pixelsOf(result);
}

/** Puts the leaked copy on the page, with the mark made visible if `peek` is on. */
export function drawCopy(
	pen: Pen,
	copy: Pixels,
	tester: number,
	peek: boolean,
) {
	show(pen, peek ? reveal(copy, tester) : copy);
}
