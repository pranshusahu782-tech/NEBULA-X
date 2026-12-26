
/* ==========================================
   NEBULA X — PREMIUM UI DESIGN
   Version 1.0
========================================== */

:root {
  --bg: #080d18;
  --bg-soft: #0d1525;
  --surface: #111d30;
  --surface-2: #17253b;
  --surface-3: #1b2c45;
  --cyan: #39d9ff;
  --blue: #5688ff;
  --purple: #9b7cff;
  --text: #f4f8ff;
  --muted: #899bb5;
  --border: rgba(139, 173, 220, .13);
  --success: #45dfad;
  --danger: #ff7185;
  --radius: 20px;
  --shadow: 0 12px 35px rgba(0, 0, 0, .22);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

html {
  scroll-behavior: smooth;
}

body {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 15% 0%, rgba(48, 115, 210, .13), transparent 35%),
    radial-gradient(ellipse at 100% 45%, rgba(76, 50, 160, .10), transparent 35%),
    var(--bg);
  color: var(--text);
  font-family: Inter, "Segoe UI", Arial, sans-serif;
  overflow-x: hidden;
}

button, input, select {
  font: inherit;
}

button {
  cursor: pointer;
  color: inherit;
  border: none;
}

button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 2px solid var(--cyan);
  outline-offset: 3px;
}

.hidden {
  display: none !important;
}

.muted {
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
}

.eyebrow {
  color: var(--cyan);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 9px;
}

#app {
  width: 100%;
  max-width: 900px;
  min-height: 100vh;
  margin: auto;
  padding-bottom: 100px;
}

/* HEADER */

.app-header {
  height: 76px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
  background: rgba(8, 13, 24, .84);
  backdrop-filter: blur(18px);
  position: sticky;
  top: 0;
  z-index: 50;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--text);
  text-decoration: none;
}

