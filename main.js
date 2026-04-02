import { I18n } from './i18n.js';
import { sanitizeInput, generateQR, downloadPNG, downloadSVG } from './qr.js';

const state = {
  text: '',
  style: 'square',
  color1: '#7c6cfc',
  color2: '#fc6c8f',
  bgColor: '#ffffff',
  logoImg: null,
  generated: false,
};

const $ = id => document.getElementById(id);
const qrInput = $('qr-input');
const qrCanvas = $('qr-canvas');
const qrPlaceholder = $('qr-placeholder');
const inputError = $('input-error');
const dlPng = $('dl-png');
const dlSvg = $('dl-svg');
const generateBtn = $('generate-btn');
const uploadZone = $('upload-zone');
const logoFile = $('logo-file');
const uploadText = $('upload-text');
const createLinkBtn = $('create-link-btn');
const toast = $('toast');

const i18n = new I18n();
i18n.apply();

document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.addEventListener('click', () => i18n.setLang(btn.dataset.lang));
});

// STYLE
document.querySelectorAll('.style-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.style-opt').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    state.style = opt.dataset.style;
    if (state.generated) generate();
  });
});

// COLORS
$('color1').oninput = e => { state.color1 = e.target.value; debounce(); };
$('color2').oninput = e => { state.color2 = e.target.value; debounce(); };
$('bg-color').oninput = e => { state.bgColor = e.target.value; debounce(); };

// INPUT
qrInput.oninput = () => {
  inputError.classList.remove('show');
  debounce();
};

// LOGO
uploadZone.onclick = () => {
  if (state.logoImg) {
    state.logoImg = null;
    uploadZone.classList.remove('has-logo');
    uploadText.innerHTML = `↑ ${i18n.t('upload_prompt')}`;
    if (state.generated) generate();
  } else {
    logoFile.click();
  }
};

logoFile.onchange = e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = evt => {
    const img = new Image();
    img.onload = () => {
      state.logoImg = img;
      uploadZone.classList.add('has-logo');
      uploadText.textContent = '✓ Logo loaded';
      if (state.generated) generate();
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
};

// GENERATE
generateBtn.onclick = generate;

async function generate() {
  const { ok, error, value } = sanitizeInput(qrInput.value);

  if (!ok) {
    inputError.textContent = i18n.t(error);
    inputError.classList.add('show');
    return;
  }

  state.text = value;

  await generateQR({
    text: state.text,
    style: state.style,
    color1: state.color1,
    color2: state.color2,
    bgColor: state.bgColor,
    logoImg: state.logoImg,
    canvas: qrCanvas,
  });

  qrCanvas.style.display = 'block';
  qrPlaceholder.style.display = 'none';
  dlPng.disabled = false;
  dlSvg.disabled = false;
  state.generated = true;
}

// DEBOUNCE
let t;
function debounce() {
  clearTimeout(t);
  t = setTimeout(() => {
    if (qrInput.value.trim()) generate();
  }, 300);
}

// DOWNLOAD
dlPng.onclick = () => downloadPNG(qrCanvas);
dlSvg.onclick = () => downloadSVG(state.text, state.color1, state.color2, state.bgColor);

// DISABLE BACKEND BUTTON
createLinkBtn.onclick = () => {
  showToast("Short link not enabled", "error");
};

// TOAST
function showToast(msg, type = 'success') {
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3000);
}