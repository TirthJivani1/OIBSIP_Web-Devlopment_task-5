const temperatureInput = document.getElementById('temperatureInput');
const typeSelect = document.getElementById('typeSelect');
const converterForm = document.getElementById('converterForm');
const resultCard = document.getElementById('resultCard');
const resultContent = document.getElementById('resultContent');
const errorMessage = document.getElementById('errorMessage');
const resetBtn = document.getElementById('resetBtn');
const copyBtn = document.getElementById('copyBtn');
const themeToggle = document.getElementById('themeToggle');
const liveConvert = document.getElementById('liveConvert');
const historyList = document.getElementById('historyList');

const HISTORY_KEY = 'temperature-converter-history';
const THEME_KEY = 'temperature-converter-theme';
const MAX_HISTORY_ITEMS = 5;

let history = loadHistory();
let currentResultText = '';

initializeApp();

function initializeApp() {
  applySavedTheme();
  renderHistory();
  bindEvents();
}

function bindEvents() {
  converterForm.addEventListener('submit', handleConvert);
  resetBtn.addEventListener('click', clearFields);
  copyBtn.addEventListener('click', copyResultToClipboard);
  themeToggle.addEventListener('click', toggleTheme);
  temperatureInput.addEventListener('input', handleLiveInput);
  typeSelect.addEventListener('change', handleLiveInput);
  liveConvert.addEventListener('change', handleLiveInput);
  temperatureInput.addEventListener('keydown', preventInvalidKeys);
  temperatureInput.addEventListener('paste', sanitizePastedValue);
}

function handleConvert(event) {
  event.preventDefault();
  const temperature = validateInput();
  if (temperature === null) {
    return;
  }

  const scale = typeSelect.value;
  const result = convertTemperature(temperature, scale);
  displayResult({ temperature, scale, result });
  saveHistory({ temperature, scale, result });
}

function handleLiveInput() {
  if (!liveConvert.checked) {
    return;
  }

  const temperature = validateInput(true);
  if (temperature === null) {
    return;
  }

  const scale = typeSelect.value;
  const result = convertTemperature(temperature, scale);
  displayResult({ temperature, scale, result, isLive: true });
}

function validateInput(silent = false) {
  const rawValue = temperatureInput.value.trim();

  if (rawValue === '') {
    if (!silent) {
      showError('Please enter a valid temperature.');
    }
    return null;
  }

  if (!/^(?:\d+\.\d+|\d+|\.\d+)$/.test(rawValue)) {
    if (!silent) {
      showError('Please enter a valid temperature.');
    }
    return null;
  }

  const temperature = Number(rawValue);
  if (!Number.isFinite(temperature) || temperature < 0) {
    if (!silent) {
      showError('Please enter a valid temperature.');
    }
    return null;
  }

  clearError();
  return temperature;
}

function convertTemperature(value, scale) {
  if (scale === 'celsius') {
    const fahrenheit = (value * 9) / 5 + 32;
    const kelvin = value + 273.15;
    return {
      inputLabel: `${formatNumber(value)} °C`,
      outputs: [
        { label: 'Fahrenheit', value: `${formatNumber(fahrenheit)} °F` },
        { label: 'Kelvin', value: `${formatNumber(kelvin)} K` },
      ],
    };
  }

  if (scale === 'fahrenheit') {
    const celsius = ((value - 32) * 5) / 9;
    const kelvin = celsius + 273.15;
    return {
      inputLabel: `${formatNumber(value)} °F`,
      outputs: [
        { label: 'Celsius', value: `${formatNumber(celsius)} °C` },
        { label: 'Kelvin', value: `${formatNumber(kelvin)} K` },
      ],
    };
  }

  const celsius = value - 273.15;
  const fahrenheit = (celsius * 9) / 5 + 32;
  return {
    inputLabel: `${formatNumber(value)} K`,
    outputs: [
      { label: 'Celsius', value: `${formatNumber(celsius)} °C` },
      { label: 'Fahrenheit', value: `${formatNumber(fahrenheit)} °F` },
    ],
  };
}

