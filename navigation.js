/* ==========================================================================
   PTU Digital Engineering Hub — 导航：面包屑与章节定位
   ========================================================================== */

(function () {
  "use strict";

  const root = document.body.dataset.root || "";
  const page = document.body.dataset.page || "";
  const current = document.body.dataset.breadcrumb || "";

  // ---------- 面包屑 ----------
  const bc = document.getElementById("breadcrumb");
  if (bc) {
    if (page === "home") {
      bc.hidden = true;
    } else {
      bc.innerHTML =
        '<a href="' + root + 'index.html">首页</a>' +
        '<span class="sep">/</span>' +
        '<span class="current">' +
        current +
        "</span>";
    }
  }

  // ---------- 侧边栏章节定位 ----------
  const sideLinks = Array.prototype.slice.call(
    document.querySelectorAll(".side-nav .side-link")
  );

  if (sideLinks.length) {
    const targets = sideLinks
      .map(function (link) {
        const id = link.getAttribute("href");
        if (!id || id.charAt(0) !== "#") return null;
        return document.getElementById(id.slice(1));
      })
      .filter(Boolean);

    function setActive(id) {
      sideLinks.forEach(function (link) {
        const active = link.getAttribute("href") === "#" + id;
        link.classList.toggle("is-active", active);
        if (active) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    if (targets.length && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          const visible = entries
            .filter(function (entry) {
              return entry.isIntersecting;
            })
            .sort(function (a, b) {
              return a.boundingClientRect.top - b.boundingClientRect.top;
            });
          if (visible.length) {
            setActive(visible[0].target.id);
          }
        },
        { rootMargin: "-18% 0px -64% 0px", threshold: 0 }
      );
      targets.forEach(function (target) {
        observer.observe(target);
      });
    }

    if (window.location.hash) {
      setActive(window.location.hash.slice(1));
    } else if (targets.length) {
      setActive(targets[0].id);
    }

    sideLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        const id = link.getAttribute("href");
        if (id && id.charAt(0) === "#") setActive(id.slice(1));
      });
    });
  }
})();
