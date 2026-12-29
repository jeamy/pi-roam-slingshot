// What the symbol would click at a point of the page, and the click itself.

import type { Point } from "./aim.ts";

/** What lies at the aim: an element to click (or a large picture, clicked at the aim), one left alone, or nothing. */
export type Target =
	| { readonly kind: "click" | "picture" | "guarded"; readonly element: HTMLElement; readonly at: Point }
	| { readonly kind: "nothing"; readonly at: Point };

const CLICKABLE = [
	"a[href]",
	"button",
	"input",
	"textarea",
	"select",
	"summary",
	"label",
	...["button", "link", "tab", "menuitem", "menuitemradio", "menuitemcheckbox", "option", "switch", "checkbox"].map(
		(role) => `[role="${role}"]`,
	),
	'[role="radio"]',
	'[role="treeitem"]',
	'[contenteditable]:not([contenteditable="false"])',
].join(",");

/** Words of actions that are hard to take back, in English and German: whole words of a control's label. */
const RISKY =
	/(?<!\p{L})(delete|remove|archive|discard|revoke|uninstall|reset|restart|sign out|log out|turn off|merge|push|deploy|löschen|entfernen|archivieren|verwerfen|widerrufen|deinstallieren|zurücksetzen|neu starten|neustart|abmelden|ausschalten|zusammenführen)(?!\p{L})/iu;

/** Points around the aim, nearest first: a near miss still hits. */
const NEAR: readonly Point[] = [
	{ x: 0, y: 0 },
	...[8, 16, 24].flatMap((radius) =>
		Array.from({ length: 8 }, (_, i) => ({
			x: Math.round(Math.cos((i * Math.PI) / 4) * radius),
			y: Math.round(Math.sin((i * Math.PI) / 4) * radius),
		})),
	),
];

/** The target at `at`, looking past the slingshot's own `layer`. */
export function targetAt(at: Point, layer: Element | null): Target {
	for (const by of NEAR) {
		const point = { x: at.x + by.x, y: at.y + by.y };
		const top = document.elementsFromPoint(point.x, point.y).find((element) => layer?.contains(element) !== true);
		const element = top?.closest<HTMLElement>(CLICKABLE);
		if (top === undefined || element == null || isDisabled(element)) continue;
		if (isPicture(top)) return { kind: "picture", element, at: point };
		return { kind: isRisky(element) ? "guarded" : "click", element, at: point };
	}
	return { kind: "nothing", at };
}

/** A picture of something larger than a button: the Browser pane's page. */
function isPicture(top: Element): boolean {
	return top.matches("img, canvas") && top.clientWidth > 200 && top.clientHeight > 150;
}

function isDisabled(element: HTMLElement): boolean {
	return element.matches(':disabled, [aria-disabled="true"]') || element.closest("[inert]") !== null;
}

/** Whether a control's label says it does something hard to take back. A link only goes somewhere. */
function isRisky(element: HTMLElement): boolean {
	if (element.matches("a[href], textarea, [contenteditable]")) return false;
	if (element.closest('[data-semantic="negative"]') !== null) return true;
	const labelledBy = (element.getAttribute("aria-labelledby") ?? "")
		.split(/\s+/)
		.map((id) => (id === "" ? "" : (document.getElementById(id)?.textContent ?? "")));
	return RISKY.test([element.getAttribute("aria-label"), element.title, element.textContent, ...labelledBy].join(" "));
}

/**
 * Clicks `element` at `at`, as one press of the mouse there: a picture of a page (the Browser pane) reads the place, and
 * takes a click without one for a key's. A field to write in gets the cursor too.
 */
export function hit(element: HTMLElement, at: Point): void {
	element.focus({ preventScroll: true });
	element.dispatchEvent(
		new MouseEvent("click", {
			bubbles: true,
			cancelable: true,
			composed: true,
			view: window,
			detail: 1,
			clientX: at.x,
			clientY: at.y,
		}),
	);
}
