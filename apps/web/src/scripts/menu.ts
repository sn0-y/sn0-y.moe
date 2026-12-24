// The line in the menu bar slides to the link of the section the visitor goes to. The links stay plain links.
export function startMenu(): void {
	const nav = document.querySelector<HTMLElement>(".s-menu nav");
	const bar = nav?.parentElement;
	if (!nav || !bar) return;

	const links = [...nav.querySelectorAll("a")];
	// A project page marks its own link, whatever the address says.
	const own = links.find((link) => link.hasAttribute("aria-current"));
	const line = document.createElement("i");
	line.className = "s-marker";
	line.setAttribute("aria-hidden", "true");
	bar.append(line);

	const place = (animate: boolean): void => {
		// Also finds the section around the target: a link to one project, such as #p-honeypot, leads into Work.
		const target = document.getElementById(location.hash.slice(1));
		const current = own ?? links.find((link) => target?.closest(link.hash));
		for (const link of links) {
			if (link === current) link.setAttribute("aria-current", "location");
			else link.removeAttribute("aria-current");
		}
		line.toggleAttribute("data-move", animate);
		// offsetLeft and offsetWidth leave out the shrink of a pressed link. Without a current link the line has no
		// width, but the same two transforms: the browser can't slide from one list to a different one.
		const x = current ? current.offsetLeft + 10 : 0;
		const width = current ? current.offsetWidth - 20 : 0;
		line.style.transform = `translateX(${x}px) scaleX(${width / 100})`;
	};

	window.addEventListener("hashchange", () => place(true));
	window.addEventListener("pageshow", () => place(false));
	new ResizeObserver(() => place(false)).observe(bar);
	place(false);
}
