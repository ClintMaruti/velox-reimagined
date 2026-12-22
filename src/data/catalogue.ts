import { products } from './products.json';
import shades from './shades.json';
import site from './site.json';

const images = import.meta.glob<ImageMetadata>('../assets/velox/*.webp', {
	eager: true,
	import: 'default',
});
export const paints = products.map((product) => ({
	...product,
	pail: images[`../assets/velox/${product.image}`],
}));
export const paint = (id: string) => paints.find((product) => product.id === id)!;
export const shade = (name: string) => shades.find((item) => item.name === name)!;
export const exterior = site.exteriorPicks.map(shade);
export const interior = site.interiorPicks.map(shade);
