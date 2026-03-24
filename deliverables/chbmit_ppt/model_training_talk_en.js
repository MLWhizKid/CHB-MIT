const path = require("path");
const fs = require("fs");
const PptxGenJS = require("pptxgenjs");
const {
  warnIfSlideHasOverlaps,
  warnIfSlideElementsOutOfBounds,
} = require("./pptxgenjs_helpers/layout");

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "OpenAI Codex";
pptx.company = "OpenAI";
pptx.subject = "CHB-MIT Model and Training Talk";
pptx.title = "CHB-MIT Model and Training Talk";
pptx.lang = "en-US";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "en-US",
};

const W = 13.333;
const H = 7.5;
const M = 0.42;
const COLORS = {
  ink: "17324D",
  body: "334155",
  muted: "64748B",
  bg: "F6F4EF",
  panel: "FFFFFF",
  line: "D6DEE8",
  teal: "1F7A52",
  tealFill: "E8F6EE",
  blue: "1F6AA5",
  blueFill: "EAF3FB",
  amber: "C98B28",
  amberFill: "FFF4DE",
  red: "C84C3A",
  redFill: "FBEAEA",
  slateFill: "EEF2F7",
};

const assetsDir = path.join(__dirname, "assets");
const summary = JSON.parse(fs.readFileSync(path.join(assetsDir, "summary.json"), "utf8"));
const ensemble = JSON.parse(
  fs.readFileSync(
    path.join(
      __dirname,
      "..",
      "..",
      "runs",
      "deep_ensemble_seq6_stride2_v2",
      "ensemble_uq",
      "ensemble_metrics.json"
    ),
    "utf8"
  )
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
}

function addHeader(slide, title, subtitle) {
  addBackground(slide);
  slide.addText(title, {
    x: M,
    y: 0.48,
    w: 10.8,
    h: 0.42,
    fontFace: "Aptos Display",
    fontSize: 25,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  slide.addText(subtitle, {
    x: M,
    y: 0.92,
    w: 11.8,
    h: 0.2,
    fontFace: "Aptos",
    fontSize: 10,
    color: COLORS.muted,
    margin: 0,
  });
}

function addFooter(slide, page) {
  slide.addShape(pptx.ShapeType.line, {
    x: M,
    y: H - 0.34,
    w: W - 2 * M,
    h: 0,
    line: { color: COLORS.line, pt: 1 },
  });
  slide.addText("CHB-MIT | Model & Training", {
    x: M,
    y: H - 0.28,
    w: 3.2,
    h: 0.12,
    fontFace: "Aptos",
    fontSize: 8,
    color: COLORS.muted,
    margin: 0,
  });
  slide.addText(String(page).padStart(2, "0"), {
    x: W - M - 0.35,
    y: H - 0.3,
    w: 0.3,
    h: 0.12,
    fontFace: "Aptos",
    fontSize: 9,
    color: COLORS.muted,
    align: "right",
    margin: 0,
  });
}

function panel(slide, x, y, w, h, fill = COLORS.panel) {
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

function bulletList(slide, x, y, w, items, color = COLORS.body, gap = 0.43, size = 13.2) {
  let yy = y;
  items.forEach((item) => {
    slide.addShape(pptx.ShapeType.ellipse, {
      x,
      y: yy + 0.07,
      w: 0.08,
      h: 0.08,
      line: { color: COLORS.teal, pt: 0.5 },
      fill: { color: COLORS.teal },
    });
    slide.addText(item, {
      x: x + 0.14,
      y: yy,
      w,
      h: 0.28,
      fontFace: "Aptos",
      fontSize: size,
      color,
      margin: 0,
      breakLine: false,
    });
    yy += gap;
  });
}

function statCard(slide, x, y, w, label, value, fill, color = COLORS.ink) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h: 0.72,
    rectRadius: 0.08,
    line: { color: fill, pt: 1 },
    fill: { color: fill },
  });
  slide.addText(label, {
    x: x + 0.12,
    y: y + 0.09,
    w: w - 0.24,
    h: 0.14,
    fontFace: "Aptos",
    fontSize: 8.5,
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

function flowBox(slide, x, y, w, h, title, subtitle, fill, titleColor = COLORS.ink) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    line: { color: fill, pt: 1 },
    fill: { color: fill },
  });
  slide.addText(title, {
    x: x + 0.14,
    y: y + 0.12,
    w: w - 0.28,
    h: 0.24,
    fontFace: "Aptos Display",
    fontSize: 15,
    bold: true,
    color: titleColor,
    margin: 0,
    align: "center",
  });
  slide.addText(subtitle, {
    x: x + 0.16,
    y: y + 0.46,
    w: w - 0.32,
    h: 0.44,
    fontFace: "Aptos",
    fontSize: 9.5,
    color: COLORS.body,
    margin: 0,
    align: "center",
    valign: "mid",
  });
}

