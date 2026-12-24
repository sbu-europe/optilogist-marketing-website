(function () {
  "use strict";

  function init() {
    var $ = window.appCore && window.appCore.jQuery;
    if (!$ || !$.fn || !$.fn.select2) return;
    $("select[data-ux-scale-pick]").each(function () {
      $(this).select2({ theme: "auto-select", placeholder: "Select…", width: "419px" });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
