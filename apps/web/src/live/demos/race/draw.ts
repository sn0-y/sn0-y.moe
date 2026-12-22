import { token } from "../../kit";
import type { Lane } from "./rules";

/** One for each row of the list. */
const COLOURS = [
	"#4aa8ff",
	"#ff8a5c",
	"#59d6a0",
	"#c08bff",
	"#ffd05c",
	"#ff7aa8",
];
const SKIN = "#ffe1c4";
const LEFT = 8;
const TOP = 12;
const BOTTOM = 8;
/** Below this width there is no room for how each cart runs. */
const WIDE = 520;

/** The text, or as much of it as fits. */
function fit(pen: CanvasRenderingContext2D, text: string, room: number) {
	if (pen.measureText(text).width <= room) return text;
	const letters = [...text];
	while (
		letters.length > 1 &&
		pen.measureText(`${letters.join("")}…`).width > room
	) {
		letters.pop();
	}
	return `${letters.join("").trimEnd()}…`;
}

function drawFinish(pen: CanvasRenderingContext2D, x: number, height: number) {
	const rows = 8;
	const size = (height - TOP - BOTTOM) / rows;
	for (let row = 0; row < rows; row++) {
		pen.fillRect(x + (row % 2 ? 0 : 5), TOP + row * size, 5, size);
	}
}

/** The streak and the ice thrown up behind a moving cart. */
function drawTrail(
	pen: CanvasRenderingContext2D,
	{ id }: Lane,
	x: number,
	y: number,
	t: number,
) {
	const colour = COLOURS[id] as string;
	const streak = pen.createLinearGradient(x - 110, 0, x, 0);
	streak.addColorStop(0, `${colour}00`);
	streak.addColorStop(1, colour);
	pen.globalAlpha = 0.9;
	pen.fillStyle = streak;
	pen.fillRect(Math.max(LEFT, x - 110), y + 5, Math.min(110, x - LEFT), 3);
	pen.globalAlpha = 1;
	pen.fillStyle = "rgba(255,255,255,.8)";
	for (let chip = 0; chip < 4; chip++) {
		const age = (t * 7 + chip * 0.7 + id) % 1;
		const rise = age * 12 * (chip % 2 ? 1 : 0.5);
		pen.fillRect(x - 30 - age * 26, y + 6 - rise, 2.5, 2.5);
	}
}

function drawCart(
	pen: CanvasRenderingContext2D,
	colour: string,
	ink: string,
	x: number,
	y: number,
) {
	const circle = (cx: number, cy: number, r: number, from = 0) => {
		pen.beginPath();
		pen.arc(cx, cy, r, from, Math.PI * 2);
		pen.fill();
	};
	pen.save();
	pen.translate(x, y);
	pen.fillStyle = colour;
	pen.beginPath();
	pen.moveTo(-30, -9);
	pen.lineTo(4, -9);
	pen.quadraticCurveTo(10, -9, 8, -3);
	pen.lineTo(5, 6);
	pen.lineTo(-26, 6);
	pen.closePath();
	pen.fill();
	pen.fillStyle = "rgba(255,255,255,.35)";
	pen.fillRect(-27, -8, 29, 3);
	pen.fillStyle = ink;
	circle(-20, 7, 4);
	circle(-1, 7, 4);
	pen.fillStyle = SKIN;
	circle(-12, -14, 6);
	// The helmet is the upper half of the head.
	pen.fillStyle = colour;
	circle(-12, -16, 6, Math.PI);
	pen.restore();
}

/** Draws the race at the size the canvas has on the page. `t` only moves the small things, such as the wheels. */
export function drawRace(canvas: HTMLCanvasElement, lanes: Lane[], t: number) {
	const { clientWidth: width, clientHeight: height } = canvas;
	const pen = canvas.getContext("2d");
	// No size while another project is chosen.
	if (!pen || !width || !height) return;
	const scale = Math.min(2, devicePixelRatio || 1);
	// Setting a size clears the canvas, and is slow, so only when it changes.
	const pixels = [Math.round(width * scale), Math.round(height * scale)];
	if (canvas.width !== pixels[0]) canvas.width = pixels[0] as number;
	if (canvas.height !== pixels[1]) canvas.height = pixels[1] as number;
	pen.setTransform(scale, 0, 0, scale, 0, 0);
	pen.clearRect(0, 0, width, height);

	const ink = token(canvas, "--ink");
	const line = token(canvas, "--line");
	const muted = token(canvas, "--ink-muted");
	const family = token(canvas, "--font-sans");
	const right = width - 46;
	const start = LEFT + 34;
	const laneHeight = (height - TOP - BOTTOM) / Math.max(1, lanes.length);

	pen.fillStyle = ink;
	drawFinish(pen, right, height);

	for (const [i, lane] of lanes.entries()) {
		const { id, name, position, style, place } = lane;
		const y = TOP + laneHeight * (i + 0.5) + 6;
		const x = start + (right - 4 - start) * position;
		const moving = style !== undefined && !place;

		pen.fillStyle = line;
		pen.fillRect(LEFT, y + 8, right - 6 - LEFT, 2);
		if (moving) drawTrail(pen, lane, x, y, t);
		const bounce = moving ? Math.sin(t * 22 + id) * 0.9 : 0;
		drawCart(pen, COLOURS[id] as string, ink, x, y + bounce);

		// The name goes where there is more room: ahead of the cart, then behind it.
		const behind = position > 0.5;
		const side = behind ? -1 : 1;
		const edge = behind ? x - 40 : x + 18;
		const room = behind ? edge - LEFT : right - 6 - edge;
		pen.textAlign = behind ? "right" : "left";
		pen.font = `600 13px ${family}`;
		pen.fillStyle = ink;
		const shown = fit(pen, name, room);
		const taken = pen.measureText(shown).width + 14;
		pen.fillText(shown, edge, y - 4);
		if (moving && t > 0.6 && width > WIDE) {
			pen.font = `400 12px ${family}`;
			pen.fillStyle = muted;
			if (taken + pen.measureText(style).width <= room) {
				pen.fillText(style, edge + side * taken, y - 4);
			}
		}
		if (place) {
			pen.textAlign = "left";
			pen.font = `700 16px ${family}`;
			pen.fillStyle = ink;
			pen.fillText(String(place), right + 18, y + 6);
		}
	}
}
