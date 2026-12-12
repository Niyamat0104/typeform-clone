/* Formora embed helper: popup, slider, popover and side tab launchers.
   Usage: <button data-formora-form="https://host/f/abc" data-formora-type="popup">Open</button>
          <script src="https://host/embed.js"></script> */
(function () {
  function overlay(url, type) {
    var o = document.createElement("div");
    o.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:" + (type === "slider" ? "stretch" : "center") + ";justify-content:" + (type === "slider" ? "flex-end" : "center");
    var box = document.createElement("div");
    box.style.cssText = type === "slider" ? "width:min(520px,100%);height:100%;background:#fff;position:relative" : "width:min(900px,92vw);height:min(640px,88vh);background:#fff;border-radius:14px;overflow:hidden;position:relative";
    var f = document.createElement("iframe");
    f.src = url + (url.indexOf("?") > -1 ? "&" : "?") + "embed=1";
    f.style.cssText = "width:100%;height:100%;border:0";
    var x = document.createElement("button");
    x.textContent = "×"; x.setAttribute("aria-label", "Close");
    x.style.cssText = "position:absolute;top:8px;right:12px;z-index:2;font-size:26px;background:rgba(255,255,255,.9);border:0;border-radius:50%;width:34px;height:34px;cursor:pointer";
    x.onclick = function () { o.remove(); };
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    box.appendChild(f); box.appendChild(x); o.appendChild(box); document.body.appendChild(o);
  }
  function init() {
    document.querySelectorAll("[data-formora-form]").forEach(function (el) {
      var url = el.getAttribute("data-formora-form"), type = el.getAttribute("data-formora-type") || "popup";
      if (type === "sidetab" && el.tagName === "SCRIPT") {
        var b = document.createElement("button");
        b.textContent = el.getAttribute("data-formora-label") || "Feedback";
        b.style.cssText = "position:fixed;right:0;top:50%;transform:translateY(-50%) rotate(-90deg);transform-origin:100% 100%;z-index:99998;background:#6d3a8c;color:#fff;border:0;padding:10px 18px;border-radius:8px 8px 0 0;cursor:pointer;font:600 14px system-ui";
        b.onclick = function () { overlay(url, "slider"); };
        document.body.appendChild(b);
      } else {
        el.addEventListener("click", function (e) { e.preventDefault(); overlay(url, type === "popover" ? "popup" : type); });
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
