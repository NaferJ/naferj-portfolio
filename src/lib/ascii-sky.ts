// Renders a photograph as animated ASCII glyph art on a 2D canvas.
// Used by the page-top sky and the footer band. Client-only: instantiate
// inside effects, never during render.
//
// Pipeline per frame: the artwork is sampled into a cols x rows grid. Each
// cell gets a glyph chosen from luminance (darkening curve, sparse floor),
// Sobel edge direction on a box-blurred luminance field, and sparkle
// overrides. Glyphs are painted white from an atlas, then tinted per cell
// with the sampled artwork color via a source-in composite. The light
// palette lifts the deepest shadows while retaining the artwork highlights.

const RAMP = " .'`:-~=+*x%#";
const DIR_GLYPHS = ["-", "\\", "|", "/"];
const GLYPHS = [...new Set([...RAMP, ...DIR_GLYPHS])].filter((glyph) => glyph !== " ");
const SLOT_PLUS = GLYPHS.indexOf("+");
const SLOT_DOT = GLYPHS.indexOf(".");
const RAMP_SLOTS = [...RAMP].map((glyph) => (glyph === " " ? -1 : GLYPHS.indexOf(glyph)));
const DIR_SLOTS = DIR_GLYPHS.map((glyph) => GLYPHS.indexOf(glyph));

const TWINKLE_COLOR = "#fff7ea";

const FONT_CSS_PX = 10;
const LINE_CSS_PX = 11;
const LUMA_GAMMA = 1.45;
const LUMA_FLOOR = 0.14;
const EDGE_THRESHOLD = 0.35;
const EDGE_LUMA_MIN = 0.18;
const STAR_LUMA_MIN = 0.82;
const LUT_SIZE = 32;

const SATURATION = 1.5;

const DEFAULT_DRIFT = { panX: 0.02, panY: 0.013, zoom: 0.02, periodX: 47, periodY: 61, periodZoom: 53 };

