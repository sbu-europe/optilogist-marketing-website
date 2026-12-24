(function () {
  "use strict";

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

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value || "";
  }

  function showSummary(option) {
    var placeholder = document.getElementById("gate-summary-placeholder");
    var summary = document.getElementById("gate-visit-summary");
    if (!placeholder || !summary) return;
    var data = option && option.value ? option.dataset : null;
    if (!data) {
      summary.hidden = true;
      summary.classList.add("gate-to-summary--hidden");
      summary.classList.remove("to-tr-header--populated");
      placeholder.classList.remove("gate-to-summary-placeholder--hidden");
      return;
    }
    setText("gate-summary-to", data.to);
    setText("gate-summary-poi", data.poi);
    setText("gate-summary-counterpart", data.counterpart);
    setText("gate-summary-vehicle", data.vehicle);
    setText("gate-summary-product", data.product);
    setText("gate-summary-quantity", data.quantity);
    setText("gate-summary-driver", data.driver);
    setText("gate-summary-contact", data.contact);
    placeholder.classList.add("gate-to-summary-placeholder--hidden");
    summary.hidden = false;
    summary.classList.remove("gate-to-summary--hidden");
    summary.classList.add("to-tr-header--populated");
  }

  function selectedOption(select) {
    return select.options[select.selectedIndex] || null;
  }

  function initPickers() {
    var $ = window.appCore && window.appCore.jQuery;
    var selects = document.querySelectorAll("select.ux-gate-select");
    Array.prototype.forEach.call(selects, function (select) {
      var isTo = select.hasAttribute("data-ux-gate-to");
      if ($ && $.fn && $.fn.select2) {
        var $el = $(select);
        $el.select2({ theme: "auto-select", allowClear: true, placeholder: "", width: "420px" });
        if (isTo) $el.on("change", function () { showSummary(selectedOption(select)); });
      } else if (isTo) {
        select.addEventListener("change", function () { showSummary(selectedOption(select)); });
      }
    });
  }

  function init() {
    setDefaultNow();
    initPickers();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
