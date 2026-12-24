// Sample fleet map for features/live-gps-geofencing.html.
// Everything here is invented sample data animated in the browser: no network calls, no real vehicles.
(function () {
  "use strict";

  var root = document.getElementById("fleetmap");
  if (!root) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var EN = {
    "gp.v.moving": "Moving", "gp.v.idle": "Idle", "m.stopped": "Stopped", "gp.v.lost": "Last known",
    "gp.ev.in": "{v} entered {s}", "gp.ev.out": "{v} left {s}", "gp.fm.noevents": "Waiting for the next geofence event…",
    "gp.s.bogura": "Bogura Depot", "gw.src": "Mymensingh Feed Mill", "gp.s.tangail": "Tangail Depot",
    "demo.src": "Gazipur Feed Mill", "gp.s.dhaka": "Dhaka Depot"
  };
  function t(key) {
    var bn = document.documentElement.lang === "bn" ? (window.OPTILOGIST_BN || {}) : {};
    return bn[key] || EN[key] || key;
  }

  var SITES = {
    bogura: { x: 120, y: 80, name: "gp.s.bogura" },
    mymensingh: { x: 600, y: 70, name: "gw.src" },
    tangail: { x: 230, y: 220, name: "gp.s.tangail" },
    gazipur: { x: 480, y: 260, name: "demo.src" },
    dhaka: { x: 560, y: 400, name: "gp.s.dhaka" }
  };
  var FENCE_R = 28;

  // state: moving vehicles run along a road and turn round at each end; the rest stay put.
  var VEHICLES = [
    { plate: "DM-TA 14-8821", to: "TO-20261014-0032", state: "moving", road: "fm-r1", from: "bogura", dest: "gazipur", speed: 54, t: 0.15, dir: 1 },
    { plate: "DM-TA 11-2201", to: "TO-20261014-0035", state: "moving", road: "fm-r2", from: "mymensingh", dest: "gazipur", speed: 48, t: 0.55, dir: 1 },
    { plate: "DM-THA 13-6604", to: "TO-20261014-0029", state: "moving", road: "fm-r3", from: "gazipur", dest: "dhaka", speed: 41, t: 0.3, dir: 1 },
    { plate: "CTG-DA 11-2093", to: "TO-RM-20261014-0088", state: "moving", road: "fm-r4", from: "tangail", dest: "dhaka", speed: 57, t: 0.7, dir: -1 },
    { plate: "DM-SHA 07-5510", to: "TO-20261014-0041", state: "moving", road: "fm-r5", from: "mymensingh", dest: "bogura", speed: 62, t: 0.4, dir: 1 },
    { plate: "DM-NA 19-4021", to: "TO-20261014-0038", state: "idle", road: "fm-r4", from: "tangail", dest: "dhaka", speed: 0, t: 0.38, dir: 1 },
    { plate: "DM-HA 03-4470", to: "TO-20261014-0027", state: "stopped", road: "fm-r1", from: "tangail", dest: "gazipur", speed: 0, t: 0.985, dir: 1 },
    { plate: "DM-GA 11-2345", to: "TO-20261014-0031", state: "lost", road: "fm-r2", from: "mymensingh", dest: "gazipur", speed: 0, t: 0.3, dir: 1 }
  ];
  var STATE_KEY = { moving: "gp.v.moving", idle: "gp.v.idle", stopped: "m.stopped", lost: "gp.v.lost" };
  var STATE_TAG = { moving: "tag--ok", idle: "tag--warn", stopped: "tag--info", lost: "tag--alert" };

  var layer = document.getElementById("fm-vehicles");
  var trail = document.getElementById("fm-trail");
  var list = document.getElementById("fm-list");
  var events = document.getElementById("fm-events");
  var card = {
    plate: document.getElementById("fm-c-plate"), status: document.getElementById("fm-c-status"),
    speed: document.getElementById("fm-c-speed"), to: document.getElementById("fm-c-to"), route: document.getElementById("fm-c-route")
  };
  var buttons = list.querySelectorAll("button[data-v]");
  var selected = 0;
  var trailPts = [];
  var eventLog = [];

  function el(name, attrs) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  VEHICLES.forEach(function (v, i) {
    v.path = document.getElementById(v.road);
    v.len = v.path.getTotalLength();
    v.inside = {};
    var g = el("g", { "class": "fm-veh fm-" + v.state, "data-v": i });
    g.appendChild(el("circle", { "class": "fm-veh__ring", r: 15 }));
    g.appendChild(el("circle", { "class": "fm-veh__body", r: 8 }));
    if (v.state === "moving") g.appendChild(el("path", { "class": "fm-veh__arrow", d: "M-3.5 3 L0 -4.5 L3.5 3 L0 1.2 Z" }));
    g.addEventListener("click", function () { select(i); });
    layer.appendChild(g);
    v.g = g;
    place(v);
  });

  function place(v) {
    var at = v.len * v.t;
    var p = v.path.getPointAtLength(at);
    var q = v.path.getPointAtLength(Math.min(v.len, Math.max(0, at + 2 * v.dir)));
    var angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
    v.x = p.x; v.y = p.y;
    v.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")");
    var arrow = v.g.querySelector(".fm-veh__arrow");
    if (arrow) arrow.setAttribute("transform", "rotate(" + angle.toFixed(0) + ")");
  }

  function clock() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  function renderEvents() {
    while (events.firstChild) events.removeChild(events.firstChild);
    if (!eventLog.length) {
      var empty = document.createElement("li");
      empty.className = "muted";
      empty.textContent = t("gp.fm.noevents");
      events.appendChild(empty);
      return;
    }
    eventLog.forEach(function (e) {
      var li = document.createElement("li");
      var text = document.createElement("span");
      text.textContent = t(e.kind).replace("{v}", e.plate).replace("{s}", t(SITES[e.site].name));
      var time = document.createElement("small");
      time.textContent = e.time;
      li.appendChild(text);
      li.appendChild(time);
      events.appendChild(li);
    });
  }

  function flash(site) {
    var g = root.querySelector('.fm-site[data-site="' + site + '"]');
    if (!g) return;
    g.classList.remove("is-hit");
    void g.getBoundingClientRect();
    g.classList.add("is-hit");
  }

  function checkFences(v) {
    Object.keys(SITES).forEach(function (key) {
      var s = SITES[key];
      var inside = Math.hypot(v.x - s.x, v.y - s.y) < FENCE_R;
      if (inside !== !!v.inside[key]) {
        v.inside[key] = inside;
        if (v.ready) {
          eventLog.unshift({ kind: inside ? "gp.ev.in" : "gp.ev.out", plate: v.plate, site: key, time: clock() });
          eventLog = eventLog.slice(0, 3);
          renderEvents();
          flash(key);
        }
      }
    });
    v.ready = true;
  }

  function renderCard() {
    var v = VEHICLES[selected];
    card.plate.textContent = v.plate;
    card.status.textContent = t(STATE_KEY[v.state]);
    card.status.className = "tag " + STATE_TAG[v.state];
    card.speed.textContent = v.state === "lost" ? "–" : Math.round(v.shown || v.speed) + " km/h";
    card.to.textContent = v.to;
    var a = SITES[v.dir > 0 ? v.from : v.dest].name, b = SITES[v.dir > 0 ? v.dest : v.from].name;
    card.route.textContent = t(a) + " → " + t(b);
  }

  function select(i) {
    selected = i;
    trailPts = [];
    trail.setAttribute("points", "");
    VEHICLES.forEach(function (v, j) { v.g.classList.toggle("is-selected", j === i); });
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === String(i) ? "true" : "false"); });
    renderCard();
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () { select(Number(b.getAttribute("data-v"))); });
  });

  VEHICLES.forEach(checkFences);
  select(0);
  renderEvents();

  // Re-render the script-written text when the visitor switches language.
  new MutationObserver(function () { renderCard(); renderEvents(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  // A full run along a road takes roughly 20 to 40 seconds, scaled by the vehicle's speed.
  var visible = true, last = 0, sinceText = 0;
  function frame(now) {
    if (!visible || document.hidden) { last = 0; requestAnimationFrame(frame); return; }
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    sinceText += dt;
    VEHICLES.forEach(function (v, i) {
      if (v.state !== "moving") return;
      v.t += v.dir * dt * (v.speed / 60) * (300 / v.len) * 0.06;
      if (v.t >= 1) { v.t = 1; v.dir = -1; }
      if (v.t <= 0) { v.t = 0; v.dir = 1; }
      place(v);
      checkFences(v);
      if (i === selected) {
        trailPts.push(v.x.toFixed(1) + "," + v.y.toFixed(1));
        if (trailPts.length > 90) trailPts.shift();
        trail.setAttribute("points", trailPts.join(" "));
      }
    });
    if (sinceText > 1.5) {
      sinceText = 0;
      VEHICLES.forEach(function (v, i) {
        if (v.state !== "moving") return;
        v.shown = v.speed + (Math.random() * 8 - 4);
        buttons[i].querySelector(".fm-speed").textContent = Math.round(v.shown) + " km/h";
      });
      renderCard();
    }
    requestAnimationFrame(frame);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(root);
  }
  requestAnimationFrame(frame);
})();
