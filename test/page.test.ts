// The whole page of a real Pi, with a real mouse: the symbol hits the message field and a button of the coding rail,
// and the switch in the title bar takes it away.
import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { DESKTOP, openPage, owner, SHOTS } from "@earendil-works/pi-roam/v1/testing";
import type { Point } from "../aim.ts";
import { pullFor } from "./pull.ts";

const SYMBOL = "[data-slingshot-symbol]";
const FIELD = '[contenteditable="true"], textarea';

it("hits the page's own controls", { timeout: 90_000 }, async () => {
	// A copy without `node_modules`: a build refuses Pi Roam's title bar module from a Pi Roam inside the plugin's folder.
	const temporary = await mkdtemp(join(tmpdir(), "slingshot-"));
	const copy = join(temporary, "slingshot");
	await cp(fileURLToPath(new URL("..", import.meta.url)), copy, {
		recursive: true,
		filter: (path) => !["node_modules", "test", ".git"].includes(basename(path)),
	});
	const page = await openPage({ plugins: [copy], as: owner, viewport: DESKTOP }, BACKGROUND_CONTEXT);
	try {
		const { browser } = page;
		await page.open("/?app=pi.coding.app");
		await browser.wait(`document.querySelector(${JSON.stringify(SYMBOL)}) !== null`);
		await browser.wait(`document.querySelector(${JSON.stringify(FIELD)}) !== null`);
		const shoot = async (selector: string, shot: string) => {
			const box = await browser.box(selector);
			const home = await browser.evaluate<Point>(
				`(() => { const s = document.querySelector(${JSON.stringify(SYMBOL)}).style; return { x: parseFloat(s.left), y: parseFloat(s.top) }; })()`,
			);
			const pull = pullFor(home, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, DESKTOP);
			await browser.drag(SYMBOL, pull.x, pull.y, () => browser.screenshot(`${SHOTS}${shot}.png`));
			await browser.wait('document.querySelector("[data-slingshot=landed]") !== null');
			await browser.screenshot(`${SHOTS}${shot}-landed.png`);
			await browser.wait('document.querySelector("[data-slingshot=rest]") !== null');
		};
		await browser.evaluate("document.activeElement?.blur()");
		await shoot(FIELD, "slingshot-field");
		assert.equal(
			await browser.evaluate(`document.activeElement?.matches(${JSON.stringify(FIELD)})`),
			true,
			"the message field has the cursor",
		);
		await browser.evaluate(
			"[...document.querySelectorAll('button, a')].find((e) => /^(search|suchen)/i.test(e.textContent.trim()))?.setAttribute('data-test-search', '')",
		);
		await shoot("[data-test-search]", "slingshot-search");
		await browser.wait('document.querySelector("[role=dialog]") !== null');
		await browser.escape();
		await browser.wait('document.querySelector("[role=dialog]") === null');
		// The title bar's menu has the figures; each one picked is the one that rests there, and flies both ways.
		await browser.click("[data-slingshot-switch]");
		await browser.settled("[data-slingshot-figure=dolphin]");
		await browser.wait('document.querySelector("[data-slingshot-figure=dolphin]") !== null');
		await browser.screenshot(`${SHOTS}slingshot-picker.png`);
		await browser.escape();
		await browser.wait('document.querySelector("[data-slingshot-figure]") === null');
		for (const figure of ["banana", "mouse", "blackbird", "dolphin"]) {
			await browser.click("[data-slingshot-switch]");
			await browser.settled(`[data-slingshot-figure=${figure}]`);
			await browser.click(`[data-slingshot-figure=${figure}]`);
			await browser.wait(`document.querySelector("${SYMBOL} img")?.src.includes("${figure}") === true`);
			await browser.wait(`document.querySelector("${SYMBOL} img").naturalWidth > 0`);
			await shoot(FIELD, `slingshot-${figure}`);
		}
		await shoot("[data-test-search]", "slingshot-dolphin-left");
		await browser.wait('document.querySelector("[role=dialog]") !== null');
		await browser.escape();
		await browser.wait('document.querySelector("[role=dialog]") === null');
		// A menu's button opens its menu.
		await shoot("[data-slingshot-switch]", "slingshot-menu");
		await browser.wait('document.querySelector("[data-slingshot-figure=off]") !== null');
		await browser.escape();
		await browser.wait('document.querySelector("[data-slingshot-figure=off]") === null');
		// Clicked, then dragged, it moves; a reload finds it where it was put.
		const place = `(() => { const s = document.querySelector(${JSON.stringify(SYMBOL)})?.style; return s === undefined ? null : [Math.round(parseFloat(s.left)), Math.round(parseFloat(s.top))]; })()`;
		const [left, top] = await browser.evaluate<[number, number]>(place);
		const mouse = (type: string, x: number, y: number, buttons: number) =>
			browser.call("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
		await browser.click(SYMBOL);
		await browser.wait('document.querySelector("[data-slingshot=loose]") !== null');
		await mouse("mousePressed", left, top, 1);
		await browser.wait('document.querySelector("[data-slingshot=move]") !== null');
		await mouse("mouseMoved", 700, 500, 1);
		await mouse("mouseMoved", 1000, 700, 1);
		await browser.screenshot(`${SHOTS}slingshot-move.png`);
		await mouse("mouseReleased", 1000, 700, 0);
		await browser.wait(`${place}?.join() === "1000,700"`);
		await page.open("/?app=pi.coding.app");
		await browser.wait(`${place}?.join() === "1000,700"`);
		await browser.wait(`document.querySelector("${SYMBOL} img")?.src.includes("dolphin") === true`);
		// Held for a while before the drag, and from near the edge, it still shoots.
		await mouse("mousePressed", 1000, 700, 1);
		await new Promise((done) => setTimeout(done, 1200));
		await mouse("mouseMoved", 1003, 702, 1);
		await new Promise((done) => setTimeout(done, 600));
		await mouse("mouseReleased", 1003, 702, 0);
		await browser.wait('document.querySelector("[data-slingshot=loose]") !== null');
		await mouse("mousePressed", 1000, 700, 1);
		await mouse("mouseMoved", 1250, 870, 1);
		await mouse("mouseReleased", 1250, 870, 0);
		await browser.wait(`${place}?.join() === "1250,870"`);
		const field = await browser.box(FIELD);
		await browser.evaluate("document.activeElement?.blur()");
		await mouse("mousePressed", 1250, 870, 1);
		await new Promise((done) => setTimeout(done, 1200));
		await mouse("mouseMoved", 1000, 600, 1);
		await mouse("mouseMoved", field.x + 300, field.y + 15, 1);
		await browser.screenshot(`${SHOTS}slingshot-edge.png`);
		await mouse("mouseReleased", field.x + 300, field.y + 15, 0);
		await browser.wait(`document.activeElement?.matches(${JSON.stringify(FIELD)}) === true`);
		await browser.wait('document.querySelector("[data-slingshot=rest]") !== null');
		await browser.click("[data-slingshot-switch]");
		await browser.settled("[data-slingshot-figure=off]");
		await browser.click("[data-slingshot-figure=off]");
		await browser.wait(`document.querySelector(${JSON.stringify(SYMBOL)}) === null`);
		assert.deepEqual([browser.errors, page.server.errors], [[], []]);
	} finally {
		await page.close(BACKGROUND_CONTEXT);
		await rm(temporary, { recursive: true, force: true });
	}
});
