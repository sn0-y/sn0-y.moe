// The line under the chosen name slides to the next one. Without this script the stylesheet underlines it.
export function startMarker(names: HTMLElement): () => void {
	const line = document.createElement("i");
	line.className = "s-marker";
	line.setAttribute("aria-hidden", "true");
	names.append(line);
	names.dataset.marker = "";

	let stopped = false;
	let lastBox = names.getBoundingClientRect();

	const place = (animate: boolean): void => {
		if (stopped) return;
		const name = names.querySelector<HTMLElement>(":checked + span");
		if (!name) return;
		const a = name.getBoundingClientRect();
		const b = names.getBoundingClientRect();
		if (a.width <= 0 || b.width <= 0) return;
		if (animate) line.dataset.move = "";
		else delete line.dataset.move;
		line.style.transform = `translate(${a.left - b.left}px, ${a.bottom - b.top + 3}px) scaleX(${a.width / 100})`;
	};

	const onChange = () => place(true);
	const onPageshow = () => place(false);
	const observer = new ResizeObserver(() => {
		const box = names.getBoundingClientRect();
		if (
			Math.abs(box.width - lastBox.width) > 0.5 ||
			Math.abs(box.height - lastBox.height) > 0.5
		) {
			lastBox = box;
			place(false);
		}
	});

	names.addEventListener("change", onChange);
	window.addEventListener("pageshow", onPageshow);
	observer.observe(names);
	void document.fonts?.ready.then(() => place(false));
	place(false);

	return () => {
		stopped = true;
		names.removeEventListener("change", onChange);
		window.removeEventListener("pageshow", onPageshow);
		observer.disconnect();
		delete names.dataset.marker;
		line.remove();
	};
}
