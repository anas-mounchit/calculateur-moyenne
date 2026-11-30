/* =========================================================
   Calculateur de moyenne OFPPT
   JavaScript pur — aucune dépendance
   ========================================================= */
'use strict';

/* ---------- Configuration ---------- */
const NOTE_MIN = 0;
const NOTE_MAX = 20;
// baremeEFM : l'EFM est noté sur 40 à l'OFPPT (modifiable dans les réglages)
const DEFAULT_SETTINGS = { poidsCC: 40, poidsEFM: 60, seuil: 10, baremeEFM: 40 };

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
  baremeEFM: $('#bareme-efm'),
};
const efmScaleLabel = $('#efm-scale');
const settingsError = $('#settings-error');
const splitCC = $('#split-cc');
const splitEFM = $('#split-efm');
const splitLabelCC = $('#split-label-cc');
const splitLabelEFM = $('#split-label-efm');
const presetButtons = document.querySelectorAll('[data-preset-cc]');

// Retourne un message d'erreur, ou une chaîne vide si les réglages sont valides.
function validateSettings({ poidsCC, poidsEFM, seuil, baremeEFM }) {
  const poidsValides = [poidsCC, poidsEFM].every((poids) => Number.isFinite(poids) && poids >= 0);
  if (!poidsValides) return 'Les poids doivent être des nombres positifs.';
  if (poidsCC + poidsEFM <= 0) return 'Au moins un des deux poids doit être supérieur à 0.';
  if (!Number.isFinite(seuil) || seuil < NOTE_MIN || seuil > NOTE_MAX) {
    return 'La moyenne de validation doit être comprise entre 0 et 20.';
  }
  if (!Number.isFinite(baremeEFM) || baremeEFM <= 0) {
    return "Le barème de l'EFM doit être un nombre supérieur à 0.";
  }
  return '';
}

// Met à jour le libellé « /40 » et la limite du champ EFM
function updateEfmScale() {
  const { baremeEFM } = state.settings;
  efmScaleLabel.textContent = formatShort(baremeEFM);
  fields.efm.max = baremeEFM;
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
  settingsInputs.baremeEFM.value = state.settings.baremeEFM;
}

function handleSettingsInput() {
  const settings = {
    poidsCC: readNumberInput(settingsInputs.poidsCC),
    poidsEFM: readNumberInput(settingsInputs.poidsEFM),
    seuil: readNumberInput(settingsInputs.seuil),
    baremeEFM: readNumberInput(settingsInputs.baremeEFM),
  };
  const error = validateSettings(settings);
  settingsError.textContent = error;
  settingsError.hidden = !error;
  if (error) return; // on garde les derniers réglages valides

  state.settings = settings;
  updateSplit();
  updateEfmScale();
  render();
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
const isValidEfm = (note) => Number.isFinite(note) && note >= 0 && note <= state.settings.baremeEFM;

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
  if (efm !== null && !isValidEfm(efm)) {
    const bareme = formatShort(state.settings.baremeEFM);
    errors.push({ field: 'efm', message: `La note d'EFM doit être comprise entre 0 et ${bareme}.` });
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

  if (state.editingId) {
    // Modification : on remplace l'objet du module édité
    state.modules = state.modules.map((module) =>
      module.id === state.editingId ? { ...module, ...data } : module,
    );
    stopEdit();
  } else {
    // Ajout : chaque module est stocké comme un objet dans le tableau state.modules
    state.modules.push({ id: createId(), ...data });
    resetForm();
  }
  fields.nom.focus();
  render();
});

/* ---------- Modification d'un module ---------- */
const formCard = $('#form-card');
const formTitle = $('#form-title');
const formSubtitle = $('#form-subtitle');
const submitLabel = $('#submit-label');
const cancelButton = $('#cancel-edit');

