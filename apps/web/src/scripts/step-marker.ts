// Sliding underline under the chosen name in project steps. Without script, CSS underlines it.
export function startStepMarker(names: HTMLElement): () => void {
	if (names.querySelector(".s-marker")) return () => {};
	const line = document.createElement("i");
	line.className = "s-marker";
	line.setAttribute("aria-hidden", "true");
	let active = true;
	let lastTransform = "";

	const place = (snap = false) => {
		if (!active) return;
		const name = names.querySelector<HTMLElement>(":checked + span");
		if (!name) {
			line.hidden = true;
			return;
		}
		const a = name.getBoundingClientRect();
		const b = names.getBoundingClientRect();
		if (a.width === 0 && a.height === 0) {
			line.hidden = true;
			return;
		}
		line.hidden = false;
		const next = `translate(${a.left - b.left}px, ${a.bottom - b.top + 3}px) scaleX(${a.width / 100})`;
		if (next !== lastTransform) {
			lastTransform = next;
			if (snap && line.isConnected) {
				line.style.transition = "none";
				line.style.transform = next;
				line.getBoundingClientRect();
				line.style.transition = "";
			} else {
				line.style.transform = next;
			}
		}
	};

	// Position before appending so the initial paint does not slide in from (0, 0).
	place(true);
	names.dataset.marker = "";
	names.append(line);

	const onChange = () => place(false);
	const resize = new ResizeObserver(() => place(true));
	resize.observe(names);
	names.addEventListener("change", onChange);
	document.fonts?.ready.then(() => place(true));

	return () => {
		active = false;
		resize.disconnect();
		names.removeEventListener("change", onChange);
		line.remove();
		delete names.dataset.marker;
	};
}
