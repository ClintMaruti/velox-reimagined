export const chapters = [
	{
		id: 'hero',
		label: 'Bare block',
		colour: '#a39a8c',
		height: 150,
		kicker: 'Every wall has a story.',
		title: 'Paint that works as hard as you do',
		copy: 'Scroll to finish this house coat by coat, then leave it out in the weather for seven years.',
	},
	{
		id: 'skim',
		label: 'Skim coat',
		colour: '#efe9dc',
		height: 210,
		title: 'First, make it flat',
		copy: 'Skim coat fills the joints and evens the block, so the wall drinks less paint later.',
	},
	{
		id: 'seal',
		label: 'Sealer',
		colour: '#8cc63f',
		height: 180,
		product: 'acryseal',
		title: 'Then shut the water out',
		copy: 'Acryseal soaks in and seals the masonry. Rain beads on the surface and the topcoat gets a base it can hold.',
	},
	{
		id: 'colour',
		label: 'Colour',
		colour: 'var(--yellow)',
		height: 230,
		product: 'weather',
		title: 'Now pick the colour',
		copy: 'Every shade here is on the Velox chart. Tap one and the house gets repainted.',
	},
	{
		id: 'years',
		label: 'Seven years',
		colour: 'var(--red)',
		height: 480,
		title: 'Year 1',
		// Illustration copy for the end of the time-lapse, not a guarantee claim.
		closing: 'Seven years later. Still your colour.',
		// TODO(client): Confirm the terms behind the up to 7 years guarantee.
		copy: 'Weather Guard is labelled with an up to 7 years guarantee. This is an illustration on an AI-generated house, not a test result.',
	},
	{
		id: 'inside',
		label: 'Inside',
		colour: 'var(--green)',
		height: 300,
		product: 'silk',
		title: 'Come inside',
		copy: 'Silk catches the lamp and wipes clean. Matt stays quiet and hides the bumps. Switch between them and watch the wall.',
	},
];

// One line per year of the time-lapse in the years chapter.
export const weather = [
	'Full equatorial sun',
	'The clouds roll in',
	'The long rains',
	'Dry heat, every afternoon',
	'Another sunset',
	'Another night',
	'Morning. Same wall, same colour',
];
