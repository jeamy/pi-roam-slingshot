// The slingshot over every page: its menu in the title bar, and the layer with the symbol, the pull's band, the
// dotted curve and the crosshair. The layer lets every press through but for one on the symbol.

import { IconButton } from "@earendil-works/elanor-react";
import { CheckIcon, createPortal, Menu, useMessages, usePageSlot, usePopup } from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import {
	aimAt,
	along,
	type Curve,
	curveTo,
	flightTime,
	inside,
	isThrown,
	type Point,
	pathOf,
	type Size,
} from "./aim.ts";
import { Figure, Spark } from "./figures.tsx";
import { messages } from "./messages.ts";
import styles from "./slingshot.module.css";
import { Chosen, FIGURES, type FigureName, Place, Shown } from "./slots.ts";
import { hit, type Target, targetAt } from "./target.ts";

/** How long the burst or the note after a flight stays. */
const AFTER_MS = 1_400;

type Phase =
	| { readonly kind: "rest" }
	| { readonly kind: "loose" }
	| { readonly kind: "pull"; readonly pointer: Point; readonly curve: Curve | null; readonly target: Target | null }
	| { readonly kind: "move"; readonly at: Point }
	| { readonly kind: "fly"; readonly curve: Curve; readonly element: HTMLElement }
	| { readonly kind: "landed"; readonly at: Point; readonly note: "nothing" | "guarded" | "moved" | null };

const REST: Phase = { kind: "rest" };

/** The page's hold: the title bar's menu (the figures, and off), and the layer while a figure shows. */
export function SlingshotHold() {
	const [shown, setShown] = usePageSlot(Shown);
	const [figure, setFigure] = usePageSlot(Chosen);
	const { t } = useMessages(messages);
	const popup = usePopup();
	return (
		<>
			<TitleBarItem id="jeamy.slingshot">
				<Menu.Root popup={popup}>
					<Menu.Trigger
						data-slingshot-switch=""
						render={<IconButton aria-label={t("menu")} hierarchy="tertiary" title={t("menu")} />}
					>
						<Spark className={styles.switch} />
					</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner align="end" sideOffset={4}>
							<Menu.Popup>
								{FIGURES.map((name) => (
									<Menu.Item
										data-slingshot-figure={name}
										endAdornment={shown && name === figure ? <CheckIcon /> : undefined}
										icon={
											<span className={styles.small}>
												<Figure name={name} />
											</span>
										}
										key={name}
										onClick={() => {
											setFigure(name);
											setShown(true);
										}}
									>
										{t(name)}
									</Menu.Item>
								))}
								<Menu.Separator />
								<Menu.Item
									data-slingshot-figure="off"
									endAdornment={shown ? undefined : <CheckIcon />}
									onClick={() => setShown(false)}
								>
									{t("off")}
								</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</TitleBarItem>
			{shown ? createPortal(<Slingshot figure={figure} />, document.body) : null}
		</>
	);
}

function windowSize(): Size {
	return { width: window.innerWidth, height: window.innerHeight };
}

