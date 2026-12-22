// Everything Live needs. scripts/site.ts imports this only when a visitor turns Live on.
import { startDemos } from "./demos";
import { firstScreen } from "./first-screen";
import { startAll } from "./parts";

export const start = () => startAll([startDemos, ...firstScreen]);
