(function () {
  "use strict";

  var NOT_SAVED = "In the live demo, only Master Data, user and driver changes are saved. This form isn’t saved.";

  function toast(msg) { if (window.demoToast) window.demoToast(msg); }

  /* Column header filters (Vendor, Source, Destination, Categories) */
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
          var cell = tr.children[parseInt(sel.getAttribute("data-col-filter"), 10)];
          if (!cell || cell.textContent.trim() !== sel.value) ok = false;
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

  /* Close dialog: list bulk action and detail-page button */
  function initCloseDialog() {
    var dialog = document.getElementById("vc-close-dialog");
    if (!dialog) return;
    var listEl = document.getElementById("vc-close-list");

    function open(labels) {
      listEl.textContent = "";
      labels.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        listEl.appendChild(li);
      });
      dialog.hidden = false;
      document.getElementById("vc-close-cancel").focus();
    }
    function close() { dialog.hidden = true; }

    document.getElementById("vc-close-cancel").addEventListener("click", close);
    document.getElementById("vc-close-confirm").addEventListener("click", function () { close(); toast(NOT_SAVED); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dialog.hidden) close(); });

    window.DEMO_SUBMIT_HANDLERS = window.DEMO_SUBMIT_HANDLERS || [];
    window.DEMO_SUBMIT_HANDLERS.push(function (form) {
      if (form.id === "vc-close-form") {
        open([form.getAttribute("data-contract-label") || "Contract"]);
        return true;
      }
      if (form.id === "listing-form") {
        var sel = form.querySelector("select[name='action']");
        if (!sel || sel.value !== "close") return false;
        var labels = [];
        form.querySelectorAll("input.action-select:checked").forEach(function (cb) {
          var tr = cb.closest("tr");
          labels.push((tr && tr.getAttribute("data-contract-label")) || "Contract");
        });
        if (!labels.length) return true;
        open(labels);
        return true;
      }
      return false;
    });

    // The shared toolbar builds its buttons on load; show Close as a destructive action, as on the product.
    var btn = document.querySelector(".ux-toolbar-action-btn[data-action='close']");
    if (btn) btn.classList.add("ux-toolbar-action-btn--danger");
  }

  /* Category multi-select on the add form */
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
      var label = document.createElement("label");
      label.className = "ux-vc-multi__option";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = opt.value;
      var span = document.createElement("span");
      span.textContent = opt.textContent;
      label.appendChild(cb);
      label.appendChild(span);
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

  /* Add form: destination list hides the chosen source; end date starts today */
  function initAddForm() {
    var src = document.getElementById("source-poi");
    var dst = document.getElementById("destination-poi");
    if (src && dst) {
      src.addEventListener("change", function () {
        Array.prototype.forEach.call(dst.options, function (o) {
          var same = !!o.value && o.value === src.value;
          o.hidden = same;
          o.disabled = same;
        });
        if (dst.value && dst.value === src.value) dst.value = "";
      });
    }
    var end = document.getElementById("id_end_date");
    if (end) {
      var d = new Date();
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      end.min = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initColumnFilters();
    initCloseDialog();
    initCategoryPicker();
    initAddForm();
  });
})();
