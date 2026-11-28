/* ==========================================================================
   PTU Digital Engineering Hub — 全局脚本：公共导航、页脚、移动端菜单
   ========================================================================== */

(function () {
  "use strict";

  const root = document.body.dataset.root || "";
  const page = document.body.dataset.page || "";

  const NAV_ITEMS = [
    { key: "home", label: "首页", href: "index.html" },
    { key: "electrical", label: "电气体系", href: "pages/electrical-system.html" },
    { key: "ptu", label: "PTU 产品", href: "pages/ptu-product.html" },
    { key: "sheet", label: "钣金工艺", href: "pages/sheet-metal.html" },
    { key: "bim", label: "BIM 工程", href: "pages/bim-engineering.html" },
    { key: "integration", label: "集成可视化", href: "pages/ptu-electrical-sheetmetal.html" },
    { key: "digitaltwin", label: "数字孪生", href: "pages/ptu-cabinet-digitaltwin.html" },
    { key: "map", label: "知识关联", href: "index.html#knowledge-map" }
  ];

  const brandIcon = `
    <svg viewBox="0 0 24 24" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 2.6 20 7v10l-8 4.4L4 17V7z"/>
      <path d="m13.2 7.5-4.4 5.6h3l-1 3.4 4.4-5.6h-3z"/>
    </svg>`;

  const searchIcon = `
    <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"></circle>
      <path d="m20 20-3.5-3.5"></path>
    </svg>`;

  const menuIcon = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16"></path>
    </svg>`;

  function navHtml() {
    return NAV_ITEMS.map(function (item) {
      const active = item.key === page ? " is-active" : "";
      return (
        '<a class="nav-link' +
        active +
        '" href="' +
        root +
        item.href +
        '">' +
        item.label +
        "</a>"
      );
    }).join("");
  }

  function renderHeader() {
    const mount = document.getElementById("site-header");
    if (!mount) return;

    mount.innerHTML =
      '<header class="site-header">' +
      '<div class="header-inner">' +
      '<a class="brand" href="' +
      root +
      'index.html" aria-label="PTU Digital Engineering Hub 首页">' +
      '<span class="brand-mark">' +
      brandIcon +
      "</span>" +
      '<span class="brand-text">' +
      '<span class="brand-name">PTU Digital Engineering Hub</span>' +
      '<span class="brand-sub">DATA CENTER POWER MODULE</span>' +
      "</span>" +
      "</a>" +
      '<nav class="primary-nav" id="primary-nav" aria-label="主导航">' +
      navHtml() +
      "</nav>" +
      '<div class="search" role="search">' +
      searchIcon +
      '<input class="search-input" id="global-search" type="search" placeholder="搜索知识内容…" autocomplete="off" aria-label="站内搜索" aria-controls="search-results" aria-expanded="false">' +
      '<div class="search-results" id="search-results" role="listbox" aria-label="搜索结果"></div>' +
      "</div>" +
      '<button class="nav-toggle" id="nav-toggle" type="button" aria-label="打开导航菜单" aria-expanded="false" aria-controls="primary-nav">' +
      menuIcon +
      "</button>" +
      "</div>" +
      "</header>";
  }

  function renderFooter() {
    const mount = document.getElementById("site-footer");
    if (!mount) return;

    mount.innerHTML =
      '<footer class="site-footer">' +
      '<div class="footer-inner">' +
      '<div class="footer-grid">' +
      '<div class="footer-col">' +
      '<h4>PTU Digital Engineering Hub</h4>' +
      '<p class="footer-note">数据中心预制电力模组 · 产品技术 · 数字工程。面向工程技术人员的结构化知识平台，串联电气系统、PTU 产品、钣金制造与 BIM 工程。</p>' +
      "</div>" +
      '<div class="footer-col">' +
      "<h4>知识模块</h4>" +
      '<a href="' +
      root +
      'pages/electrical-system.html">数据中心电气体系</a>' +
      '<a href="' +
      root +
      'pages/ptu-product.html">PTU 产品功能与系统拆解</a>' +
      '<a href="' +
      root +
      'pages/sheet-metal.html">钣金工艺与制造工程</a>' +
      '<a href="' +
      root +
      'pages/bim-engineering.html">BIM 应用与工程交付</a>' +
      "</div>" +
      '<div class="footer-col">' +
      "<h4>技术专题</h4>" +
      '<a href="' +
      root +
      'pages/electrical-system.html#redundancy">冗余与可靠性</a>' +
      '<a href="' +
      root +
      'pages/ptu-product.html#architecture">五层产品架构</a>' +
      '<a href="' +
      root +
      'pages/sheet-metal.html#problems">钣金工程问题</a>' +
      '<a href="' +
      root +
      'pages/bim-engineering.html#deliverables">BIM 交付物</a>' +
      "</div>" +
      '<div class="footer-col">' +
      "<h4>内容说明</h4>" +
      '<p class="footer-note">本站为个人技术学习与职业作品集平台。产品架构为学习导向的概念性分类，具体配置、参数与系统边界须以官方 PTU 技术文档及项目设计文件为准。</p>' +
      "</div>" +
      "</div>" +
      '<div class="footer-bottom">' +
      "<span>© " +
      new Date().getFullYear() +
      " PTU DIGITAL ENGINEERING HUB</span>" +
      "<span>STATIC SITE · HTML5 / CSS3 / VANILLA JS</span>" +
      "</div>" +
      "</div>" +
      "</footer>";
  }

  renderHeader();
  renderFooter();

  // 移动端菜单
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
})();
