import { bindSelection } from '../selection';
import { Spring } from './motion';
import { createPail } from './pail';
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
	// A spring, so the film never starts, stops or turns round abruptly.
	const t = new Spring(target.t, 11, 0.0001);
	let ratio = Math.min(devicePixelRatio || 1, 2);
	let preview: Light = 'day';
	let last = 0,
		elapsed = 0,
		samples = 0,
		frameId = 0,
		shown = 0,
		size = '';

	const state = bindSelection(signal, (key) => {
		if (key === 'exterior') {
			film?.paint(state.exterior);
			pail.shade(state.exterior);
		}
		if (key === 'interior') film?.room(state.interior);
		if (key === 'silk') {
			film?.finish(state.silk);
			pail.finish(state.silk);
			document.dispatchEvent(new CustomEvent('velox:finish', { detail: state.silk ? 'silk' : 'matt' }));
		}
		requestDraw();
	});
	const pail = createPail(signal, slow, { shade: state.exterior, silk: state.silk });

	function setLight(next: Light) {
		preview = next;
		document.querySelectorAll<HTMLButtonElement>('button[data-light]').forEach((b) => {
			b.ariaPressed = String(b.dataset.light === next);
		});
		requestDraw();
	}

	function fit() {
		// Resizing clears the canvas, so only do it when something changed.
		const next = [innerWidth, stage.clientHeight, ratio].join();
		if (!film || next === size) return;
		size = next;
		film.size(innerWidth, stage.clientHeight, ratio);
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
		if (slow) t.set(target.t);
		else t.step(target.t, dt);
		if (preview !== 'day' && Math.floor(target.t) !== 3) setLight('day');
		if (!slow && raw > 0 && raw < 200 && ratio > 0.7) {
			elapsed += raw;
			if (++samples === 40) {
				if (elapsed / samples > 25) {
					ratio = Math.max(0.7, ratio * 0.8);
					fit();
				}
				samples = elapsed = 0;
			}
		}
		// Draw last: a change of size above would otherwise show a blank frame.
		film.draw(slow ? mark(t.value) : t.value, dt, light[preview]);
		stage.classList.add('on');
		if (slow) return;
		requestDraw();
	}

	// Without WebGL, dissolve from one photograph to the next.
	function showStill(chapter: number) {
		shown = chapter;
		const image = new Image();
		image.onload = () => {
			if (shown !== chapter || film || signal.aborted) return;
			const layer = document.createElement('div');
			layer.className = 'still';
			layer.style.backgroundImage = `url("${image.src}")`;
			canvas.before(layer);
			const settle = () => {
				stage.style.backgroundImage = layer.style.backgroundImage;
				layer.remove();
			};
			if (slow) settle();
			else layer.animate({ opacity: [0, 1] }, { duration: 700, easing: 'ease' }).finished.then(settle, settle);
		};
		image.src = `${base}stills/still${chapter}.jpg`;
	}

	function update() {
		target = scroll.update(scrollY);
		pail.update(target.t);
		if (!film && shown !== target.chapter) showStill(target.chapter);
		requestDraw();
	}
	function resize() {
		scroll.measure();
		pail.measure();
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
		t.set(target.t);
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
