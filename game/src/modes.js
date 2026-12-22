// modes.js: how the screens chain into modes: Story ("The Stars Are
// Right"), Arcade Ladder, Versus (two players, or one match against the CPU)
// and Training. Owns the run state for Story and Ladder: the seven fights,
// the CPU ramp (fight n = level n, rival 6, boss 7, shifted by difficulty),
// quiet stacking mercy, Continue / Continue on Easy, endings and unlocks.

import { ORDER, godInfo, STAGES, STAGE_ORDER } from './data/gods.js';
import { BOSS_HP } from '../rules/consts.js';
import TEXT from './story-text.js';
import { createBattle } from './screens/battle.js';
import { selectScreen } from './screens/select.js';
import { stageScreen, vsScreen, resultsScreen, pickQuote } from './screens/match.js';
import { cardsScreen } from './screens/cards.js';
import { choiceScreen } from './screens/front.js';
import { devicesScreen } from './screens/options.js';
import { howtoScreen } from './screens/info.js';

export const DIFFS = [['easy', 'Easy', -2], ['normal', 'Normal', 0], ['hard', 'Hard', 1], ['nightmare', 'Nightmare', 2]];
const CPU_LEVELS = [[2, 'Cultist'], [4, 'Acolyte'], [6, 'High Priest'], [8, 'Elder']];

// The CPU level for fight i (0..6) of a run, with difficulty and mercy.
export function levelFor(run, i) {
  const shift = run.easy ? -2 : DIFFS.find((d) => d[0] === run.diff)[2];
  const base = Math.max(1, Math.min(8, i + 1 + shift));
  const floor = i < 5 ? 1 : 3;
  const mercy = Math.floor((run.lossStreak || 0) / 2);
  return Math.max(Math.min(base, floor), base - mercy);
}

