// Shows a press by key or finger for as long as it is held. CSS :active covers a mouse, but it never shows for Enter,
// and browsers hold it back for a finger. The look is in docs/design-system/components/bundle.css, and that of .next
// in styles/project.css.
const CONTROLS =
	".s-picker__names label, .s-fold summary, .s-menu a, .s-menu button, .s-button, .s-link, .s-chip, .s-toggle, .s-press, .next a";

export function startPresses(): void {
	/** The keys and fingers that are down on `pressed`. */
	const down = new Set<string | number>();
	let pressed: HTMLElement | undefined;

	const release = () => {
		down.clear();
		if (pressed) delete pressed.dataset.pressed;
		pressed = undefined;
	};
	const press = (target: EventTarget | null, by: string | number) => {
		const control = (target as Element).closest<HTMLElement>(CONTROLS);
		if (!control) return;
		if (control !== pressed) release();
		pressed = control;
		control.dataset.pressed = "";
		down.add(by);
	};
	const lift = (by: string | number) => {
		if (down.delete(by) && down.size === 0) release();
	};

	document.addEventListener("keydown", ({ key, code, repeat, target }) => {
		// A key that repeats is shown already, or was pressed on another control.
		if (!repeat && (key === "Enter" || key === " ")) press(target, code);
	});
	document.addEventListener("pointerdown", (event) => {
		if (event.pointerType !== "mouse") press(event.target, event.pointerId);
	});
	// On window, because a change of mode or theme keeps events from reaching the document.
	window.addEventListener(
		"keyup",
		({ key, code }) => {
			// macOS doesn't say when a key is let go while Command is down.
			if (key === "Meta") release();
			else lift(code);
		},
		true,
	);
	// The browser cancels a finger that starts to scroll.
	for (const name of ["pointerup", "pointercancel"] as const)
		window.addEventListener(name, (event) => lift(event.pointerId), true);
	// A finger holds its control wherever the focus goes.
	document.addEventListener("focusout", () => {
		for (const by of down) if (typeof by === "string") lift(by);
	});
	window.addEventListener("blur", release);
	window.addEventListener("pagehide", release);
}
