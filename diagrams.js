/* ==========================================================================
   PTU Digital Engineering Hub — 交互图示：供电链路、产品分层、系统拆解、生命周期
   ========================================================================== */

(function () {
  "use strict";

  /* ============================================================
     一、数据中心供电链路
     ============================================================ */
  const EQUIPMENT = {
    mains: {
      name: "市电输入",
      en: "GRID INPUT",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "从城市电网引入一路或多路中压电源，作为数据中心的上级电力来源。"],
        ["输入 / 输出", "输入：10kV / 35kV 市电；输出：高压配电装置进线。"],
        ["关键参数", "电压等级、进线容量、电源路数、市电质量与年停电时间。"],
        ["关联设备", "高压配电柜、环网柜、计量与继电保护装置。"],
        ["工程注意", "进线路径与市政管廊协调、计量方式、防雷接地，以及双路电源的物理路径独立性核查。"]
      ]
    },
    hv: {
      name: "高压配电柜 / 环网柜",
      en: "MV SWITCHGEAR",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "接受市电电能，完成计量、保护、分配与故障隔离，向变压器馈电。"],
        ["输入 / 输出", "输入：10kV / 35kV 进线；输出：至变压器的中压馈线。"],
        ["关键参数", "额定电压与电流、短路耐受能力、保护配置、柜体防护等级、操作方式。"],
        ["关联设备", "市电输入、变压器、电力监控系统。"],
        ["工程注意", "高压室宜独立布置；需预留操作通道、检修空间、电缆沟或桥架路径，并核查“五防”联锁与接地。"]
      ]
    },
    transformer: {
      name: "变压器",
      en: "TRANSFORMER",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "将中压降至 0.4kV 低压，为 UPS、空调与末端负载提供低压电源。"],
        ["输入 / 输出", "输入：10kV 中压；输出：0.4kV 低压。"],
        ["关键参数", "额定容量（kVA）、阻抗电压、效率、温升与冷却方式（干式 / 油浸）、防护等级。"],
        ["关联设备", "高压配电柜、低压配电柜、UPS 系统。"],
        ["工程注意", "关注散热通风、楼面承重、运输与吊装通道、防火与降噪，以及检修空间；BIM 中应表达发热量与搬运路径。"]
      ]
    },
    lv: {
      name: "低压配电柜",
      en: "LV DISTRIBUTION",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "完成 0.4kV 电能的分配、保护与计量，向 UPS、空调及末端配电供电。"],
        ["输入 / 输出", "输入：变压器低压侧；输出：UPS 输入、空调配电、末端配电回路。"],
        ["关键参数", "框架 / 塑壳断路器配置、母排载流量、短路分断能力、柜体排列与进出线方式。"],
        ["关联设备", "变压器、UPS、末端配电设备、电力监控。"],
        ["工程注意", "需预留柜前操作通道与柜后检修空间，协调桥架进出线与母联切换逻辑，保证接地连续性。"]
      ]
    },
    ups: {
      name: "UPS 不间断电源",
      en: "UNINTERRUPTIBLE POWER SUPPLY",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "在市电异常或中断时持续供电，稳压稳频，并隔离电网侧的电压波动与谐波扰动。"],
        ["输入 / 输出", "输入：低压配电；输出：末端配电与 IT 负载。"],
        ["关键参数", "容量（kVA / kW）、整机效率、输入功率因数、旁路能力、并机方案；后备时间由电池系统共同决定。"],
        ["关联设备", "低压配电柜、电池系统、末端配电、监控系统。"],
        ["工程注意", "关注设备散热与机房温度、楼面承重、维护通道、电池直流连接与保护，以及并机扩容的预留空间。"]
      ]
    },
    battery: {
      name: "电池系统",
      en: "BATTERY SYSTEM",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "储存电能，在 UPS 转入电池模式时为负载提供后备时间，支撑市电切换或发电机启动。"],
        ["输入 / 输出", "与 UPS 直流母线双向连接：充电时吸收电能，放电时向逆变器供电。"],
        ["关键参数", "电池类型（如高倍率锂电池）、额定直流电压、容量（Ah）、后备时间、BMS 监测能力。"],
        ["关联设备", "UPS、消防系统、温控系统、监控系统。"],
        ["工程注意", "需关注电池室消防与防爆要求、环境温度、电池架承重、运输与更换空间，以及直流电缆路径。"]
      ]
    },
    distribution: {
      name: "末端配电（PDU / 母线槽）",
      en: "END DISTRIBUTION",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "将 UPS 输出分配至机房列间与机柜，实现末端计量、保护与灵活扩容。"],
        ["输入 / 输出", "输入：UPS 输出；输出：机柜 PDU 或列头柜。"],
        ["关键参数", "额定电流、插接箱配置、母线槽载流量、监测点位与通信接口。"],
        ["关联设备", "UPS、IT 设备机柜、电力监控系统。"],
        ["工程注意", "协调母线槽路由与标高、桥架交叉、检修空间与机柜接口一致性，并保证接地连续性。"]
      ]
    },
    rack: {
      name: "IT 设备机柜",
      en: "IT RACK",
      badge: "行业通用知识",
      rows: [
        ["主要功能", "承载服务器、存储与网络设备，是数据中心供电链路的最终负载。"],
        ["输入 / 输出", "输入：末端配电；输出：经机柜 PDU 分配至 IT 设备。"],
        ["关键参数", "单柜功率密度、供电制式、冗余路数、进出风方式与承重等级。"],
        ["关联设备", "末端配电设备、空调系统、监控系统。"],
        ["工程注意", "配合冷热通道布局与机柜排列，核查双路供电接入、楼面承重、抗震固定与运维通道。"]
      ]
    }
  };

  function renderRows(rows) {
    return rows
      .map(function (row) {
        return (
          '<dl class="detail-item"><dt>' +
          row[0] +
          "</dt><dd>" +
          row[1] +
          "</dd></dl>"
        );
      })
      .join("");
  }

  function activateGroup(nodes, key) {
    nodes.forEach(function (node) {
      const active = node.dataset.equip === key;
      node.classList.toggle("is-active", active);
      node.setAttribute("aria-pressed", String(active));
    });
  }

  const powerNodes = Array.prototype.slice.call(
    document.querySelectorAll("#power-diagram .node")
  );
  const equipPanel = document.getElementById("equip-detail");

  if (powerNodes.length && equipPanel) {
    function showEquipment(key) {
      const data = EQUIPMENT[key];
      if (!data) return;
      equipPanel.innerHTML =
        '<div class="detail-head">' +
        "<h3>" +
        data.name +
        "</h3>" +
        '<span class="detail-en">' +
        data.en +
        "</span>" +
        '<span class="badge badge--industry">' +
        data.badge +
        "</span>" +
        "</div>" +
        '<div class="detail-grid">' +
        renderRows(data.rows) +
        "</div>";
      activateGroup(powerNodes, key);
    }

    powerNodes.forEach(function (node) {
      node.addEventListener("click", function () {
        showEquipment(node.dataset.equip);
      });
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showEquipment(node.dataset.equip);
        }
      });
    });

    showEquipment("mains");
  }

  /* ============================================================
     二、PTU 五层产品架构
     ============================================================ */
  const LAYERS = {
    "1": {
      name: "第一层 · 电气动力系统",
      en: "ELECTRICAL POWER SYSTEM",
      desc: "承担电能的引入、变换、分配与不间断保障，是 PTU 的核心功能层。该层决定了模组的容量、进出线方式与主要设备布置。",
      items: ["高压配电", "变压器", "低压配电", "UPS 系统", "电池系统"]
    },
    "2": {
      name: "第二层 · 机械与环境系统",
      en: "MECHANICAL & ENVIRONMENTAL SYSTEM",
      desc: "为电气设备提供适宜的运行环境，处理设备发热与舱内通风，保证设备在允许温湿度范围内稳定运行。",
      items: ["HVAC 暖通", "通风", "热管理", "气流组织", "温湿度监测"]
    },
    "3": {
      name: "第三层 · 结构舱体系统",
      en: "STRUCTURAL ENCLOSURE SYSTEM",
      desc: "以钣金与型材构成舱体承载与围护体系，提供设备安装基础、防护、密封及进出线接口，是钣金制造的主要对象。",
      items: ["舱体结构", "钣金围护板", "结构框架", "门体", "设备安装结构", "进出线结构"]
    },
    "4": {
      name: "第四层 · 安全与辅助系统",
      en: "SAFETY & AUXILIARY SYSTEM",
      desc: "保障设备与人员安全，覆盖火灾探测与灭火、安防、照明、接地与等电位等辅助功能。",
      items: ["消防", "安防", "照明", "接地", "辅助电源"]
    },
    "5": {
      name: "第五层 · 数字管理系统",
      en: "DIGITAL MANAGEMENT SYSTEM",
      desc: "采集设备与环境数据，提供告警、监控与运维信息接口，是 PTU 数字化交付与运维的数据基础。",
      items: ["设备监控", "环境监控", "告警管理", "数据采集", "运维信息"]
    }
  };

  const layerSlabs = Array.prototype.slice.call(
    document.querySelectorAll("#layer-diagram .slab")
  );
  const layerPanel = document.getElementById("layer-detail");

  if (layerSlabs.length && layerPanel) {
    function showLayer(key) {
      const data = LAYERS[key];
      if (!data) return;
      layerPanel.innerHTML =
        '<h3 class="sr-only">层级说明</h3>' +
        '<div class="detail-head" style="padding-bottom:10px;margin-bottom:12px;">' +
        "<h3>" +
        data.name +
        "</h3>" +
        '<span class="badge badge--concept">概念性分类</span>' +
        "</div>" +
        '<p class="layer-en">' +
        data.en +
        "</p>" +
        "<p>" +
        data.desc +
        "</p>" +
        '<ul class="layer-list">' +
        data.items
          .map(function (item) {
            return "<li>" + item + "</li>";
          })
          .join("") +
        "</ul>";
      layerSlabs.forEach(function (slab) {
        const active = slab.dataset.layer === key;
        slab.classList.toggle("is-active", active);
        slab.setAttribute("aria-pressed", String(active));
      });
    }

    layerSlabs.forEach(function (slab) {
      slab.addEventListener("click", function () {
        showLayer(slab.dataset.layer);
      });
      slab.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showLayer(slab.dataset.layer);
        }
      });
    });

    showLayer("1");
  }

  /* ============================================================
     三、功能拆解
     ============================================================ */
  const SYSTEMS = {
    electrical: {
      title: "电气动力子系统",
      en: "POWER SUBSYSTEM",
      rows: [
        ["它做什么", "完成从进线到末端机柜的电能接收、变压、分配与不间断保障。"],
        ["为什么需要", "数据中心负载对供电连续性和电能质量高度敏感，任何中断都可能造成业务损失。"],
        ["包含的设备", "高压柜 / 环网柜、变压器、低压柜、UPS、电池系统、末端配电设备。"],
        ["如何连接", "与结构舱体连接（安装基础与进出线）、与热管理连接（散热负荷）、与监控连接（数据采集）。"],
        ["空间要求", "设备操作通道、检修空间、电缆与母线槽路由空间、电池维护空间。"],
        ["安装与维护", "需满足设备运输、吊装、就位与后续更换路径；预留维护门与操作面。"],
        ["BIM 应表达什么", "设备外形与接口、电气连接关系、检修空间、荷载信息、设备参数与系统归属。"]
      ]
    },
    mechanical: {
      title: "机械与环境子系统",
      en: "MECHANICAL SUBSYSTEM",
      rows: [
        ["它做什么", "控制舱内温度、湿度与气流组织，带走电气设备散热，保障设备运行环境。"],
        ["为什么需要", "变压器、UPS 与电池等设备发热量大，环境失控会导致降容、寿命缩短甚至保护停机。"],
        ["包含的设备", "空调 / 制冷设备、风机、风阀、风管、温湿度传感器。"],
        ["如何连接", "与电气层交换散热负荷与布置位置，与结构层协调开孔与风道空间。"],
        ["空间要求", "设备检修面、风管路由、送回风空间、室外机或散热接口位置。"],
        ["安装与维护", "需预留过滤器更换、风机检修与冷媒管路维护空间。"],
        ["BIM 应表达什么", "风管与设备路由、开孔位置、检修空间、设备参数及与电气设备的净距。"]
      ]
    },
    structure: {
      title: "结构舱体子系统",
      en: "ENCLOSURE SUBSYSTEM",
      rows: [
        ["它做什么", "提供承载、围护、防护、密封与设备安装接口，是电气设备与机械系统得以集成的物理载体。"],
        ["为什么需要", "预制模组需要在工厂完成装配与测试，舱体必须满足运输、吊装与现场安装的结构要求。"],
        ["包含的设备", "舱体框架、钣金围护板、门体、设备安装梁、进出线开孔与密封件。"],
        ["如何连接", "为电气设备提供安装基础，为热管理提供风道与开孔，为 BIM 提供建模基准。"],
        ["空间要求", "内部设备布置空间、检修门开启空间、运输限界与吊装空间。"],
        ["安装与维护", "考虑焊接与装配工艺、可拆装面板、密封更换与防腐维护。"],
        ["BIM 应表达什么", "舱体几何、板厚与分缝、门体开启、开孔、吊点、设备安装接口与荷载。"]
      ]
    },
    safety: {
      title: "安全与辅助子系统",
      en: "SAFETY SUBSYSTEM",
      rows: [
        ["它做什么", "提供火灾探测与灭火、安防、照明、接地与等电位等安全保障功能。"],
        ["为什么需要", "电气设备密集、价值高，消防安全与人员安全是工程验收与运维的基本要求。"],
        ["包含的设备", "火灾探测器、灭火装置、门禁、照明灯具、接地端子与等电位联结。"],
        ["如何连接", "与电气层共享电缆路径与电源，与结构层协调安装位置与开孔。"],
        ["空间要求", "探测器覆盖范围、灭火装置检修空间、灯具与门禁安装位置。"],
        ["安装与维护", "便于探测器校验、灭火装置更换、接地电阻测试。"],
        ["BIM 应表达什么", "设备点位、管线走向、接地干线、开孔与检修空间，并核查与其他专业的碰撞。"]
      ]
    },
    digital: {
      title: "数字管理子系统",
      en: "DIGITAL MANAGEMENT",
      rows: [
        ["它做什么", "采集电气、环境与安全数据，实现监控、告警与运维信息管理。"],
        ["为什么需要", "预制模组交付后需要可观测性，支撑远程运维、故障定位与容量管理。"],
        ["包含的设备", "监控主机、采集模块、通信网关、传感器与通信线缆。"],
        ["如何连接", "通过通信接口采集电气与暖通设备数据，向上一层管理平台上传。"],
        ["空间要求", "监控柜或弱电箱位置、通信线缆路由与检修空间。"],
        ["安装与维护", "便于调试、地址配置、固件升级与备件更换。"],
        ["BIM 应表达什么", "监控点位、弱电线缆路由、设备通信接口与信息点位表。"]
      ]
    }
  };

  const treeButtons = Array.prototype.slice.call(
    document.querySelectorAll("#system-tree .tree-btn")
  );
  const systemPanel = document.getElementById("system-detail");

  if (treeButtons.length && systemPanel) {
    function showSystem(key) {
      const data = SYSTEMS[key];
      if (!data) return;
      systemPanel.innerHTML =
        '<div class="detail-head" style="margin-bottom:14px;">' +
        "<h3>" +
        data.title +
        "</h3>" +
        '<span class="detail-en">' +
        data.en +
        "</span>" +
        "</div>" +
        '<div class="field-grid">' +
        data.rows
          .map(function (row) {
            return (
              '<dl class="field"><dt>' +
              row[0] +
              "</dt><dd>" +
              row[1] +
              "</dd></dl>"
            );
          })
          .join("") +
        "</div>";
      treeButtons.forEach(function (btn) {
        const active = btn.dataset.sys === key;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    treeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        showSystem(btn.dataset.sys);
      });
    });

    showSystem("electrical");
  }

  /* ============================================================
     四、产品生命周期
     ============================================================ */
  const LIFECYCLE = [
    {
      name: "需求分析",
      input: "业务需求、负载规模、可用性等级、场地条件。",
      output: "需求规格、容量与冗余初步方案。",
      focus: "明确边界与约束，避免后期反复变更。"
    },
    {
      name: "方案设计",
      input: "需求规格、系统架构选型。",
      output: "总体方案、系统配置与空间策略。",
      focus: "电气、结构、暖通与运维方案的整体平衡。"
    },
    {
      name: "系统设计",
      input: "总体方案、设备选型。",
      output: "电气系统图、设备清单、接口定义。",
      focus: "供电链路、保护配合、冗余逻辑与接口一致性。"
    },
    {
      name: "结构设计",
      input: "设备尺寸与布置、运输限界。",
      output: "舱体结构、钣金件、开孔与安装接口。",
      focus: "强度、刚度、制造可行性、密封与装配。"
    },
    {
      name: "BIM 建模",
      input: "系统方案、设备参数、结构模型。",
      output: "设备族、舱体模型、机电与结构整合模型。",
      focus: "几何精度与信息深度的匹配。"
    },
    {
      name: "设计协调",
      input: "整合模型、各专业接口条件。",
      output: "碰撞报告、净距分析、协调记录。",
      focus: "空间冲突、检修空间与安装顺序验证。"
    },
    {
      name: "生产制造",
      input: "加工图纸、BOM、工艺文件。",
      output: "钣金件、结构件与预装配部件。",
      focus: "工艺可行性、公差控制与质量检验。"
    },
    {
      name: "工厂预制与装配",
      input: "结构件、电气设备、辅材。",
      output: "完成装配的 PTU 模组。",
      focus: "装配顺序、接口精度与现场可重复性。"
    },
    {
      name: "工厂测试",
      input: "装配完成的模组、测试方案。",
      output: "测试记录、问题清单与整改结果。",
      focus: "电气性能、绝缘、接地、联锁与功能验证。"
    },
    {
      name: "运输",
      input: "完成测试的模组、运输方案。",
      output: "运抵现场的模组。",
      focus: "运输限界、加固、吊点与沿途路径核查。"
    },
    {
      name: "现场安装",
      input: "模组、基础条件、安装方案。",
      output: "就位并完成外部接口连接的模组。",
      focus: "基础精度、吊装安全、进出线与接地连接。"
    },
    {
      name: "调试",
      input: "安装完成记录、调试大纲。",
      output: "调试报告与运行参数。",
      focus: "系统联调、保护定值、监控点表与告警验证。"
    },
    {
      name: "交付与运维",
      input: "竣工资料、模型与设备信息。",
      output: "运维手册、数字交付包、运维数据。",
      focus: "信息完整性、可追溯性与运维可用性。"
    }
  ];

  const lcSteps = Array.prototype.slice.call(
    document.querySelectorAll("#lifecycle-grid .lc-step")
  );
  const lcPanel = document.getElementById("lifecycle-detail");

  if (lcSteps.length && lcPanel) {
    function showStage(key) {
      const data = LIFECYCLE[Number(key)];
      if (!data) return;
      lcPanel.innerHTML =
        '<div class="detail-head" style="margin-bottom:14px;">' +
        "<h3>" +
        data.name +
        "</h3>" +
        '<span class="badge badge--industry">阶段信息</span>' +
        "</div>" +
        '<div class="field-grid">' +
        '<dl class="field"><dt>输入信息</dt><dd>' +
        data.input +
        "</dd></dl>" +
        '<dl class="field"><dt>输出成果</dt><dd>' +
        data.output +
        "</dd></dl>" +
        '<dl class="field"><dt>工程关注点</dt><dd>' +
        data.focus +
        "</dd></dl>" +
        "</div>";
      lcSteps.forEach(function (step) {
        const active = Number(step.dataset.stage) === Number(key);
        step.classList.toggle("is-active", active);
        step.setAttribute("aria-pressed", String(active));
      });
    }

    lcSteps.forEach(function (step) {
      step.addEventListener("click", function () {
        showStage(step.dataset.stage);
      });
    });

    showStage("0");
  }
})();
