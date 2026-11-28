// Memory-item drill on the interactive flight deck. Pure logic, no DOM:
// it takes control actions, checks them against the drill's steps and
// reports what happened, so the cockpit view only has to draw the result.

export function initialState(controls, setup = {}) {
  const state = {};
  for (const [id, def] of Object.entries(controls)) state[id] = def.init;
  return { ...state, ...setup };
}

/** Positions a control can move to from where it is now. */
export function nextPositions(def, current) {
  if (def.type === 'fire') {
    if (current === 'IN') return ['PULLED'];
    if (current === 'PULLED') return ['ROTATED', 'IN'];
    return ['PULLED'];
  }
  if (def.momentary) return def.positions.filter(p => p !== def.init);
  if (def.type === 'button' && !def.latch) return [def.positions[1]];
  return def.positions.filter(p => p !== current);
}

const expectedOf = step => step.all || step.any || [{ ctl: step.ctl, to: step.to }];

export function createDrill(drill, controls) {
  const s = {
    state: initialState(controls, drill.setup),
    lights: new Set(drill.lights || []),
    display: { ...drill.display },
    idx: 0,
    partial: new Set(),
    errors: 0,
    hints: 0,
    severe: 0,
    log: [],
    messages: []
  };

  function step() {
    return drill.steps[s.idx] || null;
  }

  function finishStep(st) {
    for (const l of st.lightsOff || []) s.lights.delete(l);
    if (st.display) s.display = { ...s.display, ...st.display };
    s.idx++;
    s.partial.clear();
    const msgs = [];
    if (st.event) msgs.push(st.event);
    const nxt = step();
    if (nxt && nxt.before) msgs.push(nxt.before);
    return msgs;
  }

  return {
    get state() { return s.state; },
    get lights() { return s.lights; },
    get display() { return s.display; },
    get index() { return s.idx; },
    get errors() { return s.errors; },
    get severe() { return s.severe; },
    get hints() { return s.hints; },
    get log() { return s.log; },
    get done() { return s.idx >= drill.steps.length; },
    get partial() { return s.partial; },
    step,

    /** The pilot moved a control. Returns { kind, text, events }. */
    act(ctl, to) {
      const def = controls[ctl];
      if (!def) throw new Error('Unknown control ' + ctl);
      if (this.done) return { kind: 'idle', text: 'Memory items уже выполнены.' };
      if (!nextPositions(def, s.state[ctl]).includes(to)) {
        return { kind: 'blocked', text: `${def.label}: из положения ${s.state[ctl]} нельзя перевести в ${to}.` };
      }
      if (def.neutral) {
        return { kind: 'neutral', text: `${def.ru}: сигнал принят. Это не пункт memory items, продолжайте.` };
      }
      const st = step();
      const expected = expectedOf(st);
      const hit = expected.find(e => e.ctl === ctl && e.to === to);
      if (hit) {
        // Momentary switches and push buttons spring back after the action.
        s.state[ctl] = def.momentary || (def.type === 'button' && !def.latch) ? def.init : to;
        if (def.momentary) s.state[ctl + ':last'] = to;
        s.log.push({ ctl, to, ok: true });
        if (st.all) {
          s.partial.add(`${ctl}:${to}`);
          if (s.partial.size < st.all.length) return { kind: 'partial', text: `${def.label} — ${to}. Теперь второй.` };
        }
        return { kind: 'step', text: st.say, events: finishStep(st) };
      }
      s.errors++;
      s.log.push({ ctl, to, ok: false });
      const key = `${ctl}:${to}`;
      const special = (drill.forbid && drill.forbid[key]) || (st.wrong && st.wrong[key]);
      if (special) {
        s.severe++;
        return { kind: 'wrong', severe: true, text: special };
      }
      return { kind: 'wrong', text: `${def.label} — ${to}: сейчас не этот шаг.` };
    },

    /** Reveal the next step; counts against the result. */
    hint() {
      const st = step();
      if (!st) return null;
      s.hints++;
      return st.say;
    },

    result() {
      return { ok: this.done && s.errors === 0 && s.hints === 0, errors: s.errors, hints: s.hints, severe: s.severe };
    }
  };
}