function addTableRow(slide, y, cells) {
  const xs = [0.58, 4.15, 7.0, 8.45, 9.9, 11.05];
  const ws = [3.45, 2.65, 1.25, 1.25, 1.05, 1.72];
  cells.forEach((cell, i) => {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: xs[i],
      y,
      w: ws[i],
      h: 0.52,
      rectRadius: 0.04,
      line: { color: COLORS.line, pt: 0.6 },
      fill: { color: cell.fill || COLORS.panel },
    });
    slide.addText(cell.text, {
      x: xs[i] + 0.08,
      y: y + 0.11,
      w: ws[i] - 0.16,
      h: 0.2,
      fontFace: cell.header ? "Aptos Display" : "Aptos",
      fontSize: cell.header ? 10.5 : 10.5,
      bold: !!cell.header || !!cell.bold,
      color: cell.color || COLORS.body,
      margin: 0,
      align: cell.align || (i === 0 ? "left" : "center"),
    });
  });
}

function addSlide1() {
  const slide = pptx.addSlide();
  addHeader(
    slide,
    "Model Design: Why CNN + LSTM Was the Right Choice",
    "My role focused on model architecture and the training pipeline for future seizure-risk prediction."
  );

  statCard(
    slide,
    0.62,
    1.22,
    1.42,
    "Input",
    "18 x 30s",
    COLORS.blueFill
  );
  statCard(
    slide,
    2.12,
    1.22,
    1.42,
    "Context",
    "6 windows",
    COLORS.tealFill
  );
  statCard(
    slide,
    3.62,
    1.22,
    1.42,
    "Forecast",
    "30 min",
    COLORS.amberFill
  );

  panel(slide, 0.58, 2.1, 3.45, 4.55);
  slide.addText("Design rationale", {
    x: 0.8,
    y: 2.34,
    w: 2.2,
    h: 0.22,
    fontFace: "Aptos Display",
    fontSize: 18,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  bulletList(slide, 0.82, 2.76, 2.9, [
    "We model future risk, not seizure detection: labels mark preictal windows before onset.",
    "A 1D CNN extracts local EEG morphology from each 30 s window.",
    "An LSTM then integrates 3 minutes of temporal context across consecutive windows.",
    "The final head outputs a probability, which we later calibrate instead of forcing a hard label.",
  ]);

  panel(slide, 4.28, 2.1, 8.45, 4.55);
  slide.addText("Architecture flow", {
    x: 4.5,
    y: 2.34,
    w: 2.4,
    h: 0.22,
    fontFace: "Aptos Display",
    fontSize: 18,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });

  flowBox(
    slide,
    4.56,
    3.0,
    1.78,
    1.25,
    "Input sequence",
    "6 consecutive windows\n18 channels, 256 Hz",
    COLORS.slateFill
  );
  slide.addShape(pptx.ShapeType.chevron, {
    x: 6.45,
    y: 3.37,
    w: 0.42,
    h: 0.48,
    line: { color: COLORS.line, pt: 0.5 },
    fill: { color: COLORS.line },
  });
  flowBox(
    slide,
    6.98,
    3.0,
    1.78,
    1.25,
    "1D CNN encoder",
    "Learns waveform and spectral\npatterns per window",
    COLORS.blueFill
  );
  slide.addShape(pptx.ShapeType.chevron, {
    x: 8.87,
    y: 3.37,
    w: 0.42,
    h: 0.48,
    line: { color: COLORS.line, pt: 0.5 },
    fill: { color: COLORS.line },
  });
  flowBox(
    slide,
    9.4,
    3.0,
    1.65,
    1.25,
    "LSTM",
    "Models temporal progression\nacross windows",
    COLORS.tealFill
  );
  slide.addShape(pptx.ShapeType.chevron, {
    x: 11.12,
    y: 3.37,
    w: 0.42,
    h: 0.48,
    line: { color: COLORS.line, pt: 0.5 },
    fill: { color: COLORS.line },
  });
  flowBox(
    slide,
    11.62,
    3.0,
    0.82,
    1.25,
    "p(y=1)",
    "Calibrated future-risk\nprobability",
    COLORS.amberFill
  );

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 4.58,
    y: 4.86,
    w: 7.65,
    h: 1.16,
    rectRadius: 0.06,
    line: { color: COLORS.teal, pt: 1 },
    fill: { color: COLORS.tealFill },
  });
  slide.addText("Final design decision", {
    x: 4.78,
    y: 5.08,
    w: 1.95,
    h: 0.18,
    fontFace: "Aptos Display",
    fontSize: 14,
    bold: true,
    color: COLORS.teal,
    margin: 0,
  });
  slide.addText(
    "Use the tuned CNN + LSTM as the main model: it captures temporal evolution better than a pure CNN, while remaining trainable on our GPU and dataset size.",
    {
      x: 4.78,
      y: 5.35,
      w: 7.1,
      h: 0.42,
      fontFace: "Aptos",
      fontSize: 12.2,
      color: COLORS.body,
      margin: 0,
    }
  );

  addFooter(slide, 1);
  warnIfSlideHasOverlaps(slide, pptx);
  warnIfSlideElementsOutOfBounds(slide, pptx);
}

