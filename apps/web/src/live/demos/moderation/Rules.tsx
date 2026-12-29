import { useLayoutEffect, useRef, useState } from "preact/hooks";
import css from "./Demo.module.css";
import { rules } from "./rules";

const languages = [
	["en", "English"],
	["ja", "日本語"],
	["ko", "한국어"],
	["zh-Hant", "繁體中文"],
] as const;

export function Rules() {
	const [rule, choose] = useState(0);
	const [posted, post] = useState(false);
	const [language, reply] = useState<number | null>(null);
	const selector = useRef<HTMLSelectElement>(null);
	const first = useRef<HTMLButtonElement>(null);
	const moved = useRef(false);
	useLayoutEffect(() => {
		if (moved.current) (posted ? first : selector).current?.focus();
	}, [posted]);
	return (
		<div class={css.desk}>
			<strong>
				{posted ? "Member · Private lookup" : "Moderator · Reminder"}
			</strong>
			{!posted && (
				<label>
					Rule{" "}
					<select
						ref={selector}
						value={rule}
						onChange={(e) => choose(e.currentTarget.selectedIndex)}
					>
						{rules.map(([name], i) => (
							<option key={name} value={i}>
								{name}
							</option>
						))}
					</select>
				</label>
			)}
			<section>
				<strong>{posted ? "Channel" : "Preview"}</strong>
				<p>{rules[rule][1]}</p>
				{posted ? (
					<div class={css.buttons}>
						{languages.map(([code, name], i) => (
							<button
								key={code}
								type="button"
								lang={code}
								ref={i === 0 ? first : undefined}
								aria-pressed={language === i}
								onClick={() => reply(i)}
							>
								{name}
							</button>
						))}
					</div>
				) : (
					<button
						type="button"
						onClick={() => {
							moved.current = true;
							post(true);
						}}
					>
						Post reminder
					</button>
				)}
			</section>
			<div aria-live="polite" aria-atomic="true">
				{language !== null && (
					<section>
						<strong>Only you can see this</strong>
						<p lang={languages[language][0]}>{rules[rule][language + 1]}</p>
					</section>
				)}
			</div>
			{(posted || rule !== 0) && (
				<button
					type="button"
					onClick={() => {
						reply(null);
						selector.current?.focus();
						choose(0);
						post(false);
					}}
				>
					Reset
				</button>
			)}
		</div>
	);
}
