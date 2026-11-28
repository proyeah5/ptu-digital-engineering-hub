/* ==========================================================================
   PTU Cabinet Digital Twin — 共享结构化数据源
   产品：PTU-CAB-001  PTU Electrical Cabinet（示意性样本数据）
   所有规格、尺寸、重量均为行业通用示意数据，不代表任何厂商实际产品。
   模型对象与 BOM 通过唯一 ID 关联，本文件是唯一数据源。
   暴露：window.DT_DATA
   ========================================================================== */

(function () {
  "use strict";

  // 柜体参考尺寸（用于视图框计算）：x 右 / y 后 / z 上
  var CAB = { w: 480, d: 360, h: 540 };

  /* ----------------------------------------------------------------------
   * 1. 零件主数据（part_id 唯一）— 设计 / 制造 / 检验属性
   * -------------------------------------------------------------------- */
  var PARTS = {
    // ---- 结构件 ----
    "P-BASE-FRAME":  { part_name: "底座框架", category: "structure", material: "Q235B 型钢", thickness: "型钢 40×40", dimensions: "480×360×28", weight: 42.0, mfg_process: "下料→拼焊→去应力→防锈底漆", assembly_method: "与基础螺栓固定", stage: 1, inspection: "水平度≤1mm/m；焊缝外观；防锈涂层" },
    "P-VERT-POST":   { part_name: "竖向立柱", category: "structure", material: "Q235B 方管", thickness: "40×40×2", dimensions: "24×24×492", weight: 3.2, mfg_process: "方管下料→钻孔→焊接定位", assembly_method: "与底座/横梁焊接或高强度螺栓", stage: 2, inspection: "垂直度≤0.5mm/m；焊缝质量" },
    "P-HORIZ-BEAM":  { part_name: "横梁", category: "structure", material: "Q235B 折弯型钢", thickness: "t=3.0mm", dimensions: "视位置定", weight: 2.6, mfg_process: "折弯成形→钻孔→喷塑", assembly_method: "与立柱螺栓连接", stage: 2, inspection: "孔位精度；梁体挠度" },
    "P-REINF-RIB":   { part_name: "加强筋", category: "structure", material: "Q235B 扁钢", thickness: "40×4", dimensions: "420×14×8", weight: 1.5, mfg_process: "下料→焊接/铆接", assembly_method: "与安装板及立柱连接", stage: 2, inspection: "连接牢固；无变形" },

    // ---- 钣金件 ----
    "P-TOP-PANEL":   { part_name: "顶板", category: "sheetmetal", material: "冷轧钢板 SPCC", thickness: "t=1.5mm", dimensions: "480×360×10", weight: 6.5, mfg_process: "激光下料→折弯→冲孔→喷塑", assembly_method: "螺栓固定于顶部横梁", stage: 3, inspection: "吊装孔强度；平面度；涂层" },
    "P-SIDE-PANEL":  { part_name: "侧面板", category: "sheetmetal", material: "冷轧钢板 SPCC", thickness: "t=1.5mm", dimensions: "8×316×492", weight: 5.8, mfg_process: "下料→折弯→百叶冲制→喷塑", assembly_method: "卡扣+螺栓固定于立柱", stage: 3, inspection: "接缝间隙；百叶方向；涂层" },
    "P-REAR-PANEL":  { part_name: "后板", category: "sheetmetal", material: "冷轧钢板 SPCC", thickness: "t=1.5mm", dimensions: "436×8×492", weight: 5.0, mfg_process: "下料→折弯→冲孔→喷塑", assembly_method: "螺栓固定于后立柱", stage: 3, inspection: "进出线孔封堵；温升" },
    "P-FRONT-DOOR":  { part_name: "前门", category: "sheetmetal", material: "冷轧钢板 SPCC", thickness: "t=2.0mm", dimensions: "436×8×492", weight: 7.2, mfg_process: "下料→折弯→冲孔→焊铰链→喷塑", assembly_method: "铰链连接立柱+门锁", stage: 5, inspection: "门锁联锁；门缝均匀；接地连续性" },
    "P-MOUNT-PLATE": { part_name: "设备安装板", category: "sheetmetal", material: "冷轧钢板 SPCC", thickness: "t=2.5mm", dimensions: "420×6×420", weight: 8.4, mfg_process: "激光下料→数控冲孔→折弯→攻丝→喷塑", assembly_method: "螺栓固定于横梁与加强筋", stage: 3, inspection: "平面度≤0.5mm；孔位1:1核对；接地" },

    // ---- 电气设备 ----
    "E-UPS":         { part_name: "UPS 模块", category: "electrical", material: "成品设备", thickness: "—", dimensions: "200×36×120", weight: 28.0, mfg_process: "成品采购→工厂安装接线→参数整定", assembly_method: "螺栓固定于安装支架；母线连接", stage: 4, inspection: "模块就位；风道畅通；通讯连接" },
    "E-PDU":         { part_name: "配电单元 PDU", category: "electrical", material: "成品设备", thickness: "—", dimensions: "160×36×120", weight: 12.0, mfg_process: "成品采购→安装→回路接线", assembly_method: "螺栓固定；输入输出电缆连接", stage: 4, inspection: "回路标签；相序；端子扭矩" },
    "E-BREAKER":     { part_name: "断路器", category: "electrical", material: "成品设备", thickness: "—", dimensions: "视规格定", weight: 1.8, mfg_process: "成品采购→导轨/螺栓安装→整定", assembly_method: "卡轨或螺栓固定；母排连接", stage: 4, inspection: "整定值；机械特性；触头温升" },
    "E-CONTROL":     { part_name: "控制设备", category: "electrical", material: "成品设备", thickness: "—", dimensions: "120×32×50", weight: 0.9, mfg_process: "成品采购→面板/导轨安装→接线", assembly_method: "卡扣/螺栓固定；弱电接线", stage: 4, inspection: "通讯地址；接线正确性；告警阈值" },

    // ---- 电缆与辅件 ----
    "C-CABLE-TRAY":  { part_name: "电缆桥架", category: "cable", material: "冷轧钢板 SPCC / 铝合金", thickness: "t=1.2mm", dimensions: "400×24×18", weight: 2.4, mfg_process: "下料→折弯→镀锌/喷塑", assembly_method: "支架螺栓固定", stage: 5, inspection: "固定间距；接地连续" },
    "C-CABLE-SUPPORT":{ part_name: "电缆支架", category: "cable", material: "冷轧钢板 SPCC", thickness: "t=2.0mm", dimensions: "180×8×30", weight: 0.6, mfg_process: "下料→折弯→冲孔→喷塑", assembly_method: "螺栓固定于底座与后板", stage: 5, inspection: "分层敷设；强弱电分离" },
    "C-CABLE-ENTRY": { part_name: "电缆进线板", category: "cable", material: "冷轧钢板 SPCC", thickness: "t=2.0mm", dimensions: "120×28×10", weight: 0.5, mfg_process: "激光下料→冲孔/敲落孔→折弯→喷塑", assembly_method: "螺栓固定于底座；格兰头锁紧", stage: 1, inspection: "敲落孔匹配；IP封堵" },
    "C-GROUND-BAR":  { part_name: "接地排", category: "cable", material: "铜排 TMY", thickness: "30×4", dimensions: "180×8×6", weight: 0.3, mfg_process: "铜排下料→冲孔→搪锡", assembly_method: "螺栓固定；接地电缆连接", stage: 5, inspection: "接地电阻≤4Ω；扭矩" },

    // ---- 紧固件 ----
    "F-BOLT":        { part_name: "螺栓", category: "fastener", material: "碳钢 8.8级", thickness: "M8", dimensions: "M8×20", weight: 0.012, mfg_process: "采购标准件", assembly_method: "扭矩紧固", stage: 2, inspection: "扭矩抽检；防松标识" },
    "F-NUT":         { part_name: "螺母", category: "fastener", material: "碳钢 8级", thickness: "M8", dimensions: "M8", weight: 0.005, mfg_process: "采购标准件", assembly_method: "扭矩紧固", stage: 2, inspection: "扭矩抽检" },
    "F-WASHER":      { part_name: "垫圈", category: "fastener", material: "碳钢", thickness: "M8", dimensions: "φ8", weight: 0.002, mfg_process: "采购标准件", assembly_method: "垫于螺栓/螺母下", stage: 2, inspection: "规格匹配" },
    "F-RIVET":       { part_name: "铆钉", category: "fastener", material: "铝合金/钢", thickness: "φ4", dimensions: "φ4×8", weight: 0.001, mfg_process: "采购标准件", assembly_method: "拉铆", stage: 3, inspection: "拉铆到位；无松动" }
  };

  /* ----------------------------------------------------------------------
   * 2. 模型对象实例（instance_id 唯一）—— part_id 关联 BOM
   *    同一 part_id 可对应多个实例（数量）。
   * -------------------------------------------------------------------- */
  var MODEL = [];

  function add(inst, part, box) {
    MODEL.push({ instance_id: inst, part_id: part, box: box });
  }

  // 结构件
  add("m-base-frame", "P-BASE-FRAME", { x: 0, y: 0, z: 0, w: 480, d: 360, h: 28 });
  add("m-post-fl", "P-VERT-POST", { x: 0, y: 0, z: 28, w: 24, d: 24, h: 492 });
  add("m-post-fr", "P-VERT-POST", { x: 456, y: 0, z: 28, w: 24, d: 24, h: 492 });
  add("m-post-rl", "P-VERT-POST", { x: 0, y: 336, z: 28, w: 24, d: 24, h: 492 });
  add("m-post-rr", "P-VERT-POST", { x: 456, y: 336, z: 28, w: 24, d: 24, h: 492 });
  add("m-beam-tf", "P-HORIZ-BEAM", { x: 0, y: 0, z: 492, w: 480, d: 24, h: 28 });
  add("m-beam-tr", "P-HORIZ-BEAM", { x: 0, y: 336, z: 492, w: 480, d: 24, h: 28 });
  add("m-beam-mid", "P-HORIZ-BEAM", { x: 22, y: 0, z: 280, w: 436, d: 20, h: 18 });
  add("m-rib-1", "P-REINF-RIB", { x: 30, y: 160, z: 250, w: 420, d: 14, h: 8 });
  add("m-rib-2", "P-REINF-RIB", { x: 30, y: 160, z: 380, w: 420, d: 14, h: 8 });

  // 钣金件
  add("m-top-panel", "P-TOP-PANEL", { x: 0, y: 0, z: 520, w: 480, d: 360, h: 10 });
  add("m-side-l", "P-SIDE-PANEL", { x: 0, y: 22, z: 28, w: 8, d: 316, h: 492 });
  add("m-side-r", "P-SIDE-PANEL", { x: 472, y: 22, z: 28, w: 8, d: 316, h: 492 });
  add("m-rear-panel", "P-REAR-PANEL", { x: 22, y: 352, z: 28, w: 436, d: 8, h: 492 });
  add("m-front-door", "P-FRONT-DOOR", { x: 22, y: 0, z: 28, w: 436, d: 8, h: 492 });
  add("m-mount-plate", "P-MOUNT-PLATE", { x: 30, y: 30, z: 70, w: 420, d: 6, h: 420 });

  // 电气设备
  add("m-ups", "E-UPS", { x: 70, y: 24, z: 300, w: 200, d: 36, h: 120 });
  add("m-pdu", "E-PDU", { x: 290, y: 24, z: 300, w: 160, d: 36, h: 120 });
  add("m-breaker-main", "E-BREAKER", { x: 60, y: 24, z: 200, w: 60, d: 32, h: 70 });
  add("m-breaker-br1", "E-BREAKER", { x: 130, y: 24, z: 200, w: 50, d: 32, h: 70 });
  add("m-breaker-br2", "E-BREAKER", { x: 190, y: 24, z: 200, w: 50, d: 32, h: 70 });
  add("m-control", "E-CONTROL", { x: 300, y: 24, z: 200, w: 120, d: 32, h: 50 });

  // 电缆与辅件
  add("m-cable-tray", "C-CABLE-TRAY", { x: 40, y: 24, z: 110, w: 400, d: 24, h: 18 });
  add("m-cable-sup-1", "C-CABLE-SUPPORT", { x: 40, y: 24, z: 60, w: 180, d: 8, h: 30 });
  add("m-cable-sup-2", "C-CABLE-SUPPORT", { x: 260, y: 24, z: 60, w: 180, d: 8, h: 30 });
  add("m-cable-entry", "C-CABLE-ENTRY", { x: 180, y: 0, z: 0, w: 120, d: 28, h: 10 });
  add("m-ground-bar", "C-GROUND-BAR", { x: 40, y: 320, z: 60, w: 180, d: 8, h: 6 });

  // 紧固件（示意性实例：底座安装点；默认在 3D 中隐藏，可切换显示）
  var boltPts = [
    [20, 20], [456, 20], [20, 336], [456, 336],
    [240, 20], [240, 336], [20, 180], [456, 180]
  ];
  boltPts.forEach(function (p, i) {
    add("m-bolt-" + (i + 1), "F-BOLT", { x: p[0] - 3, y: p[1] - 3, z: 28, w: 6, d: 6, h: 14 });
    add("m-nut-" + (i + 1), "F-NUT", { x: p[0] - 4, y: p[1] - 4, z: 42, w: 8, d: 8, h: 6 });
  });
  // 垫圈：每个螺栓配 2 个
  var wi = 0;
  boltPts.forEach(function (p) {
    for (var k = 0; k < 2; k++) {
      wi++;
      add("m-washer-" + wi, "F-WASHER", { x: p[0] - 5 + (k ? 3 : -3), y: p[1] - 5, z: 28, w: 10, d: 10, h: 2 });
    }
  });
  // 铆钉：侧面板 12 个
  var rivetPts = [
    [4, 120], [4, 260], [4, 400], [476, 120], [476, 260], [476, 400],
    [236, 120], [236, 260], [236, 400], [120, 250], [360, 250], [240, 250]
  ];
  rivetPts.forEach(function (p, i) {
    add("m-rivet-" + (i + 1), "F-RIVET", { x: p[0] - 2, y: p[1] - 2, z: 200, w: 4, d: 4, h: 4 });
  });

  /* ----------------------------------------------------------------------
   * 3. BOM 树 —— 每个节点：{part_id, parent_id, level, quantity, category, subsystem}
   *    EBOM：按工程设计功能分解（4 级：产品→子系统→装配件→零件）
   *    MBOM：按制造/装配组织（合并、分组不同），中间节点可能无直接模型对象
   * -------------------------------------------------------------------- */
  var EBOM = [
    { part_id: "PTU-CAB-001", part_name: "PTU Electrical Cabinet", parent_id: null, level: 1, quantity: 1, category: "product", subsystem: "—" },
    // 子系统 A 柜体结构
    { part_id: "SUB-A", part_name: "Cabinet Structure 柜体结构", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "subsystem", subsystem: "A" },
    { part_id: "ASM-A1", part_name: "Base Frame Assembly 底座框架装配件", parent_id: "SUB-A", level: 3, quantity: 1, category: "assembly", subsystem: "A" },
    { part_id: "P-BASE-FRAME", parent_id: "ASM-A1", level: 4, quantity: 1, category: "part", subsystem: "A" },
    { part_id: "ASM-A2", part_name: "Main Frame Assembly 主框架装配件", parent_id: "SUB-A", level: 3, quantity: 1, category: "assembly", subsystem: "A" },
    { part_id: "P-VERT-POST", parent_id: "ASM-A2", level: 4, quantity: 4, category: "part", subsystem: "A" },
    { part_id: "P-HORIZ-BEAM", parent_id: "ASM-A2", level: 4, quantity: 3, category: "part", subsystem: "A" },
    { part_id: "P-REINF-RIB", parent_id: "ASM-A2", level: 4, quantity: 2, category: "part", subsystem: "A" },
    { part_id: "ASM-A3", part_name: "Sheet Metal Enclosure 钣金围护装配件", parent_id: "SUB-A", level: 3, quantity: 1, category: "assembly", subsystem: "A" },
    { part_id: "P-TOP-PANEL", parent_id: "ASM-A3", level: 4, quantity: 1, category: "part", subsystem: "A" },
    { part_id: "P-SIDE-PANEL", parent_id: "ASM-A3", level: 4, quantity: 2, category: "part", subsystem: "A" },
    { part_id: "P-REAR-PANEL", parent_id: "ASM-A3", level: 4, quantity: 1, category: "part", subsystem: "A" },
    { part_id: "P-FRONT-DOOR", parent_id: "ASM-A3", level: 4, quantity: 1, category: "part", subsystem: "A" },
    { part_id: "ASM-A4", part_name: "Mounting Assembly 安装装配件", parent_id: "SUB-A", level: 3, quantity: 1, category: "assembly", subsystem: "A" },
    { part_id: "P-MOUNT-PLATE", parent_id: "ASM-A4", level: 4, quantity: 1, category: "part", subsystem: "A" },
    // 子系统 B 电气设备
    { part_id: "SUB-B", part_name: "Electrical Equipment 电气设备", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "subsystem", subsystem: "B" },
    { part_id: "ASM-B1", part_name: "Power Assembly 功率装配件", parent_id: "SUB-B", level: 3, quantity: 1, category: "assembly", subsystem: "B" },
    { part_id: "E-UPS", parent_id: "ASM-B1", level: 4, quantity: 1, category: "part", subsystem: "B" },
    { part_id: "E-PDU", parent_id: "ASM-B1", level: 4, quantity: 1, category: "part", subsystem: "B" },
    { part_id: "ASM-B2", part_name: "Protection & Control 保护与控制", parent_id: "SUB-B", level: 3, quantity: 1, category: "assembly", subsystem: "B" },
    { part_id: "E-BREAKER", parent_id: "ASM-B2", level: 4, quantity: 3, category: "part", subsystem: "B" },
    { part_id: "E-CONTROL", parent_id: "ASM-B2", level: 4, quantity: 1, category: "part", subsystem: "B" },
    // 子系统 C 电缆与辅件
    { part_id: "SUB-C", part_name: "Cable & Auxiliary 电缆与辅件", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "subsystem", subsystem: "C" },
    { part_id: "ASM-C1", part_name: "Cable Management 电缆管理", parent_id: "SUB-C", level: 3, quantity: 1, category: "assembly", subsystem: "C" },
    { part_id: "C-CABLE-TRAY", parent_id: "ASM-C1", level: 4, quantity: 1, category: "part", subsystem: "C" },
    { part_id: "C-CABLE-SUPPORT", parent_id: "ASM-C1", level: 4, quantity: 2, category: "part", subsystem: "C" },
    { part_id: "C-CABLE-ENTRY", parent_id: "ASM-C1", level: 4, quantity: 1, category: "part", subsystem: "C" },
    { part_id: "ASM-C2", part_name: "Grounding 接地", parent_id: "SUB-C", level: 3, quantity: 1, category: "assembly", subsystem: "C" },
    { part_id: "C-GROUND-BAR", parent_id: "ASM-C2", level: 4, quantity: 1, category: "part", subsystem: "C" },
    // 子系统 D 紧固件
    { part_id: "SUB-D", part_name: "Fasteners 紧固件", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "subsystem", subsystem: "D" },
    { part_id: "ASM-D1", part_name: "Fastener Kit 紧固件包", parent_id: "SUB-D", level: 3, quantity: 1, category: "assembly", subsystem: "D" },
    { part_id: "F-BOLT", parent_id: "ASM-D1", level: 4, quantity: 8, category: "part", subsystem: "D" },
    { part_id: "F-NUT", parent_id: "ASM-D1", level: 4, quantity: 8, category: "part", subsystem: "D" },
    { part_id: "F-WASHER", parent_id: "ASM-D1", level: 4, quantity: 16, category: "part", subsystem: "D" },
    { part_id: "F-RIVET", parent_id: "ASM-D1", level: 4, quantity: 12, category: "part", subsystem: "D" }
  ];

  var MBOM = [
    { part_id: "PTU-CAB-001", part_name: "PTU Electrical Cabinet", parent_id: null, level: 1, quantity: 1, category: "product", subsystem: "—" },
    // MBOM-1 钣金制造包：所有下料/折弯件合并投产
    { part_id: "MBOM-1", part_name: "Sheet Metal Fabrication Kit 钣金制造包", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "MK-SM1", part_name: "Enclosure Panels 围护板件", parent_id: "MBOM-1", level: 3, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "P-TOP-PANEL", parent_id: "MK-SM1", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "P-SIDE-PANEL", parent_id: "MK-SM1", level: 4, quantity: 2, category: "part", subsystem: "MFG" },
    { part_id: "P-REAR-PANEL", parent_id: "MK-SM1", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "P-FRONT-DOOR", parent_id: "MK-SM1", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "MK-SM2", part_name: "Mounting & Brackets 安装与支架件", parent_id: "MBOM-1", level: 3, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "P-MOUNT-PLATE", parent_id: "MK-SM2", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    // MBOM-2 结构焊接件：底座/立柱/横梁/筋焊为一体
    { part_id: "MBOM-2", part_name: "Structural Weldment 结构焊接件", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "MK-WELD", part_name: "Welded Frame 焊接框架", parent_id: "MBOM-2", level: 3, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "P-BASE-FRAME", parent_id: "MK-WELD", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "P-VERT-POST", parent_id: "MK-WELD", level: 4, quantity: 4, category: "part", subsystem: "MFG" },
    { part_id: "P-HORIZ-BEAM", parent_id: "MK-WELD", level: 4, quantity: 3, category: "part", subsystem: "MFG" },
    { part_id: "P-REINF-RIB", parent_id: "MK-WELD", level: 4, quantity: 2, category: "part", subsystem: "MFG" },
    // MBOM-3 预装电气子装配件：在安装板上预制
    { part_id: "MBOM-3", part_name: "Pre-wired Electrical Sub-assembly 预装电气子装配件", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "MK-ELEC", part_name: "Mounting Plate Pre-wire 安装板预装", parent_id: "MBOM-3", level: 3, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "E-UPS", parent_id: "MK-ELEC", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "E-PDU", parent_id: "MK-ELEC", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "E-BREAKER", parent_id: "MK-ELEC", level: 4, quantity: 3, category: "part", subsystem: "MFG" },
    { part_id: "E-CONTROL", parent_id: "MK-ELEC", level: 4, quantity: 1, category: "part", subsystem: "MFG" },
    // MBOM-4 电缆接接地包
    { part_id: "MBOM-4", part_name: "Cable & Grounding Kit 电缆接地包", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "C-CABLE-TRAY", parent_id: "MBOM-4", level: 3, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "C-CABLE-SUPPORT", parent_id: "MBOM-4", level: 3, quantity: 2, category: "part", subsystem: "MFG" },
    { part_id: "C-CABLE-ENTRY", parent_id: "MBOM-4", level: 3, quantity: 1, category: "part", subsystem: "MFG" },
    { part_id: "C-GROUND-BAR", parent_id: "MBOM-4", level: 3, quantity: 1, category: "part", subsystem: "MFG" },
    // MBOM-5 紧固件采购包（汇总采购，不单独建模）
    { part_id: "MBOM-5", part_name: "Fastener Procurement Kit 紧固件采购包", parent_id: "PTU-CAB-001", level: 2, quantity: 1, category: "mfg-group", subsystem: "MFG" },
    { part_id: "F-BOLT", parent_id: "MBOM-5", level: 3, quantity: 8, category: "part", subsystem: "MFG" },
    { part_id: "F-NUT", parent_id: "MBOM-5", level: 3, quantity: 8, category: "part", subsystem: "MFG" },
    { part_id: "F-WASHER", parent_id: "MBOM-5", level: 3, quantity: 16, category: "part", subsystem: "MFG" },
    { part_id: "F-RIVET", parent_id: "MBOM-5", level: 3, quantity: 12, category: "part", subsystem: "MFG" }
  ];

  /* ----------------------------------------------------------------------
   * 4. 装配阶段（可配置的示意性顺序）
   * -------------------------------------------------------------------- */
  var STAGES = [
    { id: 1, name: "底座框架安装", en: "BASE FRAME INSTALL",
      desc: "底座框架就位找平，预装电缆进线板，形成承重与走线基础。",
      parts: ["P-BASE-FRAME", "C-CABLE-ENTRY", "F-BOLT", "F-NUT", "F-WASHER"],
      tools: ["水平仪", "扭矩扳手", "减振垫"],
      inspection: ["底座水平度≤1mm/m", "进线敲落孔匹配", "安装螺栓扭矩"] },
    { id: 2, name: "主框架装配", en: "MAIN FRAME ASSEMBLY",
      desc: "安装立柱与横梁，焊接/螺接成承重框架，加装加强筋。",
      parts: ["P-VERT-POST", "P-HORIZ-BEAM", "P-REINF-RIB", "F-BOLT", "F-NUT", "F-WASHER"],
      tools: ["焊接设备", "扭矩扳手", "角尺"],
      inspection: ["立柱垂直度≤0.5mm/m", "对角线偏差≤2mm", "焊缝质量"] },
    { id: 3, name: "钣金围护安装", en: "SHEET METAL ENCLOSURE",
      desc: "安装安装板、顶/侧/后板与门锁，集成通风与密封。",
      parts: ["P-MOUNT-PLATE", "P-TOP-PANEL", "P-SIDE-PANEL", "P-REAR-PANEL", "F-RIVET", "F-BOLT"],
      tools: ["电动螺丝刀", "拉铆枪", "密封泡棉"],
      inspection: ["安装板平面度≤0.5mm", "接缝间隙均匀", "接地连续", "IP封堵"] },
    { id: 4, name: "电气设备安装", en: "EQUIPMENT INSTALL",
      desc: "将 UPS、PDU、断路器与控制设备固定到安装板/支架，完成机械就位。",
      parts: ["E-UPS", "E-PDU", "E-BREAKER", "E-CONTROL"],
      tools: ["扭矩扳手", "吊装葫芦", "力矩螺丝刀"],
      inspection: ["设备固定扭矩", "相序与标识", "绝缘距离", "承重挠度"] },
    { id: 5, name: "电缆与辅件安装", en: "CABLE & AUXILIARY",
      desc: "敷设电缆桥架与支架，接线接地，安装前门与门锁辅件。",
      parts: ["C-CABLE-TRAY", "C-CABLE-SUPPORT", "C-GROUND-BAR", "P-FRONT-DOOR"],
      tools: ["压线钳", "扭矩扳手", "万用表"],
      inspection: ["连接扭矩全检", "接线极性正确", "强弱电分离", "门锁联锁正常"] },
    { id: 6, name: "检验与测试", en: "INSPECTION & TEST",
      desc: "绝缘、耐压、通电、保护与功能联调，出具报告后交付。",
      parts: [],
      tools: ["绝缘电阻仪", "耐压测试仪", "电能质量分析仪"],
      inspection: ["绝缘电阻合格", "耐压通过", "保护动作正确", "资料齐套"] }
  ];

  window.DT_DATA = {
    CAB: CAB,
    PARTS: PARTS,
    MODEL: MODEL,
    EBOM: EBOM,
    MBOM: MBOM,
    STAGES: STAGES
  };
})();
