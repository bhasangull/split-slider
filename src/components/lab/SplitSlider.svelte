<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { type Lang, useTranslations } from '../../i18n';
	import { sliderSound } from './slider-sound';
	import { fromKey, limit, splitAmount } from './split-slider';
	let { locale, autoplay = false }: { locale: Lang; autoplay?: boolean } = $props();
	const t = $derived(useTranslations(locale));
	const sound = sliderSound();
	let control: HTMLDivElement;
	let width = $state(0),
		height = $state(0),
		labelWidth = $state(0),
		numberWidth = $state(0);
	let value = $state(62),
		position = $state(62),
		stretch = $state(0),
		muted = $state(false);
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
		if (!muted) sound.tick(value);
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
		if (!muted && e.type === 'pointerup') sound.tick(value, true);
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
		cancelAnimationFrame(frame);
		sound.dispose();
	}
	onMount(() => {
		if (autoplay) {
			const startTime = performance.now();
			function preview(now: number) {
				const phase = (now - startTime) / 1000;
				position = 50 + 44 * Math.sin(phase * 1.24 + 0.275);
				frame = requestAnimationFrame(preview);
			}
			frame = requestAnimationFrame(preview);
		}
		return dispose;
	});
</script>

{#snippet speaker()}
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
		<path d="M3 9h4l5-4v14l-5-4H3z" />
		{#if muted || !amount}
			<path d="m16 10 5 5m0-5-5 5" />
		{:else}
			<path d="M15.7 8.7q3 3.3 0 6.6" />
			<path d="M18.6 5.6q5.5 6.4 0 12.8" opacity={limit((amount - 30) * 4) / 100} />
		{/if}
	</svg>
{/snippet}
{#snippet contents(isMeasured: boolean)}
	<div class="content">
		{#if isMeasured}
			<span bind:offsetWidth={labelWidth} class="label"
				>{@render speaker()}{t('lab.slider.volume')}</span
			>
			<span bind:offsetWidth={numberWidth}>{percent}</span>
		{:else}
			<span class="label">{@render speaker()}{t('lab.slider.volume')}</span>
			<span>{percent}</span>
		{/if}
	</div>
{/snippet}
<div
	class="slider cursor-ew-resize"
	class:preview={autoplay}
	class:held={pointer !== undefined}
	bind:this={control}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="slider"
	tabindex={autoplay ? -1 : 0}
	aria-label={t('lab.slider.volume')}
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
	style:--edge={width ? edge + 'px' : '62%'}
	style:--handle={width ? x + 'px' : 'calc(62% - .72em)'}
	style:--split={split}
>
	<div class="track" aria-hidden="true">
		{@render contents(true)}
		<div class="fill">{@render contents(false)}</div>
		<div class="handle"></div>
	</div>
</div>
{#if !autoplay}
	<button
		type="button"
		class="sound"
		aria-label={t('lab.slider.ticks')}
		aria-pressed={!muted}
		onclick={(event) => {
			if (event.detail) event.currentTarget.blur();
			muted = !muted;
			if (!muted) {
				sound.unlock();
				sound.tick(value, true);
			}
		}}
	>
		<svg
			viewBox="0 0 24 24"
			width="20"
			height="20"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M3 9h4l5-4v14l-5-4H3z" />
			{#if muted}<path d="m16 10 5 5m0-5-5 5" />{:else}<path d="M15 9q3 3 0 6m3-9q6 6 0 12" />{/if}
		</svg>
	</button>
{/if}

<style>
	.slider {
		width: min(100%, 408px);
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
		width: 82%;
		font-size: clamp(9px, 3.9cqw, 15px);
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
		background: var(--fg);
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
	.sound {
		position: absolute;
		top: 0.25rem;
		right: 0;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		background: none;
		color: var(--muted);
		border-radius: 50%;
	}
	.sound:hover,
	.sound:focus-visible {
		color: var(--fg);
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			transition: none;
		}
	}
</style>
