import { aimAt, type Point, type Size } from "../aim.ts";

/** Pulls so that the aim is at `to`: searches the pointer's place, as a person does by eye. */
export function pullFor(home: Point, to: Point, size: Size): Point {
	const find = (axis: "x" | "y", length: number) => {
		let best = 0;
		let least = Number.POSITIVE_INFINITY;
		for (let value = 0; value < length; value += 0.5) {
			const aim = aimAt(home, axis === "x" ? { x: value, y: 0 } : { x: 0, y: value }, size);
			const off = aim === null ? least : Math.abs(aim[axis] - to[axis]);
			if (off < least) [best, least] = [value, off];
		}
		return best;
	};
	return { x: find("x", size.width), y: find("y", size.height) };
}
