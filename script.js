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
