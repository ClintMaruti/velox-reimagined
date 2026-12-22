import shades from '../data/shades.json';

export type Shade = (typeof shades)[number];

function hsl(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const max = Math.max(r, g, b),
		min = Math.min(r, g, b),
		l = (max + min) / 2,
		d = max - min;
	if (!d) return { h: 0, s: 0, l };
	const s = d / (1 - Math.abs(2 * l - 1));
	const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
	return { h: (h * 60 + 360) % 360, s, l };
}

const turn = (a: number, b: number) => {
	const d = Math.abs(a - b) % 360;
	return Math.min(d, 360 - d);
};

// Metallics and special effects read as finishes, not partner colours.
const plain = shades.filter((shade) => !/metallic|special/i.test(shade.collection));

/** Two shades from the chart that sit either side of the colour's complement. */
export function pairsFor(hex: string): Shade[] {
	const base = hsl(hex);
	const neutral = base.s < 0.14;
	const picks: Shade[] = [];
	for (const offset of [150, 210]) {
		const goal = (base.h + offset) % 360;
		let best: Shade | undefined,
			score = Infinity;
		for (const shade of plain) {
			if (shade.hex.toLowerCase() === hex.toLowerCase() || picks.includes(shade)) continue;
			const c = hsl(shade.hex);
			// Against a neutral, any clear colour works; otherwise follow the wheel.
			const s =
				(neutral ? 0 : turn(c.h, goal) / 60) +
				(c.s < 0.14 ? 1.5 : 0) +
				Math.abs(c.l - (base.l > 0.62 ? 0.45 : 0.72)) * 1.2 +
				(neutral ? Math.abs(c.s - 0.6) : 0) +
				(neutral && picks[0] ? Math.max(0, 1 - turn(c.h, hsl(picks[0].hex).h) / 90) : 0);
			if (s < score) {
				score = s;
				best = shade;
			}
		}
		if (best) picks.push(best);
	}
	return picks;
}

export const byCode = (code: string) =>
	shades.find((shade) => shade.code.toLowerCase() === code.toLowerCase());
