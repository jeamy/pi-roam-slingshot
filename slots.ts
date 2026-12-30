// What this browser keeps for each person: whether the symbol shows, its figure, and where it rests (fractions of the window).

import { slingshotPlugin } from "./plugin.ts";

const fraction = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;

export const Shown = slingshotPlugin.pageSlot<boolean>("shown", {
	initial: true,
	stored: { version: 1, parse: (value) => (typeof value === "boolean" ? value : undefined) },
});

/** The figures to choose from. */
export const FIGURES = ["spark", "dolphin", "banana", "mouse", "blackbird"] as const;
export type FigureName = (typeof FIGURES)[number];

export const Chosen = slingshotPlugin.pageSlot<FigureName>("figure", {
	initial: "spark",
	stored: { version: 1, parse: (value) => FIGURES.find((name) => name === value) },
});

export const Place = slingshotPlugin.pageSlot<{ readonly x: number; readonly y: number }>("place", {
	initial: { x: 0.27, y: 0.4 },
	stored: {
		version: 1,
		parse: (value) => {
			if (typeof value !== "object" || value === null || !("x" in value) || !("y" in value)) return undefined;
			return fraction(value.x) && fraction(value.y) ? { x: value.x, y: value.y } : undefined;
		},
	},
});