export type AsciiSkyOptions = {
  imageSrc?: string;
  focusX?: number;
  focusY?: number;
  zoom?: number;
  drift?: boolean;
  driftScale?: number;
};

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadSkyImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Unable to load ${src}`));
    };
    image.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function waitForFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.race([
    document.fonts.ready.then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 1500)),
  ]);
}

function monoFontStack(): string {
  if (typeof document === "undefined") return "monospace";
  const value = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim();
  return value.length > 0 ? value : "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, value));
}

function tintCell(r: number, g: number, b: number, out: Uint8Array, offset: number): void {
  const mean = (r + g + b) / 3;
  out[offset] = clampByte(mean + (r - mean) * SATURATION);
  out[offset + 1] = clampByte(mean + (g - mean) * SATURATION);
  out[offset + 2] = clampByte(mean + (b - mean) * SATURATION);
}

function buildColorLut(): Uint8Array {
  const lut = new Uint8Array(LUT_SIZE * LUT_SIZE * LUT_SIZE * 3);
  for (let ri = 0; ri < LUT_SIZE; ri++) {
    for (let gi = 0; gi < LUT_SIZE; gi++) {
      for (let bi = 0; bi < LUT_SIZE; bi++) {
        const offset = ((ri << 10) | (gi << 5) | bi) * 3;
        tintCell(ri * 8 + 4, gi * 8 + 4, bi * 8 + 4, lut, offset);
      }
    }
  }
  return lut;
}

const COLOR_LUT = buildColorLut();

function buildLightPalette(): Uint8Array {
  const colors = COLOR_LUT.slice();
  for (let i = 0; i < colors.length; i += 3) {
    const r = colors[i];
    const g = colors[i + 1];
    const b = colors[i + 2];
    const brightest = Math.max(r, g, b);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // Fade the lift out of the midtones. The peak-channel limit protects
    // saturated accents that have low luminance despite their vivid color.
    const shadow = Math.max(0, Math.min(1, (130 - luma) / 60, (172 - brightest) / 48));
    const lift = Math.round(30 * shadow);
    colors[i] = r + lift;
    colors[i + 1] = g + lift;
    colors[i + 2] = b + lift;
  }
  return colors;
}

const LIGHT_COLOR_LUT = buildLightPalette();

export class AsciiSkyRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly options: Required<Omit<AsciiSkyOptions, "imageSrc">> & { imageSrc: string };

  private image: HTMLImageElement | null = null;
  private ready = false;

  private dpr = 1;
  private cols = 0;
  private rows = 0;
  private advDev = 1;
  private lhDev = 1;
  private tileW = 1;
  private tileH = 1;
  private fontPx = 1;

  private sampleCanvas: HTMLCanvasElement | null = null;
  private sampleCtx: CanvasRenderingContext2D | null = null;
  private measureCtx: CanvasRenderingContext2D | null = null;
  private atlas: HTMLCanvasElement | null = null;
  private atlasCtx: CanvasRenderingContext2D | null = null;
  private twinkleAtlas: HTMLCanvasElement | null = null;
  private twinkleCtx: CanvasRenderingContext2D | null = null;

  private fontStack = "monospace";

  private lumRaw: Float32Array = new Float32Array(0);
  private lum: Float32Array = new Float32Array(0);
  private edge: Int8Array = new Int8Array(0);
  private star: Uint8Array = new Uint8Array(0);
  private sparklePhase: Float32Array = new Float32Array(0);
  private sparkleSpeed: Float32Array = new Float32Array(0);

  private readonly lumaLut = new Float32Array(256);

  constructor(canvas: HTMLCanvasElement, options: AsciiSkyOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
    this.options = {
      imageSrc: options.imageSrc ?? "/hero/sky.jpg",
      focusX: options.focusX ?? 0.62,
      focusY: options.focusY ?? 0.34,
      zoom: options.zoom ?? 1.07,
      drift: options.drift ?? true,
      driftScale: options.driftScale ?? 1,
    };
    for (let i = 0; i < 256; i++) {
      this.lumaLut[i] = i / 255;
    }
  }

  async init(): Promise<void> {
    const [image] = await Promise.all([loadSkyImage(this.options.imageSrc), waitForFonts()]);
    this.image = image;
    this.fontStack = monoFontStack();
    this.measureCtx = document.createElement("canvas").getContext("2d");
    this.ready = true;
  }

  get isReady(): boolean {
    return this.ready && this.image !== null;
  }

  resize(cssWidth: number, cssHeight: number): void {
    if (!this.ready) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(cssWidth * dpr));
    const height = Math.max(1, Math.round(cssHeight * dpr));
    this.dpr = dpr;
    this.canvas.width = width;
    this.canvas.height = height;

    this.fontPx = Math.max(8, Math.round(FONT_CSS_PX * dpr));
    this.lhDev = Math.max(6, Math.round(LINE_CSS_PX * dpr));
    this.advDev = this.measureAdvance();
    this.tileW = this.advDev;
    this.tileH = this.lhDev;

    this.cols = Math.max(1, Math.ceil(width / this.advDev));
    this.rows = Math.max(1, Math.ceil(height / this.lhDev));

    if (!this.sampleCanvas) {
      this.sampleCanvas = document.createElement("canvas");
      this.sampleCtx = this.sampleCanvas.getContext("2d", { willReadFrequently: true });
    }
    this.sampleCanvas.width = this.cols;
    this.sampleCanvas.height = this.rows;

    this.lumRaw = new Float32Array(this.cols * this.rows);
    this.lum = new Float32Array(this.cols * this.rows);
    this.edge = new Int8Array(this.cols * this.rows);
    this.star = new Uint8Array(this.cols * this.rows);
    this.sparklePhase = new Float32Array(this.cols * this.rows).fill(-1);
    this.sparkleSpeed = new Float32Array(this.cols * this.rows);

    this.rebuildAtlas();
    this.rebuildTwinkleAtlas();
    this.pickSparkles();
  }

  private measureAdvance(): number {
    const ctx = this.measureCtx;
    if (!ctx) return Math.max(3, Math.round(FONT_CSS_PX * 0.6 * this.dpr));
    ctx.font = `500 ${this.fontPx}px ${this.fontStack}`;
    const width = ctx.measureText("MMMMMMMM").width / 8;
    if (!Number.isFinite(width) || width <= 0) {
      return Math.max(3, Math.round(FONT_CSS_PX * 0.6 * this.dpr));
    }
    return Math.max(3, Math.round(width));
  }

  private glyphAtlasCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    if (!this.atlas) {
      this.atlas = document.createElement("canvas");
      this.atlasCtx = this.atlas.getContext("2d");
    }
    if (!this.atlasCtx) throw new Error("Atlas context unavailable");
    return { canvas: this.atlas, ctx: this.atlasCtx };
  }

  private rebuildAtlas(): void {
    if (!this.ready || this.cols === 0 || !this.measureCtx) return;
    const { canvas, ctx } = this.glyphAtlasCanvas();
    const width = GLYPHS.length * this.tileW;
    const height = this.tileH;
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${this.fontPx}px ${this.fontStack}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    const baseline = Math.round(this.tileH * 0.78);
    for (let glyphIndex = 0; glyphIndex < GLYPHS.length; glyphIndex++) {
      ctx.fillText(GLYPHS[glyphIndex], glyphIndex * this.tileW, baseline);
    }
  }

  private rebuildTwinkleAtlas(): void {
    if (!this.ready || this.cols === 0 || !this.measureCtx) return;
    if (!this.twinkleAtlas) {
      this.twinkleAtlas = document.createElement("canvas");
      this.twinkleCtx = this.twinkleAtlas.getContext("2d");
    }
    const ctx = this.twinkleCtx;
    if (!ctx) return;
    const width = 2 * this.tileW;
    const height = this.tileH;
    this.twinkleAtlas.width = width;
    this.twinkleAtlas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${this.fontPx}px ${this.fontStack}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = TWINKLE_COLOR;
    const baseline = Math.round(this.tileH * 0.78);
    ctx.fillText("+", 0, baseline);
    ctx.fillText("*", this.tileW, baseline);
  }

  private viewRect(timeSec: number): { sx: number; sy: number; sw: number; sh: number } {
    const image = this.image;
    if (!image) return { sx: 0, sy: 0, sw: 1, sh: 1 };
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;
    const canvasAspect = (this.cols * this.advDev) / (this.rows * this.lhDev);
    const imgAspect = imgW / imgH;
    let vw: number;
    let vh: number;
    if (canvasAspect >= imgAspect) {
      vw = 1;
      vh = imgAspect / canvasAspect;
    } else {
      vh = 1;
      vw = canvasAspect / imgAspect;
    }

    const drift = this.options.drift
      ? {
          panX: DEFAULT_DRIFT.panX * this.options.driftScale,
          panY: DEFAULT_DRIFT.panY * this.options.driftScale,
          zoom: DEFAULT_DRIFT.zoom * this.options.driftScale,
          periodX: DEFAULT_DRIFT.periodX,
          periodY: DEFAULT_DRIFT.periodY,
          periodZoom: DEFAULT_DRIFT.periodZoom,
        }
      : { panX: 0, panY: 0, zoom: 0, periodX: 1, periodY: 1, periodZoom: 1 };

    const zoom = this.options.zoom * (1 + drift.zoom * Math.sin((Math.PI * 2 * timeSec) / drift.periodZoom));
    vw = Math.min(1, vw / Math.max(1.01, zoom));
    vh = Math.min(1, vh / Math.max(1.01, zoom));

    const panX = drift.panX * Math.sin((Math.PI * 2 * timeSec) / drift.periodX);
    const panY = drift.panY * Math.sin((Math.PI * 2 * timeSec) / drift.periodY + 1.7);
    const cx = Math.min(Math.max(this.options.focusX + panX, vw / 2), 1 - vw / 2);
    const cy = Math.min(Math.max(this.options.focusY + panY, vh / 2), 1 - vh / 2);

    return {
      sx: (cx - vw / 2) * imgW,
      sy: (cy - vh / 2) * imgH,
      sw: vw * imgW,
      sh: vh * imgH,
    };
  }

  // Samples the artwork into the cols x rows grid and returns the frame
  // ImageData plus per-cell raw luminance (0..1).
  private sampleAt(timeSec: number): { frame: ImageData; lum: Float32Array } {
    const image = this.image;
    const sctx = this.sampleCtx;
    if (!image || !sctx || this.cols === 0) {
      return { frame: new ImageData(1, 1), lum: this.lumRaw };
    }
    const rect = this.viewRect(timeSec);
    sctx.drawImage(image, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, this.cols, this.rows);
    const frame = sctx.getImageData(0, 0, this.cols, this.rows);
    const px = frame.data;
    const lum = this.lumRaw;
    for (let i = 0, o = 0; i < this.cols * this.rows; i++, o += 4) {
      lum[i] = this.lumaLut[Math.min(255, Math.max(0, Math.round(0.2126 * px[o] + 0.7152 * px[o + 1] + 0.0722 * px[o + 2])))];
    }
    return { frame, lum };
  }

  // 3x3 box blur of the raw luminance into this.lum, reducing JPEG noise so
  // density and edge detection see the artwork's real shapes.
  private blurLum(): void {
    const src = this.lumRaw;
    const dst = this.lum;
    const cols = this.cols;
    const rows = this.rows;
    for (let y = 0; y < rows; y++) {
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(rows - 1, y + 1);
      for (let x = 0; x < cols; x++) {
        const x0 = Math.max(0, x - 1);
        const x1 = Math.min(cols - 1, x + 1);
        let sum = 0;
        let count = 0;
        for (let yy = y0; yy <= y1; yy++) {
          const rowBase = yy * cols;
          for (let xx = x0; xx <= x1; xx++) {
            sum += src[rowBase + xx];
            count++;
          }
        }
        dst[y * cols + x] = sum / count;
      }
    }
  }

  private pickSparkles(): void {
    const count = this.cols * this.rows;
    this.sparklePhase.fill(-1);
    if (count === 0 || !this.ready) return;
    const { lum } = this.sampleAt(0);
    const candidates: number[] = [];
    for (let i = 0; i < count; i++) {
      if (lum[i] > 0.8) candidates.push(i);
    }
    const wanted = Math.min(76, Math.max(36, Math.round(count / 230)));
    const picked = Math.min(wanted, candidates.length);
    for (let k = 0; k < picked; k++) {
      const j = k + Math.floor(Math.random() * (candidates.length - k));
      const temp = candidates[k];
      candidates[k] = candidates[j];
      candidates[j] = temp;
      const index = candidates[k];
      this.sparklePhase[index] = Math.random() * Math.PI * 2;
      this.sparkleSpeed[index] = 0.7 + Math.random() * 0.9;
    }
  }

  private detectEdgesAndStars(): void {
    const cols = this.cols;
    const rows = this.rows;
    const lum = this.lum;
    this.edge.fill(-1);
    this.star.fill(0);

    for (let y = 1; y < rows - 1; y++) {
      const rowBase = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        this.classifyCell(rowBase + x, cols, lum);
      }
    }
  }

  private classifyCell(i: number, cols: number, lum: Float32Array): void {
    const tl = lum[i - cols - 1];
    const tc = lum[i - cols];
    const tr = lum[i - cols + 1];
    const ml = lum[i - 1];
    const mr = lum[i + 1];
    const bl = lum[i + cols - 1];
    const bc = lum[i + cols];
    const br = lum[i + cols + 1];
    const gx = tr + 2 * mr + br - (tl + 2 * ml + bl);
    const gy = bl + 2 * bc + br - (tl + 2 * tc + tr);
    const mag = Math.hypot(gx, gy) / 4;

    if (mag > EDGE_THRESHOLD && lum[i] > EDGE_LUMA_MIN) {
      const angle = Math.atan2(gy, gx) + Math.PI / 2;
      this.edge[i] = ((Math.round(angle / (Math.PI / 4)) % 4) + 4) % 4;
    }
    if (this.isStarCell(i, cols, lum)) {
      this.star[i] = 1;
    }
  }

  private isStarCell(i: number, cols: number, lum: Float32Array): boolean {
    const v = lum[i];
    return (
      v > STAR_LUMA_MIN &&
      v > lum[i - 1] + 0.05 &&
      v > lum[i + 1] + 0.05 &&
      v > lum[i - cols] + 0.05 &&
      v > lum[i + cols] + 0.05 &&
      v > lum[i - cols - 1] + 0.05 &&
      v > lum[i - cols + 1] + 0.05 &&
      v > lum[i + cols - 1] + 0.05 &&
      v > lum[i + cols + 1] + 0.05
    );
  }

  // Process the sampled colors, then write them back so the
  // sample canvas doubles as the per-cell tint layer for source-in.
  private applyTint(frame: ImageData, light: boolean): void {
    const px = frame.data;
    const lut = light ? LIGHT_COLOR_LUT : COLOR_LUT;
    for (let i = 0, o = 0; i < this.cols * this.rows; i++, o += 4) {
      const li = (((px[o] >> 3) << 10) | ((px[o + 1] >> 3) << 5) | (px[o + 2] >> 3)) * 3;
      px[o] = lut[li];
      px[o + 1] = lut[li + 1];
      px[o + 2] = lut[li + 2];
      px[o + 3] = 255;
    }
    if (this.sampleCtx) this.sampleCtx.putImageData(frame, 0, 0);
  }

  private sparklePulse(index: number, timeSec: number): number {
    const phase = this.sparklePhase[index];
    if (phase < 0) return 0;
    return Math.pow(0.5 + 0.5 * Math.sin(timeSec * this.sparkleSpeed[index] + phase), 3);
  }

  private glyphSlotForCell(index: number, x: number, y: number, lum: Float32Array): number {
    if (this.star[index]) {
      return ((x * 31 + y * 17) & 3) === 0 ? SLOT_DOT : SLOT_PLUS;
    }
    if (this.edge[index] >= 0) {
      return DIR_SLOTS[this.edge[index]];
    }

    const v = lum[index];
    if (v < LUMA_FLOOR) return -1;
    const d = Math.pow((v - LUMA_FLOOR) / (1 - LUMA_FLOOR), LUMA_GAMMA);
    const rampIndex = Math.min(RAMP_SLOTS.length - 1, Math.floor(d * RAMP_SLOTS.length));
    return RAMP_SLOTS[rampIndex];
  }

  // Twinkle cells are collected and painted in the accent color after the
  // tint pass; every other glyph is painted white here.
  private drawBaseGlyphs(timeSec: number, lum: Float32Array, twinkles: number[], atlas: HTMLCanvasElement): void {
    const ctx = this.ctx;
    const cols = this.cols;
    const rows = this.rows;
    const adv = this.advDev;
    const lh = this.lhDev;
    const tileW = this.tileW;
    const tileH = this.tileH;

    for (let y = 0; y < rows; y++) {
      const dy = y * lh;
      const rowBase = y * cols;
      for (let x = 0; x < cols; x++) {
        const i = rowBase + x;
        if (this.sparklePulse(i, timeSec) > 0.1) {
          twinkles.push(i);
          continue;
        }

        const slot = this.glyphSlotForCell(i, x, y, lum);
        if (slot < 0 || slot >= GLYPHS.length) continue;
        ctx.drawImage(atlas, slot * tileW, 0, tileW, tileH, x * adv, dy, adv, lh);
      }
    }
  }

  // Tint every glyph with its cell's processed artwork color.
  private compositeTint(): void {
    const sampleCanvas = this.sampleCanvas;
    if (!sampleCanvas) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = "source-in";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sampleCanvas, 0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = true;
  }

  private drawTwinkles(timeSec: number, twinkles: number[], twinkleAtlas: HTMLCanvasElement): void {
    const ctx = this.ctx;
    const cols = this.cols;
    const adv = this.advDev;
    const lh = this.lhDev;
    const tileW = this.tileW;
    const tileH = this.tileH;

    for (const i of twinkles) {
      const pulse = this.sparklePulse(i, timeSec);
      if (pulse <= 0.1) continue;
      const x = i % cols;
      const y = Math.trunc(i / cols);
      const tileIndex = pulse > 0.6 ? 1 : 0;
      ctx.drawImage(twinkleAtlas, tileIndex * tileW, 0, tileW, tileH, x * adv, y * lh, adv, lh);
    }
  }

  renderFrame(timeSec: number, light: boolean): void {
    if (!this.isReady || this.cols === 0 || this.rows === 0) return;
    const { frame } = this.sampleAt(timeSec);
    if (frame.data.length === 0) return;

    this.blurLum();
    this.detectEdgesAndStars();
    this.applyTint(frame, light);

    const atlas = this.atlas;
    const twinkleAtlas = this.twinkleAtlas;
    if (!atlas || !twinkleAtlas) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const twinkles: number[] = [];
    this.drawBaseGlyphs(timeSec, this.lum, twinkles, atlas);
    this.compositeTint();
    this.drawTwinkles(timeSec, twinkles, twinkleAtlas);
  }
}
