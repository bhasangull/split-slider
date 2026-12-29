import {mount} from 'svelte';
import SplitSlider from './components/lab/SplitSlider.svelte';

const locale = new URLSearchParams(location.search).get('lang') === 'tr' ? 'tr' : 'en';
document.documentElement.lang = locale;
mount(SplitSlider, {target:document.getElementById('app')!,props:{locale}});

