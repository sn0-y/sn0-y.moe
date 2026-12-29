import { useReducer } from "preact/hooks";
import css from "./Demo.module.css";
import drawing from "./drawing.svg?url";
import { rules } from "./rules";

type View = "reports" | "review" | "files" | "member";
const initial = {
	stage: "Queued",
	removed: false,
	rule: "Credit",
	severity: "Major",
	reason: "Drawing posted without credit",
	evidence: "Drawing",
	explanation: "",
	error: "",
	history: ["#38 · Earlier warning for missing credit"],
	restriction: "None",
	note: "",
	dm: true,
	inbox: false,
	notice: "",
	reviewed: false,
	appeal: false,
};
type State = typeof initial;
type Event =
	| { type: "edit"; fields: Partial<State> }
	| { type: "reset" }
	| {
			type:
				| "claim"
				| "remove"
				| "dismiss"
				| "preview"
				| "cancel"
				| "confirm"
				| "ban"
				| "timeout"
				| "lift"
				| "keep"
				| "complete"
				| "start";
	  };
function reducer(s: State, e: Event): State {
	const record = (stage: string, fields: Partial<State> = {}) => ({
		...s,
		...fields,
		stage,
		history: [...s.history, `#42 · ${stage}`],
	});
	switch (e.type) {
		case "reset":
			return initial;
		case "edit":
			return { ...s, ...e.fields, error: "" };
		case "claim":
			return record("Claimed");
		case "dismiss":
			return record("Dismissed", { error: "" });
		case "remove":
			return { ...s, removed: true };
		case "preview":
			if (s.evidence === "Missing" && !s.explanation.trim())
				return { ...s, error: "Explain why the evidence is missing." };
			return { ...s, stage: "Preview", error: "" };
		case "cancel":
			return { ...s, stage: "Claimed" };
		case "start":
			return reducer({ ...initial, dm: s.dm }, { type: "confirm" });
		case "confirm":
			return record("Strike issued", { notice: "Strike issued" });
		case "ban":
		case "timeout": {
			const restriction = e.type === "ban" ? "Ban" : "Timeout · 24 hours";
			return record(restriction, {
				restriction,
				notice: restriction,
				reviewed: true,
				inbox: false,
			});
		}
		case "complete":
			return record("Discord mute documented", {
				...initial,
				dm: s.dm,
				restriction: "Mute",
				notice: "Mute",
			});
		case "keep":
		case "lift":
			return record("Revoked", {
				restriction: e.type === "lift" ? "None" : s.restriction,
				notice: "Revoked",
				inbox: false,
				appeal: false,
			});
	}
}
export function Case({ view, go }: { view: View; go: (v: View) => void }) {
	const [s, send] = useReducer(reducer, initial);
	const edit = (fields: Partial<State>) => send({ type: "edit", fields });
	const action = (label: string, type: Exclude<Event["type"], "edit">) => (
		<button type="button" onClick={() => send({ type })}>
			{label}
		</button>
	);
	const link = (v: View, label: string) => (
		<button type="button" onClick={() => go(v)}>
			{label}
		</button>
	);
	const active = s.notice && s.stage !== "Revoked";
	const image = (
		<img alt="Attached drawing of mountains and the sun" src={drawing} />
	);
	const decision = (
		<>
			<p>Senior staff · Review the strike alongside the earlier warning.</p>
			{action("Approve ban", "ban")}
			{action("Use temporary timeout", "timeout")}
		</>
	);
	const history = <p>{s.history.join(" → ")}</p>;
	return (
		<div class={css.desk}>
			{view === "member" ? (
				<>
					<section>
						<strong>Member · Mira’s profile</strong>
						<p>
							Standing · {s.notice || "Warning"} · Active restriction ·{" "}
							{s.restriction}
						</p>
						<p>#38 · Earlier warning for missing credit</p>
						{s.notice && (
							<>
								<p>Case #42 · {s.notice}</p>
								{s.stage === "Revoked" && (
									<p>Previous decision · {s.history.at(-2)}</p>
								)}
								{s.dm || s.inbox ? (
									<>
										<p>Private notice · {s.reason}</p>
										{s.evidence === "Drawing" && image}
									</>
								) : (
									<p>Direct message failed · 1 unread notice</p>
								)}
							</>
						)}
					</section>
					<div class={css.buttons}>
						{!s.notice && action("Try a sample strike", "start")}
						<button
							type="button"
							onClick={() => edit({ dm: !s.dm, inbox: false })}
						>
							{s.dm ? "Turn off direct messages" : "Turn on direct messages"}
						</button>
						{!s.dm && s.notice && !s.inbox && (
							<button type="button" onClick={() => edit({ inbox: true })}>
								Open inbox
							</button>
						)}
						{s.restriction === "Ban" && (
							<button type="button" onClick={() => edit({ appeal: true })}>
								Appeal ban
							</button>
						)}
						{link("files", "View staff case file")}
					</div>
					{s.appeal && (
						<p>
							Appeal route · Contact the drawing club’s senior staff with case
							#42 and your explanation.
						</p>
					)}
				</>
			) : (
				<>
					<section>
						<strong>
							{view === "review" ? "Senior staff" : "Moderator"} · Report #42 ·{" "}
							{s.stage}
						</strong>
						<p>Mira · “Today’s mountain sketch” · No artist credited</p>
						{s.removed && (
							<p>
								Message removed ·{" "}
								{s.evidence === "Drawing"
									? "Snapshot retained"
									: "Snapshot unavailable"}
							</p>
						)}
						{s.stage !== "Queued" && (
							<>
								{history}
								{s.evidence === "Drawing" ? (
									image
								) : (
									<p>Missing evidence · {s.explanation}</p>
								)}
							</>
						)}
						{s.notice && (
							<>
								<p>
									{s.rule} · {s.severity} · {s.reason}
								</p>
								{s.reviewed && <p>Reviewed by Ren · Senior staff</p>}
								<p>
									Restriction · {s.restriction} ·{" "}
									{s.dm
										? "Notice delivered"
										: "Direct message failed · Inbox copy saved"}
								</p>
							</>
						)}
						{s.note && <p>Staff only · {s.note}</p>}
					</section>
					{view === "reports" &&
						s.stage === "Queued" &&
						action("Claim report", "claim")}
					{view === "reports" && s.stage === "Claimed" && (
						<>
							<div class={css.buttons}>
								{action("Dismiss report", "dismiss")}
								{!s.removed && action("Remove message", "remove")}
							</div>
							<label>
								Rule
								<select
									value={s.rule}
									onChange={(e) => edit({ rule: e.currentTarget.value })}
								>
									{rules.map(([name]) => (
										<option key={name}>{name}</option>
									))}
								</select>
							</label>
							<p>{rules.find(([name]) => name === s.rule)?.[1]}</p>
							<label>
								Severity
								<select
									value={s.severity}
									onChange={(e) => edit({ severity: e.currentTarget.value })}
								>
									<option>Major</option>
									<option>Minor</option>
								</select>
							</label>
							<label>
								Reason
								<select
									value={s.reason}
									onChange={(e) => edit({ reason: e.currentTarget.value })}
								>
									<option>Drawing posted without credit</option>
									<option>No credit</option>
									<option>Unsolicited feedback</option>
								</select>
							</label>
							<label>
								Evidence
								<select
									value={s.evidence}
									onChange={(e) => edit({ evidence: e.currentTarget.value })}
								>
									<option>Drawing</option>
									<option>Missing</option>
								</select>
							</label>
							{s.evidence === "Missing" && (
								<label>
									Evidence explanation
									<select
										value={s.explanation}
										onChange={(e) =>
											edit({ explanation: e.currentTarget.value })
										}
									>
										<option value="">Choose an explanation</option>
										<option>Staff archive unavailable</option>
										<option>Attachment expired</option>
									</select>
								</label>
							)}
							{s.error && <p role="alert">{s.error}</p>}
							{action("Preview strike", "preview")}
						</>
					)}
					{view === "reports" && s.stage === "Preview" && (
						<>
							<p>
								{s.rule} · {s.severity} · {s.reason} · Another strike sends this
								case to senior review.
							</p>
							<div class={css.buttons}>
								{action("Confirm strike", "confirm")}
								{action("Cancel", "cancel")}
							</div>
						</>
					)}
					{view === "review" &&
						!s.notice &&
						action("Start sample strike review", "start")}
					{s.stage === "Strike issued" && view === "review" && (
						<div class={css.buttons}>{decision}</div>
					)}
					{view === "files" && (
						<>
							{!s.notice && (
								<>
									<p>
										Unfinished case · A moderator muted Mira directly in
										Discord.
									</p>
									{action("Complete case", "complete")}
								</>
							)}
							{s.notice && (
								<>
									<button
										type="button"
										onClick={() =>
											edit({
												reason: "Mountain drawing shared without artist credit",
											})
										}
									>
										Correct reason
									</button>
									<button
										type="button"
										onClick={() =>
											edit({
												note: s.note
													? "Original artist verified"
													: "Check the original artist",
											})
										}
									>
										{s.note ? "Edit staff note" : "Add staff note"}
									</button>
									{s.note && (
										<button type="button" onClick={() => edit({ note: "" })}>
											Remove staff note
										</button>
									)}
								</>
							)}
							{active && (
								<div class={css.buttons}>
									{action("Revoke and lift restriction", "lift")}
									{action("Revoke and keep restriction", "keep")}
								</div>
							)}
						</>
					)}
					<div class={css.buttons}>
						{view !== "review" &&
							s.stage === "Strike issued" &&
							link("review", "Review strike")}
						{view !== "files" &&
							s.notice &&
							link("files", "View staff case file")}
						{link("member", "View member profile")}
					</div>
				</>
			)}
			{s !== initial && action("Reset", "reset")}
		</div>
	);
}
