// Renders a photograph as animated ASCII glyph art on a 2D canvas.
// Used by the page-top sky and the footer band. Client-only: instantiate
// inside effects, never during render.
//
// Pipeline per frame: the artwork is sampled into a cols x rows grid. Each
// cell gets a glyph chosen from luminance (darkening curve, sparse floor),
// Sobel edge direction on a box-blurred luminance field, and sparkle
// overrides. Glyphs are painted white from an atlas, then tinted per cell
// with a processed artwork color via a source-in composite, so every glyph
// carries its own cell's real color (saturation boost + lift in dark mode,
// clamped-lightness HSL in light mode).

export type SkyThemeName = "dark" | "light";

const RAMP = " .'`:-~=+*x%#";
const DIR_GLYPHS = ["-", "\\", "|", "/"];
const GLYPHS = [...new Set([...RAMP, ...DIR_GLYPHS])].filter((glyph) => glyph !== " ");
const SLOT_PLUS = GLYPHS.indexOf("+");
const SLOT_DOT = GLYPHS.indexOf(".");
const RAMP_SLOTS = [...RAMP].map((glyph) => (glyph === " " ? -1 : GLYPHS.indexOf(glyph)));
const DIR_SLOTS = DIR_GLYPHS.map((glyph) => GLYPHS.indexOf(glyph));

const TWINKLE_COLOR: Record<SkyThemeName, string> = {
  dark: "#fff7ea",
  light: "#6d4fc4",
};

const FONT_CSS_PX = 10;
const LINE_CSS_PX = 11;
const LUMA_GAMMA = 1.45;
const LUMA_FLOOR = 0.14;
const EDGE_THRESHOLD = 0.35;
const EDGE_LUMA_MIN = 0.18;
const STAR_LUMA_MIN = 0.82;
const LUT_SIZE = 32;

const DARK_SATURATION = 1.5;
const LIGHT_SATURATION = 1.0;
const LIGHT_L_MIN = 0.32;
const LIGHT_L_MAX = 0.58;
const LIGHT_HUE_ANCHOR: readonly [number, number, number] = [123, 92, 192];
const LIGHT_HUE_MIX = 0.2;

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
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

// Dark theme: strong saturation boost around the channel mean so the
// artwork's gold hair, lilac wings and pink accents stay vivid on the
// near-black page background.
function processDarkChannel(r: number, g: number, b: number, out: Uint8Array, offset: number): void {
  const mean = (r + g + b) / 3;
  out[offset] = clampByte(mean + (r - mean) * DARK_SATURATION);
  out[offset + 1] = clampByte(mean + (g - mean) * DARK_SATURATION);
  out[offset + 2] = clampByte(mean + (b - mean) * DARK_SATURATION);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue(h + 1 / 3) * 255),
    Math.round(hue(h) * 255),
    Math.round(hue(h - 1 / 3) * 255),
  ];
}

// Light theme: keep the source saturation, clamp lightness into a readable
// band on white, then pull hues toward the artwork's violet family so no
// stray rainbow colors appear.
function processLightChannel(r: number, g: number, b: number, out: Uint8Array, offset: number): void {
  const [h, s, l] = rgbToHsl(r, g, b);
  const nl = Math.min(LIGHT_L_MAX, Math.max(LIGHT_L_MIN, l));
  const ns = Math.min(1, s * LIGHT_SATURATION);
  const [nr, ng, nb] = hslToRgb(h, ns, nl);
  out[offset] = Math.round(nr * (1 - LIGHT_HUE_MIX) + LIGHT_HUE_ANCHOR[0] * LIGHT_HUE_MIX);
  out[offset + 1] = Math.round(ng * (1 - LIGHT_HUE_MIX) + LIGHT_HUE_ANCHOR[1] * LIGHT_HUE_MIX);
  out[offset + 2] = Math.round(nb * (1 - LIGHT_HUE_MIX) + LIGHT_HUE_ANCHOR[2] * LIGHT_HUE_MIX);
}

function buildColorLut(theme: SkyThemeName): Uint8Array {
  const lut = new Uint8Array(LUT_SIZE * LUT_SIZE * LUT_SIZE * 3);
  const process = theme === "light" ? processLightChannel : processDarkChannel;
  for (let ri = 0; ri < LUT_SIZE; ri++) {
    for (let gi = 0; gi < LUT_SIZE; gi++) {
      for (let bi = 0; bi < LUT_SIZE; bi++) {
        const offset = ((ri << 10) | (gi << 5) | bi) * 3;
        process(ri * 8 + 4, gi * 8 + 4, bi * 8 + 4, lut, offset);
      }
    }
  }
  return lut;
}

