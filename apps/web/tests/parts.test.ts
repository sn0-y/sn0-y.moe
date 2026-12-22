import { expect, spyOn, test } from "bun:test";
import { startAll } from "../src/live/parts";

/** Parts that write down when they start and stop. */
function parts(log: string[], ...names: string[]) {
	return names.map((name) => () => {
		log.push(`start ${name}`);
		return () => {
			log.push(`stop ${name}`);
		};
	});
}
const broken = () => {
	throw new Error("Broken on purpose");
};

test("stops every part once, newest first", () => {
	const log: string[] = [];
	const stop = startAll(parts(log, "a", "b"));
	stop();
	stop();
	expect(log).toEqual(["start a", "start b", "stop b", "stop a"]);
});

test("a part that can't start stops the ones before it, and the reason gets out", () => {
	const log: string[] = [];
	expect(() =>
		startAll([...parts(log, "a", "b"), broken, ...parts(log, "c")]),
	).toThrow("Broken on purpose");
	expect(log).toEqual(["start a", "start b", "stop b", "stop a"]);
});

test("a part that can't stop doesn't keep the others running", () => {
	const error = spyOn(console, "error").mockImplementation(() => {});
	const log: string[] = [];
	const stop = startAll([...parts(log, "a"), () => broken]);
	stop();
	expect(log).toEqual(["start a", "stop a"]);
	expect(error).toHaveBeenCalledTimes(1);
	error.mockRestore();
});
