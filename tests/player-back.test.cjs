const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "player.js"), "utf8");

function setup({closeOnBack = true, canClose = true} = {}) {
  const nodes = new Map(), events = {}, timers = [], replacements = [], pushes = [];
  let closes = 0;
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      href:"https://example.test/Iron-Key/games.html", hidden:false,
      addEventListener(type, fn) { this[type] = fn; },
      hasAttribute() { return false; }
    });
    return nodes.get(id);
  }
  const location = {
    href:"https://example.test/Iron-Key/play.html?game=IKS-2048.html" + (closeOnBack ? "&closeOnBack=1" : ""),
    replace(url) { replacements.push(url); }
  };
  const window = {
    closed:false,
    close() { closes++; if (canClose) this.closed = true; },
    addEventListener(type, fn) { events[type] = fn; }
  };
  const history = {state:null, pushState(state) { this.state = state; pushes.push(state); }};
  const document = {getElementById:node, addEventListener() {}, fullscreenEnabled:false};
  vm.runInNewContext(source, {
    window, document, location, history, URL,
    setTimeout(fn, delay) { timers.push({fn, delay}); return timers.length; },
    clearTimeout() {}
  });
  return {node, events, timers, replacements, pushes, window, get closes() { return closes; }};
}

test("Back closes an Iron Key game tab", () => {
  const s = setup();
  let prevented = false;
  s.node("player-back").click({button:0, preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(s.closes, 1);
  s.timers.find(t => t.delay === 200).fn();
  assert.equal(s.replacements.length, 0);
  assert.equal(s.pushes.length, 1);
});

test("Back returns to the detail page when closing is blocked", () => {
  const s = setup({canClose:false});
  s.events.popstate({state:null});
  s.timers.find(t => t.delay === 200).fn();
  assert.equal(s.closes, 1);
  assert.match(s.replacements[0], /game\.html\?game=IKS-2048\.html/);
});

test("direct player visits keep normal navigation", () => {
  const s = setup({closeOnBack:false});
  assert.equal(s.pushes.length, 0);
  assert.equal(s.events.popstate, undefined);
  assert.equal(s.node("player-back").click, undefined);
});
