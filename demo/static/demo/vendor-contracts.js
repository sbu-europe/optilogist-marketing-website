(function () {
  "use strict";

  var NOT_SAVED = "In the live demo, only Master Data, user and driver changes are saved. This form isn’t saved.";
  var STORE_KEY = "optilogist-demo-vendor-contracts";
  var MSG_KEY = "optilogist-demo-site-message";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* Sample contracts shown on the list page, used for the overlap check on the add form. */
  var SEED = [
    ["Jamuna Carriers", "Bhola Hub", "Chittagong Hub", "Poultry Feed", "2026-08-01", "2027-07-31", "Active"],
    ["Jamuna Carriers", "Bhola Hub", "Chittagong Hub", "Fish Feed", "2026-08-01", "2027-07-31", "Active"],
    ["Jamuna Carriers", "Bhola Hub", "Chittagong Hub", "Cattle Feed", "2026-08-01", "2027-07-31", "Active"],
    ["Meghna Logistics", "Chottogram Hub", "Chittagong Hub", "Poultry Feed", "2026-08-15", "2027-08-14", "Active"],
    ["Meghna Logistics", "Chottogram Hub", "Chittagong Hub", "Day-old Chicks", "2026-08-15", "2027-08-14", "Active"],
    ["Padma Transport", "Bhaluka Hub", "Bhola Hub", "Eggs", "2026-09-01", "2027-08-31", "Active"],
    ["Padma Transport", "Chittagong Hub", "Bhola Hub", "Fish Feed", "2026-07-01", "2026-12-31", "Active"],
    ["Padma Transport", "Bhaluka Hub", "Bhola Hub", "Poultry Feed", "2026-06-01", "2026-08-18", "Closed"]
  ];

  function toast(msg) { if (window.demoToast) window.demoToast(msg); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayIso() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fmtDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return "—";
    return p[2] + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0];
  }
  function fmtCreated(d) {
    return pad(d.getDate()) + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function load() {
    try {
      var v = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function save(list) { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {} }
  function flash(text) { try { sessionStorage.setItem(MSG_KEY, text); } catch (e) {} }
  function labelOf(c) {
    return c.vendor + " · " + c.source + " → " + c.destination + " · " + c.category + " · " + fmtDate(c.start) + " – " + fmtDate(c.end);
  }
  function closeContracts(ids) {
    var list = load(), t = todayIso(), n = 0;
    list.forEach(function (c) {
      if (ids.indexOf(c.id) >= 0 && c.status === "Active") { c.status = "Closed"; c.end = t; n++; }
    });
    save(list);
    return n;
  }

  /* ---------- List page: show contracts added in this session (runs before other scripts bind) ---------- */
  function cell(tag, text, cls) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function badge(status) {
    return cell("span", status, "ux-badge ux-badge--" + (status === "Active" ? "active" : "neutral"));
  }
  function injectRows() {
    var table = document.getElementById("result_list");
    if (!table || !table.classList.contains("ux-vc-list")) return;
    var tbody = table.querySelector("tbody");
    var added = load();
    if (!added.length) return;

    added.slice().reverse().forEach(function (c) {
      var tr = document.createElement("tr");
      tr.setAttribute("data-contract-label", labelOf(c));
      tr.setAttribute("data-demo-contract", c.id);

      var tdCb = cell("td", null, "action-checkbox");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.name = "_picked"; cb.value = c.id; cb.className = "action-select";
      cb.setAttribute("aria-label", "Select contract");
      tdCb.appendChild(cb);
      tr.appendChild(tdCb);

      var th = cell("th", null); th.scope = "row";
      var a = cell("a", c.vendor); a.href = "vendor-contracts-view.html#" + encodeURIComponent(c.id);
      th.appendChild(a);
      tr.appendChild(th);
      tr.appendChild(cell("td", c.source));
      tr.appendChild(cell("td", c.destination));
      var tdCat = cell("td", null);
      var wrap = cell("div", null, "ux-vc-categories");
      var b = cell("span", c.category, "ux-badge ux-badge--neutral"); b.title = c.category;
      wrap.appendChild(b); tdCat.appendChild(wrap);
      tr.appendChild(tdCat);
      tr.appendChild(cell("td", c.rate, "ux-vc-rate"));
      tr.appendChild(cell("td", fmtDate(c.start)));
      tr.appendChild(cell("td", fmtDate(c.end)));
      var tdSt = cell("td", null); tdSt.appendChild(badge(c.status)); tr.appendChild(tdSt);

      tbody.insertBefore(tr, tbody.firstChild);
    });

    // Add any new values to the column filters
    table.querySelectorAll("select[data-col-filter]").forEach(function (sel) {
      var col = parseInt(sel.getAttribute("data-col-filter"), 10);
      var have = {};
      Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = true; });
      var values = [];
      tbody.querySelectorAll("tr").forEach(function (tr) {
        var v = tr.children[col] ? tr.children[col].textContent.trim() : "";
        if (v && !have[v]) { have[v] = true; values.push(v); }
      });
      var opts = Array.prototype.slice.call(sel.options, 1).map(function (o) { return o.value; }).concat(values).sort();
      while (sel.options.length > 1) sel.remove(1);
      opts.forEach(function (v) { var o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
    });

    var total = tbody.querySelectorAll("tr").length;
    var count = document.getElementById("vc-result-count");
    if (count) count.textContent = total + " results";
    var pag = document.querySelector("#listing .paginator");
    if (pag) pag.textContent = total + " contracts";
    var counter = document.querySelector(".action-counter");
    if (counter) { counter.setAttribute("data-actions-icnt", String(total)); counter.textContent = "0 of " + total + " selected"; }
  }

  /* ---------- Detail view for a contract added in this session ---------- */
  var viewing = null;
  function initView() {
    var view = document.getElementById("vc-view");
    if (!view) return;
    window.addEventListener("hashchange", function () { location.reload(); });
    var id = decodeURIComponent((location.hash || "").slice(1));
    var c = null;
    load().forEach(function (x) { if (x.id === id) c = x; });
    if (!c) {
      view.hidden = true;
      document.getElementById("vc-view-missing").hidden = false;
      var f = document.getElementById("vc-close-form"); if (f) f.style.display = "none";
      return;
    }
    viewing = c;
    var values = {
      vendor: c.vendor, source: c.source, destination: c.destination, category: c.category,
      rate: c.rate, start: fmtDate(c.start), end: fmtDate(c.end), status: c.status, created: c.created
    };
    document.querySelectorAll("[data-vc-field]").forEach(function (el) {
      var k = el.getAttribute("data-vc-field");
      if (values[k] != null) el.textContent = values[k];
    });
    document.title = c.vendor + " | Demo Agro Ltd Admin";
    var form = document.getElementById("vc-close-form");
    if (form) {
      form.setAttribute("data-contract-label", labelOf(c));
      if (c.status !== "Active") form.style.display = "none";
    }
  }

  /* ---------- Column header filters ---------- */
  function initColumnFilters() {
    var list = document.getElementById("result_list");
    if (!list) return;
    var buttons = list.querySelectorAll(".ux-col-filter__btn");
    var selects = list.querySelectorAll("select[data-col-filter]");
    var count = document.getElementById("vc-result-count");

    function closeAll(except) {
      buttons.forEach(function (b) {
        var panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel && panel !== except) { panel.hidden = true; b.setAttribute("aria-expanded", "false"); }
      });
    }
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (!panel) return;
        var open = panel.hidden;
        closeAll(panel);
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) { var s = panel.querySelector("select"); if (s) s.focus(); }
      });
    });
    list.querySelectorAll(".ux-col-filter__panel").forEach(function (p) {
      p.addEventListener("click", function (e) { e.stopPropagation(); });
    });
    document.addEventListener("click", function () { closeAll(null); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(null); });

    function apply() {
      var shown = 0;
      list.querySelectorAll("tbody tr").forEach(function (tr) {
        var ok = true;
        selects.forEach(function (sel) {
          if (!sel.value) return;
          var c = tr.children[parseInt(sel.getAttribute("data-col-filter"), 10)];
          if (!c || c.textContent.trim() !== sel.value) ok = false;
        });
        tr.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      selects.forEach(function (sel) {
        var btn = list.querySelector('[aria-controls="' + sel.closest(".ux-col-filter__panel").id + '"]');
        if (btn) btn.classList.toggle("is-active", !!sel.value);
      });
      if (count) count.textContent = shown + (shown === 1 ? " result" : " results");
    }
    selects.forEach(function (sel) { sel.addEventListener("change", apply); });
  }

  /* ---------- Close dialog (list bulk action and detail-page button) ---------- */
  function initCloseDialog() {
    var dialog = document.getElementById("vc-close-dialog");
    if (!dialog) return;
    var listEl = document.getElementById("vc-close-list");
    var pending = { demoIds: [], other: 0 };

    function open(labels) {
      listEl.textContent = "";
      labels.forEach(function (text) { listEl.appendChild(cell("li", text)); });
      dialog.hidden = false;
      document.getElementById("vc-close-cancel").focus();
    }
    function close() { dialog.hidden = true; }

    document.getElementById("vc-close-cancel").addEventListener("click", close);
    document.getElementById("vc-close-confirm").addEventListener("click", function () {
      close();
      if (!pending.demoIds.length) { toast(NOT_SAVED); return; }
      var n = closeContracts(pending.demoIds);
      if (pending.other) toast("Only contracts added in the live demo can be closed. The sample contracts aren’t changed.");
      flash(n === 1 ? "1 contract was closed." : n + " contracts were closed.");
      location.reload();
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dialog.hidden) close(); });

    window.DEMO_SUBMIT_HANDLERS = window.DEMO_SUBMIT_HANDLERS || [];
    window.DEMO_SUBMIT_HANDLERS.push(function (form) {
      if (form.id === "vc-close-form") {
        pending = viewing ? { demoIds: [viewing.id], other: 0 } : { demoIds: [], other: 1 };
        open([form.getAttribute("data-contract-label") || "Contract"]);
        return true;
      }
      if (form.id === "listing-form") {
        var sel = form.querySelector("select[name='action']");
        if (!sel || sel.value !== "close") return false;
        var labels = [];
        pending = { demoIds: [], other: 0 };
        form.querySelectorAll("input.action-select:checked").forEach(function (cb) {
          var tr = cb.closest("tr");
          labels.push((tr && tr.getAttribute("data-contract-label")) || "Contract");
          var id = tr && tr.getAttribute("data-demo-contract");
          if (id) pending.demoIds.push(id); else pending.other++;
        });
        if (labels.length) open(labels);
        return true;
      }
      return false;
    });

    var btn = document.querySelector(".ux-toolbar-action-btn[data-action='close']");
    if (btn) btn.classList.add("ux-toolbar-action-btn--danger");
  }

  /* ---------- Add form ---------- */
  function initCategoryPicker() {
    var picker = document.getElementById("vc-category-picker");
    var source = document.getElementById("id_categories");
    if (!picker || !source) return;
    var control = picker.querySelector(".ux-vc-multi__control");
    var panel = picker.querySelector(".ux-vc-multi__panel");
    var search = picker.querySelector(".ux-vc-multi__search");
    var all = document.getElementById("id_categories_select_all");
    var box = picker.querySelector(".ux-vc-multi__options");
    var value = picker.querySelector(".ux-vc-multi__value");

    Array.prototype.forEach.call(source.options, function (opt) {
      var label = cell("label", null, "ux-vc-multi__option");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = opt.value;
      label.appendChild(cb);
      label.appendChild(cell("span", opt.textContent));
      box.appendChild(label);
      cb.addEventListener("change", function () { opt.selected = cb.checked; sync(); });
    });

    function boxes() { return box.querySelectorAll("input[type=checkbox]"); }
    function sync() {
      var names = [];
      Array.prototype.forEach.call(source.options, function (o) { if (o.selected) names.push(o.textContent); });
      var total = source.options.length;
      all.checked = names.length === total;
      value.classList.toggle("is-placeholder", !names.length);
      value.textContent = !names.length ? "Select categories" : names.length === total ? "All categories" : names.join(", ");
    }
    all.addEventListener("change", function () {
      boxes().forEach(function (cb, i) { cb.checked = all.checked; source.options[i].selected = all.checked; });
      sync();
    });
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      box.querySelectorAll(".ux-vc-multi__option").forEach(function (l) {
        l.hidden = q && l.textContent.toLowerCase().indexOf(q) < 0;
      });
    });
    control.addEventListener("click", function (e) {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
      control.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
      if (!panel.hidden) search.focus();
    });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function () { panel.hidden = true; control.setAttribute("aria-expanded", "false"); });
  }

  function selectedText(sel) { return sel && sel.value ? sel.options[sel.selectedIndex].textContent.trim() : ""; }

  function initAddForm() {
    var form = document.getElementById("vc-add-form");
    if (!form) return;
    var src = document.getElementById("source-poi");
    var dst = document.getElementById("destination-poi");
    src.addEventListener("change", function () {
      Array.prototype.forEach.call(dst.options, function (o) {
        var same = !!o.value && o.value === src.value;
        o.hidden = same; o.disabled = same;
      });
      if (dst.value && dst.value === src.value) dst.value = "";
    });
    document.getElementById("id_end_date").min = todayIso();

    function clearErrors() {
      form.querySelectorAll(".errorlist, .errornote").forEach(function (el) { el.remove(); });
      form.querySelectorAll(".form-row.errors").forEach(function (el) { el.classList.remove("errors"); });
    }
    function fieldError(rowClass, msg) {
      var row = form.querySelector(".form-row." + rowClass);
      if (!row) return;
      row.classList.add("errors");
      var ul = cell("ul", null, "errorlist");
      ul.appendChild(cell("li", msg));
      row.insertBefore(ul, row.firstChild);
    }

    window.DEMO_SUBMIT_HANDLERS = window.DEMO_SUBMIT_HANDLERS || [];
    window.DEMO_SUBMIT_HANDLERS.push(function (f) {
      if (f !== form) return false;
      clearErrors();
      var vendor = selectedText(document.getElementById("id_vendor"));
      var source = selectedText(src);
      var destination = selectedText(dst);
      var cats = [];
      Array.prototype.forEach.call(document.getElementById("id_categories").options, function (o) { if (o.selected) cats.push(o.textContent.trim()); });
      var rateRaw = document.getElementById("id_rate_per_kg").value.trim();
      var start = document.getElementById("id_start_date").value;
      var end = document.getElementById("id_end_date").value;
      var errors = 0;
      function err(row, msg) { fieldError(row, msg); errors++; }

      if (!vendor) err("field-vendor", "This field is required.");
      if (!source) err("field-source_poi", "This field is required.");
      if (!destination) err("field-destination_poi", "This field is required.");
      else if (destination === source) err("field-destination_poi", "The destination POI must be different from the source POI.");
      if (!cats.length) err("field-categories", "This field is required.");
      if (!rateRaw) err("field-rate_per_kg", "This field is required.");
      else if (!/^\d+(\.\d+)?$/.test(rateRaw)) err("field-rate_per_kg", "Enter a number.");
      else if (!/^\d+(\.\d{1,2})?$/.test(rateRaw)) err("field-rate_per_kg", "Ensure that there are no more than 2 decimal places.");
      else if (parseFloat(rateRaw) <= 0) err("field-rate_per_kg", "Rate per KG must be greater than zero.");
      if (!start) err("field-start_date", "This field is required.");
      if (!end) err("field-end_date", "This field is required.");
      else if (end < todayIso()) err("field-end_date", "The end date cannot be a previous date.");
      else if (start && end < start) err("field-end_date", "The end date must be on or after the start date.");

      var existing = load();
      if (!errors) {
        var clash = [];
        cats.forEach(function (cat) {
          var hit = SEED.some(function (s) {
            return s[6] === "Active" && s[0] === vendor && s[1] === source && s[2] === destination && s[3] === cat && start <= s[5] && end >= s[4];
          }) || existing.some(function (c) {
            return c.status === "Active" && c.vendor === vendor && c.source === source && c.destination === destination && c.category === cat && start <= c.end && end >= c.start;
          });
          if (hit) clash.push(cat);
        });
        if (clash.length) {
          err("field-categories", "An active contract for this vendor, route, and category overlaps these dates: " + clash.join(", ") + ". Close that contract first, or start the new one after its end date.");
        }
      }

      if (errors) {
        var note = cell("p", errors === 1 ? "Please correct the error below." : "Please correct the errors below.", "errornote");
        form.insertBefore(note, form.firstChild);
        note.scrollIntoView({ block: "center" });
        return true;
      }

      var now = new Date();
      var rate = parseFloat(rateRaw).toFixed(2);
      cats.forEach(function (cat, i) {
        existing.push({
          id: "demo-" + now.getTime().toString(36) + "-" + i,
          vendor: vendor, source: source, destination: destination, category: cat,
          rate: rate, start: start, end: end, status: "Active", created: fmtCreated(now)
        });
      });
      save(existing);
      flash(cats.length === 1 ? "The contract was added." : cats.length + " contracts were added, one for each category.");
      location.href = "vendor-contracts.html";
      return true;
    });
  }

  // Deferred script: the page is parsed, other scripts have not bound their DOMContentLoaded work yet.
  injectRows();

  document.addEventListener("DOMContentLoaded", function () {
    initView();
    initColumnFilters();
    initCloseDialog();
    initCategoryPicker();
    initAddForm();
  });
})();
