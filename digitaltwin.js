/* ==========================================================================
   PTU Cabinet Digital Twin — 渲染与交互逻辑
   数据唯一来源：window.DT_DATA（见 digitaltwin-data.js）
   模型对象与 BOM 通过唯一 ID 关联，本文件不维护独立硬编码模型数据。
   ========================================================================== */

(function () {
  "use strict";

  var D = window.DT_DATA;
  if (!D) {
    console.error("[digitaltwin] DT_DATA 未加载");
    return;
  }
  var CAB = D.CAB, PARTS = D.PARTS, MODEL = D.MODEL, EBOM = D.EBOM, MBOM = D.MBOM, STAGES = D.STAGES;
  var COS30 = Math.cos(Math.PI / 6);

  /* 类别颜色 / 标签（用于模型着色与图例） */
  var CAT_COLOR = {
    structure: "#9fb0c8",
    sheetmetal: "#c9d5e2",
    electrical: "#3f7fd0",
    cable: "#e0a458",
    fastener: "#8a93a6"
  };
  var CAT_LABEL = { structure: "结构件", sheetmetal: "钣金件", electrical: "电气设备", cable: "电缆辅件", fastener: "紧固件" };

  /* -------------------- 工具函数 -------------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(hex, amt) {
    var h = (hex || "#cccccc").replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    var t = Math.abs(amt), target = amt >= 0 ? [255, 255, 255] : [0, 0, 0];
    return "rgb(" + Math.round(r + (target[0] - r) * t) + "," + Math.round(g + (target[1] - g) * t) + "," + Math.round(b + (target[2] - b) * t) + ")";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* 模型实例按 part_id 索引（1:N 关系） */
  var INST_BY_PART = {};
  MODEL.forEach(function (m) {
    (INST_BY_PART[m.part_id] = INST_BY_PART[m.part_id] || []).push(m);
  });

  /* -------------------- 状态 -------------------- */
  var state = {
    selectedPartId: null,
    bomView: "ebom",
    expanded: new Set(),
    filterSubsystem: "all",
    filterCategory: "all",
    explode: 0,
    showFasteners: false,
    yaw: -0.62,
    pitch: 0.42,
    zoom: 1,
    panX: 0,
    panY: 0,
    stage: 0,
    playing: false,
    timer: null,
    flashId: null,
    flashTimer: null
  };

  /* 默认展开：产品(L1) + 子系统/制造分组(L2) */
  function seedExpanded() {
    state.expanded.clear();
    [].concat(EBOM, MBOM).forEach(function (n) {
      if (n.level <= 2) state.expanded.add(n.part_id);
    });
  }

  /* -------------------- 投影（yaw / pitch / zoom） -------------------- */
  var cx = CAB.w / 2, cy = CAB.d / 2, cz = CAB.h / 2;

  // 仅旋转，返回旋转后坐标 (x,y,z) 与等轴测屏幕坐标 (sx,sy)（zoom=1，不含 pan）
  function projectRaw(x, y, z) {
    var rx = x - cx, ry = y - cy, rz = z - cz;
    var cyw = Math.cos(state.yaw), syw = Math.sin(state.yaw);
    var x1 = rx * cyw - ry * syw, y1 = rx * syw + ry * cyw, z1 = rz;
    var cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    var x2 = x1, y2 = y1 * cp - z1 * sp, z2 = y1 * sp + z1 * cp;
    return { x: x2, y: y2, z: z2, sx: (x2 - y2) * COS30, sy: (x2 + y2) * 0.5 - z2 };
  }
  // 含 zoom（pan 通过外层 <g transform> 施加，不在此计算）
  function project(x, y, z) {
    var p = projectRaw(x, y, z);
    return { x: p.sx * state.zoom, y: p.sy * state.zoom };
  }

  // 爆炸偏移后的 box
  function explodedBox(b) {
    if (state.explode <= 0) return b;
    var pcx = b.x + b.w / 2, pcy = b.y + b.d / 2, pcz = b.z + b.h / 2;
    var dx = pcx - cx, dy = pcy - cy, dz = pcz - cz;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var k = state.explode * 90;
    return { x: b.x + dx / len * k, y: b.y + dy / len * k, z: b.z + dz / len * k, w: b.w, d: b.d, h: b.h };
  }

  // 视图框：以 zoom=1 投影柜体 8 角（含爆炸位移）为基准，四周对称留白。
  // 不含 pan / zoom（viewBox 固定，pan 由外层 transform 实现，zoom 由坐标缩放实现）。
  function computeViewBox() {
    var corners = [
      [0, 0, 0], [CAB.w, 0, 0], [CAB.w, CAB.d, 0], [0, CAB.d, 0],
      [0, 0, CAB.h], [CAB.w, 0, CAB.h], [CAB.w, CAB.d, CAB.h], [0, CAB.d, CAB.h]
    ];
    var xs = [], ys = [];
    corners.forEach(function (c) {
      var b = explodedBox({ x: c[0], y: c[1], z: c[2], w: 0, d: 0, h: 0 });
      var p = projectRaw(b.x, b.y, b.z);
      xs.push(p.sx); ys.push(p.sy);
    });
    var pad = (state.explode > 0 ? 90 : 34) + 30;
    var minX = Math.min.apply(null, xs) - pad, maxX = Math.max.apply(null, xs) + pad;
    var minY = Math.min.apply(null, ys) - pad, maxY = Math.max.apply(null, ys) + pad;
    return minX.toFixed(0) + " " + minY.toFixed(0) + " " + (maxX - minX).toFixed(0) + " " + (maxY - minY).toFixed(0);
  }

  // 旋转后中心深度（用于 painter 排序）
  function centerDepth(b) {
    var sb = explodedBox(b);
    var p = projectRaw(sb.x + sb.w / 2, sb.y + sb.d / 2, sb.z + sb.h / 2);
    return p.x + p.y + p.z;
  }

  /* 盒子 8 角命名（与 integration.js 一致），返回屏幕坐标 */
  function boxCorners(b) {
    var sb = explodedBox(b);
    function p(x, y, z) { return project(x, y, z); }
    var x = sb.x, y = sb.y, z = sb.z, w = sb.w, d = sb.d, h = sb.h;
    return {
      A: p(x, y, z + h), B: p(x + w, y, z + h), C: p(x + w, y + d, z + h), D: p(x, y + d, z + h),
      E: p(x, y, z), F: p(x + w, y, z), G: p(x + w, y + d, z), H: p(x, y + d, z),
      top: p(x + w / 2, y + d / 2, z + h)
    };
  }
  function pts(cs) { return cs.map(function (c) { return c.x.toFixed(1) + "," + c.y.toFixed(1); }).join(" "); }

  /* 6 个面（含背面），按面中心深度排序，避免任意旋转下的穿帮 */
  function facePolygons(b, base) {
    var c = boxCorners(b);
    var sb = explodedBox(b);
    function fdepth(x, y, z) { var p = projectRaw(x, y, z); return p.x + p.y + p.z; }
    var faces = [
      { d: fdepth(sb.x + sb.w / 2, sb.y + sb.d / 2, sb.z + sb.h), fill: mix(base, 0.30), pts: [c.A, c.B, c.C, c.D] }, // top
      { d: fdepth(sb.x + sb.w / 2, sb.y + sb.d / 2, sb.z), fill: mix(base, -0.28), pts: [c.E, c.H, c.G, c.F] }, // bottom
      { d: fdepth(sb.x + sb.w / 2, sb.y, sb.z + sb.h / 2), fill: mix(base, 0.04), pts: [c.E, c.F, c.B, c.A] }, // front
      { d: fdepth(sb.x + sb.w / 2, sb.y + sb.d, sb.z + sb.h / 2), fill: mix(base, -0.20), pts: [c.D, c.C, c.G, c.H] }, // back
      { d: fdepth(sb.x + sb.w, sb.y + sb.d / 2, sb.z + sb.h / 2), fill: mix(base, -0.14), pts: [c.F, c.G, c.C, c.B] }, // right
      { d: fdepth(sb.x, sb.y + sb.d / 2, sb.z + sb.h / 2), fill: mix(base, -0.06), pts: [c.E, c.A, c.D, c.H] }  // left
    ];
    faces.sort(function (a, b2) { return a.d - b2.d; });
    return faces.map(function (f) { return '<polygon points="' + pts(f.pts) + '" fill="' + f.fill + '"/>'; }).join("");
  }

  /* -------------------- 模型渲染 -------------------- */
  function partClass(inst) {
    var part = PARTS[inst.part_id];
    var cls = ["dt-part"];
    if (state.selectedPartId && inst.part_id === state.selectedPartId) cls.push("is-active");
    if (state.flashId === inst.part_id) cls.push("is-flash");
    if (state.stage > 0 && part) {
      if (part.stage === state.stage) cls.push("is-stage-new");
      else if (part.stage > state.stage) cls.push("is-stage-pending");
    }
    if (part && part.category === "fastener" && !state.showFasteners) cls.push("is-hidden");
    return cls.join(" ");
  }

  function renderModel() {
    var canvas = document.getElementById("dt-model-canvas");
    if (!canvas) return;
    canvas.classList.toggle("dt-canvas-exploded", state.explode > 0);
    canvas.classList.toggle("has-selection", !!state.selectedPartId);

    var sorted = MODEL.slice().sort(function (a, b) { return centerDepth(a.box) - centerDepth(b.box); });

    var body = "";
    sorted.forEach(function (inst) {
      var part = PARTS[inst.part_id];
      var base = CAT_COLOR[(part && part.category)] || "#c9d5e2";
      var c = boxCorners(inst.box);
      body +=
        '<g class="' + partClass(inst) + '" data-part="' + inst.part_id + '" data-instance="' + inst.instance_id + '" tabindex="0" role="button" aria-label="' + esc((part && part.part_name) || inst.part_id) + '">' +
        facePolygons(inst.box, base) +
        '<text class="dt-label" x="' + c.top.x.toFixed(1) + '" y="' + (c.top.y - 12).toFixed(1) + '">' + esc((part && part.part_name) || inst.part_id) + '</text>' +
        '</g>';
    });

    var svg = document.getElementById("dt-model-svg");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("id", "dt-model-svg");
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "PTU 电气柜交互式 3D 等轴测模型");
      canvas.appendChild(svg);
    }
    svg.setAttribute("viewBox", computeViewBox());
    svg.innerHTML = '<g transform="translate(' + state.panX.toFixed(1) + ',' + state.panY.toFixed(1) + ')">' + body + '</g>';
  }

  /* -------------------- BOM 树 -------------------- */
  function bomArr() { return state.bomView === "ebom" ? EBOM : MBOM; }

  function buildTree(nodes) {
    var map = {};
    nodes.forEach(function (n) { map[n.part_id] = Object.assign({}, n, { children: [] }); });
    var roots = [];
    nodes.forEach(function (n) {
      var node = map[n.part_id];
      if (n.parent_id && map[n.parent_id]) map[n.parent_id].children.push(node);
      else roots.push(node);
    });
    return { roots: roots, map: map };
  }

  function findBomNode(pid, arr) {
    arr = arr || bomArr();
    for (var i = 0; i < arr.length; i++) if (arr[i].part_id === pid) return arr[i];
    return null;
  }

  function statusRank(s) { return s === "unlinked" ? 2 : s === "partial" ? 1 : 0; }
  function leafStatus(node) {
    var n = (INST_BY_PART[node.part_id] || []).length;
    if (n === 0) return "unlinked";
    if (n < node.quantity) return "partial";
    return "linked";
  }
  // 叶子覆盖率：沿子树穿透到所有 category==='part' 的叶子，取最差状态。
  // 中间制造/功能分组节点（mfg-group）自身不向上传播“未关联”，避免误报；
  // 其本身的展示状态由 displayStatus 单独标记为未关联。
  function leafCoverage(node) {
    if (node.category === "part") return leafStatus(node);
    if (node.children && node.children.length) {
      var worst = "linked";
      node.children.forEach(function (c) {
        var s = leafCoverage(c);
        if (statusRank(s) > statusRank(worst)) worst = s;
      });
      return worst;
    }
    return "unlinked";
  }
  // 展示用关联状态：
  //   part      → 自身实例核对（linked / partial / unlinked）；
  //   mfg-group → 未关联（制造/采购分组，无直接模型对象，预期并显式展示）；
  //   product / subsystem / assembly → 叶子覆盖率（穿透分组节点）。
  function displayStatus(node) {
    if (node.category === "part") return leafStatus(node);
    if (node.category === "mfg-group") return "unlinked";
    return leafCoverage(node);
  }
  function statusLabel(s) { return s === "linked" ? "已关联" : s === "partial" ? "部分关联" : "未关联"; }

  // 选中零件时，自动展开其在当前 BOM 视图中的全部祖先，使对应行可见并高亮。
  function ancestorChain(pid, arr) {
    var map = {};
    arr.forEach(function (n) { map[n.part_id] = n; });
    var chain = [];
    var cur = map[pid];
    while (cur && cur.parent_id) {
      chain.push(cur.parent_id);
      cur = map[cur.parent_id];
    }
    return chain;
  }

  function filterActive() { return state.filterSubsystem !== "all" || state.filterCategory !== "all"; }
  function passesFilter(node) {
    var subOk = state.filterSubsystem === "all" || node.subsystem === state.filterSubsystem;
    var catOk;
    if (state.filterCategory === "all") catOk = true;
    else if (node.category === "part" && PARTS[node.part_id]) catOk = PARTS[node.part_id].category === state.filterCategory;
    else catOk = false;
    return subOk && catOk;
  }
  function anyVisible(node) {
    if (passesFilter(node)) return true;
    if (node.children) for (var i = 0; i < node.children.length; i++) if (anyVisible(node.children[i])) return true;
    return false;
  }

  function renderBom() {
    var tbody = document.getElementById("dt-bom-body");
    if (!tbody) return;
    var arr = bomArr();
    var tree = buildTree(arr);
    var fActive = filterActive();

    // 选中对象存在时，自动展开其祖先链，确保对应行可见并高亮
    if (state.selectedPartId) {
      ancestorChain(state.selectedPartId, arr).forEach(function (pid) { state.expanded.add(pid); });
    }

    var total = 0, unlinked = 0;
    function walk(node, depth) {
      if (!anyVisible(node)) return "";
      total++;
      var st = displayStatus(node);
      if (st === "unlinked") unlinked++;
      var part = PARTS[node.part_id];
      var name = node.part_name || (part ? part.part_name : node.part_id);
      var instCount = (INST_BY_PART[node.part_id] || []).length;
      var hasChildren = node.children && node.children.length > 0;
      var isOpen = fActive || state.expanded.has(node.part_id);
      var chev = hasChildren
        ? '<span class="chev' + (isOpen ? " is-open" : "") + '">▸</span>'
        : '<span class="chev is-leaf">▸</span>';
      var activeCls = (state.selectedPartId === node.part_id) ? " is-active" : "";
      var html =
        '<tr class="bom-row' + activeCls + '" data-part="' + esc(node.part_id) + '">' +
        '<td><span class="indent" style="width:' + (depth * 14) + 'px"></span>' + chev +
        ' <span class="col-name">' + esc(name) + '</span><br><span class="col-id">' + esc(node.part_id) + '</span></td>' +
        '<td><span class="level-tag">L' + node.level + '</span></td>' +
        '<td>' + node.quantity + '</td>' +
        '<td>' + instCount + '</td>' +
        '<td>' + esc(part ? part.material : "—") + '</td>' +
        '<td><span class="status status--' + st + '">' + statusLabel(st) + '</span></td>' +
        '</tr>';
      if (hasChildren && isOpen) {
        node.children.forEach(function (c) { html += walk(c, depth + 1); });
      }
      return html;
    }
    var html = tree.roots.map(function (r) { return walk(r, 0); }).join("");
    tbody.innerHTML = html;

    document.getElementById("dt-bom-count").textContent = "共 " + total + " 项 · 未关联 " + unlinked;
  }

  /* -------------------- 属性面板 -------------------- */
  function parentLabel(pid) {
    var n = findBomNode(pid);
    if (!n || !n.parent_id) return "— (顶层)";
    var p = findBomNode(n.parent_id);
    return (p ? (p.part_name || p.part_id) : n.parent_id);
  }
  function nodeDisplayInfo(pid) {
    var n = findBomNode(pid);
    return n && n.part_name ? n.part_name : null;
  }

  function propRow(k, v) {
    return '<div class="dt-prop-row"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div></div>';
  }
  function group(title, rows) {
    return '<div class="dt-prop-group"><h4>' + title + '</h4>' + rows + '</div>';
  }

  function renderProps() {
    var head = document.getElementById("dt-prop-head");
    var body = document.getElementById("dt-props-body");
    if (!head || !body) return;
    if (!state.selectedPartId) {
      head.innerHTML = "";
      body.innerHTML = '<div class="empty">在左侧模型或 BOM 表中选择一个对象，查看其工程属性。</div>';
      return;
    }
    var pid = state.selectedPartId;
    var part = PARTS[pid];
    var bn = findBomNode(pid);
    var name = (part ? part.part_name : null) || nodeDisplayInfo(pid) || pid;
    var st = bn ? displayStatus(bn) : (INST_BY_PART[pid] ? "linked" : "unlinked");

    head.innerHTML =
      '<div class="ph-id">' + esc(pid) + '</div>' +
      '<div class="ph-name">' + esc(name) + '</div>' +
      '<span class="status status--' + st + '">' + statusLabel(st) + '</span>';

    var insts = INST_BY_PART[pid] || [];
    var html = "";

    if (part) {
      var instChips = insts.length
        ? insts.map(function (m) { return '<code>' + esc(m.instance_id) + '</code>'; }).join(" ")
        : '<span style="color:var(--muted)">无模型实例</span>';
      var totalW = part.weight != null ? (part.weight * (bn ? bn.quantity : 1)).toFixed(2) + " kg" : "—";

      html += group("设计属性 DESIGN",
        propRow("材料", esc(part.material)) +
        propRow("厚度 / 规格", esc(part.thickness)) +
        propRow("尺寸", esc(part.dimensions)) +
        propRow("单件重量", part.weight != null ? part.weight.toFixed(3) + " kg" : "—")
      );
      html += group("制造属性 MANUFACTURING",
        propRow("制造工艺", esc(part.mfg_process)) +
        propRow("连接 / 装配方式", esc(part.assembly_method)) +
        propRow("装配阶段", "Stage " + part.stage + " · " + esc(STAGES[part.stage - 1] ? STAGES[part.stage - 1].name : "—"))
      );
      html += group("模型几何 MODEL GEOMETRY",
        propRow("关联实例数", insts.length + (bn ? " / BOM 数量 " + bn.quantity : "")) +
        propRow("实例 ID", instChips) +
        propRow("合计重量", totalW) +
        propRow("所属 BOM 视图", state.bomView.toUpperCase())
      );
      html += group("检验要求 INSPECTION",
        propRow("检验要点", esc(part.inspection))
      );
    } else {
      // BOM 分组 / 功能节点，无直接模型对象
      html += group("标识 IDENTIFICATION",
        propRow("节点类型", bn ? bn.category : "—") +
        propRow("子系统", bn ? bn.subsystem : "—") +
        propRow("层级", bn ? "L" + bn.level : "—") +
        propRow("数量", bn ? bn.quantity : "—") +
        propRow("父装配", esc(parentLabel(pid)))
      );
      html += group("说明 NOTE",
        propRow("模型对象", '<span style="color:#b91c1c">无直接模型对象</span>') +
        propRow("说明", "该节点为 " + (state.bomView === "mbom" ? "制造/装配分组" : "功能结构") + "节点，用于组织子项，不对应独立模型实例；子项的模型关联见下级。")
      );
    }
    html += group("结构关系 STRUCTURE",
      propRow("父装配", esc(parentLabel(pid))) +
      propRow("关联状态", '<span class="status status--' + st + '">' + statusLabel(st) + '</span>')
    );
    body.innerHTML = html;
  }

  /* -------------------- 装配过程 -------------------- */
  function renderStageList() {
    var host = document.getElementById("dt-stage-list");
    if (!host) return;
    host.innerHTML = STAGES.map(function (s) {
      var active = state.stage === s.id ? " is-active" : "";
      return '<div class="dt-stage' + active + '" data-stage="' + s.id + '">' +
        '<div class="st-idx">0' + s.id + '</div>' +
        '<div class="st-name">' + esc(s.name) + '</div>' +
        '<div class="st-en">' + esc(s.en) + '</div></div>';
    }).join("");
  }

  function renderAssemblyInfo() {
    var info = document.getElementById("dt-asm-info");
    var fill = document.getElementById("asm-progress-fill");
    if (!info) return;
    if (fill) fill.style.width = (state.stage / 6 * 100).toFixed(0) + "%";

    if (state.stage === 0) {
      info.innerHTML =
        '<h4>全部零件显示</h4>' +
        '<div>当前为总览状态：柜体所有已建模零件均可见。点击上方阶段卡片或「下一步」查看按顺序的装配过程；绿色描边为本阶段新装零件，淡化零件为尚未安装。</div>' +
        '<div class="chips">' + STAGES.map(function (s) { return '<span class="chip">' + esc(s.name) + '</span>'; }).join("") + '</div>';
      return;
    }
    var s = STAGES[state.stage - 1];
    var related = (s.parts || []).map(function (pid) {
      var p = PARTS[pid];
      return '<span class="chip" data-part="' + esc(pid) + '" style="cursor:pointer">' + esc((p && p.part_name) || pid) + '</span>';
    }).join("");
    info.innerHTML =
      '<h4>阶段 ' + s.id + ' · ' + esc(s.name) + ' <span style="font-size:10px;color:var(--muted);font-family:var(--mono)">' + esc(s.en) + '</span></h4>' +
      '<div>' + esc(s.desc) + '</div>' +
      '<div style="margin-top:6px"><strong style="font-size:11px;color:var(--text-2)">工装 / 工具：</strong>' +
      '<span class="chips">' + (s.tools || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join("") + '</span></div>' +
      '<div style="margin-top:4px"><strong style="font-size:11px;color:var(--text-2)">相关 BOM：</strong>' +
      '<span class="chips">' + (related || '<span class="chip">—</span>') + '</span></div>' +
      '<div style="margin-top:4px"><strong style="font-size:11px;color:var(--text-2)">检验检查点：</strong><ul style="margin:3px 0 0 18px;padding:0;color:var(--text-2);font-size:11.5px;line-height:1.7">' +
      (s.inspection || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div>';
  }

  function renderAssembly() {
    renderStageList();
    renderAssemblyInfo();
  }

  function setStage(n) {
    state.stage = clamp(n, 0, 6);
    renderModel();
    renderAssembly();
  }
  function playAssembly() {
    if (state.playing) return;
    state.playing = true;
    var btn = document.getElementById("asm-play");
    if (btn) btn.textContent = "⏸ 暂停";
    if (state.stage >= 6) state.stage = 0;
    state.timer = setInterval(function () {
      if (state.stage >= 6) { pauseAssembly(); return; }
      setStage(state.stage + 1);
    }, 2000);
    renderModel(); renderAssembly();
  }
  function pauseAssembly() {
    state.playing = false;
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    var btn = document.getElementById("asm-play");
    if (btn) btn.textContent = "▶ 自动播放";
  }

  /* -------------------- 校验面板 -------------------- */
  function valCard(title, pass, stateText, items, isIssue) {
    var cls = "dt-val-card" + (pass ? " pass" : " fail");
    var lis = (items || []).map(function (it) {
      return '<li class="' + (isIssue && it.issue ? "issue" : "") + '">' + esc(it.text) + '</li>';
    }).join("");
    return '<div class="' + cls + '"><h4>' + esc(title) + ' <span class="val-state">' + esc(stateText) + '</span></h4>' +
      (lis ? '<ul>' + lis + '</ul>' : "") + '</div>';
  }

  function findDupes(arr, key) {
    var seen = {}, dupes = [];
    arr.forEach(function (o) { var k = o[key]; if (seen[k]) { if (seen[k] === 1) dupes.push(k); seen[k]++; } else seen[k] = 1; });
    return dupes;
  }

  function renderValidation() {
    var host = document.getElementById("dt-val-grid");
    if (!host) return;
    var cards = [];

    // 1. BOM part_id 唯一
    var ebomDup = findDupes(EBOM, "part_id"), mbomDup = findDupes(MBOM, "part_id");
    var dupItems = [];
    ebomDup.forEach(function (d) { dupItems.push({ text: "EBOM 重复 part_id: " + d, issue: true }); });
    mbomDup.forEach(function (d) { dupItems.push({ text: "MBOM 重复 part_id: " + d, issue: true }); });
    cards.push(valCard("① BOM part_id 唯一性", dupItems.length === 0,
      dupItems.length === 0 ? "通过" : "不通过", dupItems.length === 0 ? [{ text: "EBOM " + EBOM.length + " 项 / MBOM " + MBOM.length + " 项，part_id 均唯一" }] : dupItems, true));

    // 2. instance_id 唯一
    var instDup = findDupes(MODEL, "instance_id");
    cards.push(valCard("② 模型 instance_id 唯一性", instDup.length === 0,
      instDup.length === 0 ? "通过" : "不通过", instDup.length === 0 ? [{ text: "共 " + MODEL.length + " 个模型实例，instance_id 均唯一" }] : instDup.map(function (d) { return { text: "重复 instance_id: " + d, issue: true }; }), true));

    // 3. 模型引用完整（每个 instance 的 part_id 指向存在的零件）
    var dangling = [];
    MODEL.forEach(function (m) { if (!PARTS[m.part_id]) dangling.push(m.instance_id + " → " + m.part_id); });
    cards.push(valCard("③ 模型引用完整性", dangling.length === 0,
      dangling.length === 0 ? "通过" : "不通过", dangling.length === 0 ? [{ text: "全部模型实例均指向存在的 PARTS 记录" }] : dangling.map(function (t) { return { text: t, issue: true }; }), true));

    // 4. 数量 ↔ 实例 匹配（当前视图）
    var qtyItems = [];
    bomArr().forEach(function (n) {
      if (n.category !== "part") return;
      var c = (INST_BY_PART[n.part_id] || []).length;
      if (c > 0 && c !== n.quantity) qtyItems.push({ text: n.part_id + "：BOM 数量 " + n.quantity + " ≠ 模型实例 " + c, issue: true });
    });
    cards.push(valCard("④ 数量与模型实例匹配（" + state.bomView.toUpperCase() + "）", qtyItems.length === 0,
      qtyItems.length === 0 ? "通过" : "不通过", qtyItems.length === 0 ? [{ text: "当前视图所有零件 BOM 数量与模型实例数一致" }] : qtyItems, true));

    // 5. 父子关系有效（无孤儿 / 无环）
    function checkHierarchy(nodes, label) {
      var map = {}, issues = [];
      nodes.forEach(function (n) { map[n.part_id] = n; });
      nodes.forEach(function (n) {
        if (n.parent_id && !map[n.parent_id]) issues.push(label + " 孤儿节点: " + n.part_id + " (parent " + n.parent_id + " 不存在)");
      });
      // 环检测：沿父链上溯
      nodes.forEach(function (n) {
        var seen = {}, cur = n, steps = 0;
        while (cur && cur.parent_id && steps <= nodes.length) {
          if (seen[cur.part_id]) { issues.push(label + " 循环引用: " + n.part_id); break; }
          seen[cur.part_id] = true; cur = map[cur.parent_id]; steps++;
        }
      });
      return issues;
    }
    var hierIssues = [].concat(checkHierarchy(EBOM, "EBOM"), checkHierarchy(MBOM, "MBOM"));
    cards.push(valCard("⑤ 父子关系有效性", hierIssues.length === 0,
      hierIssues.length === 0 ? "通过" : "不通过", hierIssues.length === 0 ? [{ text: "EBOM / MBOM 均无孤儿节点与循环引用" }] : hierIssues.map(function (t) { return { text: t, issue: true }; }), true));

    // 6. 未关联项清单（当前视图，永不隐藏）
    var tree = buildTree(bomArr());
    var unlinkedItems = [];
    function collect(node) {
      if (displayStatus(node) === "unlinked") {
        // category==='part' 且无实例 → 真实缺失；mfg-group 等分组节点为预期无直接模型对象
        var isPart = node.category === "part";
        var note = isPart ? "" : "（制造/功能分组，无直接模型对象，预期）";
        unlinkedItems.push({ text: node.part_id + " " + (node.part_name || "") + note, issue: isPart });
      }
      if (node.children) node.children.forEach(collect);
    }
    tree.roots.forEach(collect);
    var hasRealMissing = unlinkedItems.some(function (it) { return it.issue; });
    cards.push(valCard("⑥ 未关联 BOM 项（" + state.bomView.toUpperCase() + "）", unlinkedItems.length === 0 || !hasRealMissing,
      unlinkedItems.length === 0 ? "无" : "已识别 " + unlinkedItems.length + " 项",
      unlinkedItems.length === 0 ? [{ text: "当前视图不存在未关联节点" }] : unlinkedItems.concat({ text: "注：MBOM 中间制造分组节点不对应独立模型对象，属预期结构；其下级零件已单独关联。" }), true));

    host.innerHTML = cards.join("");
  }

  /* -------------------- 图例 -------------------- */
  function renderLegend() {
    var host = document.getElementById("dt-legend");
    if (!host) return;
    var items = [];
    Object.keys(CAT_COLOR).forEach(function (k) {
      items.push('<span><span class="sw" style="background:' + CAT_COLOR[k] + '"></span>' + CAT_LABEL[k] + '</span>');
    });
    items.push('<span><span class="sw" style="background:rgba(14,116,144,.2);border-color:#0e7490"></span>当前选中</span>');
    items.push('<span><span class="sw" style="background:rgba(15,157,110,.25);border-color:#0f9d6e"></span>本阶段新装</span>');
    items.push('<span><span class="sw" style="background:rgba(100,116,139,.2)"></span>尚未安装</span>');
    host.innerHTML = items.join("");
  }

  /* -------------------- 选择与闪烁 -------------------- */
  function selectPart(pid) {
    state.selectedPartId = pid;
    renderModel();
    renderBom();
    renderProps();
  }
  function flashModel(pid) {
    state.flashId = pid;
    renderModel();
    if (state.flashTimer) clearTimeout(state.flashTimer);
    state.flashTimer = setTimeout(function () { state.flashId = null; renderModel(); }, 1100);
  }
  function selectFromBom(pid) {
    selectPart(pid);
    flashModel(pid);
  }

  /* -------------------- 全部渲染 -------------------- */
  function renderAll() {
    renderModel();
    renderBom();
    renderProps();
    renderAssembly();
    renderValidation();
  }

  /* -------------------- 事件绑定 -------------------- */
  function bindEvents() {
    // 模型：点选（事件委托）
    var canvas = document.getElementById("dt-model-canvas");
    var drag = { on: false, moved: false, startX: 0, startY: 0, yaw: 0, pitch: 0, panX: 0, panY: 0, shift: false };

    canvas.addEventListener("mousedown", function (e) {
      drag.on = true; drag.moved = false;
      drag.startX = e.clientX; drag.startY = e.clientY;
      drag.yaw = state.yaw; drag.pitch = state.pitch;
      drag.panX = state.panX; drag.panY = state.panY;
      drag.shift = e.shiftKey;
      canvas.classList.add("is-rotating");
    });
    window.addEventListener("mousemove", function (e) {
      if (!drag.on) return;
      var dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
      if (drag.shift) {
        state.panX = drag.panX + dx;
        state.panY = drag.panY + dy;
      } else {
        state.yaw = drag.yaw + dx * 0.01;
        state.pitch = clamp(drag.pitch + dy * 0.01, -1.25, 1.25);
      }
      renderModel();
    });
    window.addEventListener("mouseup", function () {
      if (drag.on) { drag.on = false; canvas.classList.remove("is-rotating"); }
    });
    canvas.addEventListener("click", function (e) {
      if (drag.moved) { drag.moved = false; return; }
      var g = e.target.closest(".dt-part");
      if (g) selectPart(g.getAttribute("data-part"));
    });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      state.zoom = clamp(state.zoom * Math.exp(-e.deltaY * 0.0012), 0.5, 2.6);
      renderModel();
    }, { passive: false });

    // 模型工具按钮
    document.getElementById("btn-explode").addEventListener("click", function () {
      state.explode = state.explode > 0 ? 0 : 1;
      this.textContent = state.explode > 0 ? "装配视图" : "爆炸视图";
      this.classList.toggle("is-active", state.explode > 0);
      renderModel();
    });
    document.getElementById("btn-reset-view").addEventListener("click", function () {
      state.yaw = -0.62; state.pitch = 0.42; state.zoom = 1; state.panX = 0; state.panY = 0;
      renderModel();
    });
    document.getElementById("btn-fasteners").addEventListener("click", function () {
      state.showFasteners = !state.showFasteners;
      this.textContent = state.showFasteners ? "隐藏紧固件" : "显示紧固件";
      this.classList.toggle("is-active", state.showFasteners);
      renderModel();
    });
    document.getElementById("btn-clear-sel").addEventListener("click", function () {
      state.selectedPartId = null; state.flashId = null;
      renderModel(); renderBom(); renderProps();
    });

    // BOM：展开/折叠 与 行选择（事件委托）
    var tbody = document.getElementById("dt-bom-body");
    tbody.addEventListener("click", function (e) {
      var row = e.target.closest("tr.bom-row");
      if (!row) return;
      var pid = row.getAttribute("data-part");
      if (e.target.classList.contains("chev")) {
        if (state.expanded.has(pid)) state.expanded.delete(pid); else state.expanded.add(pid);
        renderBom();
        return;
      }
      selectFromBom(pid);
    });
    // 装配信息中相关 BOM chip 可点
    document.getElementById("dt-asm-info").addEventListener("click", function (e) {
      var chip = e.target.closest(".chip[data-part]");
      if (chip) selectFromBom(chip.getAttribute("data-part"));
    });

    // BOM 视图切换
    document.querySelectorAll("[data-bom]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.bomView = btn.getAttribute("data-bom");
        document.querySelectorAll("[data-bom]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        seedExpanded();
        renderBom(); renderProps(); renderValidation();
      });
    });
    // 过滤器
    document.getElementById("filter-subsystem").addEventListener("change", function () { state.filterSubsystem = this.value; renderBom(); });
    document.getElementById("filter-category").addEventListener("change", function () { state.filterCategory = this.value; renderBom(); });
    // 展开 / 折叠全部
    document.getElementById("btn-expand-all").addEventListener("click", function () {
      [].concat(EBOM, MBOM).forEach(function (n) { state.expanded.add(n.part_id); });
      renderBom();
    });
    document.getElementById("btn-collapse-all").addEventListener("click", function () {
      state.expanded.clear();
      renderBom();
    });

    // 装配控制
    document.getElementById("dt-stage-list").addEventListener("click", function (e) {
      var st = e.target.closest(".dt-stage");
      if (st) { pauseAssembly(); setStage(parseInt(st.getAttribute("data-stage"), 10)); }
    });
    document.getElementById("asm-prev").addEventListener("click", function () { pauseAssembly(); setStage(state.stage - 1); });
    document.getElementById("asm-next").addEventListener("click", function () { pauseAssembly(); setStage(state.stage + 1); });
    document.getElementById("asm-play").addEventListener("click", function () { state.playing ? pauseAssembly() : playAssembly(); });
    document.getElementById("asm-reset").addEventListener("click", function () { pauseAssembly(); setStage(0); });
  }

  /* -------------------- 初始化 -------------------- */
  function init() {
    seedExpanded();
    renderLegend();
    bindEvents();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