function displayResult({ temperature, scale, result, isLive = false }) {
  const scaleName = getScaleLabel(scale);
  const heading = isLive ? 'Live result' : 'Converted result';

  currentResultText = [
    `${formatNumber(temperature)} ${scaleName}`,
    ...result.outputs.map((item) => item.value),
  ].join('\n');

  resultContent.classList.remove('empty-state');
  resultContent.innerHTML = `
    <div class="result-line">
      <strong>${heading}</strong>
      <div class="result-value">${result.inputLabel}</div>
    </div>
    ${result.outputs
      .map(
        (item) => `
          <div class="result-line">
            <strong>${item.label}</strong>
            <div class="result-value">${item.value}</div>
          </div>
        `,
      )
      .join('')}
  `;

  resultCard.classList.add('is-highlighted');
  copyBtn.disabled = false;
  clearTimeout(displayResult.highlightTimer);
  displayResult.highlightTimer = setTimeout(() => {
    resultCard.classList.remove('is-highlighted');
  }, 1200);
}

function clearFields() {
  temperatureInput.value = '';
  typeSelect.value = 'celsius';
  liveConvert.checked = false;
  currentResultText = '';
  clearError();
  copyBtn.disabled = true;
  resultCard.classList.remove('is-highlighted');
  resultContent.classList.add('empty-state');
  resultContent.innerHTML = '<p>Enter a temperature and convert to see the result here.</p>';
}

function saveHistory(entry) {
  const item = {
    id: Date.now(),
    timestamp: new Date().toLocaleString(),
    original: `${formatNumber(entry.temperature)} ${getScaleLabel(entry.scale)}`,
    values: entry.result.outputs.map((resultItem) => resultItem.value),
  };

  history = [item, ...history].slice(0, MAX_HISTORY_ITEMS);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  if (history.length === 0) {
    historyList.innerHTML = '<li class="history-item"><strong>No conversions yet</strong><small>Your last five conversions will appear here.</small></li>';
    return;
  }

  historyList.innerHTML = history
    .map(
      (item) => `
        <li class="history-item">
          <strong>${item.original}</strong>
          <span>${item.values.join(' • ')}</span>
          <small>${item.timestamp}</small>
        </li>
      `,
    )
    .join('');
}

function clearError() {
  errorMessage.textContent = '';
  temperatureInput.removeAttribute('aria-invalid');
}

function showError(message) {
  errorMessage.textContent = message;
  temperatureInput.setAttribute('aria-invalid', 'true');
}

function formatNumber(value) {
  return Number(value).toFixed(2);
}

function getScaleLabel(scale) {
  switch (scale) {
    case 'fahrenheit':
      return 'Fahrenheit';
    case 'kelvin':
      return 'Kelvin';
    default:
      return 'Celsius';
  }
}

function preventInvalidKeys(event) {
  const blockedKeys = ['e', 'E', '+', '-'];
  if (blockedKeys.includes(event.key)) {
    event.preventDefault();
  }
}

function sanitizePastedValue(event) {
  const text = (event.clipboardData || window.clipboardData).getData('text');
  if (!/^(?:\d+\.\d+|\d+|\.\d+)$/.test(text.trim())) {
    event.preventDefault();
  }
}

async function copyResultToClipboard() {
  if (!currentResultText) {
    return;
  }

  try {
    await navigator.clipboard.writeText(currentResultText);
    const originalLabel = copyBtn.textContent;
    copyBtn.textContent = 'Copied';
    setTimeout(() => {
      copyBtn.textContent = originalLabel;
    }, 1200);
  } catch {
    showError('Copy failed. Please try again.');
  }
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const nextTheme = isDark ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', nextTheme);
  themeToggle.setAttribute('aria-pressed', String(!isDark));
  localStorage.setItem(THEME_KEY, nextTheme);
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = savedTheme || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
}

function loadHistory() {
  try {
    const storedHistory = localStorage.getItem(HISTORY_KEY);
    return storedHistory ? JSON.parse(storedHistory) : [];
  } catch {
    return [];
  }
}
