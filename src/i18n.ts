export type Lang = 'tr' | 'en';
const labels = {
 tr: {'lab.slider.volume':'Ses','lab.slider.brightness':'Parlaklık','lab.slider.vibration':'Titreşim','lab.slider.ticks':'Sürgü sesleri'},
 en: {'lab.slider.volume':'Volume','lab.slider.brightness':'Brightness','lab.slider.vibration':'Vibration','lab.slider.ticks':'Slider sounds'}
};
export const useTranslations = (locale: Lang) => (key: keyof typeof labels.en) => labels[locale][key];
