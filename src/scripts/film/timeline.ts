import { weather } from '../../data/chapters';
import { clamp, curve, smooth } from './motion';

const landing = [0, 0.9, 0.75, 1, 0.05, 1.5];

/** Scroll position to film time, without a change of pace where chapters meet. */
export function filmTime(tops: number[]) {
	const points = tops.map((top, i): [number, number] => [top, i]);
	// Keep the title pinned through the night before the move indoors.
	points.splice(5, 0, [tops[4] + (tops[5] - tops[4]) * 0.76, 4.95]);
	return curve(points);
}

// Where each of the seven years ends, as a share of the years chapter.
const yearEnds = [0.17, 0.31, 0.5, 0.615, 0.72, 0.9];
// One settled frame per year, for reduced motion and the light preview.
export const yearMarks = [4.08, 4.23, 4.4, 4.57, 4.67, 4.82, 5];
const yearOf = (t: number) => {
	const k = clamp(t - 4, 0, 0.999);
	const i = yearEnds.findIndex((end) => k < end);
	return i < 0 ? 7 : i + 1;
};

export function mark(t: number) {
	return [0, 1.4, 2.4, 3.7, yearMarks[yearOf(t) - 1], 5.95][Math.min(5, Math.floor(t))];
}

export function timeline(signal: AbortSignal) {
	const sections = Array.from(document.querySelectorAll<HTMLElement>('#film section'));
	const gauge = document.getElementById('gauge')!;
	const links = gauge.querySelectorAll('a');
	const header = document.getElementById('top')!;
	const range = document.getElementById('range')!;
	const years = document.getElementById('years')!;
	const pins = sections.map((section) => section.querySelector<HTMLElement>('.pin')!);
	const scrims = document.querySelectorAll<HTMLElement>('#stage [data-scrim]');
	const said = document.getElementById('yw')!;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let tops: number[],
		stops: number[],
		timeAt: (y: number) => number,
		end: number,
		year = 1;

	function measure() {
		tops = sections.map((section) => section.offsetTop);
		end = range.offsetTop;
		tops.push(end - innerHeight * 0.9);
		timeAt = filmTime(tops);
		// Where each chapter's text starts to scroll away.
		stops = sections.map((section, i) => section.offsetTop + section.offsetHeight - Math.max(innerHeight, pins[i].offsetHeight));
	}
	measure();
	document.addEventListener(
		'click',
		(event) => {
			if (
				!(event.target instanceof Element) ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.altKey
			)
				return;
			const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
			if (!link) return;
			const i = sections.findIndex((section) => section.id === link.hash.slice(1));
			if (i < 0) return;
			event.preventDefault();
			const { offsetTop, offsetHeight } = sections[i];
			window.scrollTo({
				top: offsetTop + Math.min(0.5 * offsetHeight, offsetHeight - innerHeight) * landing[i],
			});
		},
		{ signal },
	);

	// Text dissolves between chapters, and the shade behind it blends in place on the picture.
	function dissolve(y: number) {
		const shade: Record<string, number> = { hero: 0, text: 0, years: 0 };
		sections.forEach((section, i) => {
			const coming = i ? (tops[i] - y) / innerHeight : 0;
			const going = (y - stops[i]) / innerHeight;
			pins[i].style.opacity = (smooth(0.46, 0.1, coming) * smooth(0.5, 0.08, going)).toFixed(3);
			const kind = section.id in shade ? section.id : 'text';
			shade[kind] += smooth(0.85, 0.15, coming) * (i < 5 ? smooth(0.85, 0.15, going) : 1);
		});
		scrims.forEach((scrim) => (scrim.style.opacity = clamp(shade[scrim.dataset.scrim!]).toFixed(3)));
	}

	function update(y: number) {
		const t = timeAt(y);
		dissolve(y);
		const chapter = Math.min(5, Math.floor(t));
		links.forEach((link, i) => {
			const progress = clamp(t - i + (i ? 0 : 0.2));
			link.style.setProperty('--progress', `${(progress * 100).toFixed(1)}%`);
			if (chapter === i) link.setAttribute('aria-current', 'step');
			else link.removeAttribute('aria-current');
		});
		gauge.classList.toggle('off', y > end - innerHeight * 0.6);
		header.classList.toggle('solid', y > end - 70);
		const next = yearOf(t);
		if (year !== next) {
			year = next;
			document.getElementById('yn')!.textContent = String(year);
			said.textContent = weather[year - 1];
			if (!still) said.animate({ opacity: [0, 1], translate: ['0 8px', '0 0'] }, { duration: 420, easing: 'ease-out' });
			years.dataset.year = String(year);
		}
		return { t, chapter, visible: y < end };
	}
	return { measure, update };
}
