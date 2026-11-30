/* =========================================================
   Calculateur de moyenne OFPPT
   JavaScript pur — aucune dépendance
   ========================================================= */
'use strict';

/* ---------- Configuration ---------- */
const NOTE_MIN = 0;
const NOTE_MAX = 20;
const DEFAULT_SETTINGS = { poidsCC: 40, poidsEFM: 60, seuil: 10 };

/* ---------- État de l'application ---------- */
const state = {
  modules: [],
  settings: { ...DEFAULT_SETTINGS },
  editingId: null,
};

/* ---------- Raccourci de sélection ---------- */
const $ = (selector) => document.querySelector(selector);

/* ---------- Utilitaires ---------- */
// Convertit un texte en nombre (accepte la virgule française). Vide → null.
function parseNumber(value) {
  const text = String(value).trim().replace(',', '.');
  if (text === '') return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : NaN;
}

// Lit un <input type="number"> en détectant les saisies invalides.
function readNumberInput(input) {
  if (input.validity.badInput) return NaN;
  return parseNumber(input.value);
}

const formatNumber = (value) =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatShort = (value) => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/* ---------- Pondération ---------- */
const settingsForm = $('#settings-form');
const settingsInputs = {
  poidsCC: $('#poids-cc'),
  poidsEFM: $('#poids-efm'),
  seuil: $('#seuil'),
};
const settingsError = $('#settings-error');
const splitCC = $('#split-cc');
const splitEFM = $('#split-efm');
const splitLabelCC = $('#split-label-cc');
const splitLabelEFM = $('#split-label-efm');
const presetButtons = document.querySelectorAll('[data-preset-cc]');

// Retourne un message d'erreur, ou une chaîne vide si les réglages sont valides.
function validateSettings({ poidsCC, poidsEFM, seuil }) {
  const poidsValides = [poidsCC, poidsEFM].every((poids) => Number.isFinite(poids) && poids >= 0);
  if (!poidsValides) return 'Les poids doivent être des nombres positifs.';
  if (poidsCC + poidsEFM <= 0) return 'Au moins un des deux poids doit être supérieur à 0.';
  if (!Number.isFinite(seuil) || seuil < NOTE_MIN || seuil > NOTE_MAX) {
    return 'La moyenne de validation doit être comprise entre 0 et 20.';
  }
  return '';
}

function updateSplit() {
  const { poidsCC, poidsEFM } = state.settings;
  const partCC = (poidsCC / (poidsCC + poidsEFM)) * 100;
  const partEFM = 100 - partCC;
  const percent = (value) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

  splitCC.style.width = `${partCC}%`;
  splitEFM.style.width = `${partEFM}%`;
  splitLabelCC.textContent = `CC ${percent(partCC)} %`;
  splitLabelEFM.textContent = `EFM ${percent(partEFM)} %`;

  presetButtons.forEach((button) => {
    const cc = Number(button.dataset.presetCc);
    const efm = Number(button.dataset.presetEfm);
    const isActive = Math.abs((cc / (cc + efm)) * 100 - partCC) < 0.01;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
}

function syncSettingsInputs() {
  settingsInputs.poidsCC.value = state.settings.poidsCC;
  settingsInputs.poidsEFM.value = state.settings.poidsEFM;
  settingsInputs.seuil.value = state.settings.seuil;
}

function handleSettingsInput() {
  const settings = {
    poidsCC: readNumberInput(settingsInputs.poidsCC),
    poidsEFM: readNumberInput(settingsInputs.poidsEFM),
    seuil: readNumberInput(settingsInputs.seuil),
  };
  const error = validateSettings(settings);
  settingsError.textContent = error;
  settingsError.hidden = !error;
  if (error) return; // on garde les derniers réglages valides

  state.settings = settings;
  updateSplit();
}

settingsForm.addEventListener('input', handleSettingsInput);
settingsForm.addEventListener('submit', (event) => event.preventDefault());

presetButtons.forEach((button) => {
  button.addEventListener('click', () => {
    settingsInputs.poidsCC.value = button.dataset.presetCc;
    settingsInputs.poidsEFM.value = button.dataset.presetEfm;
    handleSettingsInput();
  });
});

/* ---------- Formulaire d'ajout ---------- */
const moduleForm = $('#module-form');
const fields = {
  nom: $('#nom'),
  coef: $('#coef'),
  cc: $('#cc'),
  efm: $('#efm'),
};
const formError = $('#form-error');

const isValidNote = (note) => Number.isFinite(note) && note >= NOTE_MIN && note <= NOTE_MAX;

// Récupère les valeurs saisies. Les notes de CC sont séparées par « ; », espace ou « / ».
function readForm() {
  return {
    nom: fields.nom.value.trim(),
    coef: readNumberInput(fields.coef),
    cc: fields.cc.value.split(/[;\s/]+/).filter(Boolean).map(parseNumber),
    efm: readNumberInput(fields.efm), // null si l'EFM n'est pas encore passé
  };
}

// Retourne la liste des erreurs : [{ field, message }]
function validateModule({ nom, coef, cc, efm }) {
  const errors = [];
  if (!nom) {
    errors.push({ field: 'nom', message: 'Donne un nom au module.' });
  }
  if (!Number.isFinite(coef) || coef <= 0) {
    errors.push({ field: 'coef', message: 'Le coefficient doit être un nombre supérieur à 0.' });
  }
  if (cc.length === 0) {
    errors.push({ field: 'cc', message: 'Saisis au moins une note de contrôle continu.' });
  } else if (!cc.every(isValidNote)) {
    errors.push({ field: 'cc', message: 'Chaque note de contrôle continu doit être comprise entre 0 et 20.' });
  }
  if (efm !== null && !isValidNote(efm)) {
    errors.push({ field: 'efm', message: "La note d'EFM doit être comprise entre 0 et 20." });
  }
  return errors;
}

function clearErrors() {
  formError.replaceChildren();
  formError.hidden = true;
  Object.values(fields).forEach((input) => input.removeAttribute('aria-invalid'));
}

function showErrors(errors) {
  clearErrors();
  const title = document.createElement('strong');
  title.textContent = 'Vérifie ta saisie :';
  const list = document.createElement('ul');

  errors.forEach(({ field, message }) => {
    const item = document.createElement('li');
    item.textContent = message;
    list.append(item);
    fields[field].setAttribute('aria-invalid', 'true');
  });

  formError.append(title, list);
  formError.hidden = false;
  fields[errors[0].field].focus();
}

function resetForm() {
  moduleForm.reset();
  clearErrors();
}

const createId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

moduleForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const data = readForm();
  const errors = validateModule(data);
  if (errors.length > 0) {
    showErrors(errors);
    return;
  }

  // Chaque module est stocké comme un objet dans le tableau state.modules
  state.modules.push({ id: createId(), ...data });
  resetForm();
  fields.nom.focus();
});

// Retire l'état d'erreur d'un champ dès que l'utilisateur le corrige
moduleForm.addEventListener('input', (event) => {
  event.target.removeAttribute('aria-invalid');
});

/* ---------- Démarrage ---------- */
function init() {
  syncSettingsInputs();
  updateSplit();
}

init();