function setFormMode(mode) {
  const isEditing = mode === 'edit';
  formCard.classList.toggle('is-editing', isEditing);
  formTitle.textContent = isEditing ? 'Modifier le module' : 'Ajouter un module';
  formSubtitle.textContent = isEditing ? 'Corrige les valeurs puis enregistre.' : "Renseigne tes notes de CC et d'EFM.";
  submitLabel.textContent = isEditing ? 'Enregistrer' : 'Ajouter le module';
  cancelButton.hidden = !isEditing;
}

function startEdit(id) {
  const module = state.modules.find((item) => item.id === id);
  if (!module) return;

  state.editingId = id;
  clearErrors();
  fields.nom.value = module.nom;
  fields.coef.value = module.coef;
  fields.cc.value = module.cc.map(formatShort).join(' ; ');
  fields.efm.value = module.efm ?? '';
  setFormMode('edit');

  formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  fields.nom.focus({ preventScroll: true });
  render();
}

function stopEdit() {
  state.editingId = null;
  resetForm();
  setFormMode('add');
}

cancelButton.addEventListener('click', () => {
  stopEdit();
  render();
});

moduleForm.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.editingId) {
    stopEdit();
    render();
  }
});

// Retire l'état d'erreur d'un champ dès que l'utilisateur le corrige
moduleForm.addEventListener('input', (event) => {
  event.target.removeAttribute('aria-invalid');
});

/* ---------- Calculs ---------- */
const average = (notes) => notes.reduce((sum, note) => sum + note, 0) / notes.length;

// Arrondi au centième supérieur (on ne veut jamais sous-estimer la note à viser)
const roundUp = (value) => Math.ceil(value * 100 - 1e-9) / 100;

/*
  Moyenne du module (sur 20) :
  (moyenne CC × poids CC + EFM ramené sur 20 × poids EFM) ÷ (poids CC + poids EFM)
*/
function computeModule(module, settings = state.settings) {
  const { poidsCC, poidsEFM, seuil, baremeEFM } = settings;
  const totalPoids = poidsCC + poidsEFM;
  const moyenneCC = average(module.cc);

  // EFM pas encore passé : on calcule la note minimale à obtenir (sur le barème de l'EFM)
  if (module.efm === null && poidsEFM > 0) {
    const neededSur20 = (seuil * totalPoids - moyenneCC * poidsCC) / poidsEFM;
    const needed = roundUp((neededSur20 * baremeEFM) / NOTE_MAX);
    return {
      moyenneCC,
      moyenne: null,
      needed,
      status: needed > baremeEFM ? 'impossible' : 'attente',
    };
  }

  const efmSur20 = ((module.efm ?? 0) * NOTE_MAX) / baremeEFM;
  const moyenne = (moyenneCC * poidsCC + efmSur20 * poidsEFM) / totalPoids;
  return {
    moyenneCC,
    moyenne,
    needed: null,
    status: moyenne + 1e-9 >= seuil ? 'valide' : 'non-valide',
  };
}

// Moyenne générale pondérée par les coefficients (modules dont l'EFM est connu)
function computeGeneral(results) {
  const evalues = results.filter(({ result }) => result.moyenne !== null);
  const coefEvalues = evalues.reduce((sum, { module }) => sum + module.coef, 0);
  const sommePonderee = evalues.reduce((sum, { module, result }) => sum + result.moyenne * module.coef, 0);

  return {
    moyenne: coefEvalues > 0 ? sommePonderee / coefEvalues : null,
    evalues: evalues.length,
    valides: results.filter(({ result }) => result.status === 'valide').length,
    enAttente: results.length - evalues.length,
    totalCoef: results.reduce((sum, { module }) => sum + module.coef, 0),
  };
}

/* ---------- Statistiques ---------- */
const stats = {
  averageCard: $('#stat-average-card'),
  average: $('#stat-average'),
  averageBar: $('#stat-average-bar'),
  averageMark: $('#stat-average-mark'),
  averageCaption: $('#stat-average-caption'),
  validated: $('#stat-validated'),
  validatedCaption: $('#stat-validated-caption'),
  pending: $('#stat-pending'),
  coef: $('#stat-coef'),
};

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

