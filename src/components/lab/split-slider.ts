export const limit = (value: number) => Math.min(100, Math.max(0, value));
export function splitAmount(x: number, start: number, end: number, margin: number) {
	const t = Math.max(0, 1 - Math.max(0, start - x, x - end) / margin);
	return t * t * (3 - 2 * t);
}
export function fromKey(key: string, value: number, isShift: boolean) {
	const step = isShift ? 10 : 1;
	switch (key) {
		case 'Home': {
			return 0;
		}
		case 'End': {
			return 100;
		}
		case 'PageUp': {
			return limit(value + 10);
		}
		case 'PageDown': {
			return limit(value - 10);
		}
		case 'ArrowLeft':
		case 'ArrowDown': {
			return limit(value - step);
		}
		case 'ArrowRight':
		case 'ArrowUp': {
			return limit(value + step);
		}
	}
}
