/* ==========================================================================
   PTU Digital Engineering Hub — 站内搜索
   ========================================================================== */

(function () {
  "use strict";

  const root = document.body.dataset.root || "";
  const input = document.getElementById("global-search");
  const results = document.getElementById("search-results");
  if (!input || !results) return;

  const INDEX = [
    // 电气体系
    { t: "供电架构总览", d: "市电 → 高压配电 → 变压器 → 低压配电 → UPS → 末端配电", p: "pages/electrical-system.html#arch", k: "供电 架构 链路 流程 市电 变压器 UPS 末端" },
    { t: "市电输入", d: "外部电源引入与双路电源独立性", p: "pages/electrical-system.html#arch", k: "市电 进线 中压 电源 双路" },
    { t: "高压配电柜 / 环网柜", d: "中压配电、保护、计量与故障隔离", p: "pages/electrical-system.html#equipment", k: "高压 环网柜 中压 开关柜 继电保护" },
    { t: "变压器", d: "10kV 降至 0.4kV 的电压变换设备", p: "pages/electrical-system.html#equipment", k: "变压器 干式 油浸 降压 容量 阻抗" },
    { t: "低压配电柜", d: "0.4kV 电能分配、保护与计量", p: "pages/electrical-system.html#equipment", k: "低压 配电柜 断路器 母排 分断" },
    { t: "UPS 不间断电源", d: "双变换在线式 UPS 的工作原理与工程要点", p: "pages/electrical-system.html#equipment", k: "UPS 不间断 电源 逆变 旁路 电池" },
    { t: "电池系统", d: "后备时间、BMS 与电池室工程要求", p: "pages/electrical-system.html#equipment", k: "电池 锂电池 后备时间 BMS 消防" },
    { t: "末端配电 PDU 与母线槽", d: "UPS 输出至机柜的末端分配", p: "pages/electrical-system.html#equipment", k: "PDU 母线槽 列头柜 末端 机柜" },
    { t: "HVAC 暖通空调系统", d: "机房热环境与设备散热", p: "pages/electrical-system.html#supporting", k: "暖通 空调 HVAC 制冷 散热 气流" },
    { t: "消防系统", d: "火灾探测、灭火与联动", p: "pages/electrical-system.html#supporting", k: "消防 探测 灭火 联动 防火" },
    { t: "安防系统", d: "门禁、视频监控与入侵报警", p: "pages/electrical-system.html#supporting", k: "安防 门禁 监控 报警" },
    { t: "接地与等电位系统", d: "人身安全、设备保护与电气连续性", p: "pages/electrical-system.html#supporting", k: "接地 等电位 电阻 连续性" },
    { t: "电力监控与智能管理", d: "数据采集、告警与能效管理", p: "pages/electrical-system.html#supporting", k: "监控 采集 告警 能效 智能" },
    { t: "冗余与可靠性 N / N+1 / 2N", d: "常见供电冗余方案与 A/B 双路", p: "pages/electrical-system.html#redundancy", k: "冗余 N+1 2N 双路 可靠 可用性" },
    { t: "工程设计要点", d: "容量匹配、净距、通道、散热与接地", p: "pages/electrical-system.html#design", k: "设计 要点 净距 通道 荷载 散热" },

    // PTU 产品
    { t: "PTU 产品定义", d: "预制电力模组解决的问题与适用场景", p: "pages/ptu-product.html#definition", k: "PTU 预制 模组 产品 定义 预制舱" },
    { t: "传统施工与预制模块对比", d: "现场建造与工厂预制的差异", p: "pages/ptu-product.html#definition", k: "传统 现场 施工 预制 对比 工期" },
    { t: "PTU 五层产品架构", d: "电气、机械、结构、安全、数字五个概念层", p: "pages/ptu-product.html#architecture", k: "五层 架构 电气 机械 结构 安全 数字" },
    { t: "结构舱体层", d: "舱体、钣金围护与设备安装接口", p: "pages/ptu-product.html#architecture", k: "结构 舱体 钣金 围护 框架 门体" },
    { t: "功能拆解方法", d: "子系统的作用、接口、空间与 BIM 表达", p: "pages/ptu-product.html#breakdown", k: "拆解 子系统 接口 空间 BIM" },
    { t: "产品生命周期", d: "需求到运维的十三个阶段", p: "pages/ptu-product.html#lifecycle", k: "生命周期 阶段 需求 设计 制造 交付" },
    { t: "产品工程关系", d: "电气、机械、结构、钣金、BIM 与制造的协同", p: "pages/ptu-product.html#relations", k: "工程 关系 协同 接口 BIM 制造" },

    // 钣金
    { t: "钣金材料与厚度", d: "冷轧钢、镀锌板、不锈钢与铝板的选用", p: "pages/sheet-metal.html#fundamentals", k: "钣金 材料 厚度 冷轧 镀锌 不锈钢 铝" },
    { t: "钣金制造工艺流程", d: "切割、折弯、焊接、表面处理与装配", p: "pages/sheet-metal.html#processes", k: "工艺 流程 切割 折弯 焊接 装配" },
    { t: "激光切割与数控冲孔", d: "下料精度、切缝与孔位质量", p: "pages/sheet-metal.html#processes", k: "激光 切割 数控 冲孔 下料 精度" },
    { t: "折弯工艺", d: "折弯顺序、模具与角度控制", p: "pages/sheet-metal.html#processes", k: "折弯 模具 角度 顺序 数控折弯" },
    { t: "焊接与打磨", d: "焊接变形控制与表面处理", p: "pages/sheet-metal.html#processes", k: "焊接 打磨 变形 焊缝" },
    { t: "表面处理", d: "喷涂、镀锌与防腐", p: "pages/sheet-metal.html#processes", k: "表面处理 喷涂 镀锌 防腐 粉末" },
    { t: "折弯半径与展开计算", d: "中性层、折弯补偿与展开长度", p: "pages/sheet-metal.html#problems", k: "折弯半径 展开 计算 中性层 补偿" },
    { t: "K 因子与折弯补偿", d: "K 因子取值对展开尺寸的影响", p: "pages/sheet-metal.html#problems", k: "K因子 折弯 补偿 展开 BA" },
    { t: "孔到折弯边距离", d: "避免孔变形的最小距离控制", p: "pages/sheet-metal.html#problems", k: "孔 折弯 距离 变形 最小" },
    { t: "回弹与折弯变形", d: "材料回弹对角度精度的影响", p: "pages/sheet-metal.html#problems", k: "回弹 折弯 角度 精度 补偿" },
    { t: "焊接变形与结构稳定性", d: "热输入、约束与焊接顺序", p: "pages/sheet-metal.html#problems", k: "焊接 变形 热输入 稳定性 顺序" },
    { t: "尺寸公差与装配精度", d: "累积公差与接口配合", p: "pages/sheet-metal.html#problems", k: "公差 装配 精度 累积 配合" },
    { t: "密封与防护等级", d: "IP 防护、密封条与开孔处理", p: "pages/sheet-metal.html#problems", k: "密封 IP 防护 密封条 开孔" },
    { t: "接地与电气连续性", d: "钣金件跨接与接地连续性", p: "pages/sheet-metal.html#problems", k: "接地 连续性 跨接 等电位 钣金" },
    { t: "DFM 与 DFA", d: "面向制造与装配的设计", p: "pages/sheet-metal.html#dfm", k: "DFM DFA 制造 装配 设计 标准化" },
    { t: "制造质量控制", d: "尺寸、角度、焊缝与表面检验", p: "pages/sheet-metal.html#quality", k: "质量 检验 尺寸 角度 焊缝 表面" },

    // BIM
    { t: "BIM 与产品工程", d: "信息组织、族开发与模型标准化", p: "pages/bim-engineering.html#product-engineering", k: "BIM 产品 工程 信息 族 标准化" },
    { t: "CAD / Revit / 制造模型区别", d: "三种模型在工程中的定位", p: "pages/bim-engineering.html#product-engineering", k: "CAD Revit 制造 模型 区别 3D" },
    { t: "设备族建模", d: "族类型、参数与接口表达", p: "pages/bim-engineering.html#modeling", k: "设备族 建模 参数 族 类型" },
    { t: "LOD 与信息深度", d: "模型几何与信息的要求", p: "pages/bim-engineering.html#modeling", k: "LOD 信息 深度 精度 模型" },
    { t: "模型命名与层级", d: "命名规则、构件层级与共享参数", p: "pages/bim-engineering.html#modeling", k: "命名 层级 共享参数 标准 构件" },
    { t: "BIM 协调与碰撞检测", d: "空间协调、净距与冲突处理", p: "pages/bim-engineering.html#coordination", k: "BIM 协调 碰撞 检测 净距 冲突" },
    { t: "检修空间分析", d: "设备操作与维护空间校核", p: "pages/bim-engineering.html#coordination", k: "检修 空间 维护 操作 通道" },
    { t: "管线综合优化", d: "桥架、母线槽与风管的排布", p: "pages/bim-engineering.html#coordination", k: "管线 综合 桥架 母线槽 风管 排布" },
    { t: "BIM 与制造集成", d: "拆图、BOM 与工厂预制", p: "pages/bim-engineering.html#manufacturing", k: "BIM 制造 集成 拆图 BOM 预制" },
    { t: "BOM 与构件明细", d: "从模型提取构件信息", p: "pages/bim-engineering.html#manufacturing", k: "BOM 构件 明细 清单 提取" },
    { t: "BIM 交付物", d: "模型、图纸、分析报告与信息包", p: "pages/bim-engineering.html#deliverables", k: "交付 成果 模型 图纸 报告 信息" },
    { t: "模型交付物", d: "总体模型、设备与协调模型", p: "pages/bim-engineering.html#deliverables", k: "模型 交付 总体 设备 协调" },
    { t: "图纸交付物", d: "总平面、布置、剖面与安装图", p: "pages/bim-engineering.html#deliverables", k: "图纸 总平面 布置 剖面 安装" },
    { t: "分析报告交付物", d: "碰撞、净距与模型检查报告", p: "pages/bim-engineering.html#deliverables", k: "分析 报告 碰撞 净距 检查" },
    { t: "BIM 工程师能力图谱", d: "建模、协调、制造与沟通能力", p: "pages/bim-engineering.html#capability", k: "BIM 工程师 能力 图谱 技能" },

    // 首页
    { t: "工程知识关联图", d: "四大模块之间的知识关联", p: "index.html#knowledge-map", k: "知识 关联 图 模块 体系" },
    { t: "技术学习路线", d: "从系统认知到交付闭环的学习路径", p: "index.html#roadmap", k: "学习 路线 roadmap 路径" }
  ];

  let items = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function close() {
    results.classList.remove("is-open");
    input.setAttribute("aria-expanded", "false");
  }

  function render(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      close();
      results.innerHTML = "";
      return;
    }

    items = INDEX.filter(function (item) {
      const hay = (item.t + " " + item.d + " " + item.k).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 9);

    if (!items.length) {
      results.innerHTML = '<div class="search-empty">未找到相关内容，请尝试“UPS”“折弯”“碰撞”等关键词。</div>';
    } else {
      results.innerHTML = items
        .map(function (item) {
          return (
            '<a class="search-item" role="option" href="' +
            root +
            item.p +
            '">' +
            escapeHtml(item.t) +
            "<small>" +
            escapeHtml(item.d) +
            "</small></a>"
          );
        })
        .join("");
    }

    results.classList.add("is-open");
    input.setAttribute("aria-expanded", "true");
  }

  let timer = null;
  input.addEventListener("input", function () {
    window.clearTimeout(timer);
    const value = input.value;
    timer = window.setTimeout(function () {
      render(value);
    }, 120);
  });

  input.addEventListener("focus", function () {
    if (input.value.trim()) render(input.value);
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      close();
      input.blur();
      return;
    }
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      const first = results.querySelector(".search-item");
      if (first) first.focus();
    }
  });

  results.addEventListener("keydown", function (e) {
    const links = Array.prototype.slice.call(results.querySelectorAll(".search-item"));
    const current = document.activeElement;
    const idx = links.indexOf(current);
    if (e.key === "ArrowDown" && idx > -1 && idx < links.length - 1) {
      e.preventDefault();
      links[idx + 1].focus();
    } else if (e.key === "ArrowUp" && idx > -1) {
      e.preventDefault();
      if (idx === 0) input.focus();
      else links[idx - 1].focus();
    } else if (e.key === "Escape") {
      close();
      input.focus();
    }
  });

  results.addEventListener("click", function (e) {
    if (e.target.closest(".search-item")) close();
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".search")) close();
  });
})();
