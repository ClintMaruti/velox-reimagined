import { bindSelection } from '../selection';
import { mark, timeline, yearMarks } from './timeline';

// The colour chapter can be previewed at three times of day.
const light = { day: undefined, sunset: yearMarks[4], night: yearMarks[5] } as const;
type Light = keyof typeof light;

type Film = Awaited<ReturnType<typeof import('./scene.js').createFilm>>;
const base = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/velox/`;

export function startFilm() {
	const controller = new AbortController();
	const { signal } = controller;
	const stage = document.getElementById('stage')!;
	const canvas = stage.querySelector('canvas')!;
	const motion = matchMedia('(prefers-reduced-motion: reduce)');
	const slow = motion.matches;
	const scroll = timeline(signal);
	let target = scroll.update(scrollY);
	let film: Film | undefined;
	let t = target.t;
	let ratio = Math.min(devicePixelRatio || 1, 2);
	let preview: Light = 'day';
	let last = 0,
		elapsed = 0,
		samples = 0,
		frameId = 0;

	const state = bindSelection(signal, (key) => {
		if (key === 'exterior') film?.paint(state.exterior);
		if (key === 'interior') film?.room(state.interior);
		if (key === 'silk') film?.finish(state.silk);
		requestDraw();
	});

	function setLight(next: Light) {
		preview = next;
		document.querySelectorAll<HTMLButtonElement>('button[data-light]').forEach((b) => {
			b.ariaPressed = String(b.dataset.light === next);
		});
		requestDraw();
	}

	function fit() {
		film?.size(innerWidth, stage.clientHeight, ratio);
	}

	function requestDraw() {
		if (!film || !target.visible || document.hidden) {
			cancelAnimationFrame(frameId);
			frameId = last = 0;
		} else if (!frameId) {
			frameId = requestAnimationFrame(frame);
		}
	}

	function frame(now: number) {
		frameId = 0;
		if (!film || !target.visible || document.hidden) return;
		const raw = last ? now - last : 0;
		last = now;
		const dt = Math.min(0.05, raw / 1000);
		t = slow ? target.t : t + (target.t - t) * (1 - Math.exp(-dt * 6.5));
		if (Math.abs(target.t - t) < 1e-4) t = target.t;
		if (preview !== 'day' && Math.floor(target.t) !== 3) setLight('day');
		film.draw(slow ? mark(t) : t, dt, light[preview]);
		stage.classList.add('on');
		if (slow) return;
		if (raw > 0 && raw < 200 && ratio > 0.7) {
			elapsed += raw;
			if (++samples === 40) {
				if (elapsed / samples > 25) {
					ratio = Math.max(0.7, ratio * 0.8);
					fit();
				}
				samples = elapsed = 0;
			}
		}
		requestDraw();
	}

	function update() {
		target = scroll.update(scrollY);
		if (!film) stage.style.backgroundImage = `url("${base}stills/still${target.chapter}.jpg")`;
		requestDraw();
	}
	function resize() {
		scroll.measure();
		fit();
		update();
	}
	function fallback() {
		film = undefined;
		document.documentElement.classList.remove('gl');
		setLight('day');
		stage.classList.remove('on');
		update();
	}
	function dispose() {
		controller.abort();
		cancelAnimationFrame(frameId);
		canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
	}

	window.addEventListener('scroll', update, { signal, passive: true });
	window.addEventListener('resize', resize, { signal });
	window.addEventListener('pageshow', resize, { signal });
	document.addEventListener('visibilitychange', update, { signal });
	canvas.addEventListener('webglcontextlost', fallback, { signal });
	document.addEventListener(
		'click',
		(event) => {
			const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-light]');
			if (button) setLight(button.dataset.light as Light);
		},
		{ signal },
	);
	window.addEventListener(
		'pagehide',
		(event) => {
			if (!event.persisted) dispose();
		},
		{ signal },
	);
	motion.addEventListener(
		'change',
		() => {
			dispose();
			canvas.replaceWith(canvas.cloneNode());
			stage.classList.remove('on');
			startFilm();
		},
		{ signal },
	);
	if (!slow && matchMedia('(hover:hover)').matches) {
		window.addEventListener(
			'pointermove',
			(event) => {
				film?.pointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
			},
			{ signal, passive: true },
		);
	}

	update();
	async function load() {
		const { createFilm } = await import('./scene.js');
		if (signal.aborted) return;
		const scene = await createFilm(canvas, { still: slow, base: `${base}scene/` });
		if (signal.aborted) return;
		const gl = canvas.getContext('webgl2');
		if (!gl || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return fallback();
		film = scene;
		document.documentElement.classList.add('gl');
		t = target.t;
		fit();
		film.paint(state.exterior);
		film.room(state.interior);
		film.finish(state.silk);
		requestDraw();
	}
	load().catch(() => {
		if (!signal.aborted) fallback();
	});
}
