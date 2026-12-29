<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { Lang } from '../../i18n';
	import type { sliderSound } from './slider-sound';
	import { fromKey, limit, splitAmount } from './split-slider';
	let {
		locale,
		autoplay,
		label,
		kind,
		value = $bindable(),
		muted,
		sound,
		volume,
	}: {
		locale: Lang;
		autoplay: boolean;
		label: string;
		kind: 'volume' | 'brightness' | 'vibration';
		value: number;
		muted: boolean;
		sound: ReturnType<typeof sliderSound>;
		volume: number;
	} = $props();

	const offset = { volume: 0.275, brightness: 1.97, vibration: 3.51 };
	function tick(isRelease = false) {
		if (!muted) sound.tick(kind === 'volume' ? value : volume, isRelease, value);
	}
	let control: HTMLDivElement;
	let width = $state(0),
		height = $state(0),
		labelWidth = $state(0),
		numberWidth = $state(0);
	let position = $state(untrack(() => value)),
		stretch = $state(0);
	let vibrating = $state(false);
	let endPulse: ReturnType<typeof setTimeout>;
	let pointer = $state<number>();
	let frame = 0;
	const amount = $derived(autoplay ? Math.round(position) : value);
	const percent = $derived(locale === 'tr' ? '%' + amount : amount + '%');
	const inset = $derived(height * 0.18);
	const x = $derived(inset + ((width - inset * 2) * position) / 100);
	const padding = $derived(height * 0.33);
	const split = $derived(
		height
			? Math.max(
					splitAmount(x, padding, padding + labelWidth, height * 0.25),
					splitAmount(x, width - padding - numberWidth, width - padding, height * 0.25),
				)
			: 0,
	);
	const edge = $derived(x + inset);
	function setValue(next: number) {
		const clamped = limit(Math.round(next));
		if (clamped === value) return;
		value = clamped;
		if (kind === 'vibration') {
			vibrating = true;
			clearTimeout(endPulse);
			endPulse = setTimeout(() => {
				vibrating = false;
			}, 210);
		}
		tick();
		if (frame) return;
		if (prefersReducedMotion.current) {
			position = value;
			return;
		}
		let last = performance.now();
		function follow(now: number) {
			const dt = Math.max(0, now - last);
			last = now;
			position += (value - position) * (1 - Math.exp(-dt / (pointer === undefined ? 54 : 28)));
			if (Math.abs(value - position) < 0.015) {
				position = value;
				frame = 0;
			} else frame = requestAnimationFrame(follow);
		}
		frame = requestAnimationFrame(follow);
	}
	function slide(e: PointerEvent) {
		if (pointer !== e.pointerId) return;
		const raw = e.clientX - control.getBoundingClientRect().left;
		const excess = raw - Math.max(0, Math.min(width, raw));
		stretch = prefersReducedMotion.current ? 0 : Math.tanh(excess / 80) * 12;
		setValue((100 * (raw - inset)) / (width - 2 * inset));
	}
	function start(e: PointerEvent) {
		if (pointer !== undefined || !e.isPrimary || e.button !== 0) return;
		e.preventDefault();
		if (!muted) sound.unlock();
		pointer = e.pointerId;
		control.setPointerCapture(pointer);
		slide(e);
	}
	function stop(e: PointerEvent) {
		if (pointer !== e.pointerId) return;
		if (e.type === 'pointerup') tick(true);
		stretch = 0;
		pointer = undefined;
	}
	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const next = fromKey(e.key, value, e.shiftKey);
		if (next === undefined) return;
		e.preventDefault();
		if (!muted) sound.unlock();
		setValue(next);
	}
	function dispose() {
		clearTimeout(endPulse);
		cancelAnimationFrame(frame);
	}
	onMount(() => {
		if (autoplay) {
			const startTime = performance.now();
			function preview(now: number) {
				const phase = (now - startTime) / 1000;
				position = 50 + 44 * Math.sin(phase * 0.96 + offset[kind]);
				frame = requestAnimationFrame(preview);
			}
			frame = requestAnimationFrame(preview);
		}
		return dispose;
	});
</script>

