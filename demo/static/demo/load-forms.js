(function () {
  "use strict";

  var STORE_KEY = "optilogist-demo-master-data";

  function records(entity) {
    var recs = null;
    try {
      var s = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (s && s.entities && s.entities[entity]) recs = s.entities[entity];
    } catch (e) { recs = null; }
    if (!recs) {
      var seed = window.DEMO_MASTER_SEED;
      recs = seed && seed.entities && seed.entities[entity] ? seed.entities[entity].records : [];
    }
    return recs || [];
  }

  function isActive(r) {
    return !r.fields || r.fields.is_active !== false;
  }

  function addOption(select, value, label) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = label;
    select.appendChild(o);
    return o;
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function setDefaultNow() {
    var inputs = document.querySelectorAll("input[data-ux-default-now]");
    Array.prototype.forEach.call(inputs, function (input) {
      if (input.value) return;
      var d = new Date();
      input.value = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
        "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
    });
  }

  function trimNum(n, places) {
    return String(Number(n.toFixed(places)));
  }

  function formatWeight(kg) {
    return trimNum(kg / 1000, 3) + " MT (" + trimNum(kg, 3) + " kg)";
  }

  /* Start Loading / Start Unloading: point picker and queue message */
  function initPointPicker() {
    var select = document.querySelector("select[data-ux-yard-point]");
    if (!select) return;
    var wanted = select.getAttribute("data-ux-yard-point") === "load" ? "LOAD" : "UNLOAD";
    records("loadpoint").forEach(function (r) {
      var f = r.fields || {};
      if (f.operation_type !== wanted || !isActive(r)) return;
      addOption(select, "point-" + r.id, r.label || f.name || "");
    });
    var help = document.querySelector("#ld-queue-at-point .help");
    select.addEventListener("change", function () {
      if (!help) return;
      var empty = !select.value;
      help.textContent = help.getAttribute(empty ? "data-ux-empty-text" : "data-ux-none-text");
      help.classList.toggle("ux-ld-queue-empty", !empty);
    });
  }

  /* Load Event detail: product line totals */
  function initLineCapture() {
    var rows = document.querySelectorAll(".ld-line-capture-row");
    var out = document.getElementById("ld-line-loaded-total");
    if (!rows.length || !out) return;
    function update() {
      var total = 0, any = false;
      Array.prototype.forEach.call(rows, function (row) {
        var input = row.querySelector("input[type=number]");
        var wpu = parseFloat(row.getAttribute("data-wpu")) || 0;
        var expected = parseFloat(row.getAttribute("data-expected")) || 0;
        var qty = parseFloat(input && input.value);
        var warn = row.querySelector(".ld-over-expected");
        if (warn) warn.hidden = !(qty > expected);
        if (!isNaN(qty)) { total += qty * wpu; any = true; }
      });
      out.textContent = any ? formatWeight(total) : "—";
    }
    Array.prototype.forEach.call(rows, function (row) {
      var input = row.querySelector("input[type=number]");
      if (input) input.addEventListener("input", update);
    });
  }

  /* Load Event detail: on-demand item rows */
  function initOnDemand() {
    var body = document.getElementById("ld-on-demand-rows");
    var tpl = document.getElementById("ld-on-demand-empty");
    var addLink = document.getElementById("ld-on-demand-add-another");
    var totalOut = document.getElementById("ld-on-demand-total");
    if (!body || !tpl || !addLink) return;
    var products = records("product").filter(isActive).map(function (r) {
      var f = r.fields || {};
      return { id: r.id, label: r.label || f.product_name || "", uom: f.unit_of_measure || "", wpu: parseFloat(f.weight_per_unit) };
    });
    var byId = {};
    products.forEach(function (p) { byId["item-" + p.id] = p; });

    function rowTotal(row) {
      var p = byId[row.querySelector(".ld-od-product").value];
      var qty = parseFloat(row.querySelector(".ld-od-qty").value);
      if (!p || isNaN(qty) || isNaN(p.wpu)) return null;
      return qty * p.wpu;
    }

    function update() {
      var sum = 0, any = false;
      Array.prototype.forEach.call(body.querySelectorAll(".ld-on-demand-row"), function (row) {
        var p = byId[row.querySelector(".ld-od-product").value];
        row.querySelector(".ld-od-uom").textContent = p && p.uom ? p.uom : "—";
        row.querySelector(".ld-od-wpu").textContent = p && !isNaN(p.wpu) ? trimNum(p.wpu, 3) : "—";
        var t = rowTotal(row);
        row.querySelector(".ld-od-total").textContent = t == null ? "—" : formatWeight(t);
        if (t != null) { sum += t; any = true; }
      });
      if (totalOut) totalOut.textContent = any ? formatWeight(sum) : "—";
    }

    function wire(row) {
      var select = row.querySelector(".ld-od-product");
      products.forEach(function (p) { addOption(select, "item-" + p.id, p.label); });
      var $ = window.appCore && window.appCore.jQuery;
      if ($ && $.fn && $.fn.select2) {
        $(select).select2({ theme: "auto-select", placeholder: "Select a product", width: "100%" });
        $(select).on("change", update);
      } else {
        select.addEventListener("change", update);
      }
      row.querySelector(".ld-od-qty").addEventListener("input", update);
      row.querySelector(".ld-on-demand-remove").addEventListener("click", function (e) {
        e.preventDefault();
        if (body.querySelectorAll(".ld-on-demand-row").length > 1) {
          var $j = window.appCore && window.appCore.jQuery;
          if ($j && $j.fn && $j.fn.select2 && $j(select).data("select2")) $j(select).select2("destroy");
          row.remove();
        } else {
          select.value = "";
          if ($ && $.fn && $.fn.select2) $(select).val("").trigger("change.select2");
          row.querySelector(".ld-od-qty").value = "";
        }
        update();
      });
    }

    Array.prototype.forEach.call(body.querySelectorAll(".ld-on-demand-row"), wire);
    addLink.addEventListener("click", function (e) {
      e.preventDefault();
      var row = tpl.content.firstElementChild.cloneNode(true);
      body.appendChild(row);
      wire(row);
    });
  }

  function init() {
    setDefaultNow();
    initPointPicker();
    initLineCapture();
    initOnDemand();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
