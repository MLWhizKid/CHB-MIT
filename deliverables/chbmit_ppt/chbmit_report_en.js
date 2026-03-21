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
pptx.subject = "CHB-MIT Seizure Prediction Interim Report";
pptx.title = "CHB-MIT Seizure Prediction Interim Report";
pptx.lang = "en-US";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "en-US",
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
const uqCompare = JSON.parse(
  fs.readFileSync(
    path.join(
      __dirname,
      "..",
      "..",
      "runs",
      "cnn_lstm_seq6_stride2_v1",
      "uq_mcdropout_mc20_compare",
      "uq_metrics.json"
    ),
    "utf8"
  )
);
const uqTriage = JSON.parse(
  fs.readFileSync(
    path.join(
      __dirname,
      "..",
      "..",
      "runs",
      "cnn_lstm_seq6_stride2_v1",
      "uq_mcdropout_mc20_triage",
      "uq_metrics.json"
    ),
    "utf8"
  )
);
const uqComparisonPng = path.join(
  __dirname,
  "..",
  "..",
  "runs",
  "cnn_lstm_seq6_stride2_v1",
  "uq_mcdropout_mc20_compare",
  "uq_comparison.png"
);
const triagePolicyPng = path.join(
  __dirname,
  "..",
  "..",
  "runs",
  "cnn_lstm_seq6_stride2_v1",
  "uq_mcdropout_mc20_triage",
  "triage_policy.png"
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
    w: 9.2,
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
      w: 11.4,
      h: 0.24,
      fontFace: "Aptos",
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
    w: 2.6,
    h: 0.15,
    fontFace: "Aptos",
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
    fontFace: "Aptos",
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

function addBullets(slide, items, x, y, w, fontSize = 14, color = COLORS.body, gap = 0.34) {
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
      h: 0.28,
      fontFace: "Aptos",
      fontSize,
      color,
      margin: 0,
      breakLine: false,
    });
    yy += gap;
  }
}

function drawTable(slide, opts) {
  const { x, y, colWidths, rowHeight, headers, rows, title, note } = opts;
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
      fontFace: "Aptos",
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
        fontFace: "Aptos",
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
      fontFace: "Aptos",
      fontSize: 8,
      color: COLORS.muted,
      margin: 0,
    });
  }
}

function bestFill(values, index, higherIsBetter = true) {
  const target = higherIsBetter ? Math.max(...values) : Math.min(...values);
  if (values[index] === target) return COLORS.greenFill;
  const worst = higherIsBetter ? Math.min(...values) : Math.max(...values);
  if (values[index] === worst) return COLORS.redFill;
  return "FFFFFF";
}

