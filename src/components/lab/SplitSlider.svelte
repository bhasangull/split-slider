<script lang="ts">
	import { onDestroy } from 'svelte';
	import { type Lang, useTranslations } from '../../i18n';
	import { sliderSound } from './slider-sound';
	import SplitTrack from './SplitTrack.svelte';
	let { locale, autoplay = false }: { locale: Lang; autoplay?: boolean } = $props();
	const t = $derived(useTranslations(locale));
	const sound = sliderSound();
	let muted = $state(false);
	let volume = $state(62),
		brightness = $state(83),
		vibration = $state(34);
	onDestroy(sound.dispose);
</script>

<div class="stack" class:preview={autoplay} style:--light={74 + brightness * 0.26 + '%'}>
	<SplitTrack
		kind="volume"
		label={t('lab.slider.volume')}
		{locale}
		{autoplay}
		{muted}
		{sound}
		{volume}
		bind:value={volume}
	/>
	<SplitTrack
		kind="brightness"
		label={t('lab.slider.brightness')}
		{locale}
		{autoplay}
		{muted}
		{sound}
		{volume}
		bind:value={brightness}
	/>
	<SplitTrack
		kind="vibration"
		label={t('lab.slider.vibration')}
		{locale}
		{autoplay}
		{muted}
		{sound}
		{volume}
		bind:value={vibration}
	/>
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
				sound.tick(volume, true);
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
	.stack {
		display: grid;
		gap: 14px;
		width: min(100%, 408px);
		margin: auto;
		--ink: color-mix(in srgb, var(--fg) var(--light), var(--bg));
	}
	.stack.preview {
		width: 82%;
		gap: 3.6cqw;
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
</style>