function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function createModes(app) {
  const { save, input, audio } = app;
  let run = null;

  const avail = (g) => app.available(g);
  function stand(g, avoid) { // a stand-in when a god's fight code isn't in yet
    if (avail(g)) return { god: g, standIn: false };
    const c = ORDER.filter((x) => avail(x) && !avoid.includes(x));
    return { god: c[hashStr(g) % Math.max(1, c.length)] || avoid[0], standIn: true };
  }
  function buildFights(god, ladder) {
    const info = godInfo(god);
    const pool = ORDER.filter((g) => g !== god && g !== info.rival && g !== info.boss);
    let five;
    if (ladder) {
      const open = pool.filter((g) => avail(g) && save.isUnlocked(g));
      const src = open.length ? open : ORDER.filter((g) => avail(g) && g !== god);
      const pick = [];
      const r = [...src].sort(() => Math.random() - 0.5);
      for (let k = 0; k < 5; k++) pick.push(r[k % r.length] || god);
      five = pick;
    } else {
      // a fixed order per god (seeded by its name)
      five = pool.slice().sort((a, b) => hashStr(god + a) - hashStr(god + b)).slice(0, 5);
    }
    const fights = five.map((g) => { const s = stand(g, [god]); return { god: s.god, as: g, standIn: s.standIn, stage: godInfo(s.god).stage }; });
    const rv = stand(info.rival, [god]);
    fights.push({ god: rv.god, as: info.rival, standIn: rv.standIn, stage: godInfo(rv.god).stage, rival: true });
    const bs = stand(info.boss, [god]);
    const unmasked = info.boss === 'nyarlathotep' && !bs.standIn;
    fights.push({ god: bs.god, as: info.boss, standIn: bs.standIn, stage: unmasked ? 'church' : 'gate', boss: true, unmasked });
    return fights;
  }

  function askHowto(then) {
    if (save.data.howtoAsked || save.data.howtoSeen) return then();
    save.set('howtoAsked', true);
    app.go(choiceScreen(app, {
      title: 'How to Play first?', subtitle: 'Four short pages on moving, attacks, Dread, Madness and Horror.',
      items: [
        { label: 'Yes', pick: () => app.go(howtoScreen(app, { back: then })) },
        { label: 'Skip', pick: then },
      ],
      back: () => app.toMenu(),
    }));
  }

  // ── a run in progress, kept in the save after each fight ("Resume") ──
  function keepRun() {
    if (!run || run.done) return;
    const { mode, god, look, diff, fights, i, losses, lossStreak, easy } = run;
    save.set('run', { mode, god, look, diff, fights, i, losses, lossStreak, easy });
  }
  function dropRun() { if (save.data.run) save.set('run', null); }
  // The saved run of this mode, if it is whole and its gods can still fight.
  function savedRun(mode) {
    const r = save.data.run;
    if (!r || r.mode !== mode || typeof r.god !== 'string' || !Array.isArray(r.fights) || r.fights.length !== 7) return null;
    if (!Number.isInteger(r.i) || r.i < 0 || r.i > 6 || !DIFFS.some((d) => d[0] === r.diff) || !avail(r.god) || !r.fights.every((f) => f && avail(f.god) && STAGES[f.stage])) return null;
    return r;
  }
  function resumeRun(r) {
    run = { ...r, losses: Array.isArray(r.losses) && r.losses.length === 7 ? r.losses.slice() : Array(7).fill(0), lossStreak: r.lossStreak | 0, easy: !!r.easy, humanSide: 0 };
    soloDevices();
    preFight();
  }
  // Story / Ladder from the menu: "Resume" when a run of it is saved.
  function entry(mode, fresh) {
    const r = savedRun(mode);
    if (!r) return fresh();
    const d = DIFFS.find((x) => x[0] === r.diff)?.[1] || 'Normal';
    app.go(choiceScreen(app, {
      title: mode === 'story' ? 'Story' : 'Arcade Ladder', name: 'resume',
      subtitle: `${godInfo(r.god).name}: fight ${r.i + 1} of 7${mode === 'story' ? `, ${d}` : ''}`,
      items: [
        { label: 'Resume', hint: 'Carry on from the next fight.', pick: () => resumeRun(r) },
        { label: mode === 'story' ? 'New story' : 'New ladder', hint: 'Start again with any god. The saved run ends when the new one begins.', pick: fresh },
      ],
      back: () => app.toMenu(),
    }));
  }
  const soloDevices = () => app.soloDevices();

  // ── Story ──
  function story() {
    askHowto(() => app.go(selectScreen(app, {
      kind: '1p', story: true, title: 'Story: choose your god',
      back: () => app.toMenu(),
      done: ([g], looks) => pickDiff(g, looks[0]),
    })));
  }
  function pickDiff(god, look) {
    const cur = DIFFS.findIndex((d) => d[0] === save.data.storyDiff);
    app.go(choiceScreen(app, {
      title: 'Difficulty', subtitle: `${godInfo(god).name}: ${godInfo(god).epithet}`, focus: Math.max(0, cur),
      items: DIFFS.map(([id, label]) => ({
        label,
        hint: { easy: 'The CPU starts gentle and stays that way.', normal: 'A steady climb: the boss is a real fight.', hard: 'Every opponent a little sharper.', nightmare: 'The Gate does not forgive.' }[id],
        pick: () => { save.set('storyDiff', id); beginRun('story', god, look, id, 0, true); },
      })),
      back: () => story(),
    }));
  }
  function beginRun(mode, god, look, diff, at = 0, prologue = false) {
    run = { mode, god, look, diff, fights: buildFights(god, mode === 'ladder'), i: at, losses: Array(7).fill(0), lossStreak: 0, easy: false, humanSide: 0 };
    soloDevices();
    keepRun(); // (replaces any saved run)
    if (prologue && mode === 'story') {
      app.go(cardsScreen(app, {
        name: 'prologue',
        cards: TEXT.prologue.map((p) => ({ kind: 'page', art: p.art, text: p.text, narration: p.narration })),
        done: () => preFight(),
      }));
    } else preFight();
  }
  function preFight() {
    const f = run.fights[run.i], g = run.god, info = TEXT.gods[g];
    if (run.mode !== 'story') return toVs();
    const cards = [];
    const opp = godInfo(f.god);
    if (run.i > 0 && run.i < 5) {
      cards.push({ kind: 'interlude', stage: f.stage, text: TEXT.interludes[(run.i - 1 + hashStr(g)) % TEXT.interludes.length], next: `Next: ${opp.name}, at ${STAGES[f.stage].name}` });
    } else if (run.i === 5 && !f.standIn) {
      cards.push({ kind: 'rival', a: g, b: f.god, stage: f.stage, title: 'Your rival', lines: info.rivalExchange });
    } else if (run.i === 6) {
      cards.push({ kind: 'boss', a: g, b: f.god, stage: f.stage, unmasked: f.unmasked, title: f.unmasked ? 'Nyarlathotep, unmasked' : 'The Gate', lines: [{ who: g, text: info.bossLine }, ...(info.bossReply && !f.standIn ? [{ who: f.god, text: info.bossReply }] : [])] });
    }
    if (!cards.length) return toVs();
    app.go(cardsScreen(app, { name: 'story-card', cards, done: toVs }));
  }
  function toVs(quick = false) {
    const f = run.fights[run.i];
    const looks = [run.look, f.unmasked ? 'unmasked' : (f.god === run.god && !run.look ? 'p2' : null)];
    const level = levelFor(run, run.i);
    run.level = level;
    const label = run.mode === 'story' ? `Fight ${run.i + 1} of 7` : `Ladder ${run.i + 1} of 7`;
    const sub = f.boss ? (f.unmasked ? 'The final fight' : 'The boss') : f.rival ? 'Your rival' : label;
    app.go(vsScreen(app, {
      p1: run.god, p2: f.god, stage: f.stage, looks, labels: ['P1', 'CPU'], subtitle: sub, quick, unmaskedName: true,
      music: f.boss ? 'gate' : undefined,
      done: () => app.go(createBattle(app, {
        p1: run.god, p2: f.god, stage: f.stage, mode: run.mode, ai: [null, { level }], looks,
        hp: f.boss ? [0, BOSS_HP] : undefined, rounds: run.i < 3 ? 1 : save.settings.rounds || 3, timer: save.settings.timer || 99,
        music: f.boss ? 'gate' : undefined, seed: app.seed(), skipIntro: quick,
        tips: run.mode === 'story' && run.i === 0 && !save.data.tips,
        quitLabel: run.mode === 'story' ? 'Quit story' : 'Quit ladder',
        quitConfirm: 'Your run will end.',
        onQuit: () => { run = null; dropRun(); app.toMenu(); },
        onEnd: (r) => afterFight(r),
      })),
    }));
  }
  function afterFight(r) {
    const f = run.fights[run.i];
    const won = r.winner === 0;
    if (won) {
      run.lossStreak = 0;
      const last = run.i === 6;
      if (!last) { run.i++; keepRun(); run.i--; } // saved at the next fight
      app.go(resultsScreen(app, {
        gods: [run.god, f.god], looks: [run.look, f.unmasked ? 'unmasked' : null], winner: 0, stage: f.stage, perfect: r.perfect,
        title: last ? (run.mode === 'story' ? 'The Gate opens' : 'Ladder cleared!') : 'You win',
        quote: pickQuote(run.god, f.god),
        buttons: [{ label: last ? 'Continue' : 'Next fight', pick: () => { if (last) finishRun(); else { run.i++; preFight(); } } }],
      }));
    } else {
      run.losses[run.i]++; run.lossStreak++;
      keepRun();
      const items = [{ label: 'Continue', pick: () => toVs(true) }];
      if (run.losses[run.i] >= 3 && !run.easy && run.diff !== 'easy') items.push({ label: 'Continue on Easy', pick: () => { run.easy = true; keepRun(); toVs(true); } });
      items.push({ label: 'Quit', pick: () => { run = null; dropRun(); app.toMenu(); } });
      audio.voice('continue');
      app.go(resultsScreen(app, {
        gods: [run.god, f.god], looks: [run.look, f.unmasked ? 'unmasked' : null], winner: r.draw ? null : 1, stage: f.stage, humanLost: true,
        title: 'Continue?', quote: pickQuote(f.god, run.god), buttons: items,
      }));
    }
  }
  function finishRun() {
    const g = run.god;
    dropRun();
    if (run.mode === 'ladder') { run = null; app.toMenu(); return; }
    const s = TEXT.gods[g];
    const before = new Set(save.data.unlocked);
    save.data.clears[g] = true; save.data.endings[g] = true; save.write();
    const cleared = Object.keys(save.data.clears).length;
    save.unlock('nyarlathotep');
    if (cleared >= 3) save.unlock('king');
    if (g === 'nyarlathotep') save.unlock('yogsothoth');
    const cards = [{ kind: 'ending', art: s.endingArt, lines: s.ending, narration: s.endingNarration, title: s.name }];
    for (const u of ['nyarlathotep', 'king', 'yogsothoth']) if (!before.has(u) && save.data.unlocked.includes(u)) cards.push({ kind: 'unlock', god: u, title: TEXT.gods[u].unlock.title, text: TEXT.gods[u].unlock.text });
    run = { ...run, done: true };
    app.go(cardsScreen(app, { name: 'ending', cards, done: () => { run = null; app.toMenu(); } }));
  }

  // ── Ladder ──
  function ladder() {
    askHowto(() => app.go(selectScreen(app, {
      kind: '1p', title: 'Arcade Ladder: choose your god', back: () => app.toMenu(),
      ladder: { diff: (DIFFS.find((d) => d[0] === (save.data.storyDiff || 'normal')) || DIFFS[1])[1] },
      done: ([g], looks) => beginRun('ladder', g, looks[0], save.data.storyDiff || 'normal', 0),
    })));
  }

  // ── Versus ──
  function versus() {
    app.go(choiceScreen(app, {
      title: 'Versus', name: 'versus-menu',
      items: [
        { label: 'Two players', hint: 'Each player picks with their own keyboard keys or controller.', pick: versus2 },
        { label: 'Versus the CPU', hint: 'One match: pick both gods, the stage and how hard the CPU fights.', pick: () => askHowto(versusCpu) },
        { label: 'Play online', hint: 'Fight a friend on their own computer. Make a room and send them the link.', pick: () => app.go(app.screens.online()) },
      ],
      back: () => app.toMenu(),
    }));
  }
  function versus2() {
    app.go(devicesScreen(app, { two: true, back: () => versus(), done: () => select2() }));
  }
  function select2(preset) {
    app.go(selectScreen(app, {
      kind: '2p', title: 'Versus', preset, back: () => versus2(),
      done: ([a, b], looks) => app.go(stageScreen(app, { back: () => select2([a, b]), done: (st) => versusFight({ p1: a, p2: b, looks, stage: st, two: true }) })),
    }));
  }
  function versusCpu(preset) {
    soloDevices();
    app.go(selectScreen(app, {
      kind: 'cpu', title: 'Versus the CPU', preset, back: () => versus(),
      done: ([a, b], looks) => app.go(stageScreen(app, {
        back: () => versusCpu([a, b]),
        done: (st) => {
          const cur = CPU_LEVELS.findIndex((l) => l[0] === save.data.cpuLevel);
          app.go(choiceScreen(app, {
            title: 'CPU difficulty', focus: Math.max(0, cur),
            items: CPU_LEVELS.map(([lv, name]) => ({ label: `${name} (Lv ${lv})`, pick: () => { save.set('cpuLevel', lv); versusFight({ p1: a, p2: b, looks, stage: st, level: lv }); } })),
            back: () => versusCpu([a, b]),
          }));
        },
      })),
    }));
  }
  function versusFight(m, quick = false) {
    const looks = m.looks.slice();
    if (m.p1 === m.p2 && !looks[0] && !looks[1]) looks[1] = 'p2';
    const labels = m.two ? ['P1', 'P2'] : ['P1', `CPU Lv ${m.level}`];
    app.go(vsScreen(app, {
      p1: m.p1, p2: m.p2, stage: m.stage, looks, labels, quick,
      done: () => app.go(createBattle(app, {
        p1: m.p1, p2: m.p2, stage: m.stage, mode: m.two ? 'versus' : 'cpu', ai: [null, m.two ? null : { level: m.level }], looks,
        seed: app.seed(), skipIntro: quick,
        onEnd: (r) => app.go(resultsScreen(app, {
          gods: [m.p1, m.p2], looks, winner: r.draw ? null : r.winner, stage: m.stage, perfect: r.perfect, humanLost: !m.two && r.winner === 1,
          title: r.draw ? 'DRAW' : m.two ? `Player ${r.winner + 1} wins` : r.winner === 0 ? 'You win' : 'You lose',
          buttons: [
            { label: 'Rematch', pick: () => versusFight(m, true) },
            { label: 'Character select', pick: () => (m.two ? select2([m.p1, m.p2]) : versusCpu([m.p1, m.p2])) },
            { label: 'Main menu', pick: () => app.toMenu() },
          ],
        })),
      })),
    }));
  }

  // ── Training ──
  function training(o = {}) {
    soloDevices();
    if (o.p1 && o.p2) return trainingFight(o);
    app.go(selectScreen(app, {
      kind: 'training', title: 'Training', allowLocked: false, preset: o.preset, back: () => app.toMenu(),
      done: ([a, b], looks) => {
        if (o.stage) return trainingFight({ p1: a, p2: b, looks, stage: o.stage });
        app.go(stageScreen(app, { back: () => training({ preset: [a, b] }), done: (st) => trainingFight({ p1: a, p2: b, looks, stage: st }) }));
      },
    }));
  }
  function trainingFight(m) {
    const looks = (m.looks || [null, null]).slice();
    if (m.p1 === m.p2 && !looks[0] && !looks[1]) looks[1] = 'p2';
    const stage = m.stage || 'rlyeh';
    app.go(vsScreen(app, {
      p1: m.p1, p2: m.p2, stage, looks, labels: ['P1', 'Dummy'], subtitle: 'Training', quick: true,
      done: () => app.go(createBattle(app, {
        p1: m.p1, p2: m.p2, stage, mode: 'training', looks, seed: app.seed(),
        onChangeGods: () => training({ preset: [m.p1, m.p2], stage }),
        onChangeStage: () => app.go(stageScreen(app, { current: stage, back: () => trainingFight(m), done: (st) => trainingFight({ ...m, stage: st }) })),
      })),
    }));
  }

  return {
    story: () => entry('story', story), ladder: () => entry('ladder', ladder), versus, training,
    versus2: () => versus2(), versusCpu: () => versusCpu(),
    // hook helpers
    storyAt(god, i = 0, o = {}) { beginRun('story', god, o.look || null, o.diff || 'normal', i, !!o.prologue); return true; },
    ladderAt(god, i = 0) { beginRun('ladder', god, null, 'normal', i); return true; },
    versusAt(p1, p2, stage = 'rlyeh', o = {}) {
      if (o.two) { input.setDevice(0, o.d0 || 'kb:left'); input.setDevice(1, o.d1 || 'kb:laptop'); }
      versusFight({ p1, p2, looks: [null, null], stage, two: !!o.two, level: o.level || 4 }, !!o.quick); return true;
    },
    trainingAt(p1, p2, stage = 'rlyeh') { soloDevices(); trainingFight({ p1, p2, stage }); return true; },
    run: () => (run ? { mode: run.mode, god: run.god, diff: run.diff, easy: run.easy, fight: run.i, level: run.level ?? levelFor(run, run.i), losses: run.losses.slice(), lossStreak: run.lossStreak, opponents: run.fights.map((f) => f.god + (f.unmasked ? ' (unmasked)' : '') + (f.standIn ? ` (stand-in for ${f.as})` : '')), humanSide: 0, done: !!run.done } : null),
    levelFor,
  };
}
