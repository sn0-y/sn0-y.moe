// The two pictures, drawn for this site, and what a visitor can do to them. The scam is made up.
import { blur, type PictureName, type Pixels, recolour } from "./rules";

export const WIDTH = 320;
export const HEIGHT = 200;
/** The heaviest text in the scam. It has to be there before the picture is drawn. */
export const FONT = "800 34px Geologica";

export const EDITS = [
	"shrink",
	"recolour",
	"blur",
	"scribble",
	"crop",
	"mirror",
] as const;
export type Edit = (typeof EDITS)[number];

function sheet(width = WIDTH, height = HEIGHT) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const pen = canvas.getContext("2d", { willReadFrequently: true });
	if (!pen) throw new Error("This browser can't draw on a canvas");
	return pen;
}

function circle(pen: CanvasRenderingContext2D, colour: string, radius: number) {
	pen.fillStyle = colour;
	pen.beginPath();
	pen.arc(250, 88, radius, 0, 2 * Math.PI);
	pen.fill();
}

function oval(
	pen: CanvasRenderingContext2D,
	colour: string,
	y: number,
	radiusX: number,
	radiusY: number,
) {
	pen.fillStyle = colour;
	pen.beginPath();
	pen.ellipse(96, y, radiusX, radiusY, 0, 0, 2 * Math.PI);
	pen.fill();
}

function shape(
	pen: CanvasRenderingContext2D,
	colour: string,
	...points: [number, number][]
) {
	pen.fillStyle = colour;
	pen.beginPath();
	for (const point of points) pen.lineTo(...point);
	pen.fill();
}

function box(
	pen: CanvasRenderingContext2D,
	colour: string,
	...area: [number, number, number, number]
) {
	pen.fillStyle = colour;
	pen.fillRect(...area);
}

function write(
	pen: CanvasRenderingContext2D,
	colour: string,
	font: string,
	...text: [string, number, number]
) {
	pen.fillStyle = colour;
	pen.font = `${font}, sans-serif`;
	pen.fillText(...text);
}

/** Free coins, if you claim them today. */
function drawScam(pen: CanvasRenderingContext2D) {
	const night = pen.createLinearGradient(0, 0, WIDTH, HEIGHT);
	night.addColorStop(0, "#1b1036");
	night.addColorStop(1, "#5a2a9c");
	pen.fillStyle = night;
	pen.fillRect(0, 0, WIDTH, HEIGHT);

	circle(pen, "#ffd34d", 46);
	circle(pen, "#c98f12", 34);
	box(pen, "#ffd34d", 244, 66, 12, 44);

	write(pen, "#fff", FONT, "FREE", 22, 62);
	write(pen, "#fff", FONT, "COINS", 22, 98);
	write(pen, "#fff", "500 14px Geologica", "Today only. Enter code", 22, 124);
	box(pen, "#2ee6a0", 22, 144, 150, 34);
	write(pen, "#0a2b1e", "700 16px Geologica", "CLAIM NOW", 50, 167);
}

/** A penguin in front of two mountains. */
function drawNormal(pen: CanvasRenderingContext2D) {
	box(pen, "#bfeaf2", 0, 0, WIDTH, HEIGHT);
	box(pen, "#eefcff", 0, 132, WIDTH, 68);
	shape(
		pen,
		"#7fb9d6",
		[0, 134],
		[70, 60],
		[120, 112],
		[190, 40],
		[WIDTH, 134],
	);
	oval(pen, "#12233f", 140, 26, 38);
	oval(pen, "#fff", 150, 17, 27);
	shape(pen, "#ff9f43", [88, 122], [104, 122], [96, 131]);
	box(pen, "#fff", 86, 110, 5, 5);
	box(pen, "#fff", 101, 110, 5, 5);
}

/** Draws one of the pictures with every chosen edit, and gives back its pixels. */
export function drawPicture(
	name: PictureName,
	edits: ReadonlySet<Edit> = new Set(),
): Pixels {
	const original = sheet();
	(name === "scam" ? drawScam : drawNormal)(original);
	let source = original.canvas;

	if (edits.has("shrink")) {
		const small = sheet(WIDTH / 4, HEIGHT / 4);
		small.drawImage(source, 0, 0, WIDTH / 4, HEIGHT / 4);
		source = small.canvas;
	}

	const pen = sheet();
	if (edits.has("mirror")) {
		pen.translate(WIDTH, 0);
		pen.scale(-1, 1);
	}
	// Cuts a seventh off every side and fills the frame with the rest.
	const cut = edits.has("crop") ? 0.14 : 0;
	const { width, height } = source;
	pen.drawImage(
		source,
		width * cut,
		height * cut,
		width * (1 - 2 * cut),
		height * (1 - 2 * cut),
		0,
		0,
		WIDTH,
		HEIGHT,
	);
	pen.resetTransform();

	let pixels: Pixels = pen.getImageData(0, 0, WIDTH, HEIGHT);
	if (edits.has("recolour")) pixels = recolour(pixels);
	if (edits.has("blur")) pixels = blur(pixels);
	if (!edits.has("scribble")) return pixels;

	show(pen, pixels);
	pen.strokeStyle = "#ff4d6d";
	pen.lineWidth = 6;
	pen.lineCap = "round";
	pen.beginPath();
	pen.moveTo(30, 170);
	pen.bezierCurveTo(120, 60, 170, 210, 290, 40);
	pen.stroke();
	return pen.getImageData(0, 0, WIDTH, HEIGHT);
}

export function show(
	pen: CanvasRenderingContext2D,
	{ data, width, height }: Pixels,
) {
	pen.putImageData(new ImageData(data, width, height), 0, 0);
}