{#snippet icon()}
	<svg
		viewBox="0 0 24 24"
		width="22"
		height="22"
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		{#if kind === 'brightness'}<circle cx="12" cy="12" r={3 + amount * 0.022} /><g
				transform={`rotate(${amount * 0.9} 12 12)`}
				>{#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}<path
						transform={`rotate(${angle} 12 12)`}
						d={`M12 5v-${1 + amount * 0.021}`}
					/>{/each}</g
			>
		{:else if kind === 'vibration'}<g class="pulse" style:--shake={amount * 0.022 + 'px'}
				><rect x="7.5" y="4" width="9" height="16" rx="2" /><path
					d="M4 8v8m16-8v8"
					opacity={0.25 + amount * 0.0075}
				/><path d="M1 10v4m22-4v4" opacity={limit((amount - 28) * 2) / 100} /></g
			>{:else}
			<path d="M3 9h4l5-4v14l-5-4H3z" />
			{#if muted || !amount}
				<path d="m16 10 5 5m0-5-5 5" />
			{:else}
				<path d="M15.7 8.7q3 3.3 0 6.6" />
				<path d="M18.6 5.6q5.5 6.4 0 12.8" opacity={limit((amount - 30) * 4) / 100} />
			{/if}
		{/if}</svg
	>
{/snippet}
{#snippet contents(isMeasured: boolean)}
	<div class="content">
		{#if isMeasured}
			<span bind:offsetWidth={labelWidth} class="label">{@render icon()}{label}</span>
			<span bind:offsetWidth={numberWidth}>{percent}</span>
		{:else}
			<span class="label">{@render icon()}{label}</span>
			<span>{percent}</span>
		{/if}
	</div>
{/snippet}
<div
	class="slider cursor-ew-resize"
	class:preview={autoplay}
	class:vibrating
	class:held={pointer !== undefined}
	bind:this={control}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="slider"
	tabindex={autoplay ? -1 : 0}
	aria-label={label}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={amount}
	aria-valuetext={percent}
	onpointerdown={start}
	onpointermove={slide}
	onpointerup={stop}
	onpointercancel={stop}
	onlostpointercapture={stop}
	onkeydown={keydown}
	style:--reach={stretch / 2 + 'px'}
	style:--wide={1 + Math.abs(stretch) / (width || 1)}
	style:--thin={1 - Math.abs(stretch) / 300}
	style:--edge={width ? edge + 'px' : amount + '%'}
	style:--handle={width ? x + 'px' : 'calc(' + amount + '% - .72em)'}
	style:--split={split}
>
	<div class="track" aria-hidden="true">
		{@render contents(true)}
		<div class="fill">{@render contents(false)}</div>
		<div class="handle"></div>
	</div>
</div>

<style>
	.slider {
		width: 100%;
		height: 4em;
		font-size: 17px;
		position: relative;
		margin: auto;
		user-select: none;
		touch-action: pan-y;
		border-radius: 1.1em;
		outline-offset: 5px;
	}
	.slider.preview {
		font-size: clamp(7px, 3.75cqw, 15px);
		pointer-events: none;
	}
	.track,
	.content,
	.fill {
		position: absolute;
		inset: 0;
		pointer-events: none;
		border-radius: inherit;
	}
	.track {
		background: color-mix(in srgb, var(--fg) 9%, var(--bg));
		color: var(--fg);
		overflow: hidden;
		transform: translateX(var(--reach)) scale(var(--wide), var(--thin));
		transition: transform 360ms cubic-bezier(0.22, 1.45, 0.42, 1);
	}
	.held .track {
		transition: none;
	}
	.content {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline: 1.32em;
		font-weight: 550;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.025em;
	}
	.label {
		display: flex;
		align-items: center;
		gap: 0.52em;
	}
	.label svg {
		width: 1.28em;
		height: 1.28em;
	}
	.fill {
		color: var(--bg);
		background: var(--ink);
		clip-path: inset(0 calc(100% - var(--edge)) 0 0 round 0 0.65em 0.65em 0);
	}
	.handle {
		position: absolute;
		left: var(--handle);
		top: 50%;
		width: 0.235em;
		height: 0;
		color: var(--bg);
		transform: translateX(-50%);
	}
	.handle::before,
	.handle::after {
		content: '';
		position: absolute;
		width: 100%;
		height: calc(0.77em - 0.535em * var(--split));
		background: currentColor;
		border-radius: 1em;
	}
	.handle::before {
		bottom: calc(0.88em * var(--split) - 0.02em);
	}
	.handle::after {
		top: calc(0.88em * var(--split) - 0.02em);
	}
	@keyframes shake {
		from {
			transform: translateX(calc(-1 * var(--shake)));
		}
		to {
			transform: translateX(var(--shake));
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.vibrating .pulse,
		.preview .pulse {
			animation: shake 65ms linear infinite alternate;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			transition: none;
		}
	}
</style>
