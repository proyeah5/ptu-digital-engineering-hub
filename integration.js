/* ==========================================================================
   PTU 电气与钣金集成可视化 — 数据与交互逻辑
   所有尺寸、配置均为行业通用示意数据，不代表任何特定厂商的实际产品。
   ========================================================================== */

(function () {
  "use strict";

  /* ----------------------------------------------------------------------
   * 0. 工具函数
   * -------------------------------------------------------------------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  // 将 #rrggbb 与白色/黑色混合，amt ∈ [-1,1]
  function mix(hex, amt) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    var target = amt >= 0 ? [255, 255, 255] : [0, 0, 0];
    var t = Math.abs(amt);
    return "rgb(" +
      Math.round(r + (target[0] - r) * t) + "," +
      Math.round(g + (target[1] - g) * t) + "," +
      Math.round(b + (target[2] - b) * t) + ")";
  }

  /* ----------------------------------------------------------------------
   * 1. Section A — 电气系统拓扑数据
   * -------------------------------------------------------------------- */
  var ELEC = [
    { id: "utility", name: "市电进线", en: "UTILITY FEED", x: 70, y: 200,
      function: "从市政电网引入交流电源，是整套 PTU 供电链路的能量起点。",
      location: "园区变电站 / 进线柜，通常位于 PTU 上游。",
      support: "独立土建基础或支架，需预留进线通道与操作空间。",
      sheetmetal: "上级开关柜柜体、进线隔板、电缆封堵板（不在本 PTU 柜体内）。",
      install: "核对相序、电压等级与容量；进线电缆弯曲半径与封堵满足规范。",
      maintenance: "定期检查进线端子温升、绝缘与相序标识。" },
    { id: "hv", name: "高压开关柜", en: "HV SWITCHGEAR", x: 220, y: 200, optional: "hv",
      function: "高压侧受电、计量、保护与分配，为变压器提供受控电源。",
      location: "高压配电室，当 PTU 上游已完成变压时可省略。",
      support: "独立柜体基础，需满足高压安全距离与操作通道。",
      sheetmetal: "高压柜柜体、隔板、压力释放通道、联锁门体。",
      install: "严格按高压规程执行；五防联锁、接地与绝缘试验须合格。",
      maintenance: "触头磨损、机构动作、绝缘介质状态定期检测。" },
    { id: "tx", name: "变压器", en: "TRANSFORMER", x: 370, y: 200, optional: "tx",
      function: "将高压电源降压至低压配电电压（如 10kV/0.4kV）。",
      location: "变压器室或预制变压器舱，PTU 上游。",
      support: "减振基础与承重结构，需考虑运行重量与噪声散热。",
      sheetmetal: "变压器外罩、防护网板、散热风道板。",
      install: "就位水平度、中性点接地、温控与风机接线须校验。",
      maintenance: "油位/温升、绕组绝缘、风扇与温控定期巡检。" },
    { id: "lv", name: "低压开关柜", en: "LV SWITCHGEAR", x: 520, y: 200,
      function: "低压侧进线、母联与馈电分配，为 UPS 及其他负载供电。",
      location: "低压配电室，常为 PTU 的入口接口。",
      support: "柜体底座与基础槽钢固定，需校验动热稳定。",
      sheetmetal: "低压柜柜体、功能单元隔板、母线室封板、电缆室。",
      install: "母线扭矩、相序、保护定值与联锁按图纸整定。",
      maintenance: "断路器机械特性、触头温升、保护定值核对。" },
    { id: "ups", name: "UPS 不间断电源", en: "UPS SYSTEM", x: 670, y: 200,
      function: "市电异常时由电池逆变供电，保障关键负载不间断。",
      location: "PTU 柜内 / UPS 室，常与电池柜相邻。",
      support: "柜体承重底座，需考虑整机重量与通风散热。",
      sheetmetal: "UPS 模块安装支架、风道隔板、进出线板、通风百叶。",
      install: "功率模块对位、母线连接扭矩、散热风道畅通。",
      maintenance: "电容/风扇健康、电池巡检、并机均流与谐波监测。" },
    { id: "battery", name: "电池系统", en: "BATTERY SYSTEM", x: 670, y: 330,
      function: "储存直流能量，市电中断时为 UPS 逆变提供后备。",
      location: "电池柜或 PTU 电池舱，通常位于 UPS 下方/邻柜。",
      support: "承重层板与框架，电池重量大，须校验楼板与柜体强度。",
      sheetmetal: "电池层板、框架、阻燃隔板、排气通道板。",
      install: "电池串并联极性、扭矩、温控与绝缘监测接线。",
      maintenance: "单体电压/内阻巡检、连接条温升、更换周期管理。" },
    { id: "monitor", name: "监控与控制系统", en: "MONITORING & CONTROL", x: 520, y: 70,
      function: "采集电气量与设备状态，实现本地/远程监控与联锁保护。",
      location: "柜内仪表门或独立监控单元，遍布各柜。",
      support: "仪表安装板、导轨与弱电走线槽，强弱电分离。",
      sheetmetal: "仪表门、安装板、线槽、端子排导轨。",
      install: "CT/PT 接线极性、通讯地址、接地与屏蔽规范。",
      maintenance: "通讯链路、传感器校准、告警阈值与时间同步。" },
    { id: "output", name: "末端配电输出", en: "OUTPUT DISTRIBUTION", x: 820, y: 200,
      function: "将 UPS 输出分配至 IT 负载列头柜 / PDU。",
      location: "PTU 输出侧，面向负载侧的接口。",
      support: "输出母排与馈出回路支架，需满足载流量。",
      sheetmetal: "输出母排室、馈线端子板、电缆支撑架。",
      install: "相序标识、回路标签、电缆固定与封堵。",
      maintenance: "输出端子温升、回路负载率与保护选择性核对。" }
  ];

  // 拓扑连线：from -> to（按配置过滤后自动重连）
  var ELEC_EDGES = [
    ["utility", "hv"], ["hv", "tx"], ["tx", "lv"], ["lv", "ups"],
    ["ups", "output"], ["battery", "ups"], ["monitor", "lv"], ["monitor", "ups"]
  ];

  /* ----------------------------------------------------------------------
   * 2. 柜体零件数据（等轴测盒体）—— x 右 / y 后 / z 上
   *    柜体尺寸 W=440 D=320 H=460，原点为底部前左角
   * -------------------------------------------------------------------- */
  var CAB = { w: 440, d: 320, h: 460 };

  function P(id, name, en, cat, box, meta) {
    meta.id = id; meta.name = name; meta.en = en; meta.cat = cat; meta.box = box;
    return meta;
  }

  var PARTS = [
    // ---------- 结构框架（stage 1 / 2） ----------
    P("base-frame", "底座框架", "BASE FRAME", "structure",
      { x: 0, y: 0, z: 0, w: 440, d: 320, h: 26 },
      { stage: 1, material: "Q235B 型钢焊接", thickness: "型钢 40×40", related: ["cable-entry-plate","left-post","right-post"],
        function: "柜体承重底盘，传递设备重量至基础，并提供底部电缆进出通道。",
        process: "型钢下料 → 拼焊 → 去应力 → 防锈底漆", connection: "与基础螺栓固定；立柱焊接/螺栓连接",
        install: "水平度 ≤ 1mm/m；与基础间减振垫", maintenance: "检查锈蚀与螺栓扭矩，复测水平度" }),
    P("cable-entry-plate", "电缆进线板", "CABLE ENTRY PLATE", "sheetmetal",
      { x: 150, y: 0, z: 0, w: 140, d: 26, h: 8 },
      { stage: 1, material: "冷轧钢板 SPCC", thickness: "t=2.0mm", related: ["base-frame","cable-support"],
        function: "底部电缆入口的密封与固定，集成敲落孔与防水接头。",
        process: "激光下料 → 冲孔/敲落孔 → 折弯 → 表面喷塑", connection: "螺栓固定于底座框架；电缆格兰头锁紧",
        install: "敲落孔与电缆数量匹配，封堵满足 IP 等级", maintenance: "检查密封老化，电缆固定无松动" }),
    P("left-post", "左前立柱", "LEFT FRONT POST", "structure",
      { x: 0, y: 0, z: 26, w: 22, d: 22, h: 434 },
      { stage: 2, material: "Q235B 方管", thickness: "40×40×2", related: ["base-frame","top-beam","mid-beam","left-panel"],
        function: "柜体竖向承重骨架，连接底座与顶部框架，固定侧板与门体铰链。",
        process: "方管下料 → 钻孔 → 焊接定位 → 防锈", connection: "与底座/横梁焊接或高强度螺栓",
        install: "立柱垂直度 ≤ 0.5mm/m", maintenance: "检查焊缝与锈蚀" }),
    P("right-post", "右前立柱", "RIGHT FRONT POST", "structure",
      { x: 418, y: 0, z: 26, w: 22, d: 22, h: 434 },
      { stage: 2, material: "Q235B 方管", thickness: "40×40×2", related: ["base-frame","top-beam","mid-beam","right-panel"],
        function: "右侧竖向承重骨架，承载前门与右侧板。", process: "方管下料 → 钻孔 → 焊接定位",
        connection: "焊接/螺栓连接框架", install: "与左立柱等高、对称", maintenance: "焊缝防腐检查" }),
    P("rear-post", "后立柱(×2)", "REAR POSTS", "structure",
      { x: 0, y: 298, z: 26, w: 440, d: 22, h: 22 },
      { stage: 2, material: "Q235B 方管", thickness: "40×40×2", related: ["base-frame","top-rear-beam","rear-panel"],
        function: "后部竖向支撑，连接后板与顶/底框架。", process: "方管下料 → 焊接",
        connection: "与底座、顶梁焊接", install: "与前立柱形成矩形框架", maintenance: "检查整体方正度" }),
    P("top-beam", "顶部前横梁", "TOP FRONT BEAM", "structure",
      { x: 0, y: 0, z: 436, w: 440, d: 22, h: 24 },
      { stage: 2, material: "Q235B 型钢", thickness: "40×40", related: ["left-post","right-post","top-panel","busbar"],
        function: "顶部框架横向构件，固定顶板并为母排/吊装提供挂点。",
        process: "型钢下料 → 钻孔 → 焊接", connection: "与立柱焊接或螺栓；母排绝缘子固定其上",
        install: "与立柱顶面平齐", maintenance: "检查吊装点与连接螺栓" }),
    P("top-rear-beam", "顶部后横梁", "TOP REAR BEAM", "structure",
      { x: 0, y: 298, z: 436, w: 440, d: 22, h: 24 },
      { stage: 2, material: "Q235B 型钢", thickness: "40×40", related: ["rear-post","top-panel"],
        function: "后部顶部横向连接，保证框架整体刚性。", process: "下料 → 焊接", connection: "与后立柱焊接",
        install: "与前横梁平行", maintenance: "框架对角线偏差检查" }),
    P("mid-beam", "中部安装横梁", "MID MOUNTING BEAM", "structure",
      { x: 20, y: 0, z: 250, w: 400, d: 20, h: 16 },
      { stage: 2, material: "Q235B 折弯型钢", thickness: "t=3.0mm", related: ["mounting-plate","acb","ups-module","monitor","bracket"],
        function: "中部设备安装承重梁，为断路器、UPS 模块等提供挂装与支撑。",
        process: "折弯成形 → 钻孔 → 镀锌/喷塑", connection: "两端与立柱螺栓连接；设备通过支架固定",
        install: "按设备开孔尺寸定位，承重满足设备重量×安全系数", maintenance: "检查螺栓预紧力与梁体挠度" }),
    P("reinforcement-rib", "加强筋", "REINFORCEMENT RIB", "structure",
      { x: 20, y: 150, z: 180, w: 400, d: 16, h: 10 },
      { stage: 2, material: "Q235B 扁钢", thickness: "40×4", related: ["mounting-plate","left-post","right-post"],
        function: "提高安装板与框架的整体刚度，抑制振动与变形。",
        process: "下料 → 焊接/铆接", connection: "与安装板背面及立柱连接",
        install: "避开设备安装孔位", maintenance: "检查连接松动" }),

    // ---------- 钣金围护（stage 3） ----------
    P("mounting-plate", "设备安装板", "MOUNTING PLATE", "sheetmetal",
      { x: 26, y: 28, z: 60, w: 388, d: 5, h: 360 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=2.5mm", related: ["mid-beam","reinforcement-rib","acb","ups-module","monitor","bracket"],
        function: "电气设备的主安装基面，预制安装孔与接地排，实现设备标准化安装。",
        process: "激光下料 → 数控冲孔 → 折弯 → 攻丝 → 喷塑",
        connection: "螺栓固定于中部横梁与加强筋；设备通过螺栓/导轨安装",
        install: "平面度 ≤ 0.5mm；安装孔位与设备 1:1 核对；接地连续",
        maintenance: "检查接地连续性与锈蚀" }),
    P("bracket", "设备安装支架", "MOUNTING BRACKET", "sheetmetal",
      { x: 100, y: 26, z: 150, w: 200, d: 6, h: 110 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=3.0mm", related: ["mounting-plate","mid-beam","acb","ups-module"],
        function: "将断路器、UPS 模块等重量设备过渡固定到安装板与横梁上，分散载荷。",
        process: "激光下料 → 折弯 → 焊接螺母 → 表面处理", connection: "螺栓连接安装板与设备底脚",
        install: "承载面贴合；螺栓按扭矩紧固", maintenance: "检查支架变形与螺栓松动" }),
    P("top-panel", "顶板", "TOP PANEL", "sheetmetal",
      { x: 0, y: 0, z: 460, w: 440, d: 320, h: 8 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=1.5mm", related: ["top-beam","top-rear-beam"],
        function: "柜体顶部围护，集成吊装孔与顶部通风/出线接口。",
        process: "下料 → 折弯 → 冲孔 → 喷塑", connection: "螺栓固定于顶部横梁",
        install: "吊装孔需满足整柜起吊载荷", maintenance: "检查密封与锈蚀" }),
    P("left-panel", "左侧板", "LEFT SIDE PANEL", "sheetmetal",
      { x: 0, y: 20, z: 26, w: 6, d: 280, h: 434 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=1.5mm", related: ["left-post","rear-post"],
        function: "左侧围护，提供防护并可开设通风孔或并柜连接口。",
        process: "下料 → 折弯 → 冲孔 → 喷塑", connection: "卡扣+螺栓固定于立柱",
        install: "接缝平整，间隙均匀", maintenance: "检查变形与涂层" }),
    P("right-panel", "右侧板", "RIGHT SIDE PANEL", "sheetmetal",
      { x: 434, y: 20, z: 26, w: 6, d: 280, h: 434 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=1.5mm", related: ["right-post","rear-post"],
        function: "右侧围护，集成通风百叶与并柜接口。", process: "下料 → 折弯 → 百叶冲制 → 喷塑",
        connection: "卡扣+螺栓固定于立柱", install: "百叶方向与风道一致", maintenance: "清理百叶积尘" }),
    P("rear-panel", "后板", "REAR PANEL", "sheetmetal",
      { x: 20, y: 312, z: 26, w: 400, d: 8, h: 434 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=1.5mm", related: ["rear-post","cable-support"],
        function: "后部围护，开设电缆进出孔与散热风口，便于接线维护。",
        process: "下料 → 折弯 → 冲孔 → 喷塑", connection: "螺栓固定于后立柱",
        install: "进出线孔封堵到位", maintenance: "检查密封与温升" }),
    P("louver", "通风百叶", "VENTILATION LOUVER", "sheetmetal",
      { x: 434, y: 110, z: 300, w: 6, d: 100, h: 80 },
      { stage: 3, material: "冷轧钢板 SPCC / 铝合金", thickness: "t=1.2mm", related: ["right-panel","ups-module"],
        function: "形成进出风通道，配合风扇实现柜内散热，同时兼顾防护等级。",
        process: "百叶冲制 → 折弯 → 表面处理（可选防虫网）", connection: "嵌装于侧板并加密封泡棉",
        install: "与风扇/风道对中，气流组织顺畅", maintenance: "定期清洁滤网与叶片" }),
    P("cable-support", "电缆支架", "CABLE SUPPORT", "sheetmetal",
      { x: 40, y: 30, z: 40, w: 360, d: 8, h: 30 },
      { stage: 3, material: "冷轧钢板 SPCC", thickness: "t=2.0mm", related: ["cable-entry-plate","rear-panel","base-frame"],
        function: "底部电缆分层固定与梳理，避免线缆受力与杂乱。",
        process: "下料 → 折弯 → 冲孔 → 镀锌/喷塑", connection: "螺栓固定于底座与后板",
        install: "分层敷设，强弱电分离，固定间距合规", maintenance: "检查扎带与固定点" }),

    // ---------- 电气设备（stage 4） ----------
    P("acb", "主断路器", "MAIN CIRCUIT BREAKER", "electrical",
      { x: 90, y: 22, z: 150, w: 76, d: 36, h: 96 },
      { stage: 4, material: "—", thickness: "示意", related: ["bracket","mounting-plate","mid-beam","busbar"],
        function: "进线主保护与分合控制，实现过载、短路与选择性保护。",
        process: "（电气设备）成品采购 → 工厂安装接线 → 参数整定",
        connection: "底脚螺栓固定于安装支架；上下端母排/电缆连接",
        install: "按扭矩紧固母排；整定值按保护协调；操作机构测试",
        maintenance: "机械特性试验、触头温升、保护定值核对" }),
    P("ups-module", "UPS 功率模块", "UPS POWER MODULE", "electrical",
      { x: 190, y: 22, z: 150, w: 170, d: 36, h: 110 },
      { stage: 4, material: "—", thickness: "示意", related: ["bracket","mounting-plate","mid-beam","battery","louver"],
        function: "整流/逆变功率变换，市电异常时由电池供电维持输出。",
        process: "（电气设备）模块采购 → 导轨/螺栓安装 → 母线与控制线连接",
        connection: "螺栓固定于支架；直流母线接电池，交流母线接输入输出",
        install: "模块插拔到位；风道畅通；并机通讯线连接",
        maintenance: "电容/风扇健康监测、模块告警、散热清洁" }),
    P("busbar", "母排系统", "BUSBAR SYSTEM", "electrical",
      { x: 30, y: 22, z: 286, w: 380, d: 22, h: 28 },
      { stage: 4, material: "铜排 TMY / 铝排", thickness: "按载流量选型", related: ["top-beam","acb","ups-module","output"],
        function: "柜内主电流分配导体，连接进线、断路器与输出回路。",
        process: "铜排下料 → 冲孔 → 折弯 → 搪锡/镀锡 → 热缩标识",
        connection: "螺栓搭接（按扭矩）；绝缘子固定于顶部横梁",
        install: "搭接面涂导电膏；相序与绝缘距离满足规范；扭矩记录",
        maintenance: "红外测温、连接扭矩抽检、绝缘电阻测试" }),
    P("monitor", "监控模块", "MONITORING MODULE", "electrical",
      { x: 290, y: 22, z: 60, w: 100, d: 24, h: 54 },
      { stage: 4, material: "—", thickness: "示意", related: ["mounting-plate","mid-beam"],
        function: "采集电压/电流/温度/开关状态，上送监控系统并实现本地显示。",
        process: "（电气设备）采购 → 导轨/面板安装 → 通讯与传感接线",
        connection: "卡扣/螺栓固定于安装板或仪表门；弱电接线接入端子排",
        install: "通讯地址、CT/PT 变比与告警阈值配置；接地与屏蔽",
        maintenance: "通讯链路检测、传感器校准、时间同步" })
  ];

  /* ----------------------------------------------------------------------
   * 3. Section C — 装配阶段
   * -------------------------------------------------------------------- */
  var STAGES = [
    { id: 1, name: "底座框架装配", en: "BASE FRAME",
      desc: "将型钢底座框架就位、找平，预装底部电缆进线板，形成柜体承重与走线基础。",
      tools: ["水平仪", "扭矩扳手", "减振垫"],
      inspection: ["底座水平度 ≤ 1mm/m", "焊缝外观与防锈底漆", "进线敲落孔数量匹配"] },
    { id: 2, name: "主结构框架装配", en: "MAIN STRUCTURE",
      desc: "安装立柱与顶/中部横梁，组焊成矩形承重框架，加装加强筋，为设备与围护提供支撑。",
      tools: ["焊接设备", "角尺", "扭矩扳手"],
      inspection: ["立柱垂直度 ≤ 0.5mm/m", "框架对角线偏差 ≤ 2mm", "焊缝质量与防腐"] },
    { id: 3, name: "钣金围护安装", en: "SHEET METAL ENCLOSURE",
      desc: "安装安装板、支架与顶/侧/后板，集成通风百叶与电缆支架，形成围护与设备安装基面。",
      tools: ["电动螺丝刀", "扭矩扳手", "密封泡棉"],
      inspection: ["安装板平面度 ≤ 0.5mm", "接缝间隙均匀", "百叶方向与风道对中", "IP 封堵到位"] },
    { id: 4, name: "电气设备安装", en: "EQUIPMENT INSTALL",
      desc: "将断路器、UPS 模块、母排与监控模块固定到安装板/支架，完成机械就位。",
      tools: ["扭矩扳手", "力矩螺丝刀", "吊装葫芦"],
      inspection: ["设备固定扭矩符合要求", "相序与标识正确", "绝缘距离满足规范", "承重无明显挠度"] },
    { id: 5, name: "电气连接与辅件", en: "WIRING & AUXILIARY",
      desc: "完成主回路母排/电缆连接、二次控制与通讯接线，安装前门锁闭与辅件。",
      tools: ["扭矩扳手", "压线钳", "万用表"],
      inspection: ["连接扭矩全检", "接线正确性与极性", "强弱电分离", "门锁与联锁动作正常"] },
    { id: 6, name: "检验测试与交付", en: "INSPECTION & DELIVERY",
      desc: "进行绝缘、耐压、通电、保护与功能联调，出具测试报告后包装发运。",
      tools: ["绝缘电阻仪", "耐压测试仪", "电能质量分析仪"],
      inspection: ["绝缘电阻合格", "耐压试验通过", "保护动作与定值正确", "外观与资料齐套"] }
  ];

  /* ----------------------------------------------------------------------
   * 4. Section D — BIM 信息流水线
   * -------------------------------------------------------------------- */
  var BIM = [
    { id: "bim", idx: "01", name: "BIM 模型", en: "BIM MODEL",
      purpose: "在统一三维环境中集成电气设备、结构框架与钣金围护，进行布置、碰撞与空间协调。",
      outputs: ["设备布置模型", "碰撞检查报告", "空间与维护通道校验"] },
    { id: "cad", idx: "02", name: "机械 CAD", en: "MECHANICAL CAD",
      purpose: "将 BIM 布置深化为结构与钣金的加工模型，确定尺寸、公差、孔位与连接方式。",
      outputs: ["结构件图纸", "钣金展开图", "孔位与公差表"] },
    { id: "flat", idx: "03", name: "钣金展开图", en: "FLAT PATTERN",
      purpose: "把三维钣金件展开为二维下料图形，生成折弯线、扣除量与加工坐标。",
      outputs: ["DXF/STEP 下料数据", "折弯工序表", "材料定额"] },
    { id: "mfg", idx: "04", name: "钣金制造", en: "MANUFACTURING",
      purpose: "按展开数据进行激光切割、折弯、焊接与表面处理，产出合格零件。",
      outputs: ["成型钣金零件", "首件检验记录", "过程质检数据"] },
    { id: "asm", idx: "05", name: "产品装配", en: "ASSEMBLY",
      purpose: "按装配工艺文件将结构、钣金与电气设备集成，完成机械与电气连接。",
      outputs: ["装配过程记录", "扭矩记录表", "装配成品"] },
    { id: "inspect", idx: "06", name: "检验测试", en: "INSPECTION & TEST",
      purpose: "对成品进行外观、尺寸、电气性能与功能测试，验证是否满足设计与规范。",
      outputs: ["测试报告", "合格证", "问题整改记录"] },
    { id: "delivery", idx: "07", name: "数字交付", en: "DIGITAL DELIVERY",
      purpose: "将模型、图纸、测试数据与运维信息结构化交付，支持现场安装与后期运维。",
      outputs: ["竣工模型", "设备台账", "运维数据手册"] }
  ];

  /* ----------------------------------------------------------------------
   * 5. Section D — 工程约束
   * -------------------------------------------------------------------- */
  var CONSTRAINTS = [
    { idx: "C01", title: "设备重量与载荷传递", desc: "电气设备重量经支架 → 安装板 → 横梁 → 立柱 → 底座 → 基础逐级传递，每层连接须满足强度与安全系数。" },
    { idx: "C02", title: "结构支撑与刚度", desc: "框架需控制挠度与振动，避免设备误动；加强筋与横梁布置需与设备重心匹配。" },
    { idx: "C03", title: "钣金厚度与折弯", desc: "板厚影响承载、折弯半径与展开扣除量；不同部位按受力与工艺选取 1.2~3.0mm。" },
    { idx: "C04", title: "孔位与公差", desc: "安装孔位须与设备 1:1 匹配，公差累积会导致设备无法对位；展开与折弯回弹须补偿。" },
    { idx: "C05", title: "焊接 / 螺栓 / 铆接", desc: "连接方式决定可拆卸性与强度：框架多焊接，围护多螺栓，薄板可铆接，须统一扭矩与工艺。" },
    { idx: "C06", title: "通风与散热", desc: "UPS 等发热设备需要确定进/出风路径与风量，百叶位置、风扇与风道须协调设计。" },
    { idx: "C07", title: "IP 防护等级", desc: "进出线孔、门缝、百叶与盖板接缝须封堵至目标 IP 等级，兼顾散热与防护的平衡。" },
    { idx: "C08", title: "电缆敷设路径", desc: "强弱电分离、弯曲半径、固定间距与标识须在结构设计阶段预留通道与支架。" },
    { idx: "C09", title: "安装与维护空间", desc: "前门开启、抽屉抽出、断路器操作与后部接线均需预留操作距离，BIM 阶段进行空间校验。" },
    { idx: "C10", title: "运输与吊装接口", desc: "顶板吊装孔与底座叉车孔需满足整柜重量与运输姿态，包装需防护涂层与玻璃面。" }
  ];

  /* ======================================================================
   * 6. 等轴测渲染
   * ====================================================================== */
  var COS30 = Math.cos(Math.PI / 6);
  var CAT_COLOR = {
    structure: "#9fb0c8",
    sheetmetal: "#c9d5e2",
    electrical: "#3f7fd0"
  };
  var CAT_LABEL = { structure: "结构框架", sheetmetal: "钣金零件", electrical: "电气设备" };

  function projectBoxCorners(b, ox, oy) {
    var pts = {};
    function p(x, y, z) {
      return { x: ox + (x - y) * COS30, y: oy + (x + y) * 0.5 - z };
    }
    var x = b.x, y = b.y, z = b.z, w = b.w, d = b.d, h = b.h;
    pts.A = p(x, y, z + h);      // top-front-left
    pts.B = p(x + w, y, z + h);  // top-front-right
    pts.C = p(x + w, y + d, z + h); // top-rear-right
    pts.D = p(x, y + d, z + h);  // top-rear-left
    pts.E = p(x, y, z);          // bottom-front-left
    pts.F = p(x + w, y, z);      // bottom-front-right
    pts.G = p(x + w, y + d, z);  // bottom-rear-right
    pts.H = p(x, y + d, z);      // bottom-rear-left
    pts.topCenter = p(x + w / 2, y + d / 2, z + h);
    return pts;
  }

  function polyStr(corners) {
    return corners.map(function (c) { return c.x.toFixed(1) + "," + c.y.toFixed(1); }).join(" ");
  }

  // 计算整体视图框：以柜体 8 角的等轴测投影为基准，四周加对称内边距。
  // 不做坐标平移（ox/oy 恒为 0），viewBox 直接包围投影内容，保证模型完整居中显示。
  function computeViewBox(explode) {
    var pad = (explode ? 120 : 40) + 36; // 爆炸位移余量 + 画布边距，四周对称
    var corners = [];
    [[0,0,0],[CAB.w,0,0],[0,0,CAB.h],[CAB.w,CAB.d,0],[CAB.w,CAB.d,CAB.h],[0,CAB.d,CAB.h]].forEach(function (c) {
      corners.push({ x: (c[0]-c[1])*COS30, y: (c[0]+c[1])*0.5 - c[2] });
    });
    var xs = corners.map(function (c) { return c.x; });
    var ys = corners.map(function (c) { return c.y; });
    var minX = Math.min.apply(null, xs) - pad;
    var maxX = Math.max.apply(null, xs) + pad;
    var minY = Math.min.apply(null, ys) - pad;
    var maxY = Math.max.apply(null, ys) + pad;
    return {
      ox: 0, oy: 0,
      vb: minX.toFixed(0) + " " + minY.toFixed(0) + " " + (maxX - minX).toFixed(0) + " " + (maxY - minY).toFixed(0)
    };
  }

  function renderEnclosure(mount, opts) {
    opts = opts || {};
    var explode = opts.explode || 0;            // 0..1
    var visible = opts.visible || function () { return true; };
    var activeId = opts.activeId || null;
    var relatedIds = opts.related || {};
    var newIds = opts.newIds || {};
    var explodedLabels = !!opts.explodedLabels;

    var vb = computeViewBox(explode);
    var parts = PARTS.filter(visible).slice().sort(function (a, b) {
      return (a.box.x + a.box.y) - (b.box.x + b.box.y) + (b.box.z - a.box.z) * 0.2;
    });

    var cx = CAB.w / 2, cy = CAB.d / 2, cz = CAB.h / 2;
    var body = parts.map(function (part) {
      var b = part.box;
      // 爆炸方向：从柜体中心指向零件中心
      var pcx = b.x + b.w / 2, pcy = b.y + b.d / 2, pcz = b.z + b.h / 2;
      var dx = pcx - cx, dy = pcy - cy, dz = pcz - cz;
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      var k = explode * 90;
      var ox = (dx / len) * k, oy = (dy / len) * k, oz = (dz / len) * k;
      var shifted = { x: b.x + ox, y: b.y + oy, z: b.z + oz, w: b.w, d: b.d, h: b.h };
      var c = projectBoxCorners(shifted, vb.ox, vb.oy);
      var base = CAT_COLOR[part.cat] || "#c9d5e2";
      var faces = {
        right: mix(base, -0.14),
        front: mix(base, 0.04),
        top: mix(base, 0.30)
      };
      var cls = "part";
      if (part.id === activeId) cls += " is-active";
      if (relatedIds[part.id]) cls += " is-related";
      if (newIds[part.id]) cls += " assembly-new";
      return (
        '<g class="' + cls + '" data-part="' + part.id + '" tabindex="0" role="button" aria-label="' + part.name + '">' +
        '<polygon points="' + polyStr([c.F, c.G, c.C, c.B]) + '" fill="' + faces.right + '"/>' +
        '<polygon points="' + polyStr([c.E, c.F, c.B, c.A]) + '" fill="' + faces.front + '"/>' +
        '<polygon points="' + polyStr([c.A, c.B, c.C, c.D]) + '" fill="' + faces.top + '"/>' +
        '<text class="part-label" x="' + c.topCenter.x.toFixed(1) + '" y="' + (c.topCenter.y - 10).toFixed(1) + '">' + part.name + '</text>' +
        '</g>'
      );
    }).join("");

    mount.innerHTML =
      '<svg viewBox="' + vb.vb + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="柜体等轴测爆炸示意图">' +
      body +
      "</svg>";
    if (explodedLabels) mount.classList.add("is-exploded"); else mount.classList.remove("is-exploded");
  }

  /* ======================================================================
   * 7. Section A — 电气拓扑
   * ====================================================================== */
  var NODE_W = 104, NODE_H = 58;

  function activeElecIds() {
    var hv = $("#cfg-hv").checked;
    var tx = $("#cfg-tx").checked;
    var ids = {};
    ELEC.forEach(function (n) {
      if (n.optional === "hv" && !hv) return;
      if (n.optional === "tx" && !tx) return;
      ids[n.id] = true;
    });
    return ids;
  }

  function nodeCenter(n) { return { x: n.x + NODE_W / 2, y: n.y + NODE_H / 2 }; }

  function renderElec() {
    var wrap = $("#elec-svg-wrap");
    if (!wrap) return;
    var active = activeElecIds();
    var sel = elecSelected;

    // 构建可见节点并处理跳接：当 hv/tx 被移除时，自动把其前驱连到后继
    var nodes = ELEC.filter(function (n) { return active[n.id]; });
    var byId = {};
    nodes.forEach(function (n) { byId[n.id] = n; });

    // 主链路顺序（utility→hv→tx→lv→ups→output）
    var chain = ["utility", "hv", "tx", "lv", "ups", "output"].filter(function (id) { return byId[id]; });
    var edges = [];
    for (var i = 0; i < chain.length - 1; i++) edges.push([chain[i], chain[i + 1]]);
    if (byId.battery) edges.push(["battery", "ups"]);
    if (byId.monitor) {
      if (byId.lv) edges.push(["monitor", "lv"]);
      if (byId.ups) edges.push(["monitor", "ups"]);
    }

    var w = 960, h = 420;
    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="电气系统一次拓扑示意图">';
    // 标题
    svg += '<text class="diag-title" x="20" y="24">SINGLE-LINE DIAGRAM · 一次系统（示意）</text>';

    // 连线
    edges.forEach(function (e) {
      var a = byId[e[0]], b = byId[e[1]];
      if (!a || !b) return;
      var pa = nodeCenter(a), pb = nodeCenter(b);
      var accent = (e[0] === sel || e[1] === sel) ? " flow--accent" : "";
      svg += '<line class="flow' + accent + '" x1="' + pa.x + '" y1="' + pa.y + '" x2="' + pb.x + '" y2="' + pb.y + '" marker-end="url(#arrow)"/>';
    });

    // 节点
    svg += '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">' +
      '<path d="M0,0 L6,3 L0,6 Z" fill="rgba(14,116,144,0.55)"/></marker></defs>';

    // 双路市电进线指示
    if (wrap.classList.contains("dual-feed")) {
      svg += '<g>' +
        '<line class="flow" x1="34" y1="118" x2="118" y2="200" marker-end="url(#arrow)"/>' +
        '<line class="flow" x1="34" y1="168" x2="118" y2="214" marker-end="url(#arrow)"/>' +
        '<text class="flow-label" x="20" y="112">双路</text></g>';
    }

    nodes.forEach(function (n) {
      var cls = "e-node";
      if (n.id === sel) cls += " is-active";
      else if (sel) cls += " is-dimmed";
      svg += (
        '<g class="' + cls + '" data-node="' + n.id + '" tabindex="0" role="button" aria-label="查看 ' + n.name + '">' +
        '<rect class="e-box" x="' + n.x + '" y="' + n.y + '" width="' + NODE_W + '" height="' + NODE_H + '" rx="5"/>' +
        '<text class="e-name" x="' + (n.x + NODE_W / 2) + '" y="' + (n.y + 26) + '">' + n.name + '</text>' +
        '<text class="e-en" x="' + (n.x + NODE_W / 2) + '" y="' + (n.y + 43) + '">' + n.en + '</text>' +
        '</g>'
      );
    });
    svg += "</svg>";
    wrap.innerHTML = svg;

    wrap.querySelectorAll(".e-node").forEach(function (g) {
      var handler = function () { selectElec(g.dataset.node); };
      g.addEventListener("click", handler);
      g.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); handler(); }
      });
    });
  }

  var elecSelected = "lv";
  function selectElec(id) {
    elecSelected = id;
    renderElec();
    var n = ELEC.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    $("#elec-detail").innerHTML =
      headHtml(n.en, n.name, "ELECTRICAL COMPONENT") +
      '<p class="panel-desc">' + n.function + '</p>' +
      '<div class="rel-section-title">组件说明</div>' +
      fieldHtml("主要功能", n.function) +
      fieldHtml("典型位置", n.location) +
      fieldHtml("结构支撑", n.support) +
      fieldHtml("相关钣金件", n.sheetmetal) +
      fieldHtml("安装要点", n.install) +
      fieldHtml("维护要点", n.maintenance);
  }

  /* ======================================================================
   * 8. Section B — 设备 / 钣金关系
   * ====================================================================== */
  var relSelected = null;
  var relExplode = 1;

  function relatedOf(id) {
    var p = PARTS.filter(function (x) { return x.id === id; })[0];
    if (!p) return {};
    var set = {};
    (p.related || []).forEach(function (r) { set[r] = true; });
    // 反向：把引用了该零件的零件也视为关联
    PARTS.forEach(function (x) {
      if (x.id !== id && (x.related || []).indexOf(id) >= 0) set[x.id] = true;
    });
    return set;
  }

  function renderRelationModel() {
    renderEnclosure($("#enclosure-stage"), {
      explode: relExplode,
      activeId: relSelected,
      related: relSelected ? relatedOf(relSelected) : {},
      explodedLabels: relExplode > 0
    });
    bindPartClicks($("#enclosure-stage"));
  }

  function catTag(cat) {
    if (cat === "structure") return '<span class="tag tag--accent">结构框架</span>';
    if (cat === "sheetmetal") return '<span class="tag">钣金零件</span>';
    return '<span class="tag tag--cyan">电气设备</span>';
  }

  function listParts(ids) {
    if (!ids || !ids.length) return "—";
    return ids.map(function (id) {
      var p = PARTS.filter(function (x) { return x.id === id; })[0];
      return p ? p.name : id;
    }).join("、");
  }

  function showRelationPanel(id) {
    var p = PARTS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var panel = $("#relation-panel");
    var allRelated = relatedOf(id);
    var partIndex = {};
    PARTS.forEach(function (x) { partIndex[x.id] = x; });
    var relatedIds = Object.keys(allRelated).filter(function (rid) { return partIndex[rid]; });
    var related = relatedIds.map(function (rid) { return partIndex[rid]; });
    var relStructure = related.filter(function (x) { return x.cat === "structure"; }).map(function (x) { return x.name; });
    var relSheet = related.filter(function (x) { return x.cat === "sheetmetal"; }).map(function (x) { return x.name; });
    var relElec = related.filter(function (x) { return x.cat === "electrical"; }).map(function (x) { return x.name; });

    var html = headHtml(p.en, p.name, "ENCLOSURE COMPONENT") +
      '<div style="margin:6px 0 10px">' + catTag(p.cat) + " " +
      '<span class="tag">装配阶段 S' + p.stage + '</span></div>' +
      '<p class="panel-desc">' + p.function + '</p>';

    if (p.cat === "electrical") {
      html += '<div class="rel-section-title">机械 / 电气接口</div>' +
        fieldHtml("电气设备", p.name) +
        fieldHtml("支撑结构", relStructure.join("、") || "—") +
        fieldHtml("钣金件", relSheet.join("、") || "—") +
        fieldHtml("连接方式", p.connection) +
        fieldHtml("安装要求", p.install) +
        fieldHtml("维护要求", p.maintenance);
    } else {
      html += '<div class="rel-section-title">零件信息</div>' +
        fieldHtml("功能", p.function) +
        fieldHtml("材料", p.material) +
        fieldHtml("厚度 / 规格", p.thickness) +
        fieldHtml("制造工艺", p.process) +
        fieldHtml("相邻连接", p.connection) +
        (relElec.length ? fieldHtml("支撑的设备", relElec.join("、")) : "");
    }
    html += '<div class="rel-section-title">关联零件</div><div>' +
      relatedIds.map(function (rid) {
        var rp = PARTS.filter(function (x) { return x.id === rid; })[0];
        return '<span class="tag" style="cursor:pointer" data-rel-jump="' + rid + '">' + (rp ? rp.name : rid) + '</span>';
      }).join("") + '</div>';
    panel.innerHTML = html;

    panel.querySelectorAll("[data-rel-jump]").forEach(function (t) {
      t.addEventListener("click", function () { selectRelation(t.dataset.relJump); });
    });
  }

  function selectRelation(id) {
    relSelected = id;
    $("#enclosure-stage").classList.toggle("has-selection", !!id);
    $("#enclosure-stage").classList.remove("is-exploded");
    renderRelationModel();
    showRelationPanel(id);
  }

  function clearRelation() {
    relSelected = null;
    $("#enclosure-stage").classList.remove("has-selection");
    renderRelationModel();
    $("#relation-panel").innerHTML = placeholderHtml(
      "选择模型中的零件", "点击电气设备查看其支撑结构与钣金件；点击钣金零件查看材料、工艺与连接关系。"
    );
  }

  function bindPartClicks(stage) {
    stage.querySelectorAll(".part").forEach(function (g) {
      var handler = function () { selectRelation(g.dataset.part); };
      g.addEventListener("click", handler);
      g.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); handler(); }
      });
    });
  }

  function renderLegend() {
    var lg = $("#model-legend");
    lg.innerHTML =
      ['structure', 'sheetmetal', 'electrical'].map(function (c) {
        return '<span class="legend-item"><span class="legend-swatch" style="background:' + CAT_COLOR[c] + '"></span>' + CAT_LABEL[c] + '</span>';
      }).join("") +
      '<span class="legend-item"><span class="legend-swatch" style="background:var(--cyan-soft);border-color:#0e7490"></span>选中</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:var(--accent-soft);border-color:#1f6feb"></span>关联</span>';
  }

  /* ======================================================================
   * 9. Section C — 装配仿真
   * ====================================================================== */
  var asmStage = 1;
  var asmExplode = 0.6;
  var asmTimer = null;
  var asmPlaying = false;

  function renderTimeline() {
    var tl = $("#asm-timeline");
    tl.innerHTML = STAGES.map(function (s) {
      var active = s.id === asmStage ? " is-active" : "";
      return '<li class="asm-step' + active + '" data-stage="' + s.id + '" tabindex="0">' +
        '<div class="asm-step-name">' + s.name + '</div>' +
        '<div class="asm-step-sub">' + s.en + '</div></li>';
    }).join("");
    tl.querySelectorAll(".asm-step").forEach(function (li) {
      var handler = function () { goStage(parseInt(li.dataset.stage, 10)); };
      li.addEventListener("click", handler);
      li.addEventListener("keydown", function (ev) { if (ev.key === "Enter") handler(); });
    });
  }

  function renderAsmModel() {
    var newIds = {};
    PARTS.forEach(function (p) { if (p.stage === asmStage) newIds[p.id] = true; });
    renderEnclosure($("#assembly-stage"), {
      explode: asmExplode,
      visible: function (p) { return p.stage <= asmStage; },
      newIds: newIds,
      explodedLabels: asmExplode > 0
    });
  }

  function renderAsmInfo() {
    var s = STAGES.filter(function (x) { return x.id === asmStage; })[0];
    var newParts = PARTS.filter(function (p) { return p.stage === asmStage; });
    var done = PARTS.filter(function (p) { return p.stage <= asmStage; });
    $("#assembly-info").innerHTML =
      headHtml(s.en, "阶段 " + s.id + " · " + s.name, "ASSEMBLY SEQUENCE") +
      '<p class="panel-desc">' + s.desc + '</p>' +
      '<div class="rel-section-title">本阶段新装入零件（绿色高亮）</div>' +
      '<div>' + newParts.map(function (p) {
        return '<span class="tag">' + p.name + '</span>';
      }).join("") + '</div>' +
      '<div class="rel-section-title">常用工具 / 连接</div>' +
      '<div>' + s.tools.map(function (t) { return '<span class="tag tag--accent">' + t + '</span>'; }).join("") + '</div>' +
      '<div class="rel-section-title">主要质量检验点</div>' +
      '<div>' + s.inspection.map(function (q) {
        return '<div style="font-size:12.5px;color:var(--text-2);padding:3px 0;border-bottom:1px dashed var(--line)">✓ ' + q + '</div>';
      }).join("") + '</div>' +
      '<div class="rel-section-title">进度</div>' +
      '<p class="panel-desc" style="margin:4px 0">已完成 ' + done.length + ' / ' + PARTS.length + ' 个零件的装配（示意）。</p>';
    $("#asm-progress-fill").style.width = (asmStage / STAGES.length * 100) + "%";
  }

  function goStage(n) {
    asmStage = Math.max(1, Math.min(STAGES.length, n));
    renderTimeline();
    renderAsmModel();
    renderAsmInfo();
  }

  function togglePlay() {
    var btn = $("#asm-play");
    if (asmPlaying) {
      clearInterval(asmTimer);
      asmPlaying = false;
      btn.textContent = "▶ 自动播放";
      btn.classList.remove("is-active");
    } else {
      asmPlaying = true;
      btn.textContent = "⏸ 暂停";
      btn.classList.add("is-active");
      asmTimer = setInterval(function () {
        if (asmStage >= STAGES.length) goStage(1); else goStage(asmStage + 1);
      }, 2200);
    }
  }

  function resetAsm() {
    if (asmPlaying) togglePlay();
    asmStage = 1;
    asmExplode = 0.6;
    renderTimeline(); renderAsmModel(); renderAsmInfo();
  }

  /* ======================================================================
   * 10. Section D — BIM 流水线 + 约束
   * ====================================================================== */
  function renderPipeline() {
    var pipe = $("#bim-pipeline");
    pipe.innerHTML = BIM.map(function (b, i) {
      return '<div class="pipe-node" data-bim="' + b.id + '" tabindex="0">' +
        '<div class="pipe-idx">' + b.idx + '</div>' +
        '<div class="pipe-name">' + b.name + '</div></div>';
    }).join("");
    pipe.querySelectorAll(".pipe-node").forEach(function (node) {
      var handler = function () { showBim(node.dataset.bim); };
      node.addEventListener("click", handler);
      node.addEventListener("keydown", function (ev) { if (ev.key === "Enter") handler(); });
    });
    showBim("bim");
  }

  function showBim(id) {
    var b = BIM.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    $all(".pipe-node").forEach(function (n) { n.classList.toggle("is-active", n.dataset.bim === id); });
    $("#bim-detail").innerHTML =
      '<h4>' + b.name + '</h4>' +
      '<div class="bim-en">' + b.idx + ' · ' + b.en + '</div>' +
      '<p><strong>目的：</strong>' + b.purpose + '</p>' +
      '<div class="outputs">' + b.outputs.map(function (o) { return '<span class="tag tag--cyan">' + o + '</span>'; }).join("") + '</div>';
  }

  function renderConstraints() {
    $("#constraint-grid").innerHTML = CONSTRAINTS.map(function (c) {
      return '<div class="con-card"><div class="con-idx">' + c.idx + '</div>' +
        '<h4>' + c.title + '</h4><p>' + c.desc + '</p></div>';
    }).join("");
  }

  /* ======================================================================
   * 11. 面板辅助 HTML
   * ====================================================================== */
  function headHtml(en, title, eyebrow) {
    return '<div class="panel-head">' +
      '<div class="panel-eyebrow">' + eyebrow + '</div>' +
      '<h3 class="panel-title">' + title + '</h3>' +
      '<p class="panel-sub">' + en + '</p></div>';
  }
  function fieldHtml(k, v) {
    return '<div class="field"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
  }
  function placeholderHtml(t, d) {
    return '<div class="placeholder">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.4" stroke-linecap="round"><path d="M3 7h18M3 12h18M3 17h12"/></svg>' +
      '<div><strong>' + t + '</strong><div style="margin-top:6px">' + d + '</div></div></div>';
  }

  /* ======================================================================
   * 12. 初始化
   * ====================================================================== */
  function init() {
    // Section A
    selectElec(elecSelected);
    $("#cfg-hv").addEventListener("change", renderElec);
    $("#cfg-tx").addEventListener("change", renderElec);
    $all("[data-feed]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $all("[data-feed]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        var dual = btn.dataset.feed === "dual";
        // 双路市电：在 utility 左侧增加一路进线指示（仅视觉标注）
        var wrap = $("#elec-svg-wrap");
        wrap.classList.toggle("dual-feed", dual);
        selectElec(elecSelected);
      });
    });

    // Section B
    renderLegend();
    clearRelation();
    $("#btn-exploded").addEventListener("click", function () {
      relExplode = 1;
      $("#btn-exploded").classList.add("is-active");
      $("#btn-assembled").classList.remove("is-active");
      renderRelationModel();
    });
    $("#btn-assembled").addEventListener("click", function () {
      relExplode = 0;
      $("#btn-assembled").classList.add("is-active");
      $("#btn-exploded").classList.remove("is-active");
      renderRelationModel();
    });
    $("#btn-clear").addEventListener("click", clearRelation);

    // Section C
    renderTimeline();
    renderAsmModel();
    renderAsmInfo();
    $("#asm-prev").addEventListener("click", function () { goStage(asmStage - 1); });
    $("#asm-next").addEventListener("click", function () { goStage(asmStage + 1); });
    $("#asm-play").addEventListener("click", togglePlay);
    $("#asm-reset").addEventListener("click", resetAsm);
    $("#asm-showall").addEventListener("click", function () { goStage(STAGES.length); });
    $("#asm-explode").addEventListener("click", function () {
      asmExplode = asmExplode > 0 ? 0 : 0.6;
      $("#asm-explode").classList.toggle("is-active", asmExplode > 0);
      renderAsmModel();
    });

    // Section D
    renderPipeline();
    renderConstraints();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