function addSlide2() {
  const slide = pptx.addSlide();
  addHeader(
    slide,
    "Training Strategy: What Worked, What Failed, and What We Selected",
    "I focused on solving split bias, class imbalance, and probability reliability rather than only chasing a bigger model."
  );

  panel(slide, 0.58, 1.22, 3.7, 5.88);
  slide.addText("Training decisions", {
    x: 0.82,
    y: 1.48,
    w: 2.5,
    h: 0.22,
    fontFace: "Aptos Display",
    fontSize: 18,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  bulletList(slide, 0.84, 1.93, 3.02, [
    "Fixed the original patient split because train and validation had different positive ratios.",
    "Trained on the real class distribution with pos_weight instead of synthetic balancing.",
    "Used early stopping, LR scheduling, memmap loading, and W&B monitoring for stable GPU training.",
    "Compared CNN, CNN+LSTM, and Deep Ensemble rather than assuming the biggest model was best.",
    "Calibrated probabilities after training: test ECE improved from 0.0497 to 0.0133.",
  ], COLORS.body, 0.49, 12.2);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.82,
    y: 5.68,
    w: 3.16,
    h: 1.02,
    rectRadius: 0.06,
    line: { color: COLORS.amber, pt: 1 },
    fill: { color: COLORS.amberFill },
  });
  slide.addText("Key technical insight", {
    x: 1.0,
    y: 5.9,
    w: 1.7,
    h: 0.16,
    fontFace: "Aptos Display",
    fontSize: 13,
    bold: true,
    color: COLORS.amber,
    margin: 0,
  });
  slide.addText(
    "The highest score did not come from the most complex pipeline. A well-tuned, calibrated CNN + LSTM generalized best.",
    {
      x: 1.0,
      y: 6.16,
      w: 2.72,
      h: 0.32,
      fontFace: "Aptos",
      fontSize: 10.7,
      color: COLORS.body,
      margin: 0,
    }
  );

  panel(slide, 4.48, 1.22, 8.28, 5.88);
  slide.addText("Held-out test comparison", {
    x: 4.72,
    y: 1.48,
    w: 2.8,
    h: 0.22,
    fontFace: "Aptos Display",
    fontSize: 18,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });

  addTableRow(slide, 2.02, [
    { text: "Model", header: true, fill: COLORS.slateFill, color: COLORS.ink },
    { text: "Test AUROC", header: true, fill: COLORS.slateFill, color: COLORS.ink },
    { text: "AUPRC", header: true, fill: COLORS.slateFill, color: COLORS.ink },
    { text: "F1", header: true, fill: COLORS.slateFill, color: COLORS.ink },
    { text: "ECE", header: true, fill: COLORS.slateFill, color: COLORS.ink },
    { text: "Reading", header: true, fill: COLORS.slateFill, color: COLORS.ink },
  ]);

  addTableRow(slide, 2.62, [
    { text: "1D CNN baseline", fill: COLORS.panel },
    { text: "0.701", fill: COLORS.panel },
    { text: "0.118", fill: COLORS.panel },
    { text: "0.070", fill: COLORS.redFill, color: COLORS.red, bold: true },
    { text: "-", fill: COLORS.panel },
    { text: "Stable baseline", fill: COLORS.panel },
  ]);

  addTableRow(slide, 3.2, [
    { text: "CNN + LSTM (seq10)", fill: COLORS.panel },
    { text: "0.748", fill: COLORS.panel },
    { text: "0.123", fill: COLORS.panel },
    { text: "0.172", fill: COLORS.panel },
    { text: "-", fill: COLORS.panel },
    { text: "More temporal context", fill: COLORS.panel },
  ]);

  addTableRow(slide, 3.78, [
    { text: "Tuned CNN + LSTM", fill: COLORS.tealFill, color: COLORS.ink, bold: true },
    { text: "0.797", fill: COLORS.tealFill, color: COLORS.teal, bold: true },
    { text: "0.189", fill: COLORS.tealFill, color: COLORS.teal, bold: true },
    { text: "0.189", fill: COLORS.tealFill, color: COLORS.teal, bold: true },
    { text: "0.013", fill: COLORS.tealFill, color: COLORS.teal, bold: true },
    { text: "Selected final model", fill: COLORS.tealFill, color: COLORS.teal, bold: true },
  ]);

  addTableRow(slide, 4.36, [
    { text: "Deep Ensemble", fill: COLORS.redFill },
    { text: "0.787", fill: COLORS.redFill, color: COLORS.red },
    { text: "0.167", fill: COLORS.redFill, color: COLORS.red },
    { text: "0.020", fill: COLORS.redFill, color: COLORS.red, bold: true },
    { text: "-", fill: COLORS.redFill },
    { text: "Explored, not retained", fill: COLORS.redFill, color: COLORS.red, bold: true },
  ]);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 4.72,
    y: 5.16,
    w: 7.6,
    h: 1.02,
    rectRadius: 0.06,
    line: { color: COLORS.blue, pt: 1 },
    fill: { color: COLORS.blueFill },
  });
  slide.addText("What I would say out loud", {
    x: 4.94,
    y: 5.36,
    w: 2.2,
    h: 0.16,
    fontFace: "Aptos Display",
    fontSize: 13,
    bold: true,
    color: COLORS.blue,
    margin: 0,
  });
  slide.addText(
    "We trained and compared multiple candidates, including a Deep Ensemble. The best final choice was still the tuned, calibrated CNN + LSTM because it achieved the strongest held-out balance of ranking quality, F1, and probability reliability.",
    {
      x: 4.94,
      y: 5.63,
      w: 7.0,
      h: 0.32,
      fontFace: "Aptos",
      fontSize: 11.1,
      color: COLORS.body,
      margin: 0,
    }
  );

  addFooter(slide, 2);
  warnIfSlideHasOverlaps(slide, pptx);
  warnIfSlideElementsOutOfBounds(slide, pptx);
}

addSlide1();
addSlide2();

const outPath = path.join(__dirname, "Model_Training_Talk_EN.pptx");
pptx.writeFile({ fileName: outPath });

