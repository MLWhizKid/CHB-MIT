const path = require("path");
const fs = require("fs");
const PptxGenJS = require("pptxgenjs");
const { imageSizingContain } = require("./pptxgenjs_helpers/image");
const {
  warnIfSlideHasOverlaps,
  warnIfSlideElementsOutOfBounds,
} = require("./pptxgenjs_helpers/layout");

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "OpenAI Codex";
pptx.company = "OpenAI";
pptx.subject = "CHB-MIT Seizure Prediction Project Report";
pptx.title = "CHB-MIT Epileptic Seizure Prediction Report";
pptx.lang = "zh-CN";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Microsoft YaHei",
  lang: "zh-CN",
};

const W = 13.333;
const H = 7.5;
const M = 0.45;
const COLORS = {
  ink: "17324D",
  body: "334155",
  muted: "6B7280",
  bg: "F6F4EF",
  panel: "FFFFFF",
  line: "D6DEE8",
  blue: "1F6AA5",
  teal: "1F7A52",
  amber: "D09129",
  red: "C84C3A",
  greenFill: "E9F6EF",
  redFill: "FBEAEA",
  amberFill: "FFF5DF",
  blueFill: "EAF3FB",
  slateFill: "EEF2F7",
};

const assetsDir = path.join(__dirname, "assets");
const summary = JSON.parse(fs.readFileSync(path.join(assetsDir, "summary.json"), "utf8"));
const reliabilityPng = path.join(
  __dirname,
  "..",
  "..",
  "runs",
  "cnn_lstm_seq6_stride2_v1",
  "calibration_auto",
  "reliability_diagram.png"
);

function addBackground(slide) {
  slide.background = { color: COLORS.bg };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: W,
    h: 0.34,
    line: { color: COLORS.ink, transparency: 100 },
    fill: { color: COLORS.ink },
  });
  slide.addShape(pptx.ShapeType.line, {
    x: M,
    y: H - 0.35,
    w: W - 2 * M,
    h: 0,
    line: { color: COLORS.line, pt: 1 },
  });
}

function addHeader(slide, title, subtitle = "") {
  addBackground(slide);
  slide.addText(title, {
    x: M,
    y: 0.5,
    w: 8.4,
    h: 0.45,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: M,
      y: 0.95,
      w: 9.8,
      h: 0.26,
      fontFace: "Microsoft YaHei",
      fontSize: 10,
      color: COLORS.muted,
      margin: 0,
    });
  }
}

function addFooter(slide, page, section = "CHB-MIT") {
  slide.addText(section, {
    x: M,
    y: H - 0.28,
    w: 2.0,
    h: 0.15,
    fontFace: "Microsoft YaHei",
    fontSize: 8,
    color: COLORS.muted,
    margin: 0,
  });
  slide.addText(String(page).padStart(2, "0"), {
    x: W - M - 0.35,
    y: H - 0.31,
    w: 0.28,
    h: 0.18,
    fontFace: "Aptos",
    fontSize: 9,
    color: COLORS.muted,
    align: "right",
    margin: 0,
  });
}

function addPanel(slide, x, y, w, h, fill = COLORS.panel) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    line: { color: COLORS.line, pt: 1 },
    fill: { color: fill },
  });
}

function addBadge(slide, x, y, w, label, value, fill, color = COLORS.ink) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h: 0.7,
    rectRadius: 0.08,
    line: { color: fill, pt: 1 },
    fill: { color: fill },
  });
  slide.addText(label, {
    x: x + 0.12,
    y: y + 0.08,
    w: w - 0.24,
    h: 0.16,
    fontFace: "Microsoft YaHei",
    fontSize: 8,
    color,
    margin: 0,
  });
  slide.addText(value, {
    x: x + 0.12,
    y: y + 0.26,
    w: w - 0.24,
    h: 0.24,
    fontFace: "Aptos Display",
    fontSize: 18,
    bold: true,
    color,
    margin: 0,
  });
}

function addBullets(slide, items, x, y, w, fontSize = 16, color = COLORS.body, gap = 0.34) {
  let yy = y;
  for (const item of items) {
    slide.addShape(pptx.ShapeType.ellipse, {
      x,
      y: yy + 0.07,
      w: 0.1,
      h: 0.1,
      line: { color: COLORS.blue, pt: 0.5 },
      fill: { color: COLORS.blue },
    });
    slide.addText(item, {
      x: x + 0.18,
      y: yy,
      w: w - 0.18,
      h: 0.26,
      fontFace: "Microsoft YaHei",
      fontSize,
      color,
      margin: 0,
      breakLine: false,
    });
    yy += gap;
  }
}

