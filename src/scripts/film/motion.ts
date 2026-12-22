export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const smooth = (a: number, b: number, x: number) => {
	// a may be larger than b, which turns the ramp around.
	const f = clamp((x - a) / (b - a));
	return f * f * (3 - 2 * f);
};

/** A smooth curve through rising points: no overshoot, and no sudden change of speed at a point. */
export function curve(points: [x: number, y: number][]) {
	const last = points.length - 1;
	const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / Math.max(1, x - points[i][0]));
	const speed = points.map((_, i) => {
		const a = slopes[Math.max(0, i - 1)],
			b = slopes[Math.min(last - 1, i)];
		return Math.min((a + b) / 2, 3 * Math.min(a, b));
	});
	return (x: number) => {
		if (x <= points[0][0]) return points[0][1];
		if (x >= points[last][0]) return points[last][1];
		let i = 0;
		while (x >= points[i + 1][0]) i++;
		const [x0, y0] = points[i],
			[x1, y1] = points[i + 1];
		const d = x1 - x0,
			f = (x - x0) / d,
			f2 = f * f,
			f3 = f2 * f;
		return (
			(2 * f3 - 3 * f2 + 1) * y0 +
			(f3 - 2 * f2 + f) * d * speed[i] +
			(3 * f2 - 2 * f3) * y1 +
			(f3 - f2) * d * speed[i + 1]
		);
	};
}

/** Critically damped spring: eases in and out of every move and can be redirected at any moment. */
export class Spring {
	speed = 0;
	value: number;
	rate: number;
	rest: number;
	constructor(value: number, rate: number, rest = 0.001) {
		this.value = value;
		this.rate = rate;
		this.rest = rest;
	}
	/** Moves towards the goal and returns true once it has settled there. */
	step(goal: number, dt: number) {
		const off = this.value - goal,
			push = (this.speed + this.rate * off) * dt,
			decay = Math.exp(-this.rate * dt);
		this.value = goal + (off + push) * decay;
		this.speed = (this.speed - this.rate * push) * decay;
		if (Math.abs(this.value - goal) > this.rest || Math.abs(this.speed) > this.rest * this.rate) return false;
		this.set(goal);
		return true;
	}
	set(value: number) {
		this.value = value;
		this.speed = 0;
	}
}
