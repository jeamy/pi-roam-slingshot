// The slingshot in a page of a real browser: a pull and a release click what the crosshair shows.
import assert from "node:assert/strict";
import { it } from "node:test";
import { componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { waitFor } from "@testing-library/dom";
import { SlingshotHold } from "../slingshot.tsx";
import { pullFor } from "./pull.ts";

const layer = () => document.querySelector<HTMLElement>("[data-slingshot]");

/** The symbol's middle, by its place (its float moves it a little). */
function homeOf(): { x: number; y: number } {
	const symbol = document.querySelector<HTMLElement>("[data-slingshot-symbol]");
	assert.ok(symbol !== null);
	return { x: Number.parseFloat(symbol.style.left), y: Number.parseFloat(symbol.style.top) };
}

function send(type: string, at: { x: number; y: number }, more: PointerEventInit = {}) {
	const symbol = document.querySelector<HTMLElement>("[data-slingshot-symbol]");
	assert.ok(symbol !== null);
	symbol.setPointerCapture = () => {};
	symbol.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: at.x,
			clientY: at.y,
			pointerId: 7,
			isPrimary: true,
			pointerType: "mouse",
			button: type === "pointermove" ? -1 : 0,
			...more,
		}),
	);
}

async function open() {
	const page = await componentPage({ as: "participant" });
	const clicks: string[] = [];
	const at = { position: "fixed", width: 120, height: 40 } as const;
	page.render(
		<>
			<button onClick={() => clicks.push("go")} style={{ ...at, left: "60%", top: "60%" }} type="button">
				Go
			</button>
			<button onClick={() => clicks.push("delete")} style={{ ...at, left: "60%", top: "80%" }} type="button">
				Delete it
			</button>
			<input aria-label="Field" style={{ ...at, left: "60%", top: "20%" }} />
			<SlingshotHold />
		</>,
	);
	await waitFor(() => assert.ok(layer() !== null));
	const shoot = async (element: HTMLElement) => {
		const box = element.getBoundingClientRect();
		const home = homeOf();
		send("pointerdown", home);
		await waitFor(() => assert.equal(layer()?.dataset.slingshot, "pull"));
		send(
			"pointermove",
			pullFor(
				home,
				{ x: box.left + box.width / 2, y: box.top + box.height / 2 },
				{ width: innerWidth, height: innerHeight },
			),
		);
		await waitFor(() => assert.ok(document.querySelector("[data-target]") !== null));
	};
	return { page, clicks, shoot };
}

it("clicks the button it hits, once, after the flight", async () => {
	const { page, clicks, shoot } = await open();
	await shoot(page.screen.getByRole("button", { name: "Go" }));
	assert.deepEqual(clicks, [], "aiming clicks nothing");
	send("pointerup", { x: 0, y: 0 });
	await waitFor(() => assert.deepEqual(clicks, ["go"]), { timeout: 3000 });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"), { timeout: 3000 });
	assert.deepEqual(clicks, ["go"]);
});

it("puts the cursor in a field it hits", async () => {
	const { page, shoot } = await open();
	const field = page.screen.getByRole("textbox", { name: "Field" });
	await shoot(field);
	send("pointerup", { x: 0, y: 0 });
	await waitFor(() => assert.equal(document.activeElement, field), { timeout: 3000 });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"), { timeout: 3000 });
});

it("leaves a delete button alone", async () => {
	const { page, clicks, shoot } = await open();
	await shoot(page.screen.getByRole("button", { name: "Delete it" }));
	send("pointerup", { x: 0, y: 0 });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "landed"));
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"), { timeout: 3000 });
	assert.deepEqual(clicks, []);
});

it("cancels with Esc, which reaches nothing else", async () => {
	const { page, clicks, shoot } = await open();
	const keys: string[] = [];
	document.addEventListener("keydown", (event) => keys.push(event.key));
	await shoot(page.screen.getByRole("button", { name: "Go" }));
	await page.user.keyboard("{Escape}");
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"));
	send("pointerup", { x: 0, y: 0 });
	assert.deepEqual([clicks, keys], [[], []]);
});

it("moves with Shift, and shoots nothing then", async () => {
	const { clicks } = await open();
	const home = homeOf();
	send("pointerdown", home, { shiftKey: true });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "move"));
	send("pointermove", { x: home.x + 50, y: home.y + 40 });
	await waitFor(() => assert.equal(Math.round(homeOf().x), Math.round(home.x + 50)));
	send("pointerup", { x: 0, y: 0 });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"));
	assert.equal(Math.round(homeOf().y), Math.round(home.y + 40));
	assert.deepEqual(clicks, []);
});

it("shoots when the pull and the release come at once", async () => {
	const { page, clicks } = await open();
	const box = page.screen.getByRole("button", { name: "Go" }).getBoundingClientRect();
	const home = homeOf();
	const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
	const pull = pullFor(home, to, { width: innerWidth, height: innerHeight });
	send("pointerdown", home);
	send("pointermove", pull);
	send("pointerup", pull);
	await waitFor(() => assert.deepEqual(clicks, ["go"]), { timeout: 3000 });
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"), { timeout: 3000 });
});

it("clicks a picture of a page at the crosshair, as the Browser pane needs it", async () => {
	const { page, shoot } = await open();
	const clicks: { x: number; y: number; detail: number }[] = [];
	page.render(
		<>
			<button
				aria-label="Pane"
				onClick={(event) => clicks.push({ x: event.clientX, y: event.clientY, detail: event.detail })}
				style={{ position: "fixed", left: "50%", top: "30%", width: 400, height: 300 }}
				type="button"
			>
				<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style={{ width: 380, height: 280 }} />
			</button>
			<SlingshotHold />
		</>,
	);
	const pane = await page.screen.findByRole("button", { name: "Pane" });
	await shoot(pane);
	send("pointerup", { x: 0, y: 0 });
	await waitFor(() => assert.equal(clicks.length, 1), { timeout: 3000 });
	const box = pane.getBoundingClientRect();
	const [click] = clicks;
	assert.ok(click !== undefined && click.detail === 1);
	assert.ok(Math.abs(click.x - (box.left + box.width / 2)) < 5 && Math.abs(click.y - (box.top + box.height / 2)) < 5);
	await waitFor(() => assert.equal(layer()?.dataset.slingshot, "rest"), { timeout: 3000 });
});
