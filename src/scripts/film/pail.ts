import { clamp, smooth, Spring } from './motion';

/** What the film tells the pail on every scroll. */
type View = { t: number; y: number };

// Which product is in hand at each point of the film (t = chapter + progress).
const cues = [
	{ from: 1.88, product: 'acryseal' },
	{ from: 2.88, product: 'weather' },
	{ from: 5.16, product: 'finish' },
];

const offset = (el: HTMLElement) => {
	let left = 0,
		top = 0;
	for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
		left += node.offsetLeft;
		top += node.offsetTop;
	}
	return { left, top };
};

/** One pail that travels with the film, changes with the coat, then lands in the product range. */
export function createPail(signal: AbortSignal, still: boolean, first: { shade: string; silk: boolean }) {
	const root = document.getElementById('pail')!;
	const body = root.querySelector<HTMLElement>('.body')!;
	const puddle = root.querySelector<SVGElement>('.puddle')!;
	const range = document.getElementById('range')!;
	const shelf = document.getElementById('shelf')!;
	const chapters = Array.from(document.querySelectorAll<HTMLElement>('#film section'));

	// Reuse the range's own pictures, so the landing is a match to the pixel.
	const pails = Array.from(shelf.querySelectorAll<HTMLElement>('article')).map((article) => {
		const slot = article.querySelector('img')!;
		return {
			article,
			slot,
			id: article.id.slice(2),
			img: undefined as HTMLImageElement | undefined,
			shown: new Spring(0, 7.5),
			side: 1,
			wanted: false,
		};
	});
	type Pail = (typeof pails)[number];
	const find = (id: string) => pails.find((pail) => pail.id === id);
	function picture(pail: Pail) {
		if (!pail.img) {
			pail.img = pail.slot.cloneNode() as HTMLImageElement;
			pail.img.alt = '';
			pail.img.loading = 'eager';
			pail.img.style.opacity = '0';
			pail.img.addEventListener('load', wake, { signal });
			body.append(pail.img);
		}
		return pail.img;
	}

	let view: View = { t: 0, y: scrollY };
	let finish = first.silk ? 'silk' : 'matt';
	let frameId = 0,
		last = 0,
		lastY = scrollY,
		placed = false,
		landed = false;
	let docks: { x: number; y: number; size: number }[] = [];
	let slot = { x: 0, y: 0, size: 1 };
	let takeOff = 0,
		touchDown = 1;
	const x = new Spring(0, 6, 0.1),
		y = new Spring(0, 6, 0.1),
		size = new Spring(1, 6, 0.1),
		sway = new Spring(0, 8, 0.01),
		spill = new Spring(0, 5);

	function measure() {
		const W = document.documentElement.clientWidth,
			H = innerHeight;
		const gutter = clamp(W * 0.04, 16, 56);
		const phone = W <= 820;
		docks = chapters.map((section, i) => {
			if (phone) {
				// Stand on top of the text, at the right.
				const text = section.querySelector<HTMLElement>('.ed');
				const s = clamp(H * 0.13, 64, 112) * (i === 4 ? 0.85 : 1);
				const foot = text ? text.offsetTop - 14 : H - 130;
				return { x: W - gutter - s / 2, y: foot - s / 2, size: s };
			}
			// Stand in the bottom right corner, below the coat gauge.
			const s = clamp(H / 2 - 175, 104, 300) * (i === 4 ? 0.72 : 1);
			const inset = H < 600 ? 136 : i === 4 ? 0 : 26;
			return { x: W - gutter - inset - s / 2, y: H - 34 - s / 2, size: s };
		});
		const current = pails.find((pail) => !pail.article.hidden)!;
		const at = offset(current.slot),
			width = current.slot.offsetWidth,
			height = current.slot.offsetHeight;
		slot = { x: at.left + width / 2, y: at.top + height / 2, size: width };
		body.style.width = body.style.height = `${width}px`;
		body.style.margin = `${-width / 2}px`;
		takeOff = offset(range).top - H * 0.62;
		// Down by the time a link to the range comes to rest, so it never covers the product tabs.
		const rest = offset(range).top - 72;
		touchDown = Math.max(takeOff + H * 0.3, Math.min(rest, slot.y - (H - 28 - height / 2)));
		wake();
	}

	function frame(now: number) {
		frameId = 0;
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		const H = innerHeight;
		const flight = clamp((view.y - takeOff) / (touchDown - takeOff));
		const near = smooth(0, 1, flight);
		const { t } = view;

		const cue = cues.findLast(({ from }) => t >= from)?.product;
		const onShelf = pails.find((pail) => !pail.article.hidden)!;
		const active = still && flight > 0 ? undefined : flight > 0.12 ? onShelf : find(cue === 'finish' ? finish : (cue ?? ''));
		const dock = docks[Math.min(5, Math.floor(t + 0.12))];
		const swell = Math.sin(t * Math.PI * 2);

		let settled = true;
		const move = (spring: Spring, goal: number) => {
			if (still || !placed) spring.set(goal);
			else if (!spring.step(goal, dt)) settled = false;
		};
		// With no pail in sight there is nothing to glide from.
		if (pails.every((pail) => pail.shown.value === 0)) placed = false;
		move(x, dock.x);
		move(y, dock.y);
		move(size, dock.size);
		placed = true;
		const pace = (view.y - lastY) / dt / H;
		lastY = view.y;
		move(sway, clamp(pace * 3.2, -9, 9));
		if (pace) settled = false;
		move(spill, active?.id === 'weather' && t > 3 && t < 3.96 ? 1 : 0);

		let busy = false;
		for (const pail of pails) {
			const wanted = pail === active;
			if (!wanted && !pail.img) continue;
			const img = picture(pail);
			const ready = img.complete && img.naturalWidth > 0;
			const { shown } = pail;
			// Arrive from above, leave below. Turning back midway retraces the same path.
			if (wanted !== pail.wanted && (shown.value < 0.02 || shown.value > 0.98)) pail.side = wanted ? 1 : -1;
			pail.wanted = wanted;
			const goal = wanted && ready ? 1 : 0;
			if (still) shown.set(goal);
			else if (!shown.step(goal, dt)) settled = false;
			if (Math.abs(shown.value - (wanted ? 1 : 0)) > 0.004) busy = true;
			const away = 1 - shown.value;
			img.style.opacity = smooth(0.12, 0.6, shown.value).toFixed(3);
			img.style.transform = away
				? `translate(${(away * 34 * pail.side).toFixed(2)}%, ${(away * -72 * pail.side).toFixed(2)}%) rotate(${(away * 26 * pail.side).toFixed(2)}deg)`
				: '';
		}

		// The flight is tied to the scroll, so the pail meets its place in the range exactly.
		landed = still || (flight >= 1 && !busy);
		const goalY = Math.min(slot.y - view.y, flight < 1 ? slot.y - touchDown : Infinity);
		const px = x.value + (slot.x - x.value) * near + swell * 5 * (1 - near) * (still ? 0 : 1);
		const py = y.value + (goalY - y.value) * near + Math.abs(sway.value) * 1.4 * (1 - near);
		const scale = (size.value + (slot.size - size.value) * near) / slot.size;
		const tilt = (sway.value + (still ? 0 : swell * 2.5)) * (1 - near);
		body.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
		puddle.style.opacity = smooth(0, 0.35, spill.value).toFixed(3);
		puddle.style.transform = `scale(${(0.3 + 0.7 * spill.value).toFixed(3)})`;
		root.style.visibility = landed && !(still && active) ? 'hidden' : 'visible';
		shelf.classList.toggle('waiting', !landed);

		if (settled) last = 0;
		else wake();
	}
	function wake() {
		if (!frameId && !document.hidden && !signal.aborted) frameId = requestAnimationFrame(frame);
	}

	body.querySelectorAll('img').forEach((img) => img.remove());
	puddle.style.color = first.shade;
	// Fetch the film's pails once the page is quiet, so none of them arrives late.
	const fetchAhead = () => {
		if (!signal.aborted) ['acryseal', 'weather', finish].forEach((id) => picture(find(id)!));
	};
	if (document.readyState === 'complete') fetchAhead();
	else window.addEventListener('load', fetchAhead, { signal, once: true });
	const watcher = new ResizeObserver(measure);
	watcher.observe(document.body);
	document.addEventListener(
		'velox:product',
		() => {
			// Once the pail has landed, the range changes pictures by itself.
			if (landed) pails.forEach((pail) => pail.shown.set(!pail.article.hidden && view.y >= touchDown ? 1 : 0));
			measure();
		},
		{ signal },
	);
	document.addEventListener('visibilitychange', wake, { signal });
	signal.addEventListener('abort', () => {
		watcher.disconnect();
		cancelAnimationFrame(frameId);
		root.style.visibility = 'hidden';
		shelf.classList.remove('waiting');
	});
	measure();

	return {
		measure,
		update(t: number) {
			view = { t, y: scrollY };
			wake();
		},
		shade(hex: string) {
			puddle.style.color = hex;
		},
		finish(silk: boolean) {
			finish = silk ? 'silk' : 'matt';
			wake();
		},
	};
}
