// The only script a Frozen page loads. It runs the theme switch; the mode switch joins it with issue 13.
const root = document.documentElement;
const device = matchMedia("(prefers-color-scheme: dark)");
const themeSwitch = document.querySelector<HTMLButtonElement>(".s-theme");

function savedTheme(): "light" | "dark" | null {
	try {
		const value = localStorage.getItem("theme");
		return value === "light" || value === "dark" ? value : null;
	} catch {
		return null;
	}
}

// Kept here as well as in storage, so the choice lasts for this page when storage is blocked.
let chosen = savedTheme();

function isDark(): boolean {
	return chosen ? chosen === "dark" : device.matches;
}

/** Changes light or dark and leaves Frozen or Live as it is. */
function showTheme(): void {
	const mode = root.dataset.theme?.startsWith("live") ? "live" : "frozen";
	root.dataset.theme = isDark() ? `${mode}-dark` : mode;
	themeSwitch?.setAttribute("aria-checked", String(isDark()));
}

themeSwitch?.addEventListener("click", () => {
	chosen = isDark() ? "light" : "dark";
	try {
		localStorage.setItem("theme", chosen);
	} catch {
		// Storage is blocked: the choice lasts for this page.
	}
	showTheme();
});

device.addEventListener("change", showTheme);

// The back button can restore a page from before the theme was changed on another one.
window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	chosen = savedTheme() ?? chosen;
	showTheme();
});

showTheme();
if (themeSwitch) themeSwitch.hidden = false;

// A project named under a role leads to its page. Here that project is already on the page, so show it in Work.
for (const link of document.querySelectorAll<HTMLAnchorElement>(
	"[data-pick]",
)) {
	const choice = document.querySelector<HTMLInputElement>(
		`#p-${link.dataset.pick}`,
	);
	if (!choice) continue;
	link.href = "#work";
	link.addEventListener("click", () => {
		choice.checked = true;
	});
}