function createSlides() {
  const dataset = summary.dataset;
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
  const cal = summary.models.cnnlstm_tuned_calibrated;
  const uqScores = [
    {
      name: "Std of probabilities",
      key: "std_probs",
      error: uqCompare.uncertainty_scores.std_probs.error_detection.test,
    },
    {
      name: "Predictive entropy",
      key: "predictive_entropy",
      error: uqCompare.uncertainty_scores.predictive_entropy.error_detection.test,
    },
    {
      name: "Mutual information",
      key: "mutual_information",
      error: uqCompare.uncertainty_scores.mutual_information.error_detection.test,
    },
  ];
  const triage = uqTriage.triage_policy;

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
    slide.addText("CHB-MIT\nSeizure Prediction\nInterim Report", {
      x: 0.55,
      y: 0.72,
      w: 3.35,
      h: 1.7,
      fontFace: "Aptos Display",
      fontSize: 23,
      bold: true,
      color: "FFFFFF",
      margin: 0,
    });
    slide.addText("From code audit and split repair to deep learning and calibrated risk probabilities", {
      x: 0.58,
      y: 2.55,
      w: 3.2,
      h: 0.55,
      fontFace: "Aptos",
      fontSize: 12,
      color: "E7EEF7",
      margin: 0,
    });
    addBadge(slide, 4.95, 1.0, 2.35, "Best Test AUROC", "0.797", COLORS.blueFill);
    addBadge(slide, 7.45, 1.0, 2.35, "Best Test AUPRC", "0.189", COLORS.greenFill);
    addBadge(slide, 9.95, 1.0, 2.35, "Calibrated Test ECE", "0.013", COLORS.amberFill);

    addPanel(slide, 4.95, 2.1, 7.9, 3.8);
    slide.addText("What we can say with confidence today", {
      x: 5.2,
      y: 2.35,
      w: 3.4,
      h: 0.25,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "The original repository was not a strict future seizure prediction pipeline, and its patient split created a strong distribution mismatch.",
        "After rebuilding a balanced patient-level split, a 1D CNN baseline moved clearly beyond random behavior.",
        "Switching to CNN+LSTM and reducing sequence overlap improved held-out test ranking and minority-class detection.",
        "Temperature scaling kept ranking quality unchanged while making the output probabilities substantially more trustworthy.",
      ],
      5.2,
      2.75,
      7.05,
      13,
      COLORS.body,
      0.48
    );

    slide.addText(
      "Interim bottom line: the current best version is a calibrated tuned CNN+LSTM with first-stage UQ. Error-aware uncertainty is now in place, while Deep Ensemble remains the next major upgrade.",
      {
        x: 5.2,
        y: 5.42,
        w: 7.05,
        h: 0.42,
        fontFace: "Aptos",
        fontSize: 11.5,
        bold: true,
        color: COLORS.teal,
        margin: 0,
      }
    );
  }

  // Slide 2
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "1. Task Definition",
      "The goal is future seizure prediction, not current seizure detection."
    );
    addPanel(slide, 0.55, 1.35, 4.1, 4.9);
    slide.addText("Why this task matters", {
      x: 0.8,
      y: 1.62,
      w: 2.8,
      h: 0.25,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "A clinically useful system should warn before seizure onset rather than only detect an ongoing event.",
        "This is why we focus on preictal versus interictal classification rather than ictal versus non-ictal detection.",
        "The model output is interpreted as the risk that the current EEG window belongs to the preictal period before a future seizure.",
      ],
      0.8,
      2.05,
      3.5,
      13,
      COLORS.body,
      0.58
    );

    addPanel(slide, 4.95, 1.35, 7.75, 4.9);
    slide.addText("Label semantics", {
      x: 5.2,
      y: 1.62,
      w: 2.0,
      h: 0.25,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.25,
      y: 2.25,
      w: 2.1,
      h: 0.65,
      fill: { color: COLORS.blueFill },
      line: { color: COLORS.blue, pt: 1.2 },
    });
    slide.addText("Current 30 s EEG", {
      x: 5.45,
      y: 2.46,
      w: 1.7,
      h: 0.18,
      fontFace: "Aptos",
      fontSize: 13,
      bold: true,
      color: COLORS.ink,
      margin: 0,
      align: "center",
    });
    slide.addShape(pptx.ShapeType.chevron, {
      x: 7.6,
      y: 2.35,
      w: 0.7,
      h: 0.45,
      fill: { color: COLORS.amber },
      line: { color: COLORS.amber, pt: 1 },
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 8.45,
      y: 2.05,
      w: 3.75,
      h: 1.05,
      fill: { color: COLORS.greenFill },
      line: { color: COLORS.teal, pt: 1.2 },
    });
    slide.addText("Output: probability that the window falls within the preictal state for a seizure expected in the next 30 minutes", {
      x: 8.7,
      y: 2.18,
      w: 3.25,
      h: 0.66,
      fontFace: "Aptos",
      fontSize: 11.2,
      bold: true,
      color: COLORS.ink,
      align: "center",
      margin: 0,
    });
    slide.addText(
      "The prediction horizon comes from the label definition, not from the presence of LSTM itself. LSTM only allows the model to use longer temporal context.",
      {
        x: 5.25,
        y: 3.55,
        w: 6.6,
        h: 0.42,
        fontFace: "Aptos",
        fontSize: 12,
        color: COLORS.body,
        margin: 0,
      }
    );
    drawTable(slide, {
      x: 5.2,
      y: 4.25,
      colWidths: [1.65, 2.25, 2.7],
      rowHeight: 0.46,
      headers: ["Region", "Label definition", "Treatment"],
      rows: [
        [
          { text: "Preictal", bold: true, fill: COLORS.greenFill },
          { text: "30 min before seizure", fill: COLORS.greenFill },
          { text: "Used as the positive class", fill: COLORS.greenFill },
        ],
        [
          { text: "Ictal/Postictal", bold: true, fill: COLORS.redFill },
          { text: "Seizure + 5 min after", fill: COLORS.redFill },
          { text: "Excluded from training", fill: COLORS.redFill },
        ],
        [
          { text: "Interictal", bold: true },
          { text: "Segments far from seizure" },
          { text: "Used as the negative class" },
        ],
      ],
      note: "",
    });
    addFooter(slide, 2, "Task Definition");
  }

  // Slide 3
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "2. Dataset and Preprocessing",
      "The full dataset comes from PhysioNet CHB-MIT. Preprocessing follows the jcck123/DeepLearning pipeline with our own training and evaluation layer on top."
    );
    addBadge(slide, 0.65, 1.25, 1.9, "Patients", String(dataset.patients), COLORS.blueFill);
    addBadge(slide, 2.7, 1.25, 1.9, "Total windows", "115,330", COLORS.blueFill);
    addBadge(slide, 4.75, 1.25, 2.0, "Positive ratio", "6.31%", COLORS.amberFill);
    addBadge(slide, 6.95, 1.25, 1.9, "Channels", String(dataset.channels), COLORS.greenFill);
    addBadge(slide, 9.0, 1.25, 1.9, "Sampling rate", "256 Hz", COLORS.greenFill);
    addBadge(slide, 11.05, 1.25, 1.6, "Window", "30 s", COLORS.greenFill);

    addPanel(slide, 0.6, 2.15, 12.1, 3.95);
    slide.addText("Preprocessing workflow", {
      x: 0.9,
      y: 2.42,
      w: 2.7,
      h: 0.22,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    const steps = [
      { x: 0.95, title: "Inspect & Clean", body: "Check EDF files, summaries, and patient-identity constraints", fill: COLORS.slateFill },
      { x: 3.3, title: "Signal Filtering", body: "0.5-50 Hz bandpass plus 60 Hz notch", fill: COLORS.blueFill },
      { x: 5.65, title: "Windowing", body: "18 bipolar channels, 30 s windows, 30 s stride", fill: COLORS.amberFill },
      { x: 8.0, title: "Labeling", body: "preictal=30 min; ictal/postictal excluded", fill: COLORS.greenFill },
      { x: 10.35, title: "Split", body: "balanced patient-level split to avoid cross-patient leakage", fill: COLORS.slateFill },
    ];
    steps.forEach((s, idx) => {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: s.x,
        y: 3.0,
        w: 1.8,
        h: 1.5,
        rectRadius: 0.06,
        fill: { color: s.fill },
        line: { color: COLORS.line, pt: 1 },
      });
      slide.addText(s.title, {
        x: s.x + 0.08,
        y: 3.14,
        w: 1.64,
        h: 0.28,
        fontFace: "Aptos Display",
        fontSize: 12,
        bold: true,
        color: COLORS.ink,
        align: "center",
        margin: 0,
      });
      slide.addText(s.body, {
        x: s.x + 0.08,
        y: 3.5,
        w: 1.64,
        h: 0.7,
        fontFace: "Aptos",
        fontSize: 9.5,
        color: COLORS.body,
        align: "center",
        margin: 0,
      });
      if (idx < steps.length - 1) {
        slide.addShape(pptx.ShapeType.chevron, {
          x: s.x + 1.92,
          y: 3.47,
          w: 0.28,
          h: 0.28,
          fill: { color: COLORS.muted },
          line: { color: COLORS.muted, pt: 1 },
        });
      }
    });
    slide.addText(
      "Storage strategy: raw files are kept on E: and processed windows on D: to avoid concentrating disk pressure in a single location.",
      {
        x: 0.9,
        y: 5.45,
        w: 7.2,
        h: 0.22,
        fontFace: "Aptos",
        fontSize: 11,
        color: COLORS.muted,
        margin: 0,
      }
    );
    addFooter(slide, 3, "Dataset & Preprocessing");
  }

  // Slide 4
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "3. Root Cause We Confirmed and Repaired",
      "The most important problem was not weak modeling. It was a split strategy that placed train, validation, and test under different class distributions."
    );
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
      title: "Positive-class ratio by split",
      note: "The balanced split closely matches the overall positive ratio of 6.31%.",
    });

    addPanel(slide, 6.75, 3.86, 5.85, 1.95);
    slide.addText("Why re-splitting was necessary", {
      x: 7.0,
      y: 4.08,
      w: 2.9,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "The original split sorted patients by the number of preictal windows and then partitioned them, which created a large prior mismatch across train, val, and test.",
        "That mismatch produced decreasing train loss but drifting validation loss and unstable validation thresholds.",
        "The repaired split still remains patient-level, so it avoids time leakage from the same patient appearing across partitions.",
      ],
      7.0,
      4.34,
      5.1,
      10.8,
      COLORS.body,
      0.42
    );
    addFooter(slide, 4, "Root Cause & Split Repair");
  }

  // Slide 5
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "4. Models and Validation Strategy",
      "We moved from a baseline to a sequence model, then to calibrated risk probabilities."
    );
    addPanel(slide, 0.7, 1.45, 3.85, 4.8, COLORS.panel);
    slide.addText("Experimental roadmap", {
      x: 1.0,
      y: 1.72,
      w: 2.2,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    const roadmap = [
      ["A", "1D CNN baseline", "Single-window input to verify that the balanced split repaired the evaluation setting"],
      ["B", "CNN+LSTM v1", "seq_len=10, stride=1 to introduce temporal context first"],
      ["C", "CNN+LSTM tuned", "seq_len=6, stride=2, pos_weight, dropout=0.3"],
      ["D", "Calibration", "Keep ranking unchanged while improving numeric probability reliability"],
    ];
    roadmap.forEach((r, idx) => {
      const yy = 2.15 + idx * 0.92;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 1.0,
        y: yy,
        w: 0.34,
        h: 0.34,
        fill: { color: idx === 3 ? COLORS.amber : COLORS.blue },
        line: { color: idx === 3 ? COLORS.amber : COLORS.blue, pt: 1 },
      });
      slide.addText(r[0], {
        x: 1.0,
        y: yy + 0.07,
        w: 0.34,
        h: 0.14,
        fontFace: "Aptos Display",
        fontSize: 11,
        bold: true,
        color: "FFFFFF",
        align: "center",
        margin: 0,
      });
      slide.addText(r[1], {
        x: 1.45,
        y: yy - 0.02,
        w: 1.95,
        h: 0.18,
        fontFace: "Aptos Display",
        fontSize: 12,
        bold: true,
        color: COLORS.ink,
        margin: 0,
      });
      slide.addText(r[2], {
        x: 1.45,
        y: yy + 0.2,
        w: 2.75,
        h: 0.34,
        fontFace: "Aptos",
        fontSize: 9.4,
        color: COLORS.body,
        margin: 0,
      });
    });

    addPanel(slide, 4.85, 1.45, 3.75, 4.8);
    slide.addText("Why the tuned version is steadier", {
      x: 5.1,
      y: 1.72,
      w: 2.7,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "seq_len 10 to 6 reduces history from 5 minutes to 3 minutes and cuts overfitting pressure.",
        "seq_stride 1 to 2 reduces heavy overlap between sequence samples.",
        "Balanced sampling was removed so training stays closer to the real data distribution while pos_weight still handles imbalance.",
        "The learning rate was reduced to 1e-4, dropout increased to 0.3, and patience increased to 6.",
      ],
      5.1,
      2.1,
      3.2,
      10.7,
      COLORS.body,
      0.56
    );

    addPanel(slide, 8.9, 1.45, 3.75, 4.8);
    slide.addText("Validation logic", {
      x: 9.15,
      y: 1.72,
      w: 1.9,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "Train: learn model parameters",
        "Val: choose the checkpoint, inspect overfitting, and choose the operating threshold",
        "Test: reserved for final reporting rather than per-epoch tuning",
        "W&B: tracks train, val, best, and final_test metric groups",
      ],
      9.15,
      2.08,
      3.0,
      10.7,
      COLORS.body,
      0.55
    );
    slide.addText("Key interpretation: AUROC is not accuracy. It reflects the probability that a positive sample is ranked ahead of a negative one.", {
      x: 9.15,
      y: 5.1,
      w: 2.95,
      h: 0.42,
      fontFace: "Aptos",
      fontSize: 10,
      color: COLORS.teal,
      bold: true,
      margin: 0,
    });
    addFooter(slide, 5, "Model Design & Validation");
  }

  // Slide 6
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "5. Results Overview: from 1D CNN to tuned CNN+LSTM",
      "Green marks the strongest value in a column. Red marks the weakest value."
    );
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
      note: "The most important pattern is that the tuned CNN+LSTM does not win every validation metric, but it is the strongest model on held-out test AUROC, AUPRC, and F1.",
    });

    slide.addImage({
      path: path.join(assetsDir, "test_comparison.png"),
      ...imageSizingContain(path.join(assetsDir, "test_comparison.png"), 0.82, 4.15, 5.65, 2.4),
    });
    addPanel(slide, 6.8, 4.05, 5.75, 2.5);
    slide.addText("How to present this honestly and well", {
      x: 7.05,
      y: 4.28,
      w: 3.4,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "Do not interpret AUROC as accuracy. AUROC=0.704 is not the same as 70.4% classification accuracy.",
        "Under a patient-level split with only about 6% positives, test AUROC 0.797 and test AUPRC 0.189 are clearly above random baseline behavior.",
        "The result matters more because it comes after fixing the split, not after introducing leakage or a looser evaluation setting.",
      ],
      7.05,
      4.65,
      5.0,
      10.8,
      COLORS.body,
      0.48
    );
    addFooter(slide, 6, "Model Comparison");
  }

  // Slide 7
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "6. Training Dynamics",
      "Curves make the model behavior easier to interpret than a single epoch log."
    );
    slide.addImage({
      path: path.join(assetsDir, "training_curves.png"),
      ...imageSizingContain(path.join(assetsDir, "training_curves.png"), 0.7, 1.45, 7.25, 4.8),
    });
    addPanel(slide, 8.2, 1.48, 4.45, 4.75);
    slide.addText("What the curves told us", {
      x: 8.45,
      y: 1.75,
      w: 2.6,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "CNN+LSTM v1 peaked at epoch 1 and then degraded, which is a classic early-overfitting pattern.",
        "After reducing sequence overlap and lowering the learning rate, the tuned run became steadier and peaked at epoch 2.",
        "The main value of the tuning stage was not to make every validation number higher. It was to obtain a model that is more useful and more stable on held-out test data.",
      ],
      8.45,
      2.12,
      3.7,
      10.8,
      COLORS.body,
      0.58
    );
    slide.addText(
      "The practical bottleneck is therefore not only model capacity. It is the combination of patient-level evaluation, rare events, and heavy sequence overlap.",
      {
        x: 8.45,
        y: 5.35,
        w: 3.55,
        h: 0.42,
        fontFace: "Aptos",
        fontSize: 10.5,
        color: COLORS.teal,
        bold: true,
        margin: 0,
      }
    );
    addFooter(slide, 7, "Training Dynamics");
  }

  // Slide 8
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "7. Probability Calibration",
      "Calibration and uncertainty quantification solve different problems: calibration improves numeric trustworthiness, while UQ tells us when the model may be wrong."
    );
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
        [
          { text: "Brier", bold: true },
          { text: cal.original.val.brier.toFixed(4), fill: COLORS.redFill, color: COLORS.red },
          { text: cal.calibrated.val.brier.toFixed(4), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: cal.original.test.brier.toFixed(4), fill: COLORS.redFill, color: COLORS.red },
          { text: cal.calibrated.test.brier.toFixed(4), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
        ],
        [
          { text: "ECE", bold: true },
          { text: cal.original.val.ece.toFixed(4), fill: COLORS.redFill, color: COLORS.red },
          { text: cal.calibrated.val.ece.toFixed(4), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: cal.original.test.ece.toFixed(4), fill: COLORS.redFill, color: COLORS.red },
          { text: cal.calibrated.test.ece.toFixed(4), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
        ],
        [
          { text: "AUROC", bold: true },
          { text: cal.original.val.auroc.toFixed(3) },
          { text: cal.calibrated.val.auroc.toFixed(3), fill: COLORS.slateFill },
          { text: cal.original.test.auroc.toFixed(3) },
          { text: cal.calibrated.test.auroc.toFixed(3), fill: COLORS.slateFill },
        ],
        [
          { text: "AUPRC", bold: true },
          { text: cal.original.val.auprc.toFixed(3) },
          { text: cal.calibrated.val.auprc.toFixed(3), fill: COLORS.slateFill },
          { text: cal.original.test.auprc.toFixed(3) },
          { text: cal.calibrated.test.auprc.toFixed(3), fill: COLORS.slateFill },
        ],
      ],
      title: "Temperature scaling on the tuned CNN+LSTM",
      note: "Ranking quality stays unchanged, while probability reliability improves strongly.",
    });

    addPanel(slide, 6.45, 4.35, 5.7, 2.2);
    slide.addText("How to explain calibration", {
      x: 6.7,
      y: 4.62,
      w: 2.4,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "Before calibration, the model could rank windows, but the probability values themselves were not sufficiently well aligned with observed frequencies.",
        "After calibration, the ordering remains the same, but a reported probability becomes much more interpretable as an actual risk estimate.",
        "This is a necessary step before threshold design, clinical interpretation, and later UQ work.",
      ],
      6.7,
      4.98,
      4.9,
      10.8,
      COLORS.body,
      0.46
    );
    addFooter(slide, 8, "Probability Calibration");
  }

  // Slide 9
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "8. Uncertainty Quantification: What Was Added",
      "We now measure whether the model knows when it may be wrong. This is different from calibration, which only fixes the numeric meaning of probability values."
    );
    addPanel(slide, 0.72, 1.42, 5.45, 4.95);
    slide.addText("MC Dropout pipeline", {
      x: 0.98,
      y: 1.7,
      w: 2.2,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    const stages = [
      { x: 1.0, y: 2.3, w: 1.45, h: 0.75, label: "Repeat forward pass\nwith dropout on", fill: COLORS.blueFill },
      { x: 2.9, y: 2.3, w: 1.45, h: 0.75, label: "Collect a set of\nprobabilities", fill: COLORS.amberFill },
      { x: 4.8, y: 2.3, w: 1.1, h: 0.75, label: "Compute UQ\nscores", fill: COLORS.greenFill },
    ];
    stages.forEach((s, idx) => {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: s.x,
        y: s.y,
        w: s.w,
        h: s.h,
        rectRadius: 0.06,
        fill: { color: s.fill },
        line: { color: COLORS.line, pt: 1 },
      });
      slide.addText(s.label, {
        x: s.x + 0.08,
        y: s.y + 0.13,
        w: s.w - 0.16,
        h: 0.46,
        fontFace: "Aptos",
        fontSize: 10.5,
        bold: true,
        color: COLORS.ink,
        align: "center",
        valign: "mid",
        margin: 0,
      });
      if (idx < stages.length - 1) {
        slide.addShape(pptx.ShapeType.chevron, {
          x: s.x + s.w + 0.16,
          y: s.y + 0.22,
          w: 0.26,
          h: 0.26,
          fill: { color: COLORS.muted },
          line: { color: COLORS.muted, pt: 1 },
        });
      }
    });
    addBullets(
      slide,
      [
        "The same tuned CNN+LSTM checkpoint is reused; the model itself is not retrained for this first UQ pass.",
        "BatchNorm stays in evaluation mode while only dropout layers are re-activated during inference.",
        "Each sample receives both an average risk probability and an uncertainty score.",
        "The first practical question is simple: are incorrect predictions more uncertain than correct ones?",
      ],
      0.98,
      3.45,
      4.75,
      10.8,
      COLORS.body,
      0.48
    );

    addPanel(slide, 6.45, 1.42, 6.15, 4.95);
    drawTable(slide, {
      x: 6.7,
      y: 1.9,
      colWidths: [1.55, 2.45, 1.35],
      rowHeight: 0.56,
      headers: ["Score", "Plain-English meaning", "Role"],
      rows: [
        [
          { text: "Std of probs", bold: true },
          { text: "How much the predicted probability shakes across stochastic passes", align: "left" },
          { text: "Intuitive stability" },
        ],
        [
          { text: "Predictive entropy", bold: true, fill: COLORS.greenFill, color: COLORS.teal },
          { text: "How uncertain the final averaged prediction is", align: "left", fill: COLORS.greenFill },
          { text: "Best current UQ score", fill: COLORS.greenFill, color: COLORS.teal, bold: true },
        ],
        [
          { text: "Mutual information", bold: true, fill: COLORS.redFill, color: COLORS.red },
          { text: "How much uncertainty appears to come from the model rather than the data", align: "left", fill: COLORS.redFill },
          { text: "Most theory-heavy, weakest here", fill: COLORS.redFill, color: COLORS.red, bold: true },
        ],
      ],
      title: "Three uncertainty scores compared",
      note: "In this project, total predictive uncertainty was more useful than the pure epistemic-style decomposition.",
    });
    slide.addText(
      "Current recommendation: use predictive entropy as the primary reporting score, keep std of probabilities as a secondary sanity check, and treat mutual information as supporting analysis.",
      {
        x: 6.72,
        y: 5.48,
        w: 5.45,
        h: 0.42,
        fontFace: "Aptos",
        fontSize: 10.8,
        color: COLORS.teal,
        bold: true,
        margin: 0,
      }
    );
    addFooter(slide, 9, "Uncertainty Quantification");
  }

  // Slide 10
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "9. UQ Results: Error-Aware Uncertainty Works",
      "Green highlights the strongest uncertainty score. Red highlights the weakest. The key question is whether uncertainty aligns with actual model mistakes."
    );
    slide.addImage({
      path: uqComparisonPng,
      ...imageSizingContain(uqComparisonPng, 0.72, 1.58, 5.65, 4.88),
    });

    const errAuroc = uqScores.map((s) => s.error.error_detection_auroc);
    const errAuprc = uqScores.map((s) => s.error.error_detection_auprc);
    const correctMeans = uqScores.map((s) => s.error.mean_uncertainty_correct);
    const incorrectMeans = uqScores.map((s) => s.error.mean_uncertainty_incorrect);
    drawTable(slide, {
      x: 6.55,
      y: 1.62,
      colWidths: [1.65, 1.05, 1.05, 1.05, 1.05],
      rowHeight: 0.5,
      headers: ["Score", "Err AUROC", "Err AUPRC", "Correct mean", "Incorrect mean"],
      rows: uqScores.map((s, idx) => [
        { text: s.name, align: "left", bold: true },
        {
          text: s.error.error_detection_auroc.toFixed(3),
          fill: bestFill(errAuroc, idx),
          color: bestFill(errAuroc, idx) === COLORS.redFill ? COLORS.red : COLORS.body,
          bold: bestFill(errAuroc, idx) !== "FFFFFF",
        },
        {
          text: s.error.error_detection_auprc.toFixed(3),
          fill: bestFill(errAuprc, idx),
          color: bestFill(errAuprc, idx) === COLORS.redFill ? COLORS.red : COLORS.body,
          bold: bestFill(errAuprc, idx) !== "FFFFFF",
        },
        {
          text: s.error.mean_uncertainty_correct.toFixed(4),
          fill: bestFill(correctMeans, idx, false),
          color: bestFill(correctMeans, idx, false) === COLORS.redFill ? COLORS.red : COLORS.body,
          bold: bestFill(correctMeans, idx, false) !== "FFFFFF",
        },
        {
          text: s.error.mean_uncertainty_incorrect.toFixed(4),
          fill: bestFill(incorrectMeans, idx),
          color: bestFill(incorrectMeans, idx) === COLORS.redFill ? COLORS.red : COLORS.body,
          bold: bestFill(incorrectMeans, idx) !== "FFFFFF",
        },
      ]),
      title: "Test-set error-detection comparison",
      note: "A good uncertainty score should be larger on incorrect predictions than on correct ones, and should rank future mistakes above easy cases.",
    });

    addPanel(slide, 6.55, 4.6, 5.9, 1.86);
    slide.addText("Interpretation", {
      x: 6.8,
      y: 4.86,
      w: 1.8,
      h: 0.18,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "This is a positive UQ result: the model is not only producing a risk score, it is also signaling when that score is fragile.",
        "Predictive entropy is the strongest score, which means total predictive uncertainty is currently more useful than a purer epistemic-only decomposition.",
        "This supports error-awareness and downstream caution logic even before we build a final abstention policy.",
      ],
      6.8,
      5.16,
      5.05,
      10.4,
      COLORS.body,
      0.42
    );
    addFooter(slide, 10, "UQ Results");
  }

  // Slide 11
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "10. Selective Prediction / Triage Analysis",
      "We tested a practical three-state policy: Alert, Review, and No Alert. The code works, but the current rule does not yet add held-out value."
    );
    slide.addImage({
      path: triagePolicyPng,
      ...imageSizingContain(triagePolicyPng, 0.74, 1.62, 5.35, 4.78),
    });

    drawTable(slide, {
      x: 6.3,
      y: 1.7,
      colWidths: [1.25, 1.05, 1.0, 1.0, 1.0, 1.0],
      rowHeight: 0.5,
      headers: ["Split", "Alert P", "Alert R", "Alert F1", "Review rate", "Decision"],
      rows: [
        [
          { text: "Validation", bold: true, fill: COLORS.greenFill },
          { text: triage.val_selected.alert_precision.toFixed(3), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: triage.val_selected.alert_recall.toFixed(3), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: triage.val_selected.alert_f1.toFixed(3), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: triage.val_selected.review_rate.toFixed(3), fill: COLORS.greenFill, color: COLORS.teal, bold: true },
          { text: "Looks usable", fill: COLORS.greenFill, color: COLORS.teal, bold: true },
        ],
        [
          { text: "Test", bold: true, fill: COLORS.redFill },
          { text: triage.test_selected.alert_precision.toFixed(3), fill: COLORS.redFill, color: COLORS.red, bold: true },
          { text: triage.test_selected.alert_recall.toFixed(3), fill: COLORS.redFill, color: COLORS.red, bold: true },
          { text: triage.test_selected.alert_f1.toFixed(3), fill: COLORS.redFill, color: COLORS.red, bold: true },
          { text: triage.test_selected.review_rate.toFixed(3), fill: COLORS.redFill, color: COLORS.red, bold: true },
          { text: "Collapses to baseline", fill: COLORS.redFill, color: COLORS.red, bold: true },
        ],
      ],
      title: "Predictive-entropy triage rule",
      note: "Probability threshold stays fixed. Only the uncertainty threshold is tuned on validation to avoid deleting large numbers of windows.",
    });

    addPanel(slide, 6.3, 3.8, 6.0, 2.55);
    slide.addText("What this means in plain English", {
      x: 6.55,
      y: 4.05,
      w: 3.2,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "The current UQ can tell us when the model may be wrong in general, but it is not yet strong enough to create a stable third category on unseen patients.",
        "The strongest evidence is simple: the selected test review rate is 0.000, so the deployed rule falls back to the original binary decision.",
        "This is why the current UQ claim should focus on error detection, not on a final three-state deployment rule.",
      ],
      6.55,
      4.35,
      5.25,
      10.4,
      COLORS.body,
      0.46
    );
    addFooter(slide, 11, "Selective Prediction");
  }

  // Slide 12
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "11. Recommended Speaking Version for the Team Update",
      "This wording is designed to be honest, technically correct, and still strong enough for an interim project review."
    );
    addPanel(slide, 0.72, 1.45, 12.0, 4.95);
    slide.addText("Suggested script", {
      x: 0.98,
      y: 1.74,
      w: 1.9,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    const speech = [
      "We first audited the available repositories and confirmed that the earliest codebase behaved more like seizure detection than strict future seizure prediction.",
      "We then adopted a prediction-oriented preprocessing pipeline on the full CHB-MIT dataset, using 18 bipolar channels, 30-second windows, and a preictal definition of the 30 minutes before seizure onset.",
      "After repairing a problematic patient split, we built a tuned CNN+LSTM that currently reaches AUROC 0.797 and AUPRC 0.189 on the held-out test patients.",
      "We then calibrated the model with temperature scaling, which kept ranking quality unchanged but reduced test ECE from 0.0497 to 0.0133, making the probabilities much more trustworthy.",
      "On top of that, we added a first uncertainty quantification stage with MC Dropout. Predictive entropy is currently the strongest UQ score and it aligns well with future model errors, although selective three-state triage is not yet robust on unseen patients.",
    ];
    addBullets(slide, speech, 0.98, 2.12, 8.35, 11.3, COLORS.body, 0.6);
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.78,
      y: 1.95,
      w: 2.45,
      h: 3.62,
      rectRadius: 0.08,
      fill: { color: COLORS.blueFill },
      line: { color: COLORS.blue, pt: 1.2 },
    });
    slide.addText("One-line version", {
      x: 10.06,
      y: 2.22,
      w: 1.9,
      h: 0.18,
      fontFace: "Aptos Display",
      fontSize: 15,
      bold: true,
      color: COLORS.ink,
      align: "center",
      margin: 0,
    });
    slide.addText(
      "Under a strict patient-level setting, we now have a calibrated seizure prediction model and a first UQ layer that is useful for error awareness; Deep Ensemble is the next step for stronger uncertainty and triage.",
      {
        x: 10.0,
        y: 2.72,
        w: 1.95,
        h: 1.88,
        fontFace: "Aptos",
        fontSize: 11.0,
        color: COLORS.ink,
        bold: true,
        align: "center",
        valign: "mid",
        margin: 0,
      }
    );
    addFooter(slide, 12, "Team Update Script");
  }

  // Slide 13
  {
    const slide = pptx.addSlide();
    addHeader(
      slide,
      "12. Current Limitations and Next Steps",
      "Being explicit about what is not finished yet makes the current result more credible."
    );
    addPanel(slide, 0.75, 1.55, 5.9, 4.75);
    slide.addText("Current limitations", {
      x: 1.02,
      y: 1.84,
      w: 2.0,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "We still rely on a single patient-level split, so results can vary depending on which validation patients are chosen.",
        "There are only 24 independent patients and about 6% positive windows, which makes this a rare-event prediction task.",
        "MC Dropout now gives useful error-aware uncertainty, but the current triage rule does not yet form a stable third class on unseen patients.",
        "We avoided repeated test-set tuning, which keeps the test result cleaner but also means multi-seed and cross-validation are still worth adding.",
      ],
      1.02,
      2.2,
      5.0,
      11.2,
      COLORS.body,
      0.6
    );

    addPanel(slide, 6.9, 1.55, 5.65, 4.75);
    slide.addText("Next steps", {
      x: 7.16,
      y: 1.84,
      w: 1.7,
      h: 0.2,
      fontFace: "Aptos Display",
      fontSize: 16,
      bold: true,
      color: COLORS.ink,
      margin: 0,
    });
    addBullets(
      slide,
      [
        "Treat the tuned calibrated CNN+LSTM as the current main model for reporting and discussion.",
        "Push the new UQ code and documentation so the full team can inspect the error-detection stage.",
        "Train a Deep Ensemble next, then revisit three-state triage using stronger uncertainty estimates.",
        "If resources allow, prioritize more independent patients over merely creating denser windows from the same patients.",
      ],
      7.16,
      2.2,
      4.8,
      11.2,
      COLORS.body,
      0.6
    );
    slide.addText(
      "Recommended closing line: we already have a credible and extensible baseline plus a first useful UQ layer, not just a single attractive number.",
      {
        x: 0.98,
        y: 6.55,
        w: 11.0,
        h: 0.24,
        fontFace: "Aptos",
        fontSize: 12,
        color: COLORS.teal,
        bold: true,
        margin: 0,
      }
    );
    addFooter(slide, 13, "Limitations & Next Steps");
  }
}

createSlides();

for (const slide of pptx._slides) {
  warnIfSlideHasOverlaps(slide, pptx);
  warnIfSlideElementsOutOfBounds(slide, pptx);
}

const outPath = path.join(__dirname, "CHB-MIT_Project_Report_EN.pptx");
pptx.writeFile({ fileName: outPath });
