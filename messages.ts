// The texts people read, in English and German.

import { slingshotPlugin } from "./plugin.ts";

export const messages = slingshotPlugin.messages({
	en: {
		menu: "Slingshot: choose a figure",
		off: "Off",
		moveHint: "Drag the figure now to move it",
		spark: "AI symbol",
		dolphin: "Dolphin",
		banana: "Banana",
		mouse: "Mouse",
		blackbird: "Blackbird",
		hint: "Pull back, aim, let go: it clicks what it hits. Esc cancels. To move it: click it, then drag.",
		nothing: "Nothing to click here",
		guarded: "Protected: click this one yourself",
		moved: "The target has changed: nothing clicked",
	},
	de: {
		menu: "Schleuder: Figur wählen",
		off: "Aus",
		moveHint: "Figur jetzt ziehen, um sie zu verschieben",
		spark: "KI-Symbol",
		dolphin: "Delfin",
		banana: "Banane",
		mouse: "Maus",
		blackbird: "Amsel",
		hint: "Zurückziehen, zielen, loslassen: Es klickt an, was es trifft. Esc bricht ab. Verschieben: anklicken, dann ziehen.",
		nothing: "Hier gibt es nichts zum Anklicken",
		guarded: "Geschützt: bitte selbst anklicken",
		moved: "Das Ziel hat sich geändert: nichts angeklickt",
	},
});
