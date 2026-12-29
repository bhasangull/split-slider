import assert from 'node:assert/strict';
import test from 'node:test';
import { fromKey, limit, splitAmount } from '../src/components/lab/split-slider.ts';

const split = (x) => splitAmount(x, 20, 80, 10);

test('The handle separates before text and rejoins smoothly on either side', () => {
	assert.deepEqual(
		[0, 10, 15, 20, 45, 80, 85, 90, 100].map((x) => split(x)),
		[0, 0, 0.5, 1, 1, 1, 0.5, 0, 0],
	);
});

test('Slider keyboard steps and endpoints stay in range', () => {
	assert.equal(fromKey('Home', 62, false), 0);
	assert.equal(fromKey('End', 62, false), 100);
	assert.equal(fromKey('ArrowLeft', 62, false), 61);
	assert.equal(fromKey('ArrowUp', 62, true), 72);
	assert.equal(fromKey('PageDown', 3, false), 0);
	assert.equal(fromKey('PageUp', 92, false), 100);
	assert.equal(fromKey('Tab', 60, false), undefined);
	assert.equal(limit(-2), 0);
	assert.equal(limit(105), 100);
});
