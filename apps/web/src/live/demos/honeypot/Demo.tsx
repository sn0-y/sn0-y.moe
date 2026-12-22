// Honeypot (FR-11): post a scam picture, change it, and see whether the bot still knows it.
import type { ComponentChildren } from "preact";
import {
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "preact/hooks";
import { type DemoProps, mount } from "../../mount";
import css from "./Demo.module.css";
import {
	drawPicture,
	EDITS,
	type Edit,
	FONT,
	HEIGHT,
	show,
	WIDTH,
} from "./draw";
import {
	compare,
	differing,
	type Hash,
	hash,
	judge,
	type PictureName,
	type Room,
} from "./rules";

const pictures: { value: PictureName; name: string; shows: string }[] = [
	{
		value: "scam",
		name: "A known scam",
		shows: "Made-up scam picture offering free coins",
	},
	{
		value: "normal",
		name: "A normal picture",
		shows: "Drawing of a penguin on ice",
	},
];
const rooms: { value: Room; name: string }[] = [
	{ value: "general", name: "# general" },
	{ value: "trap", name: "# do-not-post-here" },
];
const editNames: Record<Edit, string> = {
	shrink: "Shrink",
	recolour: "Recolour",
	blur: "Blur",
	scribble: "Scribble",
	crop: "Crop",
	mirror: "Mirror",
};

function Chips<T extends string>(props: {
	question: string;
	choices: { value: T; name: string }[];
	chosen: (value: T) => boolean;
	onChoose: (value: T) => void;
}) {
	const id = useId();
	return (
		<div>
			<p class={css.label} id={id}>
				{props.question}
			</p>
			{/* biome-ignore lint/a11y/useSemanticElements: the design system's Chip is a group, not a fieldset */}
			<div class="s-chips" role="group" aria-labelledby={id}>
				{props.choices.map(({ value, name }) => (
					<button
						key={value}
						class="s-chip"
						type="button"
						aria-pressed={props.chosen(value)}
						onClick={() => props.onChoose(value)}
					>
						{name}
					</button>
				))}
			</div>
		</div>
	);
}

function Squares(props: { name: string; hash: Hash; marked?: number[] }) {
	return (
		<div>
			<p class={css.label}>{props.name}</p>
			<div class={css.squares} aria-hidden="true">
				{props.hash.map((dark, i) => (
					<i
						key={i}
						data-dark={dark}
						data-differs={props.marked?.includes(i) ?? false}
					/>
				))}
			</div>
		</div>
	);
}

/** What the still and the demo share: the picture, both hashes and what the bot does. */
function View(props: {
	picture: PictureName;
	room: Room;
	known: Hash;
	found: Hash;
	live?: boolean;
	children: ComponentChildren;
}) {
	const marked = differing(props.known, props.found);
	const distance = marked.length;
	const { verdict, log } = judge({ ...props, distance });
	return (
		<div class={css.honeypot}>
			<div class={css.post}>{props.children}</div>
			<div>
				<div class={css.hashes}>
					<Squares name="Known scam" hash={props.known} />
					<Squares name="This picture" hash={props.found} marked={marked} />
				</div>
				<div role={props.live ? "status" : undefined}>
					<p>
						<strong>{distance}</strong> of {props.known.length} squares differ.{" "}
						{compare(distance)}
					</p>
					<p class={`heading ${css.verdict}`}>{verdict}</p>
				</div>
				<ul class={css.log}>
					{log.map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
			</div>
		</div>
	);
}

function Live() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [picture, setPicture] = useState<PictureName>("scam");
	const [edits, setEdits] = useState<ReadonlySet<Edit>>(new Set());
	const [room, setRoom] = useState<Room>("general");

	// The scam has text in it. Drawn before its font is there, it would be another picture.
	const [fontReady, setFontReady] = useState(() => document.fonts.check(FONT));
	useEffect(() => {
		// Without the font the pictures use the device's own, and everything still works.
		const ready = () => setFontReady(true);
		if (!fontReady) document.fonts.load(FONT).then(ready, ready);
	}, [fontReady]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: drawn again with the font
	const known = useMemo(() => hash(drawPicture("scam")), [fontReady]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: drawn again with the font
	const pixels = useMemo(
		() => drawPicture(picture, edits),
		[picture, edits, fontReady],
	);
	const found = useMemo(() => hash(pixels), [pixels]);

	useLayoutEffect(() => {
		const pen = canvas.current?.getContext("2d");
		if (pen) show(pen, pixels);
	}, [pixels]);

	const toggle = (edit: Edit) => {
		const next = new Set(edits);
		if (!next.delete(edit)) next.add(edit);
		setEdits(next);
	};

	return (
		<View live picture={picture} room={room} known={known} found={found}>
			<canvas
				ref={canvas}
				width={WIDTH}
				height={HEIGHT}
				role="img"
				aria-label={pictures.find(({ value }) => value === picture)?.shows}
			/>
			<Chips
				question="A hacked account posts"
				choices={pictures}
				chosen={(value) => value === picture}
				onChoose={setPicture}
			/>
			<Chips
				question="Try to disguise it"
				choices={EDITS.map((value) => ({ value, name: editNames[value] }))}
				chosen={(value) => edits.has(value)}
				onChoose={toggle}
			/>
			<Chips
				question="Where?"
				choices={rooms}
				chosen={(value) => value === room}
				onChoose={setRoom}
			/>
		</View>
	);
}

// A page is built without a canvas, so these are the hashes the demo gives for the picture in the still:
// the scam, shrunk and recoloured. tests/e2e/honeypot.e2e.ts compares them.
const bits = (text: string): Hash => [...text].map((bit) => bit === "1");
const STILL = {
	known: bits(
		"0110011010010101100110010011111010010100011011110110100111000000",
	),
	found: bits(
		"0110011010010101000110010111111010010100011011110110100111000000",
	),
};

type Props = DemoProps & {
	/** The picture in the still. */
	image?: { src: string; width: number; height: number };
	imageAlt?: string;
};

export function Demo({ live, image, imageAlt }: Props) {
	if (live) return <Live />;
	return (
		<View picture="scam" room="general" {...STILL}>
			<img
				src={image?.src}
				width={image?.width}
				height={image?.height}
				alt={imageAlt}
				loading="lazy"
			/>
		</View>
	);
}

export default mount(Demo);
