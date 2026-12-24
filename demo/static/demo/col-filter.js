(function () {
  "use strict";

  var STORE_KEY = "optilogist-demo-master-data";
  var uid = 0;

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
      return { code: code, label: code ? name + " (" + code + ")" : name };
    }).filter(function (o) { return o.label; });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function cellIndex(th) {
    return Array.prototype.indexOf.call(th.parentNode.children, th);
  }

  function applyFilters(table) {
    var filters = Array.prototype.slice.call(table.querySelectorAll("th[data-ux-poi-filter]"))
      .map(function (th) { return { idx: cellIndex(th), code: th.getAttribute("data-ux-poi-value") || "" }; })
      .filter(function (f) { return f.code; });
    var tbody = table.tBodies[0];
    if (!tbody) return 0;
    var old = tbody.querySelector("tr.ux-col-filter-empty");
    if (old) old.remove();
    var shown = 0;
    Array.prototype.forEach.call(tbody.rows, function (tr) {
      var ok = filters.every(function (f) {
        var cell = tr.cells[f.idx];
        return cell && cell.textContent.indexOf("(" + f.code + ")") >= 0;
      });
      tr.classList.toggle("ux-col-filter-hidden", !ok);
      if (ok) shown++;
    });
    if (filters.length && !shown) {
      var row = el("tr", "ux-col-filter-empty");
      var td = el("td", null, "No rows match the selected POI on this page.");
      td.colSpan = table.tHead ? table.tHead.rows[0].cells.length : 1;
      row.appendChild(td);
      tbody.appendChild(row);
    }
    return shown;
  }

  function closeAll(except) {
    document.querySelectorAll(".ux-poi-filter__panel").forEach(function (p) {
      if (p === except) return;
      p.hidden = true;
      var b = document.querySelector('[aria-controls="' + p.id + '"]');
      if (b) b.setAttribute("aria-expanded", "false");
      closeDropdown(p);
    });
  }

  function closeDropdown(panel) {
    var dd = panel.querySelector(".ux-poi-filter__dropdown");
    var combo = panel.querySelector(".ux-poi-filter__combo");
    if (dd) dd.hidden = true;
    if (combo) combo.setAttribute("aria-expanded", "false");
  }

  function build(th, options) {
    var table = th.closest("table");
    var title = th.getAttribute("data-ux-poi-filter");
    var text = th.querySelector(".text") || th;
    var id = "ux-poi-filter-" + (++uid);

    var btn = el("button", "ux-col-filter__btn");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", id);
    btn.setAttribute("aria-label", "Search " + title);
    btn.title = "Search " + title;
    var ico = el("i", "bi bi-search");
    ico.setAttribute("aria-hidden", "true");
    btn.appendChild(ico);
    text.appendChild(btn);

    var panel = el("div", "ux-col-filter__panel ux-poi-filter__panel");
    panel.id = id;
    panel.hidden = true;
    var lab = el("span", "ux-poi-filter__label", title);
    lab.id = id + "-label";
    panel.appendChild(lab);

    var combo = el("button", "ux-poi-filter__combo");
    combo.type = "button";
    combo.setAttribute("aria-haspopup", "listbox");
    combo.setAttribute("aria-expanded", "false");
    combo.setAttribute("aria-labelledby", id + "-label " + id + "-value");
    var val = el("span", "ux-poi-filter__value", "All");
    val.id = id + "-value";
    var caret = el("i", "bi bi-chevron-down");
    caret.setAttribute("aria-hidden", "true");
    combo.appendChild(val);
    combo.appendChild(caret);
    panel.appendChild(combo);

    var dd = el("div", "ux-poi-filter__dropdown");
    dd.hidden = true;
    var search = el("input", "ux-poi-filter__search");
    search.type = "search";
    search.setAttribute("aria-label", "Search " + title);
    search.autocomplete = "off";
    var list = el("ul", "ux-poi-filter__list");
    list.id = id + "-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-labelledby", id + "-label");
    search.setAttribute("aria-controls", list.id);
    dd.appendChild(search);
    dd.appendChild(list);
    panel.appendChild(dd);
    document.body.appendChild(panel);

    var all = [{ code: "", label: "All" }].concat(options);
    var active = 0;

    function visibleItems() { return Array.prototype.slice.call(list.querySelectorAll('li:not([hidden])')); }
    function highlight(i) {
      var items = visibleItems();
      if (!items.length) return;
      active = Math.max(0, Math.min(i, items.length - 1));
      items.forEach(function (li, n) { li.classList.toggle("is-highlighted", n === active); li.setAttribute("aria-selected", n === active ? "true" : "false"); });
      search.setAttribute("aria-activedescendant", items[active].id);
      items[active].scrollIntoView({ block: "nearest" });
    }

    all.forEach(function (o, n) {
      var li = el("li", "ux-poi-filter__option", o.label);
      li.id = id + "-opt-" + n;
      li.setAttribute("role", "option");
      li.setAttribute("data-code", o.code);
      list.appendChild(li);
    });
    var none = el("li", "ux-poi-filter__none", "No results found");
    none.hidden = true;
    list.appendChild(none);

    function filterList() {
      var q = search.value.trim().toLowerCase();
      var any = false;
      list.querySelectorAll(".ux-poi-filter__option").forEach(function (li) {
        var ok = !q || li.textContent.toLowerCase().indexOf(q) >= 0;
        li.hidden = !ok;
        if (ok) any = true;
      });
      none.hidden = any;
      highlight(0);
    }

    function choose(li) {
      var code = li.getAttribute("data-code");
      th.setAttribute("data-ux-poi-value", code);
      val.textContent = li.textContent;
      btn.classList.toggle("is-active", !!code);
      list.querySelectorAll(".ux-poi-filter__option").forEach(function (o) { o.classList.toggle("is-selected", o === li); });
      closeDropdown(panel);
      combo.focus();
      var shown = applyFilters(table);
      if (window.demoToast) window.demoToast(code ? shown + " matching row" + (shown === 1 ? "" : "s") + " on this page." : "Showing all rows.");
    }

    function place() {
      var r = btn.getBoundingClientRect();
      var w = panel.offsetWidth;
      var left = Math.min(r.left, window.innerWidth - w - 8);
      panel.style.left = Math.max(8, left) + "px";
      panel.style.top = (r.bottom + 6) + "px";
    }

    panel.uxPlace = place;

    function openDropdown() {
      dd.hidden = false;
      combo.setAttribute("aria-expanded", "true");
      search.value = "";
      filterList();
      var cur = th.getAttribute("data-ux-poi-value") || "";
      var items = visibleItems();
      items.forEach(function (li, n) { if (li.getAttribute("data-code") === cur) active = n; });
      highlight(active);
      search.focus();
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = panel.hidden;
      closeAll(open ? panel : null);
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { place(); combo.focus(); }
    });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    combo.addEventListener("click", function () { if (dd.hidden) openDropdown(); else closeDropdown(panel); });
    combo.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); openDropdown(); }
    });
    search.addEventListener("input", filterList);
    search.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); var it = visibleItems()[active]; if (it) choose(it); }
      else if (e.key === "Escape") { e.preventDefault(); closeDropdown(panel); combo.focus(); }
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest(".ux-poi-filter__option");
      if (li && !li.hidden) highlight(visibleItems().indexOf(li));
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest(".ux-poi-filter__option");
      if (li) choose(li);
    });
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && dd.hidden) { closeAll(null); btn.focus(); }
    });
    list.querySelector(".ux-poi-filter__option").classList.add("is-selected");
  }

  function init() {
    var ths = document.querySelectorAll("th[data-ux-poi-filter]");
    if (!ths.length) return;
    var options = poiOptions();
    ths.forEach(function (th) { build(th, options); });
    document.addEventListener("click", function () { closeAll(null); });
    function reposition(e) {
      if (e && e.target && e.target.closest && e.target.closest(".ux-poi-filter__panel")) return;
      document.querySelectorAll(".ux-poi-filter__panel").forEach(function (p) { if (!p.hidden && p.uxPlace) p.uxPlace(); });
    }
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