function formatPct(v) {
  return `${(v * 100).toFixed(2)}%`;
}

function drawTable(slide, opts) {
  const {
    x,
    y,
    colWidths,
    rowHeight,
    headers,
    rows,
    title,
    note,
  } = opts;
  if (title) {
    slide.addText(title, {
      x,
      y: y - 0.28,
      w: colWidths.reduce((a, b) => a + b, 0),
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 13,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
  }
  let xx = x;
  headers.forEach((header, idx) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: xx,
      y,
      w: colWidths[idx],
      h: rowHeight,
      line: { color: COLORS.line, pt: 1 },
      fill: { color: COLORS.ink },
    });
    slide.addText(header, {
      x: xx + 0.06,
      y: y + 0.06,
      w: colWidths[idx] - 0.12,
      h: rowHeight - 0.12,
      fontFace: "Microsoft YaHei",
      fontSize: 9,
      bold: true,
      color: "FFFFFF",
      align: "center",
      valign: "mid",
      margin: 0,
    });
    xx += colWidths[idx];
  });

  rows.forEach((row, rIdx) => {
    let cx = x;
    row.forEach((cell, cIdx) => {
      slide.addShape(pptx.ShapeType.rect, {
        x: cx,
        y: y + rowHeight * (rIdx + 1),
        w: colWidths[cIdx],
        h: rowHeight,
        line: { color: COLORS.line, pt: 1 },
        fill: { color: cell.fill || (rIdx % 2 === 0 ? "FFFFFF" : "FBFCFE") },
      });
      slide.addText(cell.text, {
        x: cx + 0.05,
        y: y + rowHeight * (rIdx + 1) + 0.05,
        w: colWidths[cIdx] - 0.1,
        h: rowHeight - 0.1,
        fontFace: "Microsoft YaHei",
        fontSize: cell.fontSize || 9,
        bold: !!cell.bold,
        color: cell.color || COLORS.body,
        align: cell.align || "center",
        valign: "mid",
        margin: 0,
      });
      cx += colWidths[cIdx];
    });
  });

  if (note) {
    slide.addText(note, {
      x,
      y: y + rowHeight * (rows.length + 1) + 0.08,
      w: colWidths.reduce((a, b) => a + b, 0),
      h: 0.18,
      fontFace: "Microsoft YaHei",
      fontSize: 8,
      color: COLORS.muted,
      margin: 0,
    });
  }
}

function bestFill(values, index, higherIsBetter = true) {
  const target = higherIsBetter ? Math.max(...values) : Math.min(...values);
  if (values[index] === target) {
    return COLORS.greenFill;
  }
  const worst = higherIsBetter ? Math.min(...values) : Math.max(...values);
  if (values[index] === worst) {
    return COLORS.redFill;
  }
  return "FFFFFF";
}

