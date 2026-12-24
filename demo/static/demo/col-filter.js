(function () {
  "use strict";

  var STORE_KEY = "optilogist-demo-master-data";
  var uid = 0;
  var pickers = [];
  var headerPanels = [];

  function poiOptions() {
    var recs = null;
    try {
      var s = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (s && s.entities && s.entities.poi) recs = s.entities.poi;
    } catch (e) { recs = null; }
    if (!recs) {
      var seed = window.DEMO_MASTER_SEED;
      recs = seed && seed.entities && seed.entities.poi ? seed.entities.poi.records : [];
    }
    return recs.map(function (r) {
      var f = r.fields || {};
      var code = f.poi_code || "", name = f.name || r.label || "";
      return { code: code, name: name, label: code ? name + " (" + code + ")" : name };
    }).filter(function (o) { return o.label; });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function icon(cls) {
    var i = el("i", "bi " + cls);
    i.setAttribute("aria-hidden", "true");
    return i;
  }

  /* Searchable single-choice picker: a button showing the value and a floating list with a search box. */
  function makePicker(title, labelId, options, onChoose) {
    var id = "ux-poi-picker-" + (++uid);
    var combo = el("button", "ux-poi-filter__combo");
    combo.type = "button";
    combo.setAttribute("aria-haspopup", "listbox");
    combo.setAttribute("aria-expanded", "false");
    combo.setAttribute("aria-controls", id + "-dd");
    var val = el("span", "ux-poi-filter__value is-placeholder", "All");
    val.id = id + "-value";
    combo.setAttribute("aria-labelledby", labelId + " " + val.id);
    combo.appendChild(val);
    var arrow = el("b", "ux-poi-filter__arrow");
    arrow.setAttribute("aria-hidden", "true");
    combo.appendChild(arrow);

    var dd = el("div", "ux-poi-filter__dropdown");
    dd.id = id + "-dd";
    dd.hidden = true;
    var search = el("input", "ux-poi-filter__search");
    search.type = "search";
    search.autocomplete = "off";
    search.setAttribute("aria-label", "Search " + title);
    var list = el("ul", "ux-poi-filter__list");
    list.id = id + "-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-labelledby", labelId);
    search.setAttribute("aria-controls", list.id);
    dd.appendChild(search);
    dd.appendChild(list);
    document.body.appendChild(dd);

    [{ code: "", label: "All" }].concat(options).forEach(function (o, n) {
      var li = el("li", "ux-poi-filter__option" + (n === 0 ? " is-selected" : ""));
      if (o.code) {
        li.appendChild(document.createTextNode(o.name + " "));
        li.appendChild(el("span", "ux-poi-filter__code", "(" + o.code + ")"));
      } else {
        li.textContent = o.label;
      }
      li.id = id + "-opt-" + n;
      li.setAttribute("role", "option");
      li.setAttribute("data-code", o.code);
      list.appendChild(li);
    });
    var none = el("li", "ux-poi-filter__none", "No results found");
    none.hidden = true;
    list.appendChild(none);

    var current = "", active = 0;

    function items() { return Array.prototype.slice.call(list.querySelectorAll(".ux-poi-filter__option:not([hidden])")); }
    function highlight(i) {
      var v = items();
      if (!v.length) { search.removeAttribute("aria-activedescendant"); return; }
      active = Math.max(0, Math.min(i, v.length - 1));
      v.forEach(function (li, n) {
        li.classList.toggle("is-highlighted", n === active);
        li.setAttribute("aria-selected", n === active ? "true" : "false");
      });
      search.setAttribute("aria-activedescendant", v[active].id);
      v[active].scrollIntoView({ block: "nearest" });
    }
    function filterList() {
      var q = search.value.trim().toLowerCase(), any = false;
      list.querySelectorAll(".ux-poi-filter__option").forEach(function (li) {
        var ok = !q || li.textContent.toLowerCase().indexOf(q) >= 0;
        li.hidden = !ok;
        if (ok) any = true;
      });
      none.hidden = any;
      highlight(0);
    }
    function place() {
      var r = combo.getBoundingClientRect();
      var w = Math.min(Math.max(r.width, 240), window.innerWidth - 16);
      dd.style.width = w + "px";
      dd.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + "px";
      dd.style.top = (r.bottom + 2) + "px";
    }
    function close() {
      if (dd.hidden) return;
      dd.hidden = true;
      combo.setAttribute("aria-expanded", "false");
    }
    function open() {
      pickers.forEach(function (p) { if (p.dd !== dd) p.close(); });
      dd.hidden = false;
      combo.setAttribute("aria-expanded", "true");
      place();
      search.value = "";
      filterList();
      items().forEach(function (li, n) { if (li.getAttribute("data-code") === current) active = n; });
      highlight(active);
      search.focus();
    }
    function choose(li) {
      current = li.getAttribute("data-code");
      val.textContent = li.textContent;
      val.classList.toggle("is-placeholder", !current);
      list.querySelectorAll(".ux-poi-filter__option").forEach(function (o) { o.classList.toggle("is-selected", o === li); });
      close();
      combo.focus();
      onChoose(current);
    }

    combo.addEventListener("click", function (e) { e.stopPropagation(); if (dd.hidden) open(); else close(); });
    combo.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); open(); }
    });
    dd.addEventListener("click", function (e) { e.stopPropagation(); });
    search.addEventListener("input", filterList);
    search.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); var it = items()[active]; if (it) choose(it); }
      else if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); close(); combo.focus(); }
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest(".ux-poi-filter__option");
      if (li && !li.hidden) highlight(items().indexOf(li));
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest(".ux-poi-filter__option");
      if (li) choose(li);
    });

    var picker = { combo: combo, dd: dd, close: close, place: place };
    pickers.push(picker);
    return picker;
  }

  /* Filtering the rows on the page */
  var targets = [];

  function columnIndex(table, th) {
    return Array.prototype.indexOf.call(th.parentNode.children, th);
  }

  function cellMatches(cell, code) {
    if (!cell) return false;
    var tagged = cell.getAttribute("data-poi");
    if (tagged != null) return tagged === code;
    return cell.textContent.indexOf("(" + code + ")") >= 0;
  }

  function applyFilters(table) {
    if (!table || !table.tBodies[0]) return null;
    var tbody = table.tBodies[0];
    var active = targets.filter(function (t) { return t.table === table && t.code && (t.th || t.rowLevel); });
    var old = tbody.querySelector("tr.ux-col-filter-empty");
    if (old) old.remove();
    var shown = 0;
    Array.prototype.forEach.call(tbody.rows, function (tr) {
      var ok = active.every(function (t) {
        if (t.th) return cellMatches(tr.cells[columnIndex(table, t.th)], t.code);
        return !tr.hasAttribute("data-poi") || tr.getAttribute("data-poi") === t.code;
      });
      tr.classList.toggle("ux-col-filter-hidden", !ok);
      if (ok) shown++;
    });
    if (active.length && !shown) {
      var row = el("tr", "ux-col-filter-empty");
      var td = el("td", null, "No rows match the selected POI on this page.");
      td.colSpan = table.tHead ? table.tHead.rows[0].cells.length : 1;
      row.appendChild(td);
      tbody.appendChild(row);
    }
    return shown;
  }

  function changed(target, code) {
    target.code = code;
    var shown = applyFilters(target.table);
    if (!window.demoToast) return;
    if (!code) window.demoToast("Showing all rows.");
    else if (shown == null) window.demoToast("0 matching rows on this page.");
    else window.demoToast(shown + " matching row" + (shown === 1 ? "" : "s") + " on this page.");
  }

  /* Variant 1: magnifier in a column header opening a small card */
  function closeHeaderPanels(except) {
    headerPanels.forEach(function (h) {
      if (h.panel === except) return;
      h.panel.hidden = true;
      h.btn.setAttribute("aria-expanded", "false");
      h.btn.classList.toggle("is-open", false);
    });
  }

  function buildHeader(th, options) {
    var title = th.getAttribute("data-ux-poi-filter");
    var text = th.querySelector(".text") || th;
    var id = "ux-poi-filter-" + (++uid);
    var target = { table: th.closest("table"), th: th, code: "" };
    targets.push(target);

    var btn = el("button", "ux-col-filter__btn");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", id);
    btn.setAttribute("aria-label", "Search " + title);
    btn.title = "Search " + title;
    btn.appendChild(icon("bi-search"));
    text.appendChild(btn);

    var panel = el("div", "ux-col-filter__panel ux-poi-filter__panel");
    panel.id = id;
    panel.hidden = true;
    var lab = el("span", "ux-poi-filter__label", title);
    lab.id = id + "-label";
    panel.appendChild(lab);
    var picker = makePicker(title, lab.id, options, function (code) {
      btn.classList.toggle("is-active", !!code);
      changed(target, code);
    });
    panel.appendChild(picker.combo);
    document.body.appendChild(panel);

    function place() {
      var r = btn.getBoundingClientRect();
      panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - panel.offsetWidth - 8)) + "px";
      panel.style.top = (r.bottom + 6) + "px";
      if (!picker.dd.hidden) picker.place();
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var opening = panel.hidden;
      closeHeaderPanels(opening ? panel : null);
      pickers.forEach(function (p) { p.close(); });
      panel.hidden = !opening;
      btn.setAttribute("aria-expanded", opening ? "true" : "false");
      if (opening) { place(); picker.combo.focus(); }
    });
    panel.addEventListener("click", function (e) { e.stopPropagation(); picker.close(); });
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && picker.dd.hidden) { closeHeaderPanels(null); btn.focus(); }
    });
    headerPanels.push({ panel: panel, btn: btn, place: place });
  }

  /* Variant 2: labelled picker next to the search box */
  function buildToolbar(slot, options) {
    var title = slot.getAttribute("data-ux-poi-toolbar");
    var col = slot.getAttribute("data-ux-poi-column");
    var table = document.getElementById("result_list");
    var th = col && table ? table.querySelector("thead th.column-" + col) : null;
    var target = { table: table, th: th, code: "", rowLevel: !th };
    targets.push(target);
    var id = "ux-poi-toolbar-" + (++uid);
    var lab = el("span", "ux-toolbar-label", title);
    lab.id = id + "-label";
    slot.appendChild(lab);
    var picker = makePicker(title, lab.id, options, function (code) { changed(target, code); });
    slot.appendChild(picker.combo);
  }

  function reposition(e) {
    if (e && e.target && e.target.closest && e.target.closest(".ux-poi-filter__dropdown")) return;
    headerPanels.forEach(function (h) { if (!h.panel.hidden) h.place(); });
    pickers.forEach(function (p) { if (!p.dd.hidden) p.place(); });
  }

  function init() {
    var ths = document.querySelectorAll("th[data-ux-poi-filter]");
    var slots = document.querySelectorAll("[data-ux-poi-toolbar]");
    if (!ths.length && !slots.length) return;
    var options = poiOptions();
    ths.forEach(function (th) { buildHeader(th, options); });
    slots.forEach(function (slot) { buildToolbar(slot, options); });
    document.addEventListener("click", function () {
      closeHeaderPanels(null);
      pickers.forEach(function (p) { p.close(); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      pickers.forEach(function (p) { if (!p.dd.hidden) { p.close(); p.combo.focus(); } });
    });
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
