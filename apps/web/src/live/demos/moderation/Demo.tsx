import { useState } from "preact/hooks";
import { mount } from "../../mount";
import { Case } from "./Case";
import css from "./Demo.module.css";
import { examples } from "./examples";
import { Rules } from "./Rules";
import { Actions, Channel, Leak, Settings, Stats } from "./Scenarios";

type Id = (typeof examples)[number]["id"];
const scenarios = {
	leak: Leak,
	actions: Actions,
	channel: Channel,
	settings: Settings,
	stats: Stats,
};
function Scenario({ id }: { id: keyof typeof scenarios }) {
	const [version, reset] = useState(0);
	const Content = scenarios[id];
	return (
		<>
			<Content key={version} />
			<button type="button" onClick={() => reset(version + 1)}>
				Reset
			</button>
		</>
	);
}
function Demo() {
	const [id, go] = useState<Id>("reports");
	const shared =
		id === "reports" || id === "review" || id === "files" || id === "member";
	return (
		<div class={css.desk}>
			<label>
				Explore
				<select
					value={id}
					onChange={(e) => go(examples[e.currentTarget.selectedIndex].id)}
				>
					{examples.map((example) => (
						<option key={example.id} value={example.id}>
							{example.title}
						</option>
					))}
				</select>
			</label>
			<div
				class={css.desk}
				aria-live="polite"
				onClickCapture={(e) => {
					const button = (e.target as HTMLElement).closest("button");
					if (!button) return;
					const root = e.currentTarget;
					requestAnimationFrame(() => {
						if (
							document.activeElement !== document.body &&
							document.activeElement !== button
						)
							return;
						if (
							button.textContent === "Reset" ||
							!button.isConnected ||
							button.closest("[hidden]")
						) {
							const panel = root.querySelector(":scope > :not([hidden])");
							panel?.querySelector<HTMLElement>("button,select")?.focus();
						}
					});
				}}
			>
				<div hidden={!shared}>
					<Case view={shared ? id : "reports"} go={go} />
				</div>
				<div hidden={id !== "rules"}>
					<Rules />
				</div>
				{Object.keys(scenarios).map((key) => (
					<div class={css.desk} key={key} hidden={id !== key}>
						<Scenario id={key as keyof typeof scenarios} />
					</div>
				))}
			</div>
		</div>
	);
}
export default mount(Demo);
