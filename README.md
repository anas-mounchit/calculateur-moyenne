# 🎓 Calculateur de moyenne OFPPT

Un outil web qui calcule ta moyenne à partir de tes notes et de tes coefficients, et qui t'indique **la note à viser à l'EFM** pour valider chaque module. Développé en **JavaScript pur**, sans framework ni dépendance.

### 👉 [Ouvrir l'application](https://anas-mounchit.github.io/calculateur-moyenne/)

Pour voir directement un exemple rempli : [version démo](https://anas-mounchit.github.io/calculateur-moyenne/?demo)

![Capture de l'application sur ordinateur](docs/capture.png)

<p align="center">
  <img src="docs/capture-mobile.png" alt="Capture de l'application sur téléphone" width="640">
</p>

## ✨ Fonctionnalités

- **Ajout de modules** : nom, coefficient, une ou plusieurs notes de contrôle continu, note d'EFM (facultative)
- **Validation des saisies** : les notes de CC doivent être entre 0 et 20 et l'EFM entre 0 et 40, avec des messages d'erreur clairs
- **Moyenne par module** selon la pondération choisie, et **moyenne générale** pondérée par les coefficients
- **Note minimale à viser à l'EFM** pour chaque module dont l'EFM n'est pas encore passé
- **Code couleur** : vert = validé, orange = EFM à passer, rouge = non validé ou hors d'atteinte
- **Modification et suppression** d'une ligne, avec un recalcul automatique à chaque changement
- **Réglages personnalisables** : poids du CC et de l'EFM (raccourcis 40/60, 1/3·2/3, 50/50), seuil de validation, barème de l'EFM (sur 40 par défaut)
- **Responsive** : sur téléphone, le tableau se transforme en cartes lisibles
- **Sauvegarde automatique** dans le navigateur (`localStorage`) : tu retrouves tes modules à ta prochaine visite

## 🧮 Formule utilisée

L'EFM est d'abord ramené sur 20, puis :

```
Moyenne du module = (moyenne CC × poids CC + EFM/20 × poids EFM) ÷ (poids CC + poids EFM)
Moyenne générale  = Σ (moyenne du module × coefficient) ÷ Σ coefficients
```

Note à viser à l'EFM (ramenée ensuite sur le barème de l'EFM) :

```
EFM minimal /20 = (seuil × (poids CC + poids EFM) − moyenne CC × poids CC) ÷ poids EFM
```

## 🛠️ Technologies et notions travaillées

- **HTML5** sémantique et accessible (labels, `aria-*`, navigation au clavier)
- **CSS3** : variables, Grid, Flexbox, container queries, design responsive
- **JavaScript (ES6+)** :
  - lecture et validation des valeurs d'un formulaire
  - événements `submit`, `click`, `input` et délégation d'événements
  - création et suppression d'éléments du DOM
  - calculs sur des tableaux avec `map`, `filter` et `reduce`
  - persistance avec `localStorage`

## 🚀 Lancer le projet en local

```bash
git clone https://github.com/anas-mounchit/calculateur-moyenne.git
cd calculateur-moyenne
```

Ouvre ensuite `index.html` dans ton navigateur. Aucune installation n'est nécessaire.

## 📁 Structure

```
calculateur-moyenne/
├── index.html   # structure de la page
├── style.css    # design et responsive
├── script.js    # logique : saisie, calculs, affichage, sauvegarde
└── docs/        # captures d'écran du README
```

## 👤 Auteur

**Anas Mounchit** · [GitHub](https://github.com/anas-mounchit)

> Outil indépendant, non affilié à l'OFPPT. Tes notes restent dans ton navigateur, rien n'est envoyé sur Internet.
