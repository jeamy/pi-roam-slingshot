import assert from "node:assert/strict";
import { it } from "node:test";
import { aimAt, along, curveTo, isThrown } from "../aim.ts";

const size = { width: 1200, height: 800 };
const home = { x: 300, y: 300 };

it("aims opposite to the pull, and not at all with a short one", () => {
	const to = aimAt(home, { x: 200, y: 350 }, size);
	assert.ok(to !== null && to.x > home.x && to.y < home.y);
	assert.equal(aimAt(home, { x: 305, y: 305 }, size), null);
});

it("reaches every corner from inside the window", () => {
	for (const from of [home, { x: 150, y: 640 }, { x: 1050, y: 170 }]) {
		for (const pointer of [
			{ x: 0, y: 0 },
			{ x: 1199, y: 0 },
			{ x: 0, y: 799 },
			{ x: 1199, y: 799 },
		]) {
			const to = aimAt(from, pointer, size);
			assert.ok(to !== null);
			assert.equal(to.x, pointer.x === 0 ? 1198 : 2);
			assert.equal(to.y, pointer.y === 0 ? 798 : 2);
		}
	}
});

it("is thrown straight to the pointer from near an edge", () => {
	assert.equal(isThrown(home, size), false);
	for (const from of [
		{ x: 1170, y: 770 },
		{ x: 600, y: 770 },
		{ x: 30, y: 400 },
	]) {
		assert.equal(isThrown(from, size), true);
		assert.deepEqual(aimAt(from, { x: 500, y: 200 }, size), { x: 500, y: 200 });
	}
});

it("flies from the symbol to the target in an arc above both", () => {
	const curve = curveTo(home, { x: 900, y: 400 });
	assert.deepEqual([along(curve, 0).x, along(curve, 0).y], [300, 300]);
	assert.deepEqual([along(curve, 1).x, along(curve, 1).y], [900, 400]);
	assert.ok(along(curve, 0.5).y < 300);
	assert.ok(along(curve, 0).angle < 0 && along(curve, 1).angle > 0);
});
