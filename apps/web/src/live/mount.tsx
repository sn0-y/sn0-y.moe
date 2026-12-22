import { Component, type ComponentType, render } from "preact";
import type { Stop } from "./parts";

/** With `live` false it is the still, rendered at build time. With `live` true it works. */
export type DemoProps = { live: boolean };

/** Renders the live demo into the element and returns a function that stops it. */
export type Mount = (el: HTMLElement) => Stop;

/** Sent to the element of a demo that broke, with the error as its detail. */
export const DEMO_FAILED = "demofailed";

/** Catches what goes wrong while the demo renders or runs its effects. Event handlers are not covered. */
class Guard extends Component<{ onError: (error: unknown) => void }> {
	state = { failed: false };

	componentDidCatch(error: unknown) {
		this.setState({ failed: true });
		this.props.onError(error);
	}

	render() {
		return this.state.failed ? null : this.props.children;
	}
}

/** Makes a component the default export of a demo: `export default mount(Demo)`. */
export function mount(Demo: ComponentType<DemoProps>): Mount {
	return (el) => {
		// Told a moment later, because Preact may still be in the middle of rendering.
		const onError = (error: unknown) =>
			queueMicrotask(() =>
				el.dispatchEvent(new CustomEvent(DEMO_FAILED, { detail: error })),
			);
		render(
			<Guard onError={onError}>
				<Demo live />
			</Guard>,
			el,
		);
		return () => render(null, el);
	};
}
