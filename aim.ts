// The slingshot's geometry: where a pull aims, the curve there, and a point on it. Pure functions, no page.

export type Point = { readonly x: number; readonly y: number };
export type Size = { readonly width: number; readonly height: number };

/** A flight: a quadratic curve from the symbol to its target. */
export type Curve = { readonly from: Point; readonly over: Point; readonly to: Point };

/** A shorter pull than this shoots nothing. */
export const SHORTEST_PULL = 18;

/** How far the symbol stays from the window's edges. */
export const MARGIN = 28;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** `point`, kept inside the window. */
export function inside(point: Point, size: Size, margin = MARGIN): Point {
	return {
		x: clamp(point.x, margin, size.width - margin),
		y: clamp(point.y, margin, size.height - margin),
	};
}

/**
 * One axis of the aim: opposite to the pull. The gain is as large as it must be for the far edge to be in reach with
 * the room there is to pull, and at least 2.
 */
function aimAxis(home: number, pointer: number, length: number): number {
	const pull = home - pointer;
	const far = pull > 0 ? length - home : home;
	const room = Math.max((pull > 0 ? home : length - home) - 8, 1);
	return clamp(home + pull * Math.max(2, far / room), 2, length - 2);
}

/**
 * Whether the symbol at `home` lies so near an edge that there is no room to pull it back: it is thrown then, the
 * target right under the pointer.
 */
export function isThrown(home: Point, size: Size): boolean {
	const tight = (at: number, length: number) => Math.min(at, length - at) < Math.min(140, length * 0.2);
	return tight(home.x, size.width) || tight(home.y, size.height);
}

/** Where the symbol at `home`, pulled to `pointer`, lands; null while the pull is too short. */
export function aimAt(home: Point, pointer: Point, size: Size): Point | null {
	if (Math.hypot(pointer.x - home.x, pointer.y - home.y) < SHORTEST_PULL) return null;
	if (isThrown(home, size)) return inside(pointer, size, 2);
	return { x: aimAxis(home.x, pointer.x, size.width), y: aimAxis(home.y, pointer.y, size.height) };
}

/** The arc from `from` to `to`: higher the farther it goes, its top kept in the window where there is room. */
export function curveTo(from: Point, to: Point): Curve {
	const lift = clamp(Math.hypot(to.x - from.x, to.y - from.y) * 0.6, 60, 420);
	// A quadratic curve passes halfway between its ends' middle and its control point.
	const middle = (from.y + to.y) / 2;
	const over = Math.max(middle - lift, Math.min(2 * 16 - middle, middle));
	return { from, over: { x: (from.x + to.x) / 2, y: over }, to };
}

/** The point at `t` (0 to 1) and the direction of travel there, in degrees. */
export function along({ from, over, to }: Curve, t: number): Point & { readonly angle: number } {
	const u = 1 - t;
	const at = (a: number, b: number, c: number) => u * u * a + 2 * u * t * b + t * t * c;
	const slope = (a: number, b: number, c: number) => 2 * u * (b - a) + 2 * t * (c - b);
	return {
		x: at(from.x, over.x, to.x),
		y: at(from.y, over.y, to.y),
		angle: (Math.atan2(slope(from.y, over.y, to.y), slope(from.x, over.x, to.x)) * 180) / Math.PI,
	};
}

/** The curve as an SVG path. */
export function pathOf({ from, over, to }: Curve): string {
	return `M ${from.x} ${from.y} Q ${over.x} ${over.y} ${to.x} ${to.y}`;
}

/** How long a flight takes, in milliseconds. */
export function flightTime({ from, to }: Curve): number {
	return clamp(350 + Math.hypot(to.x - from.x, to.y - from.y) * 0.5, 400, 950);
}
