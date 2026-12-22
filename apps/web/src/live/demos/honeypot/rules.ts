// How the honeypot decides: a trap channel, and a hash that still matches a picture after a change.

/** Four bytes for each pixel, as in `ImageData`. */
export type Pixels = {
	readonly data: Uint8ClampedArray<ArrayBuffer>;
	readonly width: number;
	readonly height: number;
};
/** One bit for each square: whether that pattern is stronger in the picture than in the middle one. */
export type Hash = readonly boolean[];

export type PictureName = "scam" | "normal";
export type Room = "general" | "trap";

/** How many of the 64 squares may differ before it counts as another picture. */
export const LIMIT = 10;

const GRID = 32;
const WAVES = 8;

/** The share of each of the 32 cells that each row or column of the picture covers. */
function cells(length: number) {
	const size = length / GRID;
	return Array.from({ length: GRID }, (_, cell) => {
		const from = cell * size;
		const to = from + size;
		const parts: { at: number; share: number }[] = [];
		for (
			let at = Math.floor(from);
			at < Math.min(Math.ceil(to), length);
			at++
		) {
			const covered = Math.min(at + 1, to) - Math.max(at, from);
			parts.push({ at, share: covered / size });
		}
		return parts;
	});
}

/** The picture in grey, at 32 x 32. Small changes disappear here. */
function shrinkToGrey({ data, width, height }: Pixels): number[] {
	const columns = cells(width);
	return cells(height).flatMap((rows) =>
		columns.map((column) => {
			let grey = 0;
			for (const y of rows) {
				for (const x of column) {
					const i = (y.at * width + x.at) * 4;
					const light =
						0.299 * (data[i] ?? 0) +
						0.587 * (data[i + 1] ?? 0) +
						0.114 * (data[i + 2] ?? 0);
					grey += light * y.share * x.share;
				}
			}
			return grey;
		}),
	);
}

/** The slowest waves across 32 cells. The one that never changes is left out: it is only the brightness. */
const waves = Array.from({ length: WAVES }, (_, wave) =>
	Array.from({ length: GRID }, (_, cell) =>
		Math.cos(((2 * cell + 1) * (wave + 1) * Math.PI) / (2 * GRID)),
	),
);

/**
 * A perceptual hash. It describes the large shapes of a picture by how strongly each of 64 slow wave
 * patterns is in it, so a small change to the picture changes few bits.
 */
export function hash(picture: Pixels): Hash {
	const grey = shrinkToGrey(picture);
	const strengths = waves.flatMap((down) =>
		waves.map((across) =>
			grey.reduce(
				(sum, value, i) =>
					sum +
					value * (down[Math.floor(i / GRID)] ?? 0) * (across[i % GRID] ?? 0),
				0,
			),
		),
	);
	const sorted = [...strengths].sort((a, b) => a - b);
	const middle = ((sorted[31] ?? 0) + (sorted[32] ?? 0)) / 2;
	return strengths.map((strength) => strength > middle);
}

/** Which squares are not the same in both. */
export function differing(a: Hash, b: Hash): number[] {
	return a.flatMap((bit, i) => (bit === b[i] ? [] : [i]));
}

export function compare(distance: number): string {
	return distance <= LIMIT
		? "Close enough to be the same picture."
		: "Too different to be the known scam.";
}

/** What the bot does with a post. In the trap channel the picture makes no difference. */
export function judge(post: {
	picture: PictureName;
	room: Room;
	distance: number;
}): { verdict: string; log: string[] } {
	if (post.room === "trap") {
		return {
			verdict: "Caught by the trap channel",
			log: [
				"No real member posts there, so anything in it is suspect",
				"Message deleted, account muted, staff told",
			],
		};
	}
	if (post.distance <= LIMIT) {
		return {
			verdict: "Caught by its picture",
			log: [
				"Message deleted in every channel it was posted to",
				"Account muted, staff told",
			],
		};
	}
	if (post.picture === "normal") {
		return { verdict: "Left alone", log: ["The message stays up"] };
	}
	return {
		verdict: "Slipped past the picture check",
		log: ["That is why there is a trap channel too. Try posting it there"],
	};
}

// The two edits below are worked out here, because Safari has no `filter` on a canvas.

const TURN = (80 * Math.PI) / 180;
const CONTRAST = 0.85;

/** The same sums as `hue-rotate(80deg)` in CSS. Each row gives the new red, green or blue. */
const turned = (() => {
	const c = Math.cos(TURN);
	const s = Math.sin(TURN);
	return [
		[
			0.213 + c * 0.787 - s * 0.213,
			0.715 - c * 0.715 - s * 0.715,
			0.072 - c * 0.072 + s * 0.928,
		],
		[
			0.213 - c * 0.213 + s * 0.143,
			0.715 + c * 0.285 + s * 0.14,
			0.072 - c * 0.072 - s * 0.283,
		],
		[
			0.213 - c * 0.213 - s * 0.787,
			0.715 - c * 0.715 + s * 0.715,
			0.072 + c * 0.928 + s * 0.072,
		],
	] as const;
})();

/** Turns every colour a good way round the colour wheel and takes out some contrast. */
export function recolour({ data, width, height }: Pixels): Pixels {
	const out = new Uint8ClampedArray(data);
	for (let i = 0; i < data.length; i += 4) {
		for (const [channel, [fromR, fromG, fromB]] of turned.entries()) {
			const value =
				fromR * (data[i] ?? 0) +
				fromG * (data[i + 1] ?? 0) +
				fromB * (data[i + 2] ?? 0);
			const possible = Math.min(255, Math.max(0, value));
			out[i + channel] = (possible - 127.5) * CONTRAST + 127.5;
		}
	}
	return { data: out, width, height };
}

const SPREAD = 3;
const REACH = 3 * SPREAD;
const weights = (() => {
	const curve = Array.from({ length: 2 * REACH + 1 }, (_, i) =>
		Math.exp(-((i - REACH) ** 2) / (2 * SPREAD ** 2)),
	);
	const total = curve.reduce((sum, value) => sum + value, 0);
	return curve.map((value) => value / total);
})();

/** A Gaussian blur, across and then down. The border repeats outwards, so it doesn't fade. */
export function blur({ data, width, height }: Pixels): Pixels {
	const pass = (from: Uint8ClampedArray, alongX: boolean) => {
		const to = new Uint8ClampedArray(from.length);
		const step = alongX ? 1 : width;
		const last = (alongX ? width : height) - 1;
		for (let pixel = 0; pixel < width * height; pixel++) {
			const at = alongX ? pixel % width : Math.floor(pixel / width);
			for (let channel = 0; channel < 4; channel++) {
				let sum = 0;
				for (let k = -REACH; k <= REACH; k++) {
					const near = Math.min(last, Math.max(0, at + k));
					sum +=
						(from[(pixel + (near - at) * step) * 4 + channel] ?? 0) *
						(weights[k + REACH] ?? 0);
				}
				to[pixel * 4 + channel] = sum;
			}
		}
		return to;
	};
	return { data: pass(pass(data, true), false), width, height };
}