function createSlides() {
  const dataset = summary.dataset;
  const m1 = summary.models.cnn1d.final_test_metrics;
  const m2 = summary.models.cnnlstm_v1.final_test_metrics;
  const m3 = summary.models.cnnlstm_tuned.final_test_metrics;
  const cal = summary.models.cnnlstm_tuned_calibrated;

  // Slide 1
  {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.bg };
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: W,
      h: H,
      line: { color: COLORS.bg, transparency: 100 },
      fill: { color: COLORS.bg },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 4.45,
      h: H,
      line: { color: COLORS.blue, transparency: 100 },
      fill: { color: COLORS.blue },
    });
    slide.addText("CHB-MIT\n癫痫发作预测项目汇报", {
      x: 0.55,
      y: 0.75,
      w: 3.25,
      h: 1.35,
      fontFace: "Aptos Display",
      fontSize: 24,
      bold: true,
      color: "FFFFFF",
      margin: 0,
    });
    slide.addText("从代码审查、数据修复到深度学习建模与概率校准", {
      x: 0.58,
      y: 2.35,
      w: 3.05,
      h: 0.5,
      fontFace: "Microsoft YaHei",
      fontSize: 13,
      color: "E7EEF7",
      margin: 0,
    });
    addBadge(slide, 4.95, 1.0, 2.35, "最佳测试 AUROC", "0.797", COLORS.blueFill);
    addBadge(slide, 7.45, 1.0, 2.35, "最佳测试 AUPRC", "0.189", COLORS.greenFill);
    addBadge(slide, 9.95, 1.0, 2.35, "校准后 Test ECE", "0.013", COLORS.amberFill);

    addPanel(slide, 4.95, 2.1, 7.9, 3.8);
    slide.addText("本次汇报核心结论", {
      x: 5.2,
      y: 2.35,
      w: 2.5,
      h: 0.25,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(slide, [
      "原始仓库不是严格的 seizure prediction 管线，且原始病人划分存在明显分布错配。",
      "重做 patient-level balanced split 后，1D CNN baseline 脱离随机区间。",
      "进一步切换为 CNN+LSTM，并减少序列重叠后，held-out test 表现继续提升。",
      "在 tuned CNN+LSTM 上加入概率校准后，排序能力保持不变，但概率可信度显著改善。"
    ], 5.2, 2.75, 7.1, 14, COLORS.body, 0.48);

    slide.addText("一句话定位：当前最强版本是 tuned CNN+LSTM + calibration，既有可解释的风险排序能力，也有更可信的概率输出。", {
      x: 5.2,
      y: 5.45,
      w: 7.05,
      h: 0.35,
      fontFace: "Microsoft YaHei",
      fontSize: 12,
      bold: true,
      color: COLORS.teal,
      margin: 0,
    });
  }

  // Slide 2
  {
    const slide = pptx.addSlide();
    addHeader(slide, "1. 项目背景与任务定义", "目标是 seizure prediction，而不是当前发作检测。");
    addPanel(slide, 0.55, 1.35, 4.1, 4.9);
    slide.addText("为什么这个任务重要", {
      x: 0.8, y: 1.62, w: 2.6, h: 0.25,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "癫痫预警的关键不是识别“正在发作”，而是提前发现风险升高。",
      "如果模型输出的是未来 30 分钟风险概率，后续才有预警和干预意义。",
      "因此我们把任务定义为 preictal vs interictal，而不是 ictal vs non-ictal。"
    ], 0.8, 2.05, 3.5, 13, COLORS.body, 0.58);

    addPanel(slide, 4.95, 1.35, 7.75, 4.9);
    slide.addText("标签语义", {
      x: 5.2, y: 1.62, w: 2.0, h: 0.25,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0,
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.25, y: 2.25, w: 2.1, h: 0.65,
      fill: { color: COLORS.blueFill }, line: { color: COLORS.blue, pt: 1.2 },
    });
    slide.addText("当前 30 秒 EEG", {
      x: 5.45, y: 2.46, w: 1.7, h: 0.18,
      fontFace: "Microsoft YaHei", fontSize: 13, bold: true, color: COLORS.ink, margin: 0, align: "center"
    });
    slide.addShape(pptx.ShapeType.chevron, {
      x: 7.6, y: 2.35, w: 0.7, h: 0.45,
      fill: { color: COLORS.amber }, line: { color: COLORS.amber, pt: 1 }
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 8.45, y: 2.05, w: 3.75, h: 1.05,
      fill: { color: COLORS.greenFill }, line: { color: COLORS.teal, pt: 1.2 },
    });
    slide.addText("输出：未来 30 分钟是否进入发作前高风险状态的概率", {
      x: 8.7, y: 2.28, w: 3.25, h: 0.52,
      fontFace: "Microsoft YaHei", fontSize: 12, bold: true, color: COLORS.ink, align: "center", margin: 0,
    });
    slide.addText("这里的“预测”来自标签定义，不是因为用了 LSTM 才变成预测。LSTM 只是让模型利用更长时间上下文。", {
      x: 5.25, y: 3.55, w: 6.6, h: 0.42,
      fontFace: "Microsoft YaHei", fontSize: 12, color: COLORS.body, margin: 0,
    });
    drawTable(slide, {
      x: 5.2,
      y: 4.25,
      colWidths: [1.65, 2.25, 2.7],
      rowHeight: 0.46,
      headers: ["区域", "标签定义", "处理方式"],
      rows: [
        [{ text: "Preictal", bold: true, fill: COLORS.greenFill }, { text: "发作前 30 分钟", fill: COLORS.greenFill }, { text: "作为正样本训练", fill: COLORS.greenFill }],
        [{ text: "Ictal/Postictal", bold: true, fill: COLORS.redFill }, { text: "发作中 + 发作后 5 分钟", fill: COLORS.redFill }, { text: "排除不参与训练", fill: COLORS.redFill }],
        [{ text: "Interictal", bold: true }, { text: "远离发作的正常段" }, { text: "作为负样本训练" }],
      ],
      note: ""
    });
    addFooter(slide, 2, "Task Definition");
  }

  // Slide 3
  {
    const slide = pptx.addSlide();
    addHeader(slide, "2. 数据集与预处理管线", "数据来自 PhysioNet CHB-MIT，预处理基于 jcck123/DeepLearning 的 pipeline。");
    addBadge(slide, 0.65, 1.25, 1.9, "患者数", String(dataset.patients), COLORS.blueFill);
    addBadge(slide, 2.7, 1.25, 1.9, "总窗口数", "115,330", COLORS.blueFill);
    addBadge(slide, 4.75, 1.25, 2.0, "正样本比例", "6.31%", COLORS.amberFill);
    addBadge(slide, 6.95, 1.25, 1.9, "通道数", String(dataset.channels), COLORS.greenFill);
    addBadge(slide, 9.0, 1.25, 1.9, "采样率", "256 Hz", COLORS.greenFill);
    addBadge(slide, 11.05, 1.25, 1.6, "窗口", "30 s", COLORS.greenFill);

    addPanel(slide, 0.6, 2.15, 12.1, 3.95);
    slide.addText("预处理流程", {
      x: 0.9, y: 2.42, w: 2.0, h: 0.22,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0
    });
    const steps = [
      { x: 0.95, title: "Inspect & Clean", body: "检查 EDF 文件、summary、患者身份约束", fill: COLORS.slateFill },
      { x: 3.3, title: "Signal Filtering", body: "0.5-50 Hz bandpass + 60 Hz notch", fill: COLORS.blueFill },
      { x: 5.65, title: "Windowing", body: "18 双极通道，30 秒窗口，30 秒步长", fill: COLORS.amberFill },
      { x: 8.0, title: "Labeling", body: "preictal=发作前30分钟；ictal/postictal排除", fill: COLORS.greenFill },
      { x: 10.35, title: "Split", body: "patient-level balanced split，避免跨患者泄漏", fill: COLORS.slateFill },
    ];
    steps.forEach((s, idx) => {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: s.x, y: 3.0, w: 1.8, h: 1.5, rectRadius: 0.06,
        fill: { color: s.fill }, line: { color: COLORS.line, pt: 1 },
      });
      slide.addText(s.title, {
        x: s.x + 0.08, y: 3.18, w: 1.64, h: 0.26,
        fontFace: "Aptos Display", fontSize: 13, bold: true, color: COLORS.ink, align: "center", margin: 0,
      });
      slide.addText(s.body, {
        x: s.x + 0.08, y: 3.55, w: 1.64, h: 0.62,
        fontFace: "Microsoft YaHei", fontSize: 10, color: COLORS.body, align: "center", margin: 0,
      });
      if (idx < steps.length - 1) {
        slide.addShape(pptx.ShapeType.chevron, {
          x: s.x + 1.92, y: 3.47, w: 0.28, h: 0.28,
          fill: { color: COLORS.muted }, line: { color: COLORS.muted, pt: 1 },
        });
      }
    });
    slide.addText("数据存储策略：原始数据放 E 盘，处理后窗口放 D 盘，避免磁盘压力集中。", {
      x: 0.9, y: 5.45, w: 6.5, h: 0.22,
      fontFace: "Microsoft YaHei", fontSize: 11, color: COLORS.muted, margin: 0,
    });
    addFooter(slide, 3, "Dataset & Preprocessing");
  }

  // Slide 4
  {
    const slide = pptx.addSlide();
    addHeader(slide, "3. 发现并修复的核心问题", "最关键的问题不是模型太弱，而是原始 split 让 train / val / test 处于不同分布。");
    slide.addImage({
      path: path.join(assetsDir, "split_distribution.png"),
      ...imageSizingContain(path.join(assetsDir, "split_distribution.png"), 0.7, 1.45, 5.7, 3.55),
    });

    drawTable(slide, {
      x: 6.75,
      y: 1.52,
      colWidths: [1.2, 1.25, 1.25],
      rowHeight: 0.48,
      headers: ["Split", "Original", "Balanced"],
      rows: [
        [{ text: "Train", bold: true }, { text: "4.78%", fill: COLORS.redFill, color: COLORS.red, bold: true }, { text: "6.29%", fill: COLORS.greenFill, color: COLORS.teal, bold: true }],
        [{ text: "Val", bold: true }, { text: "11.64%", fill: COLORS.redFill, color: COLORS.red, bold: true }, { text: "6.36%", fill: COLORS.greenFill, color: COLORS.teal, bold: true }],
        [{ text: "Test", bold: true }, { text: "11.49%", fill: COLORS.redFill, color: COLORS.red, bold: true }, { text: "6.37%", fill: COLORS.greenFill, color: COLORS.teal, bold: true }],
      ],
      title: "正样本比例对比",
      note: "Balanced split 基本贴近总体正样本比例 6.31%。"
    });

    addPanel(slide, 6.75, 3.86, 5.85, 1.95);
    slide.addText("为什么必须重做划分", {
      x: 7.0, y: 4.08, w: 2.2, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "原始 split 按 preictal 数量排序后再分组，训练集和验证集的类别先验差异过大。",
      "这会造成 train loss 看似下降、但 val loss / val threshold 严重漂移。",
      "修复后仍保持 patient-level 划分，避免了同病人的时间泄漏。"
    ], 7.0, 4.34, 5.1, 11.0, COLORS.body, 0.42);
    addFooter(slide, 4, "Root Cause & Split Repair");
  }

  // Slide 5
  {
    const slide = pptx.addSlide();
    addHeader(slide, "4. 模型与验证策略", "从 baseline 到 sequence model，再到 calibrated probability output。");
    addPanel(slide, 0.7, 1.45, 3.85, 4.8, COLORS.panel);
    slide.addText("实验路线", {
      x: 1.0, y: 1.72, w: 2.0, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    const roadmap = [
      ["A", "1D CNN baseline", "单窗口输入，验证 balanced split 是否修复了评估失真"],
      ["B", "CNN+LSTM v1", "seq_len=10, stride=1，先引入时序上下文"],
      ["C", "CNN+LSTM tuned", "seq_len=6, stride=2, pos_weight, dropout=0.3"],
      ["D", "Calibration", "不改变排序，只提升概率数值的可信度"],
    ];
    roadmap.forEach((r, idx) => {
      const yy = 2.15 + idx * 0.92;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 1.0, y: yy, w: 0.34, h: 0.34,
        fill: { color: idx === 3 ? COLORS.amber : COLORS.blue }, line: { color: idx === 3 ? COLORS.amber : COLORS.blue, pt: 1 },
      });
      slide.addText(r[0], {
        x: 1.0, y: yy + 0.07, w: 0.34, h: 0.14, fontFace: "Aptos Display", fontSize: 11, bold: true, color: "FFFFFF", align: "center", margin: 0,
      });
      slide.addText(r[1], {
        x: 1.45, y: yy - 0.02, w: 1.85, h: 0.16, fontFace: "Aptos Display", fontSize: 12, bold: true, color: COLORS.ink, margin: 0,
      });
      slide.addText(r[2], {
        x: 1.45, y: yy + 0.2, w: 2.65, h: 0.28, fontFace: "Microsoft YaHei", fontSize: 9.5, color: COLORS.body, margin: 0,
      });
    });

    addPanel(slide, 4.85, 1.45, 3.75, 4.8);
    slide.addText("为什么 tuned 版更稳", {
      x: 5.1, y: 1.72, w: 2.4, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "seq_len 10→6：历史长度从 5 分钟降到 3 分钟，减少过拟合风险。",
      "seq_stride 1→2：减少重叠样本，避免“窗口数很多但独立信息不多”。",
      "去掉 balanced sampling：训练分布更接近真实世界，再用 pos_weight 处理不平衡。",
      "lr 降到 1e-4，dropout 提到 0.3，patience 提到 6。"
    ], 5.1, 2.1, 3.2, 11, COLORS.body, 0.56);

    addPanel(slide, 8.9, 1.45, 3.75, 4.8);
    slide.addText("验证策略", {
      x: 9.15, y: 1.72, w: 1.6, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "Train: 学参数",
      "Val: 选模型、选阈值、看是否过拟合",
      "Test: 只用于最终汇报，不用于每轮调参",
      "W&B: 记录 train / val / best / final_test 四组关键指标"
    ], 9.15, 2.08, 3.0, 11.5, COLORS.body, 0.55);
    slide.addText("关键口径：AUROC 不是准确率。它表示正样本排在负样本前面的概率。", {
      x: 9.15, y: 5.1, w: 2.95, h: 0.36,
      fontFace: "Microsoft YaHei", fontSize: 10, color: COLORS.teal, bold: true, margin: 0,
    });
    addFooter(slide, 5, "Model Design & Validation");
  }

  // Slide 6
  {
    const slide = pptx.addSlide();
    addHeader(slide, "5. 结果总览：从 1D CNN 到 tuned CNN+LSTM", "绿色表示该列最佳，红色表示该列最弱。");
    const models = [
      {
        name: "1D CNN baseline",
        val: summary.models.cnn1d.final_val_metrics,
        test: summary.models.cnn1d.final_test_metrics,
      },
      {
        name: "CNN+LSTM v1",
        val: summary.models.cnnlstm_v1.final_val_metrics,
        test: summary.models.cnnlstm_v1.final_test_metrics,
      },
      {
        name: "CNN+LSTM tuned",
        val: summary.models.cnnlstm_tuned.final_val_metrics,
        test: summary.models.cnnlstm_tuned.final_test_metrics,
      },
    ];
    const valAuprc = models.map((m) => m.val.auprc);
    const valAuroc = models.map((m) => m.val.auroc);
    const valF1 = models.map((m) => m.val.f1);
    const testAuprc = models.map((m) => m.test.auprc);
    const testAuroc = models.map((m) => m.test.auroc);
    const testF1 = models.map((m) => m.test.f1);

    drawTable(slide, {
      x: 0.7,
      y: 1.5,
      colWidths: [2.05, 1.1, 1.1, 1.0, 1.1, 1.1, 1.0],
      rowHeight: 0.54,
      headers: ["Model", "Val AUROC", "Val AUPRC", "Val F1", "Test AUROC", "Test AUPRC", "Test F1"],
      rows: models.map((m, idx) => [
        { text: m.name, align: "left", bold: true },
        { text: m.val.auroc.toFixed(3), fill: bestFill(valAuroc, idx), color: bestFill(valAuroc, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(valAuroc, idx) !== "FFFFFF" },
        { text: m.val.auprc.toFixed(3), fill: bestFill(valAuprc, idx), color: bestFill(valAuprc, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(valAuprc, idx) !== "FFFFFF" },
        { text: m.val.f1.toFixed(3), fill: bestFill(valF1, idx), color: bestFill(valF1, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(valF1, idx) !== "FFFFFF" },
        { text: m.test.auroc.toFixed(3), fill: bestFill(testAuroc, idx), color: bestFill(testAuroc, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(testAuroc, idx) !== "FFFFFF" },
        { text: m.test.auprc.toFixed(3), fill: bestFill(testAuprc, idx), color: bestFill(testAuprc, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(testAuprc, idx) !== "FFFFFF" },
        { text: m.test.f1.toFixed(3), fill: bestFill(testF1, idx), color: bestFill(testF1, idx) === COLORS.redFill ? COLORS.red : COLORS.body, bold: bestFill(testF1, idx) !== "FFFFFF" },
      ]),
      note: "当前最重要的现象：tuned CNN+LSTM 虽然验证 AUROC 不最高，但 held-out test AUPRC / AUROC / F1 最强。"
    });

    slide.addImage({
      path: path.join(assetsDir, "test_comparison.png"),
      ...imageSizingContain(path.join(assetsDir, "test_comparison.png"), 0.82, 4.15, 5.65, 2.4),
    });
    addPanel(slide, 6.8, 4.05, 5.75, 2.5);
    slide.addText("如何“既诚实又好看”地讲这个结果", {
      x: 7.05, y: 4.28, w: 3.2, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "不要把 AUROC 当 accuracy。AUROC=0.704 不是“只有 70% 准确率”。",
      "在 patient-level、正样本约 6% 的任务里，test AUROC 0.797 + test AUPRC 0.189 已经是明显高于随机基线的结果。",
      "更重要的是：这套结果来自修复后的 split，没有靠泄漏换高分。"
    ], 7.05, 4.65, 5.0, 11, COLORS.body, 0.48);
    addFooter(slide, 6, "Model Comparison");
  }

  // Slide 7
  {
    const slide = pptx.addSlide();
    addHeader(slide, "6. 训练动态：为什么第一版越跑越差", "看曲线比只看单轮日志更直观。");
    slide.addImage({
      path: path.join(assetsDir, "training_curves.png"),
      ...imageSizingContain(path.join(assetsDir, "training_curves.png"), 0.7, 1.45, 7.25, 4.8),
    });
    addPanel(slide, 8.2, 1.48, 4.45, 4.75);
    slide.addText("曲线告诉我们的事", {
      x: 8.45, y: 1.75, w: 2.3, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "CNN+LSTM v1 在第 1 轮就达到最佳点，后续指标回落，典型的早期过拟合。",
      "减少序列重叠、降低学习率后，tuned 版验证曲线更平稳，最佳点出现在第 2 轮。",
      "因此这次调参的核心价值不是“让每一项验证指标都变高”，而是让模型在 held-out test 上更稳、更有用。"
    ], 8.45, 2.12, 3.7, 11.2, COLORS.body, 0.58);
    slide.addText("结论：当前瓶颈不只是模型复杂度，而是 patient-level 小样本 + 稀有事件 + 高重叠序列带来的泛化难度。", {
      x: 8.45, y: 5.35, w: 3.55, h: 0.42,
      fontFace: "Microsoft YaHei", fontSize: 10.5, color: COLORS.teal, bold: true, margin: 0,
    });
    addFooter(slide, 7, "Training Dynamics");
  }

  // Slide 8
  {
    const slide = pptx.addSlide();
    addHeader(slide, "7. 概率校准：让概率值更可信", "Calibration ≠ Uncertainty Quantification；这里先解决“概率准不准”，不是“模型有多不确定”。");
    slide.addImage({
      path: path.join(assetsDir, "calibration_comparison.png"),
      ...imageSizingContain(path.join(assetsDir, "calibration_comparison.png"), 0.72, 1.52, 5.45, 2.55),
    });
    slide.addImage({
      path: reliabilityPng,
      ...imageSizingContain(reliabilityPng, 0.72, 4.35, 5.45, 2.2),
    });

    drawTable(slide, {
      x: 6.45,
      y: 1.62,
      colWidths: [1.6, 1.05, 1.05, 1.0, 1.0],
      rowHeight: 0.48,
      headers: ["Metric", "Val before", "Val after", "Test before", "Test after"],
      rows: [
        [{ text: "Brier", bold: true }, { text: "0.0589", fill: COLORS.redFill, color: COLORS.red }, { text: "0.0570", fill: COLORS.greenFill, color: COLORS.teal, bold: true }, { text: "0.0602", fill: COLORS.redFill, color: COLORS.red }, { text: "0.0565", fill: COLORS.greenFill, color: COLORS.teal, bold: true }],
        [{ text: "ECE", bold: true }, { text: "0.0411", fill: COLORS.redFill, color: COLORS.red }, { text: "0.0032", fill: COLORS.greenFill, color: COLORS.teal, bold: true }, { text: "0.0497", fill: COLORS.redFill, color: COLORS.red }, { text: "0.0133", fill: COLORS.greenFill, color: COLORS.teal, bold: true }],
        [{ text: "AUROC", bold: true }, { text: "0.704", }, { text: "0.704", fill: COLORS.slateFill }, { text: "0.797" }, { text: "0.797", fill: COLORS.slateFill }],
        [{ text: "AUPRC", bold: true }, { text: "0.151" }, { text: "0.151", fill: COLORS.slateFill }, { text: "0.189" }, { text: "0.189", fill: COLORS.slateFill }],
      ],
      title: "Temperature scaling on tuned CNN+LSTM",
      note: "排序能力不变，但概率可信度显著提升。"
    });

    addPanel(slide, 6.45, 4.35, 5.7, 2.2);
    slide.addText("怎么讲这个结果", {
      x: 6.7, y: 4.62, w: 2.0, h: 0.2,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "校准前：模型会排队，但报数不够准。",
      "校准后：谁排在前面不变，但“0.13 / 0.27 / 0.62”这些概率值更接近真实频率。",
      "这一步对后续阈值设置、临床解释和 UQ 都是必要前提。"
    ], 6.7, 4.98, 4.9, 11.2, COLORS.body, 0.46);
    addFooter(slide, 8, "Probability Calibration");
  }

  // Slide 9
  {
    const slide = pptx.addSlide();
    addHeader(slide, "8. 当前最佳结论：怎么讲得诚实又好看", "面向老师 / 组员汇报时，建议强调“严格设定下的可信提升”，而不是只强调一个漂亮数字。");
    addPanel(slide, 0.72, 1.45, 12.0, 4.95);
    slide.addText("推荐口径", {
      x: 0.98, y: 1.74, w: 1.7, h: 0.2,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0,
    });
    const speech = [
      "我们一开始先审查了现有仓库，确认最早那版代码其实更接近 seizure detection，不是严格的 future seizure prediction。",
      "随后我们采用了 prediction-oriented 的预处理流程，把 CHB-MIT 转成 18 通道、30 秒窗口、发作前 30 分钟为正样本的 patient-level 数据集。",
      "在第一次深度学习训练中，我们发现原始 split 会把训练集和验证集放在不同的类别先验分布里，因此先修复了病人级划分。",
      "在修复后的设定下，1D CNN baseline 已经明显脱离随机区间；进一步换成 CNN+LSTM 并减少序列重叠后，当前最佳模型在 held-out test 上达到 AUROC 0.797、AUPRC 0.189、F1 0.189。",
      "最后，我们又对 tuned CNN+LSTM 做了 temperature scaling，使排序能力保持不变，但测试集 ECE 从 0.0497 降到 0.0133，概率输出更可信。"
    ];
    addBullets(slide, speech, 0.98, 2.12, 8.25, 12.2, COLORS.body, 0.64);
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.75, y: 1.95, w: 2.4, h: 3.6, rectRadius: 0.08,
      fill: { color: COLORS.blueFill }, line: { color: COLORS.blue, pt: 1.2 },
    });
    slide.addText("一句话版本", {
      x: 10.05, y: 2.22, w: 1.8, h: 0.18,
      fontFace: "Aptos Display", fontSize: 15, bold: true, color: COLORS.ink, align: "center", margin: 0,
    });
    slide.addText("在严格的 patient-level 设定下，我们已经得到一个排序能力接近 0.80 AUROC、且概率经过校准的 seizure prediction 模型。", {
      x: 10.0, y: 2.72, w: 1.88, h: 1.7,
      fontFace: "Microsoft YaHei", fontSize: 12, color: COLORS.ink, bold: true, align: "center", valign: "mid", margin: 0,
    });
    addFooter(slide, 9, "Reporting Script");
  }

  // Slide 10
  {
    const slide = pptx.addSlide();
    addHeader(slide, "9. 局限性与后续计划", "清楚地承认局限，反而会让结果更可信。");
    addPanel(slide, 0.75, 1.55, 5.9, 4.75);
    slide.addText("当前局限", {
      x: 1.02, y: 1.84, w: 1.7, h: 0.2,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "当前仍然是单一 patient-level split，方差会受验证病人选择影响。",
      "独立病人数只有 24，正样本比例约 6%，属于典型稀有事件预测。",
      "目前已经完成 calibration，但还没有正式加入 uncertainty quantification。",
      "我们没有通过 test 集反复调参，因此 test 结果更干净，但也意味着还可以做多 seed / cross-validation 提升稳健性。"
    ], 1.02, 2.2, 5.0, 11.5, COLORS.body, 0.6);

    addPanel(slide, 6.9, 1.55, 5.65, 4.75);
    slide.addText("下一步", {
      x: 7.16, y: 1.84, w: 1.5, h: 0.2,
      fontFace: "Aptos Display", fontSize: 16, bold: true, color: COLORS.ink, margin: 0,
    });
    addBullets(slide, [
      "把 tuned CNN+LSTM 作为当前主模型，先完成汇报与报告撰写。",
      "补多 seed 实验，确认当前结果不是偶然波动。",
      "在 calibrated model 上接入 UQ：优先 deep ensemble 或 MC Dropout。",
      "如果资源允许，再考虑更多独立病人数据，而不是单纯把同一病人切得更密。"
    ], 7.16, 2.2, 4.8, 11.5, COLORS.body, 0.6);
    slide.addText("建议汇报结尾：我们现在已经有一个“可信 + 可继续扩展”的基线，而不是只得到一个好看的单次分数。", {
      x: 0.98, y: 6.55, w: 11.0, h: 0.24,
      fontFace: "Microsoft YaHei", fontSize: 12, color: COLORS.teal, bold: true, margin: 0,
    });
    addFooter(slide, 10, "Limitations & Next Steps");
  }
}

createSlides();

for (const slide of pptx._slides) {
  warnIfSlideHasOverlaps(slide, pptx);
  warnIfSlideElementsOutOfBounds(slide, pptx);
}

const outPath = path.join(__dirname, "CHB-MIT_Project_Report.pptx");
pptx.writeFile({ fileName: outPath });
