// i18n.js — EN/LT translations

const translations = {
  en: {
    hero_title: 'Generate <em>beautiful</em><br/>QR codes instantly',
    hero_sub: 'Custom colors, styles, and logos. Download as PNG or SVG. Free, fast, no signup.',
    section_content: '01 — Content',
    section_design: '02 — Design',
    section_link: '03 — Short Link & Tracking',
    section_preview: 'Preview',
    url_label: 'URL or text',
    style_label: 'QR style',
    style_square: 'Square',
    style_rounded: 'Rounded',
    style_dots: 'Dots',
    color_label: 'Gradient colors',
    color_from: 'From',
    color_to: 'To',
    bg_color: 'Background color',
    background: 'Background',
    logo_label: 'Logo (optional)',
    upload_prompt: 'Click to upload logo',
    short_link_desc: 'Generate a tracked short link for your QR code (counts clicks).',
    create_short_link: '⚡ Create Short Link',
    copy: 'Copy',
    tracking_active: 'Tracking active — clicks logged',
    preview_placeholder: 'Enter a URL to generate',
    download_png: '↓ PNG',
    download_svg: '↓ SVG',
    generate_qr: 'Generate QR',
    footer: 'QRPro — Fast, private QR generation. No data stored.',
    error_invalid_url: 'Please enter a valid URL or text.',
    error_too_long: 'Input too long. Max 2000 characters.',
    copied: '✓ Copied!',
    link_created: '✓ Short link created!',
    error_generic: 'Something went wrong. Try again.',
    logo_loaded: '✓ Logo loaded',
    logo_clear: '✕ Click to remove logo',
  },
  lt: {
    hero_title: 'Generuokite <em>gražius</em><br/>QR kodus akimirksniu',
    hero_sub: 'Pasirinktinos spalvos, stiliai ir logotipai. Atsisiųskite PNG arba SVG formatu. Nemokama ir greita.',
    section_content: '01 — Turinys',
    section_design: '02 — Dizainas',
    section_link: '03 — Trumpa nuoroda ir stebėjimas',
    section_preview: 'Peržiūra',
    url_label: 'URL arba tekstas',
    style_label: 'QR stilius',
    style_square: 'Kvadratinis',
    style_rounded: 'Suapvalintas',
    style_dots: 'Taškai',
    color_label: 'Gradiento spalvos',
    color_from: 'Nuo',
    color_to: 'Iki',
    bg_color: 'Fono spalva',
    background: 'Fonas',
    logo_label: 'Logotipas (neprivaloma)',
    upload_prompt: 'Spustelėkite įkelti logotipą',
    short_link_desc: 'Sugeneruokite trumpą stebimą nuorodą savo QR kodui (skaičiuoja paspaudimus).',
    create_short_link: '⚡ Sukurti trumpą nuorodą',
    copy: 'Kopijuoti',
    tracking_active: 'Stebėjimas aktyvus — paspaudimai registruojami',
    preview_placeholder: 'Įveskite URL generuoti',
    download_png: '↓ PNG',
    download_svg: '↓ SVG',
    generate_qr: 'Generuoti QR',
    footer: 'QRPro — Greitas, privatus QR generavimas. Duomenys nesaugomi.',
    error_invalid_url: 'Įveskite galiojantį URL arba tekstą.',
    error_too_long: 'Įvestis per ilga. Maks. 2000 simbolių.',
    copied: '✓ Nukopijuota!',
    link_created: '✓ Trumpa nuoroda sukurta!',
    error_generic: 'Kažkas nepavyko. Bandykite dar kartą.',
    logo_loaded: '✓ Logotipas įkeltas',
    logo_clear: '✕ Spustelėkite pašalinti logotipą',
  }
};

export class I18n {
  constructor() {
    this.lang = localStorage.getItem('qrpro_lang') ||
      (navigator.language?.startsWith('lt') ? 'lt' : 'en');
  }

  t(key) {
    return translations[this.lang]?.[key] ?? translations.en[key] ?? key;
  }

  setLang(lang) {
    this.lang = lang;
    localStorage.setItem('qrpro_lang', lang);
    this.apply();
  }

  apply() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = this.t(key);
      if (val.includes('<')) el.innerHTML = val;
      else el.textContent = val;
    });

    // Update lang buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === this.lang);
    });

    document.documentElement.lang = this.lang;
  }
}
