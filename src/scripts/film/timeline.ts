import { weather } from '../../data/chapters';

const clamp = (x: number, max = 1) => Math.min(max, Math.max(0, x));
const landing = [0, 0.9, 0.75, 1, 0.05, 1.5];

export function timeAt(y: number, tops: number[]) {
	let i = 0;
	while (i < 5 && y >= tops[i + 1]) i++;
	let f = (y - tops[i]) / (tops[i + 1] - tops[i]);
	// Keep the title pinned through the night before the move indoors.
	if (i === 4) f = f < 0.76 ? f * 1.25 : 0.95 + (f - 0.76) * 0.2083;
	return clamp(i + f, 6);
}

// Where each of the seven years ends, as a share of the years chapter.
const yearEnds = [0.17, 0.31, 0.5, 0.615, 0.72, 0.9];
// One settled frame per year, for reduced motion and the light preview.
export const yearMarks = [4.08, 4.23, 4.4, 4.57, 4.67, 4.82, 5];
const yearOf = (t: number) => {
	const k = clamp(t - 4, 0.999);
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
	let tops: number[],
		end: number,
		year = 1;

	function measure() {
		tops = sections.map((section) => section.offsetTop);
		end = range.offsetTop;
		tops.push(end - innerHeight * 0.9);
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

	function update(y: number) {
		const t = timeAt(y, tops);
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
			document.getElementById('yw')!.textContent = weather[year - 1];
			years.dataset.year = String(year);
		}
		return { t, chapter, visible: y < end };
	}
	return { measure, update };
}
