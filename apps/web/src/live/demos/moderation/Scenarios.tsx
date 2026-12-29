import { useState } from "preact/hooks";
import css from "./Demo.module.css";

const leakSteps = [
	["Moderator · Unreleased sketch reported", "Save evidence and remove post"],
	[
		"Moderator · Staff vault holds the sketch. Mira is muted.",
		"Request explanation",
	],
	[
		"Member · Your post was removed. Why did you share the sketch?",
		"Reply that it was a mistake",
	],
	["Moderator · Mira shared the sketch by mistake.", "Send agreement"],
	["Member · I will keep unreleased sketches private.", "Accept agreement"],
	[
		"Moderator · Accepted “I will keep unreleased sketches private.” · English · 14:05 UTC",
		"Unmute Mira",
	],
	["Moderator · Mira can speak again. Staff evidence retained.", ""],
] as const;
export function Leak() {
	const [step, next] = useState(0);
	const [status, label] = leakSteps[step];
	return (
		<>
			<p>{status}</p>
			{label && (
				<button type="button" onClick={() => next(step + 1)}>
					{label}
				</button>
			)}
		</>
	);
}

const effects = [
	["Timeout", "Mira cannot post for 10 minutes."],
	["End timeout", "Mira can post again."],
	["Mute", "Mira gets the muted role."],
	["Unmute", "The muted role is removed."],
	["Kick", "Mira leaves and can rejoin."],
	["Softban", "Recent messages are removed and Mira can rejoin."],
	["Ban", "Mira cannot rejoin."],
	["Unban", "Mira can rejoin."],
	["Remove message", "The drawing is deleted without evidence."],
	["Preserve and remove", "The drawing is saved to the case before deletion."],
] as const;
export function Actions() {
	const [index, choose] = useState(0);
	const [status, set] = useState("Choose an action");
	return (
		<>
			<strong>Moderator · {status}</strong>
			<label>
				Action
				<select
					value={index}
					onChange={(e) => {
						choose(e.currentTarget.selectedIndex);
						set("Choose an action");
					}}
				>
					{effects.map(([name], i) => (
						<option key={name} value={i}>
							{name}
						</option>
					))}
				</select>
			</label>
			<p>{effects[index][1]}</p>
			<div class={css.buttons}>
				<button
					type="button"
					onClick={() => set(`Applied · ${effects[index][0]}`)}
				>
					Confirm action
				</button>
				<button type="button" onClick={() => set("Cancelled · No change")}>
					Cancel
				</button>
			</div>
		</>
	);
}
export function Channel() {
	const [slow, change] = useState(false);
	const [locked, lock] = useState(false);
	const [cleanup, set] = useState("Ready");
	return (
		<>
			<strong>Moderator · #drawing-challenge</strong>
			<p>
				{locked ? "Locked" : "Open"} · Slowmode {slow ? "30 seconds" : "off"} ·{" "}
				{cleanup === "Cleaned" ? 8 : 12} messages
			</p>
			<div class={css.buttons}>
				<button type="button" onClick={() => change(!slow)}>
					{slow ? "Disable slowmode" : "Enable slowmode"}
				</button>
				<button type="button" onClick={() => lock(!locked)}>
					{locked ? "Unlock channel" : "Lock channel"}
				</button>
				<button
					type="button"
					onClick={() => {
						lock(false);
						change(false);
					}}
				>
					Restore channel settings
				</button>
				{cleanup === "Ready" && (
					<button type="button" onClick={() => set("Preview")}>
						Preview cleanup
					</button>
				)}
				{cleanup === "Preview" && (
					<>
						<p>Remove four duplicate posts?</p>
						<button type="button" onClick={() => set("Cleaned")}>
							Apply cleanup
						</button>
						<button type="button" onClick={() => set("Ready")}>
							Cancel
						</button>
					</>
				)}
			</div>
		</>
	);
}
export function Settings() {
	const [lead, toggle] = useState(false);
	const [category, choose] = useState("Notices");
	const [deleted, erase] = useState<string[]>([]);
	const [preview, show] = useState(false);
	return (
		<>
			<strong>
				{lead
					? "Server lead · Manage reports and erase data"
					: "Moderator · Manage reports"}
			</strong>
			<button
				type="button"
				onClick={() => {
					toggle(!lead);
					show(false);
				}}
			>
				Switch to {lead ? "moderator" : "server lead"}
			</button>
			{lead && (
				<>
					<label>
						Data category
						<select
							value={category}
							onChange={(e) => {
								choose(e.currentTarget.value);
								show(false);
							}}
						>
							<option>Notices</option>
							<option>Staff notes</option>
						</select>
					</label>
					<p>
						Mira · {deleted.includes("Notices") ? 0 : 3} notices ·{" "}
						{deleted.includes("Staff notes") ? 0 : 2} staff notes
					</p>
					{!deleted.includes(category) &&
						(preview ? (
							<>
								<p>
									Erase only{" "}
									{category === "Notices" ? "three notices" : "two staff notes"}{" "}
									for Mira?
								</p>
								<button
									type="button"
									onClick={() => {
										erase([...deleted, category]);
										show(false);
									}}
								>
									Confirm erasure
								</button>
								<button type="button" onClick={() => show(false)}>
									Cancel
								</button>
							</>
						) : (
							<button type="button" onClick={() => show(true)}>
								Preview erasure
							</button>
						))}
				</>
			)}
		</>
	);
}
export function Stats() {
	const [month, change] = useState(false);
	const times = month ? [3, 7, 12] : [2, 4, 9];
	return (
		<>
			<strong>
				Team lead · Sample data · Ren · {month ? "February" : "January"}
			</strong>
			<p>
				3 reports ·{" "}
				{month
					? "2 strikes, 1 dismissal, 1 revocation"
					: "1 strike, 2 dismissals, 0 revocations"}
			</p>
			<p>Median first response · {times[1]} minutes</p>
			<ul>
				{times.map((time, i) => (
					<li key={time}>
						Report #{(month ? 51 : 41) + i} · {time} minutes
					</li>
				))}
			</ul>
			<button type="button" onClick={() => change(!month)}>
				Show {month ? "January" : "February"}
			</button>
		</>
	);
}
