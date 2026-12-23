// The large sheets of ice under the page. The look is in docs/design-system/components/Deep.

/** Three outlines, each with the cracks across it, in a drawing of 1000 x 820. */
export const shapes = [
	{
		outline: "120,120 560,30 930,210 900,560 640,760 230,700 40,420",
		cracks: "M560 30 610 400 640 760M610 400 40 420M610 400 930 210",
	},
	{
		outline: "60,250 330,40 760,90 960,360 820,690 420,770 110,610",
		cracks: "M330 40 470 330 420 770M470 330 960 360M470 330 60 250",
	},
	{
		outline: "210,60 700,110 950,430 730,740 290,750 50,470",
		cracks: "M700 110 540 420 290 750M540 420 950 430M540 420 210 60",
	},
] as const;

export type Sheet = {
	shape: 0 | 1 | 2;
	/** The left and top edge, in percent of the page below the first screen. */
	x: number;
	y: number;
	/** In pixels, on a wide screen. */
	width: number;
	/** From 0 at the page to 1. A deeper sheet is fainter and stays further behind. */
	depth: number;
	/** In degrees. */
	turn: number;
};

export const homeSheets: Sheet[] = [
	{ shape: 0, x: 68, y: 1, width: 860, depth: 0.5, turn: -8 },
	{ shape: 1, x: -24, y: 9, width: 1000, depth: 1, turn: 6 },
	{ shape: 2, x: 62, y: 25, width: 720, depth: 0.75, turn: 14 },
	{ shape: 0, x: -21, y: 37, width: 680, depth: 0.45, turn: -20 },
	{ shape: 1, x: 56, y: 45, width: 900, depth: 1, turn: 172 },
	{ shape: 2, x: -27, y: 60, width: 940, depth: 0.8, turn: 30 },
	{ shape: 0, x: 70, y: 68, width: 700, depth: 0.5, turn: 95 },
	{ shape: 2, x: 10, y: 84, width: 1000, depth: 1, turn: -12 },
];

export const projectSheets: Sheet[] = [
	{ shape: 0, x: 68, y: 3, width: 860, depth: 0.5, turn: -8 },
	{ shape: 1, x: -24, y: 14, width: 1000, depth: 1, turn: 6 },
	{ shape: 2, x: 62, y: 40, width: 720, depth: 0.75, turn: 14 },
	{ shape: 0, x: -21, y: 52, width: 680, depth: 0.45, turn: -20 },
	{ shape: 1, x: 56, y: 78, width: 900, depth: 1, turn: 172 },
];
