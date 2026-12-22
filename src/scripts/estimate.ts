export const price = (amount: number) => `KSh ${amount.toLocaleString('en-KE')}`;

type Paint = { price4L: number; price20L: number; coverageM2PerLitre: number };

export function estimate(paint: Paint, area: number, coats: number) {
	if (!(area > 0 && coats > 0)) {
		return { litres: '0 L', buy: 'Enter a wall area and at least one coat.', how: '' };
	}
	const coverage = paint.coverageM2PerLitre;
	const litres = (area * coats * 11) / (10 * coverage);
	const units = Math.ceil(litres / 4);
	// Five small pails and one large pail cover the same area. Only the
	// remainder can make buying one extra large pail worth the overage.
	let large = paint.price20L < 5 * paint.price4L ? Math.floor(units / 5) : 0;
	let small = units - large * 5;
	if (small < 5 && small * paint.price4L > paint.price20L) {
		large++;
		small = 0;
	}
	const total = large * paint.price20L + small * paint.price4L;
	const pails = [large && `${large} × 20 L`, small && `${small} × 4 L`].filter(Boolean).join(' and ');
	return {
		litres: `${Math.ceil(litres).toLocaleString('en-KE')} L`,
		buy: `Buy ${pails}, about ${price(total)}`,
		how: `Worked out at ${coverage} m² per litre per coat, plus 10% for waste. Rough or bare walls take more.`,
	};
}
