/** Stops something and puts the page back as it was. */
export type Stop = () => void;

/**
 * Starts every part in order and returns a function that stops them all, newest first.
 * If one can't start, those before it are stopped and the error is thrown again.
 */
export function startAll(parts: Iterable<() => Stop>): Stop {
	const stops: Stop[] = [];
	const stop = () => {
		for (const stopPart of stops.splice(0).reverse()) {
			try {
				stopPart();
			} catch (error) {
				console.error("A part of Live didn't stop cleanly.", error);
			}
		}
	};
	try {
		for (const start of parts) stops.push(start());
	} catch (error) {
		stop();
		throw error;
	}
	return stop;
}