.brand-logo {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: linear-gradient(135deg, #167da8, #344fba 65%, #7652c7);
  box-shadow: 0 0 22px rgba(57, 217, 255, .20);
  font-size: 17px;
  font-weight: 900;
  letter-spacing: -1px;
}

.brand-logo span {
  color: var(--cyan);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-text strong {
  font-size: 15px;
  letter-spacing: 2px;
}

.brand-text small {
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 1.3px;
}

.icon-button {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 19px;
  transition: .2s;
}

.icon-button:active {
  transform: scale(.92);
  background: var(--surface-3);
}

/* SCREENS */

.screen {
  width: 100%;
  animation: screenIn .35s ease;
}

@keyframes screenIn {
  from { opacity: 0; transform: translateY(9px); }
  to { opacity: 1; transform: translateY(0); }
}

.page {
  display: none;
  padding: 24px 18px;
}

.page.active {
  display: block;
}

.page-heading {
  margin-bottom: 24px;
}

.page-heading h1 {
  font-size: clamp(28px, 7vw, 38px);
  line-height: 1.15;
  letter-spacing: -1.3px;
  margin-bottom: 9px;
}

.subheading {
  font-size: 19px;
  margin: 25px 0 15px;
}

/* SETUP SCREEN */

.setup-screen {
  min-height: calc(100vh - 76px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 35px 20px;
}

.setup-content {
  width: 100%;
  max-width: 460px;
}

.setup-orbit {
  width: 76px;
  height: 76px;
  border-radius: 25px;
  display: grid;
  place-items: center;
  font-size: 35px;
  color: var(--cyan);
  background: linear-gradient(145deg, #153957, #29265d);
  border: 1px solid rgba(57, 217, 255, .25);
  box-shadow: 0 0 45px rgba(57, 217, 255, .14);
  margin-bottom: 30px;
}

.setup-content h1 {
  font-size: clamp(40px, 10vw, 57px);
  line-height: 1.03;
  letter-spacing: -2px;
  margin-bottom: 17px;
}

.setup-content h1 span {
  background: linear-gradient(90deg, var(--cyan), #8b9aff);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.setup-card {
  margin-top: 28px;
  padding: 23px;
  background: linear-gradient(145deg, #142238, #101a2c);
  border: 1px solid var(--border);
  border-radius: 24px;
  box-shadow: var(--shadow);
}

.setup-card label,
.field-label {
  display: block;
  color: #b9c9df;
  font-size: 12px;
  font-weight: 700;
  margin: 15px 0 9px;
}

.setup-card select,
.full-select {
  width: 100%;
  height: 49px;
  border-radius: 13px;
  padding: 0 14px;
  background: #0b1526;
  color: var(--text);
  border: 1px solid var(--border);
  outline: none;
}

.primary-button {
  width: 100%;
  min-height: 50px;
  margin-top: 22px;
  border-radius: 14px;
  color: #04131d;
  background: linear-gradient(100deg, var(--cyan), #6c9eff);
  font-size: 14px;
  font-weight: 900;
  box-shadow: 0 7px 24px rgba(57, 217, 255, .16);
  transition: transform .2s, filter .2s;
}

.primary-button:active {
  transform: scale(.97);
  filter: brightness(.9);
}

.primary-button span {
  margin-left: 7px;
}

/* HOME HERO */

.hero-card {
  min-height: 235px;
  position: relative;
  overflow: hidden;
  padding: 27px 23px;
  border-radius: 25px;
  background:
    radial-gradient(circle at 90% 10%, rgba(57, 217, 255, .28), transparent 32%),
    linear-gradient(125deg, #143b59, #252b64 65%, #312657);
  border: 1px solid rgba(116, 187, 255, .23);
  box-shadow: 0 15px 40px rgba(16, 43, 91, .25);
}

.hero-content {
  position: relative;
  z-index: 2;
  max-width: 330px;
}

.hero-content h1 {
  font-size: 32px;
  line-height: 1.12;
  letter-spacing: -1px;
  margin-bottom: 12px;
}

.hero-content p:not(.eyebrow) {
  color: #d0dcef;
  font-size: 12px;
  line-height: 1.6;
}

.hero-decoration {
  position: absolute;
  right: -13px;
  top: 20px;
  font-size: 145px;
  color: rgba(127, 224, 255, .13);
  text-shadow: 0 0 45px rgba(57, 217, 255, .2);
}

.hero-button {
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: 11px;
  background: rgba(5, 17, 34, .52);
  border: 1px solid rgba(255, 255, 255, .19);
  font-size: 11px;
  font-weight: 800;
}

.hero-button span {
  color: var(--cyan);
  margin-left: 8px;
}

/* SECTION HEADINGS */

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 30px 0 15px;
}

.section-heading h2 {
  font-size: 19px;
  letter-spacing: -.4px;
}

/* FEATURE GRID */

.feature-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.feature-card {
  min-height: 145px;
  text-align: left;
  padding: 17px;
  border-radius: 19px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  background: linear-gradient(145deg, #16263c, #101a2c);
  border: 1px solid var(--border);
  transition: transform .2s, border-color .2s;
}

.feature-card:active,
.practice-card:active {
  transform: scale(.97);
  border-color: rgba(57, 217, 255, .5);
}

.feature-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background: rgba(57, 217, 255, .10);
  font-size: 21px;
}

.feature-card strong {
  font-size: 14px;
}

.feature-card small {
  color: var(--muted);
  font-size: 10px;
}

/* EMPTY CARDS */

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  border-radius: 17px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.empty-card > span {
  font-size: 27px;
}

.empty-card strong {
  font-size: 13px;
}

.empty-card p {
  margin-top: 5px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

/* CALCULATOR */

.mode-switch {
  display: flex;
  gap: 7px;
  padding: 5px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: #0c1728;
  border: 1px solid var(--border);
}

.mode-button {
  flex: 1;
  min-height: 42px;
  border-radius: 10px;
  color: var(--muted);
  background: transparent;
  font-size: 12px;
  font-weight: 800;
}

.mode-button.active {
  color: #071521;
  background: linear-gradient(100deg, var(--cyan), #83aaff);
  box-shadow: 0 4px 14px rgba(57, 217, 255, .14);
}

.calculator-panel {
  padding: 15px;
  border-radius: 23px;
  background: linear-gradient(150deg, #15243a, #0d1728);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.calculator-display {
  min-height: 115px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 13px 8px 22px;
  overflow: hidden;
}

.calculator-history {
  min-height: 22px;
  max-width: 100%;
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
}

.calculator-value {
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
  font-size: clamp(31px, 8vw, 44px);
  font-weight: 400;
  letter-spacing: -1px;
  scrollbar-width: none;
}

.normal-keypad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.scientific-keypad {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
}

.calc-key {
  min-width: 0;
  min-height: 57px;
  border-radius: 14px;
  background: #1a2a42;
  border: 1px solid rgba(161, 188, 222, .08);
  font-size: 19px;
  font-weight: 650;
  transition: background .15s, transform .15s;
}

.scientific-keypad .calc-key {
  min-height: 47px;
  border-radius: 11px;
  font-size: 14px;
}

.calc-key:active {
  transform: scale(.94);
  background: #2a4567;
}

.calc-key.utility {
  color: #a7dfff;
  background: #203752;
}

.calc-key.operator {
  color: var(--cyan);
  background: #173b50;
  font-size: 22px;
}

.calc-key.function-key {
  color: #b7a7ff;
  background: #29264a;
}

.calc-key.equals {
  color: #061521;
  background: linear-gradient(145deg, var(--cyan), #789aff);
  font-size: 23px;
}

.scientific-toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.small-control {
  padding: 8px 14px;
  border-radius: 9px;
  background: #243753;
  color: var(--cyan);
  font-size: 10px;
  font-weight: 800;
}

.calculator-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 13px 3px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.calculator-note span {
  color: var(--cyan);
}

/* STUDY LIBRARY */

.selection-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.selection-summary span {
  padding: 8px 12px;
  border-radius: 9px;
  color: var(--cyan);
  background: rgba(57, 217, 255, .09);
  border: 1px solid rgba(57, 217, 255, .14);
  font-size: 10px;
  font-weight: 800;
}

.subject-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.subject-card {
  min-height: 83px;
  padding: 14px;
  border-radius: 15px;
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 13px;
  font-weight: 750;
}

.subject-card span {
  display: block;
  margin-bottom: 7px;
  font-size: 21px;
}

.subject-card:active {
  border-color: var(--cyan);
  transform: scale(.97);
}

.chapter-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.chapter-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 16px;
  text-align: left;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 12px;
}

.chapter-card span:last-child {
  color: var(--cyan);
}

.lesson-card {
  padding: 18px;
  margin-top: 18px;
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  line-height: 1.8;
  font-size: 13px;
}

.text-button {
  padding: 9px 0;
  margin-bottom: 15px;
  background: transparent;
  color: var(--cyan);
  font-size: 12px;
  font-weight: 800;
}

/* PRACTICE */

.practice-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 11px;
  margin-bottom: 20px;
}

.practice-card {
  min-height: 86px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  text-align: left;
  border-radius: 17px;
  background: linear-gradient(110deg, #172943, #111c30);
  border: 1px solid var(--border);
}

.practice-card > span {
  width: 47px;
  height: 47px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: rgba(57, 217, 255, .10);
  font-size: 22px;
}

.practice-card strong {
  display: block;
  font-size: 13px;
}

.practice-card small {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 10px;
}

/* FORMULAS */

.search-input {
  width: 100%;
  height: 48px;
  padding: 0 15px;
  border-radius: 13px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  outline: none;
  font-size: 12px;
}

.search-input::placeholder {
  color: #71849e;
}

.formula-categories {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 14px 0;
  scrollbar-width: none;
}

.filter-chip {
  flex-shrink: 0;
  padding: 9px 13px;
  border-radius: 20px;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 10px;
  font-weight: 700;
}

.filter-chip.active {
  color: #061521;
  background: var(--cyan);
}

.formula-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.formula-card {
  padding: 16px;
  border-radius: 15px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.formula-card strong {
  display: block;
  font-size: 12px;
  margin-bottom: 10px;
}

.formula-card p {
  color: var(--cyan);
  font-size: 16px;
}

/* SETTINGS */

.settings-card {
  padding: 19px;
  margin-bottom: 15px;
  border-radius: 19px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.settings-card h3 {
  margin-bottom: 10px;
  font-size: 15px;
}

.version-label {
  color: var(--cyan);
  margin-top: 13px;
  font-size: 11px;
}

/* BOTTOM NAVIGATION */

.bottom-nav {
  position: fixed;
  z-index: 100;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 900px;
  min-height: 72px;
  padding: 9px 5px calc(9px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: space-around;
  align-items: center;
  background: rgba(11, 19, 33, .95);
  border-top: 1px solid var(--border);
  backdrop-filter: blur(20px);
}

.nav-item {
  min-width: 0;
  flex: 1;
  min-height: 51px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;
  color: #778aa5;
  background: transparent;
  border-radius: 12px;
  transition: .2s;
}

.nav-item span {
  font-size: 19px;
  line-height: 1;
}

.nav-item small {
  font-size: 9px;
  font-weight: 700;
}

.nav-item.active {
  color: var(--cyan);
  background: rgba(57, 217, 255, .07);
}

/* TOAST */

.toast {
  position: fixed;
  z-index: 200;
  bottom: 91px;
  left: 50%;
  transform: translate(-50%, 15px);
  max-width: calc(100% - 30px);
  padding: 12px 18px;
  border-radius: 12px;
  background: #20334d;
  border: 1px solid rgba(57, 217, 255, .25);
  color: var(--text);
  font-size: 12px;
  text-align: center;
  opacity: 0;
  pointer-events: none;
  transition: .25s;
  box-shadow: var(--shadow);
}

.toast.show {
  opacity: 1;
  transform: translate(-50%, 0);
}

/* RESPONSIVE */

@media (min-width: 650px) {
  .page {
    padding: 32px;
  }

  .feature-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .practice-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .subject-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .hero-card {
    min-height: 270px;
    padding: 38px;
  }

  .hero-content h1 {
    font-size: 42px;
  }

  .normal-keypad {
    gap: 12px;
  }

  .calc-key {
    min-height: 65px;
  }

  .scientific-keypad .calc-key {
    min-height: 56px;
  }
}

@media (max-width: 360px) {
  .page {
    padding: 19px 12px;
  }

  .app-header {
    padding: 0 13px;
  }

  .feature-card {
    padding: 13px;
  }

  .scientific-keypad {
    gap: 5px;
  }

  .scientific-keypad .calc-key {
    min-height: 42px;
    font-size: 12px;
  }

  .normal-keypad {
    gap: 6px;
  }

  .calc-key {
    min-height: 51px;
  }

  .nav-item small {
    font-size: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
  }
}