function renderStats(results) {
  const general = computeGeneral(results);
  const { seuil } = state.settings;

  stats.averageMark.style.left = `${(seuil / NOTE_MAX) * 100}%`;

  if (general.moyenne === null) {
    stats.average.textContent = '—';
    stats.averageBar.style.width = '0%';
    stats.averageCard.dataset.status = '';
    stats.averageCaption.textContent = results.length
      ? "Ajoute une note d'EFM pour la calculer"
      : 'Ajoute un module pour commencer';
  } else {
    const isOk = general.moyenne + 1e-9 >= seuil;
    stats.average.textContent = formatNumber(general.moyenne);
    stats.averageBar.style.width = `${(general.moyenne / NOTE_MAX) * 100}%`;
    stats.averageCard.dataset.status = isOk ? 'valide' : 'non-valide';
    stats.averageCaption.textContent =
      `${isOk ? 'Au-dessus' : 'En dessous'} du seuil de ${formatShort(seuil)} · ${plural(general.evalues, 'module')}`;
  }

  stats.validated.textContent = `${general.valides}/${results.length}`;
  stats.validatedCaption.textContent = `Moyenne ≥ ${formatShort(seuil)}/20`;
  stats.pending.textContent = general.enAttente;
  stats.coef.textContent = formatShort(general.totalCoef);
}

/* ---------- Affichage du tableau ---------- */
const tableBody = $('#modules-body');
const tableWrap = $('#table-wrap');
const emptyState = $('#empty-state');
const moduleCount = $('#module-count');
const clearAllButton = $('#clear-all');

const ICONS = {
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  delete: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>',
};

// Crée un élément avec une classe et un texte (textContent : protège contre l'injection HTML)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// data-label sert à afficher le nom de la colonne sur mobile
function createCell(label, content, className = '') {
  const cell = el('td', className);
  cell.dataset.label = label;
  const value = el('span', 'cell-value');
  value.append(...[].concat(content));
  cell.append(value);
  return cell;
}

function createActionButton(action, label, module) {
  const button = el('button', `icon-btn icon-btn--${action}`);
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.id = module.id;
  button.title = `${label} « ${module.nom} »`;
  button.setAttribute('aria-label', button.title);
  button.innerHTML = ICONS[action];
  button.append(el('span', 'btn-label', label));
  return button;
}

// Pastille de statut : validé, non validé, ou note à viser si l'EFM n'est pas passé
function getStatusLabel({ status, needed }) {
  const bareme = formatShort(state.settings.baremeEFM);
  switch (status) {
    case 'valide':
      return 'Validé';
    case 'non-valide':
      return 'Non validé';
    case 'attente':
      return needed <= 0 ? 'Assuré, même avec 0' : `Vise ${formatShort(needed)}/${bareme} à l'EFM`;
    default:
      return `Impossible : ${formatShort(needed)}/${bareme} requis`;
  }
}

function createStatus(result) {
  const pill = el('span', `pill pill--${result.status}`);
  pill.append(el('span', 'pill__dot'), getStatusLabel(result));
  return pill;
}

function createRow({ module, result }) {
  const row = el('tr', `row row--${result.status}`);
  if (module.id === state.editingId) row.classList.add('is-editing');

  const ccContent = [formatNumber(result.moyenneCC)];
  if (module.cc.length > 1) {
    ccContent.push(el('small', 'cell-detail', module.cc.map(formatShort).join(' · ')));
  }

  const efmContent = module.efm === null
    ? el('span', 'muted', 'Non passé')
    : [formatNumber(module.efm), el('span', 'unit', `/${formatShort(state.settings.baremeEFM)}`)];
  const moyenneContent = result.moyenne === null
    ? el('span', 'muted', '—')
    : el('strong', 'moyenne', formatNumber(result.moyenne));

  const actions = el('div', 'row-actions');
  actions.append(
    createActionButton('edit', 'Modifier', module),
    createActionButton('delete', 'Supprimer', module),
  );

  row.append(
    createCell('Module', el('span', 'module-name', module.nom), 'cell-name'),
    createCell('Coef.', formatShort(module.coef), 'cell-num'),
    createCell('CC', ccContent, 'cell-num'),
    createCell('EFM', efmContent, 'cell-num'),
    createCell('Moyenne', moyenneContent, 'cell-num'),
    createCell('Statut', createStatus(result), 'cell-status'),
    createCell('Actions', actions, 'cell-actions'),
  );
  return row;
}

