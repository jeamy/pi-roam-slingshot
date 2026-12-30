// The figures the slingshot shoots: the AI spark in its disc, and the pictures (Noto Emoji, `figures/LICENSE`).

import banana from "./figures/banana.svg?url";
import blackbird from "./figures/blackbird.svg?url";
import dolphin from "./figures/dolphin.svg?url";
import mouse from "./figures/mouse.svg?url";
import styles from "./slingshot.module.css";
import type { FigureName } from "./slots.ts";

/** Each picture's address, and the turn that points its head to the right, the way a flight starts from. */
const PICTURES = {
	dolphin: { url: dolphin, rest: "scaleX(-1)", ahead: "scaleX(-1)" },
	banana: { url: banana, rest: "none", ahead: "rotate(90deg)" },
	mouse: { url: mouse, rest: "scaleX(-1)", ahead: "scaleX(-1)" },
	blackbird: { url: blackbird, rest: "scaleX(-1)", ahead: "scaleX(-1)" },
} as const;

/**
 * A figure: at rest, or heading along a flight that its parent turns to the flight's angle. Heading left, that turn
 * puts it on its back, so it is mirrored to stay upright.
 */
export function Figure({ name, heading }: { readonly name: FigureName; readonly heading?: "left" | "right" }) {
	if (name === "spark") {
		return (
			<span className={styles.disc}>
				<Spark />
			</span>
		);
	}
	const { url, rest, ahead } = PICTURES[name];
	const transform = heading === undefined ? rest : heading === "left" ? `scaleY(-1) ${ahead}` : ahead;
	return <img alt="" className={styles.picture} draggable={false} src={url} style={{ transform }} />;
}

/** The AI symbol: a large four-pointed spark and a small one. */
export function Spark({ className }: { readonly className?: string | undefined }) {
	return (
		<svg aria-hidden="true" className={className ?? styles.spark} viewBox="0 0 24 24">
			<path d="M10.5 3c.9 5.2 3.3 7.6 8.5 8.5-5.2.9-7.6 3.3-8.5 8.5-.9-5.2-3.3-7.6-8.5-8.5 5.2-.9 7.6-3.3 8.5-8.5Z" />
			<path d="M19 2.5c.35 1.9 1.1 2.65 3 3-1.9.35-2.65 1.1-3 3-.35-1.9-1.1-2.65-3-3 1.900-.35 2.650-1.100 3-3Z" />
		</svg>
	);
}
