// screens/index.js: every screen the game (and __game.goto) can open by name.

import { titleScreen, menuScreen, choiceScreen } from './front.js';
import { controlsScreen, settingsScreen, devicesScreen } from './options.js';
import { howtoScreen, creditsScreen, galleryScreen } from './info.js';
import { selectScreen } from './select.js';
import { stageScreen, vsScreen, resultsScreen } from './match.js';
import { cardsScreen } from './cards.js';
import { onlineMenuScreen, joinScreen, roomScreen, waitScreen, problemScreen, onlinePickScreen, onlineVsScreen, onlineResultsScreen } from './online.js';
import { onlineBattle } from './online-battle.js';

export function createScreens(app) {
  return {
    title: () => titleScreen(app),
    menu: () => menuScreen(app),
    controls: (o = {}) => controlsScreen(app, o),
    settings: (o = {}) => settingsScreen(app, o),
    devices: (o = {}) => devicesScreen(app, { back: () => app.toMenu(), ...o }),
    howto: (o = {}) => howtoScreen(app, o),
    credits: (o = {}) => creditsScreen(app, o),
    gallery: (o = {}) => galleryScreen(app, o),
    select: (o = {}) => selectScreen(app, { kind: '2p', back: () => app.toMenu(), done: () => app.toMenu(), ...o }),
    stage: (o = {}) => stageScreen(app, { back: () => app.toMenu(), done: () => app.toMenu(), ...o }),
    choice: (o) => choiceScreen(app, o),
    vs: (o) => vsScreen(app, o),
    results: (o) => resultsScreen(app, o),
    cards: (o) => cardsScreen(app, o),
    // online play: online.js opens all but the first two
    online: () => onlineMenuScreen(app),
    onlineJoin: (o = {}) => joinScreen(app, o),
    onlineRoom: () => roomScreen(app),
    onlineWait: (o) => waitScreen(app, o),
    onlineProblem: (o) => problemScreen(app, o),
    onlinePick: () => onlinePickScreen(app),
    onlineVs: (o) => onlineVsScreen(app, o),
    onlineBattle: () => onlineBattle(app),
    onlineResults: (o) => onlineResultsScreen(app, o),
  };
}
