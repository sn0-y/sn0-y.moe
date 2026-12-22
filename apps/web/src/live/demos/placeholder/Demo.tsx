// Stands in for each demo that isn't built yet, and shows how one is put together.
import { useEffect, useRef, useState } from "preact/hooks";
import { onThemeChange, token } from "../../kit";
import { mount } from "../../mount";

const SIZE = 48;

export function Demo() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [presses, setPresses] = useState(0);

	useEffect(() => {
		const el = canvas.current;
		const pen = el?.getContext("2d");
		if (!el || !pen) return;
		const draw = () => {
			pen.fillStyle = token(el, "--mark");
			pen.fillRect(0, 0, SIZE, SIZE);
		};
		draw();
		return onThemeChange(draw);
	}, []);

	return (
		<>
			<p class="heading">Placeholder demo</p>
			<p>
				<canvas ref={canvas} width={SIZE} height={SIZE} />
			</p>
			<button
				class="s-button s-button--quiet label"
				type="button"
				onClick={() => setPresses(presses + 1)}
			>
				Press
			</button>
			<p role="status">
				Pressed {presses} {presses === 1 ? "time" : "times"}
			</p>
		</>
	);
}

export default mount(Demo);