function Slingshot({ figure }: { readonly figure: FigureName }) {
	const { t } = useMessages(messages);
	const [place, setPlace] = usePageSlot(Place);
	const [size, setSize] = useState(windowSize);
	const [phase, showPhase] = useState<Phase>(REST);
	// The phase as of the last event: a quick release comes before the page has drawn the move before it.
	const latest = useRef<Phase>(REST);
	const setPhase = (next: Phase) => {
		latest.current = next;
		showPhase(next);
	};
	const layer = useRef<HTMLDivElement>(null);
	const flyer = useRef<HTMLDivElement>(null);
	const pressed = useRef<{ readonly id: number; readonly start: Point; readonly still: boolean } | null>(null);
	const home = inside({ x: place.x * size.width, y: place.y * size.height }, size);

	const cancel = useEffectEvent(() => {
		pressed.current = null;
		setPhase(REST);
	});

	useEffect(() => {
		const resized = () => {
			setSize(windowSize());
			cancel();
		};
		window.addEventListener("resize", resized);
		return () => {
			window.removeEventListener("resize", resized);
		};
	}, []);

	// Esc ends the pull or the flight, and reaches nothing else then (the page's own Esc stops an agent).
	const loose = phase.kind === "loose";
	const busy = loose || phase.kind === "pull" || phase.kind === "move" || phase.kind === "fly";
	useEffect(() => {
		if (!busy) return;
		const key = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopImmediatePropagation();
			cancel();
		};
		window.addEventListener("keydown", key, true);
		return () => window.removeEventListener("keydown", key, true);
	}, [busy]);

	// A click loosened the symbol: the next drag moves it. A press anywhere else ends that.
	useEffect(() => {
		if (!loose) return;
		const press = (event: Event) => {
			if (!(event.target instanceof Node && layer.current?.contains(event.target))) cancel();
		};
		window.addEventListener("pointerdown", press, true);
		return () => window.removeEventListener("pointerdown", press, true);
	}, [loose]);

	const land = useEffectEvent((curve: Curve, aimed: HTMLElement) => {
		// The page may have changed during the flight: only what was aimed at is clicked.
		const now = targetAt(curve.to, layer.current);
		const same = (now.kind === "click" || now.kind === "picture") && now.element === aimed;
		setPhase({ kind: "landed", at: curve.to, note: same ? null : "moved" });
		if (same) hit(aimed, curve.to);
	});

	useEffect(() => {
		if (phase.kind !== "fly") return;
		const { curve, element } = phase;
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const time = still ? 1 : flightTime(curve);
		let start: number | undefined;
		let frame = requestAnimationFrame(function step(now) {
			start ??= now;
			const t = Math.min((now - start) / time, 1);
			if (t === 1) {
				land(curve, element);
				return;
			}
			const { x, y, angle } = along(curve, t);
			if (flyer.current !== null) {
				flyer.current.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`;
			}
			frame = requestAnimationFrame(step);
		});
		return () => cancelAnimationFrame(frame);
	}, [phase]);

	useEffect(() => {
		if (phase.kind !== "landed") return;
		const timer = setTimeout(() => cancel(), AFTER_MS);
		return () => clearTimeout(timer);
	}, [phase]);

	const down = (event: PointerEvent<HTMLButtonElement>) => {
		const phase = latest.current;
		if (event.button !== 0 || !event.isPrimary || phase.kind === "fly") return;
		event.preventDefault(); // the cursor stays in the field it is in
		event.currentTarget.setPointerCapture(event.pointerId);
		const start = { x: event.clientX, y: event.clientY };
		pressed.current = { id: event.pointerId, start, still: true };
		if (event.shiftKey || phase.kind === "loose") {
			setPhase({ kind: "move", at: home });
			return;
		}
		setPhase({ kind: "pull", pointer: home, curve: null, target: null });
	};

	const move = (event: PointerEvent<HTMLButtonElement>) => {
		const phase = latest.current;
		const press = pressed.current;
		if (press?.id !== event.pointerId) return;
		const by = { x: event.clientX - press.start.x, y: event.clientY - press.start.y };
		const pointer = { x: home.x + by.x, y: home.y + by.y };
		if (Math.hypot(by.x, by.y) > 8) {
			pressed.current = { ...press, still: false };
		}
		if (phase.kind === "move") {
			setPhase({ kind: "move", at: inside(pointer, size) });
		} else if (phase.kind === "pull") {
			const to = aimAt(home, pointer, size);
			const target = to === null ? null : targetAt(to, layer.current);
			setPhase({ kind: "pull", pointer, curve: target === null ? null : curveTo(home, target.at), target });
		}
	};

	const up = (event: PointerEvent<HTMLButtonElement>) => {
		const phase = latest.current;
		const press = pressed.current;
		if (press?.id !== event.pointerId) return;
		pressed.current = null;
		if (phase.kind === "move") {
			setPlace({ x: phase.at.x / size.width, y: phase.at.y / size.height });
			setPhase(REST);
		} else if (phase.kind === "pull" && phase.curve !== null && phase.target !== null) {
			const { curve, target } = phase;
			if (target.kind === "click" || target.kind === "picture")
				setPhase({ kind: "fly", curve, element: target.element });
			else setPhase({ kind: "landed", at: target.at, note: target.kind });
		} else {
			setPhase(phase.kind === "pull" && press.still ? { kind: "loose" } : REST); // a click lets it be moved
		}
	};

	const at = phase.kind === "move" ? phase.at : home;
	const curve = phase.kind === "pull" || phase.kind === "fly" ? phase.curve : null;
	const target = phase.kind === "pull" ? phase.target : null;
	const box =
		target === null || target.kind === "nothing" || target.kind === "picture"
			? null
			: target.element.getBoundingClientRect();
	const angle = phase.kind === "pull" && phase.curve !== null ? along(phase.curve, 0).angle : 0;

	const heading = curve === null ? undefined : curve.to.x < curve.from.x ? "left" : "right";

	return (
		<div className={styles.layer} data-slingshot={phase.kind} ref={layer}>
			<svg aria-hidden="true" className={styles.lines}>
				{phase.kind === "pull" && curve !== null && !isThrown(home, size) && (
					<line className={styles.band} x1={home.x} x2={phase.pointer.x} y1={home.y} y2={phase.pointer.y} />
				)}
				{curve !== null && <path className={styles.curve} d={pathOf(curve)} />}
			</svg>
			{box !== null && target !== null && (
				<div
					className={styles.box}
					data-target={target.kind}
					style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }}
				/>
			)}
			{target !== null && (
				<div
					className={styles.cross}
					data-target={target.kind}
					style={{ transform: `translate(${target.at.x}px, ${target.at.y}px)` }}
				/>
			)}
			<button
				aria-hidden="true"
				className={styles.symbol}
				data-slingshot-symbol=""
				onLostPointerCapture={() => {
					if (pressed.current !== null) cancel();
				}}
				onPointerCancel={() => cancel()}
				onPointerDown={down}
				onPointerMove={move}
				onPointerUp={up}
				style={{ left: at.x, top: at.y, rotate: `${angle}deg` }}
				tabIndex={-1}
				title={phase.kind === "rest" ? t("hint") : undefined}
				type="button"
			>
				<Figure name={figure} {...(heading === undefined ? {} : { heading })} />
			</button>
			{loose && (
				<output className={styles.note} style={noteStyle(home, size)}>
					{t("moveHint")}
				</output>
			)}
			{phase.kind === "fly" && (
				<div
					className={styles.flyer}
					ref={flyer}
					style={{ transform: `translate(${phase.curve.from.x}px, ${phase.curve.from.y}px)` }}
				>
					<span className={styles.tail} />
					<Figure name={figure} {...(heading === undefined ? {} : { heading })} />
				</div>
			)}
			{phase.kind === "landed" && phase.note === null && (
				<div className={styles.burst} style={{ left: phase.at.x, top: phase.at.y }} />
			)}
			{phase.kind === "landed" && phase.note !== null && (
				<output className={styles.note} style={noteStyle(phase.at, size)}>
					{t(phase.note)}
				</output>
			)}
		</div>
	);
}

/** Where a note about `at` shows: above it, kept in the window. */
function noteStyle(at: Point, size: Size) {
	return { left: inside(at, size, 130).x, top: inside({ x: at.x, y: at.y < 80 ? at.y + 52 : at.y - 52 }, size).y };
}
