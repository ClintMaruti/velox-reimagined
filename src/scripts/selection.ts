import { byCode, pairsFor } from './palette';

type Selection = { exterior: string; interior: string; silk: boolean };
const FAVOURITE = 'velox:favourite';

const store = {
	get: () => {
		try {
			return localStorage.getItem(FAVOURITE);
		} catch {
			return null;
		}
	},
	set: (code: string | null) => {
		try {
			if (code) localStorage.setItem(FAVOURITE, code);
			else localStorage.removeItem(FAVOURITE);
		} catch {
			/* storage blocked: the favourite lasts for this visit only */
		}
	},
};

function foreground(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const value = parseInt(hex.slice(i, i + 2), 16) / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? 'var(--navy)' : 'white';
}

export function bindSelection(signal: AbortSignal, change: (key: keyof Selection) => void) {
	const selected = (id: string) =>
		document.querySelector<HTMLButtonElement>(`#${id} [aria-pressed=true]`)!.dataset.shade!;
	const state: Selection = {
		exterior: selected('wall'),
		interior: selected('int'),
		silk: !!document.querySelector('[data-finish="silk"][aria-pressed="true"]'),
	};
	const pick = document.getElementById('pick')!;
	const favourite = document.getElementById('fav') as HTMLButtonElement;
	const share = document.getElementById('share') as HTMLButtonElement;
	const message = document.getElementById('said')!;
	let code = document.querySelector<HTMLButtonElement>('#wall [aria-pressed=true]')!.dataset.code!;
	let saved = store.get();

	function showPairs() {
		document.getElementById('pairs')!.replaceChildren(
			...pairsFor(state.exterior).map((shade) => {
				const button = document.createElement('button');
				button.type = 'button';
				button.className = 'pair';
				button.title = shade.name;
				Object.assign(button.dataset, { shade: shade.hex, code: shade.code });
				button.style.setProperty('--c', shade.hex);
				button.textContent = shade.name;
				return button;
			}),
		);
	}
	function showFavourite() {
		favourite.ariaPressed = String(saved === code);
		favourite.lastChild!.textContent = saved === code ? 'Saved as favourite' : 'Save as favourite';
	}

	document.addEventListener(
		'click',
		(event) => {
			if (!(event.target instanceof Element)) return;
			const button = event.target.closest<HTMLButtonElement>('button[data-shade], button[data-finish]');
			if (!button || button.ariaPressed === 'true') return;
			const { finish, shade, code } = button.dataset;
			if (finish) {
				state.silk = finish === 'silk';
				document
					.querySelectorAll('button[data-finish]')
					.forEach((b) => (b.ariaPressed = String(b === button)));
				document
					.querySelectorAll<HTMLImageElement>('[data-pail]')
					.forEach((img) => (img.hidden = img.dataset.pail !== finish));
				change('silk');
				return;
			}
			const inside = !!button.closest('#int');
			const key = inside ? 'interior' : 'exterior';
			const sameColour = state[key] === shade;
			state[key] = shade!;
			const group = inside ? '#int' : ':is(#ext, #wall)';
			document.querySelectorAll<HTMLButtonElement>(`${group} button`).forEach((b) => {
				b.ariaPressed = String(b.dataset.code === code);
			});
			const label = `${button.title}, ${code}`;
			document.getElementById(inside ? 'intn' : 'extn')!.textContent = label;
			if (!inside) choose(code!, label);
			if (!sameColour) change(key);
		},
		{ signal },
	);

	function choose(next: string, label: string) {
		code = next;
		document.getElementById('pn')!.textContent = label;
		pick.style.setProperty('--pc', state.exterior);
		pick.style.setProperty('--pf', foreground(state.exterior));
		message.textContent = '';
		showPairs();
		showFavourite();
	}

	favourite.addEventListener(
		'click',
		() => {
			saved = saved === code ? null : code;
			store.set(saved);
			showFavourite();
		},
		{ signal },
	);
	share.addEventListener(
		'click',
		async () => {
			const url = `${location.href.split('#')[0]}#shade=${code}`;
			history.replaceState(history.state, '', url);
			try {
				await navigator.clipboard.writeText(url);
				message.textContent = 'Link copied. It opens on this colour.';
			} catch {
				message.textContent = 'The link to this colour is in the address bar.';
			}
		},
		{ signal },
	);

	// A shared link wins over a saved favourite.
	const wanted = byCode(location.hash.match(/^#shade=([\w-]+)/)?.[1] ?? '') ?? byCode(saved ?? '');
	queueMicrotask(() => {
		if (signal.aborted) return;
		if (wanted) document.querySelector<HTMLButtonElement>(`#wall [data-code="${wanted.code}"]`)?.click();
		showFavourite();
	});
	return state;
}