// Recalcule et réaffiche tout à partir de l'état
function render() {
  const results = state.modules.map((module) => ({ module, result: computeModule(module) }));
  tableBody.replaceChildren(...results.map(createRow));

  const hasModules = results.length > 0;
  tableWrap.hidden = !hasModules;
  emptyState.hidden = hasModules;
  clearAllButton.hidden = !hasModules;
  moduleCount.textContent = results.length;
  renderStats(results);
  saveState();
}

/* ---------- Sauvegarde dans le navigateur (localStorage) ---------- */
const STORAGE_KEY = 'calculateur-moyenne-ofppt:v1';

function saveState() {
  try {
    const data = { modules: state.modules, settings: state.settings };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Stockage indisponible (navigation privée, quota…) : l'outil reste utilisable
  }
}

function isValidStoredModule(module) {
  return Boolean(module)
    && typeof module.id === 'string'
    && typeof module.nom === 'string'
    && Number.isFinite(module.coef) && module.coef > 0
    && Array.isArray(module.cc) && module.cc.length > 0 && module.cc.every(isValidNote)
    && (module.efm === null || isValidEfm(module.efm));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;

    const settings = { ...DEFAULT_SETTINGS, ...saved.settings };
    if (!validateSettings(settings)) state.settings = settings;

    if (Array.isArray(saved.modules)) {
      state.modules = saved.modules.filter(isValidStoredModule);
    }
  } catch {
    // Données illisibles : on repart de zéro
  }
}

/* ---------- Exemple de démonstration ---------- */
const DEMO_MODULES = [
  { nom: 'M101 · Se situer au regard du métier', coef: 1, cc: [15, 16.5], efm: 30 },
  { nom: "M102 · Bases de l'algorithmique", coef: 3, cc: [12, 9.5, 13], efm: 23 },
  { nom: 'M103 · Programmer en orienté objet', coef: 3, cc: [7.5, 6], efm: 14 },
  { nom: 'M104 · Sites web statiques', coef: 2, cc: [14, 15], efm: null },
  { nom: 'M105 · Programmer en JavaScript', coef: 3, cc: [8, 9], efm: null },
];

function loadDemo() {
  state.settings = { ...DEFAULT_SETTINGS };
  syncSettingsInputs();
  updateSplit();
  updateEfmScale();
  state.modules = DEMO_MODULES.map((module) => ({ ...module, cc: [...module.cc], id: createId() }));
  render();
}

$('#load-demo').addEventListener('click', loadDemo);

function deleteModule(id) {
  const module = state.modules.find((item) => item.id === id);
  if (!module || !confirm(`Supprimer le module « ${module.nom} » ?`)) return;
  state.modules = state.modules.filter((item) => item.id !== id);
  if (state.editingId === id) stopEdit();
  render();
}

// Délégation d'événements : un seul écouteur pour tous les boutons du tableau
tableBody.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  if (button.dataset.action === 'delete') deleteModule(button.dataset.id);
  if (button.dataset.action === 'edit') startEdit(button.dataset.id);
});

clearAllButton.addEventListener('click', () => {
  if (!confirm('Supprimer tous tes modules ?')) return;
  state.modules = [];
  if (state.editingId) stopEdit();
  render();
});

/* ---------- Démarrage ---------- */
function init() {
  loadState();

  // index.html?demo affiche directement l'exemple (pratique pour une démo ou une capture)
  const wantsDemo = new URLSearchParams(location.search).has('demo');
  if (wantsDemo && state.modules.length === 0) {
    loadDemo();
    return;
  }

  syncSettingsInputs();
  updateSplit();
  updateEfmScale();
  render();
}

init();