export class AsciiSkyRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly options: Required<Omit<AsciiSkyOptions, "imageSrc">> & { imageSrc: string };

  private image: HTMLImageElement | null = null;
  private theme: SkyThemeName = "dark";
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

  private colorLut: Uint8Array = buildColorLut("dark");
  private fontStack = "monospace";

  private lumRaw: Float32Array = new Float32Array(0);
  private lum: Float32Array = new Float32Array(0);
  private edge: Int8Array = new Int8Array(0);
  private star: Uint8Array = new Uint8Array(0);
  private sparklePhase: Float32Array = new Float32Array(0);
  private sparkleSpeed: Float32Array = new Float32Array(0);

  private lumaLut = new Float32Array(256);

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
    this.setThemeInternal(this.theme);
    this.ready = true;
  }

  get isReady(): boolean {
    return this.ready && this.image !== null;
  }

  setTheme(theme: SkyThemeName): void {
    this.setThemeInternal(theme);
    this.rebuildTwinkleAtlas();
  }

  private setThemeInternal(theme: SkyThemeName): void {
    this.theme = theme;
    this.colorLut = buildColorLut(theme);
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
    ctx.fillStyle = TWINKLE_COLOR[this.theme];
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

  renderFrame(timeSec: number): void {
    if (!this.isReady || this.cols === 0 || this.rows === 0) return;
    const { frame } = this.sampleAt(timeSec);
    if (frame.data.length === 0) return;
    this.blurLum();
    const lum = this.lum;

    const cols = this.cols;
    const rows = this.rows;
    const edge = this.edge;
    const star = this.star;
    edge.fill(-1);
    star.fill(0);

    for (let y = 1; y < rows - 1; y++) {
      const rowBase = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = rowBase + x;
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
        const mag = Math.sqrt(gx * gx + gy * gy) / 4;
        const v = lum[i];
        if (mag > EDGE_THRESHOLD && v > EDGE_LUMA_MIN) {
          const angle = Math.atan2(gy, gx) + Math.PI / 2;
          edge[i] = ((Math.round(angle / (Math.PI / 4)) % 4) + 4) % 4;
        }
        if (
          v > STAR_LUMA_MIN &&
          v > lum[i - 1] + 0.05 &&
          v > lum[i + 1] + 0.05 &&
          v > lum[i - cols] + 0.05 &&
          v > lum[i + cols] + 0.05 &&
          v > lum[i - cols - 1] + 0.05 &&
          v > lum[i - cols + 1] + 0.05 &&
          v > lum[i + cols - 1] + 0.05 &&
          v > lum[i + cols + 1] + 0.05
        ) {
          star[i] = 1;
        }
      }
    }

    // Process the sampled colors per theme, then write them back so the
    // sample canvas doubles as the per-cell tint layer for source-in.
    const px = frame.data;
    const lut = this.colorLut;
    for (let i = 0, o = 0; i < cols * rows; i++, o += 4) {
      const li = (((px[o] >> 3) << 10) | ((px[o + 1] >> 3) << 5) | (px[o + 2] >> 3)) * 3;
      px[o] = lut[li];
      px[o + 1] = lut[li + 1];
      px[o + 2] = lut[li + 2];
      px[o + 3] = 255;
    }
    const sctx = this.sampleCtx;
    if (sctx) sctx.putImageData(frame, 0, 0);

    const ctx = this.ctx;
    const atlas = this.atlas;
    const twinkleAtlas = this.twinkleAtlas;
    if (!atlas || !twinkleAtlas) return;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const adv = this.advDev;
    const lh = this.lhDev;
    const tileW = this.tileW;
    const tileH = this.tileH;
    const sparklePhase = this.sparklePhase;
    const sparkleSpeed = this.sparkleSpeed;

    // Twinkle cells are collected and painted in the accent color after the
    // tint pass; every other glyph is painted white here.
    const twinkles: number[] = [];

    for (let y = 0; y < rows; y++) {
      const dy = y * lh;
      const rowBase = y * cols;
      for (let x = 0; x < cols; x++) {
        const i = rowBase + x;
        let slot = -1;

        const phase = sparklePhase[i];
        if (phase >= 0) {
          const pulse = Math.pow(0.5 + 0.5 * Math.sin(timeSec * sparkleSpeed[i] + phase), 3);
          if (pulse > 0.1) {
            twinkles.push(i);
            continue;
          }
        }

        if (star[i]) {
          slot = ((x * 31 + y * 17) & 3) === 0 ? SLOT_DOT : SLOT_PLUS;
        } else if (edge[i] >= 0) {
          slot = DIR_SLOTS[edge[i]];
        } else {
          const v = lum[i];
          if (v >= LUMA_FLOOR) {
            const d = Math.pow((v - LUMA_FLOOR) / (1 - LUMA_FLOOR), LUMA_GAMMA);
            const rampIndex = Math.min(RAMP_SLOTS.length - 1, Math.floor(d * RAMP_SLOTS.length));
            slot = RAMP_SLOTS[rampIndex];
          }
        }
        if (slot < 0 || slot >= GLYPHS.length) continue;

        ctx.drawImage(atlas, slot * tileW, 0, tileW, tileH, x * adv, dy, adv, lh);
      }
    }

    // Tint every glyph with its cell's processed artwork color.
    ctx.globalCompositeOperation = "source-in";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.sampleCanvas as HTMLCanvasElement, 0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = true;

    for (const i of twinkles) {
      const phase = sparklePhase[i];
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(timeSec * sparkleSpeed[i] + phase), 3);
      if (pulse <= 0.1) continue;
      const x = i % cols;
      const y = (i / cols) | 0;
      const tileIndex = pulse > 0.6 ? 1 : 0;
      ctx.drawImage(twinkleAtlas, tileIndex * tileW, 0, tileW, tileH, x * adv, y * lh, adv, lh);
    }
  }
}
