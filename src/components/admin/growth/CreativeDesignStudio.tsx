"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, Palette, Redo2, Save, Sparkles, Undo2 } from "lucide-react";

interface CreativeTemplate {
  id: string;
  slug: string;
  name: string;
  category: string;
  format_key: string;
  width: number;
  height: number;
  canvas_data: CanvasConfig;
  is_system: boolean;
}

interface CanvasConfig {
  bg: string;
  accent: string;
  gold: string;
  kicker: string;
  headline: string;
  subtext: string;
  footer: string;
  align?: "left" | "center";
  headlineSize?: number;
}

const DEFAULT_CONFIG: CanvasConfig = {
  bg: "#FAF7F2",
  accent: "#682D40",
  gold: "#C6A66B",
  kicker: "BEIBAC · ADAPTIVE FASHION",
  headline: "Fashion That Adapts To You.",
  subtext: "Designed for independence. Crafted with empathy in New Delhi.",
  footer: "beibac.in · @beibac.in",
  align: "left",
  headlineSize: 72,
};

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY + lineHeight;
}

export function CreativeDesignStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [templates, setTemplates] = useState<CreativeTemplate[]>([]);
  const [projectTitle, setProjectTitle] = useState("BEIBAC Editorial Graphic");
  const [formatKey, setFormatKey] = useState("IG_SQUARE");
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [config, setConfig] = useState<CanvasConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<CanvasConfig[]>([DEFAULT_CONFIG]);
  const [histIdx, setHistIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/growth/creatives")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.templates)) setTemplates(d.templates);
      })
      .catch(() => {});
  }, []);

  const updateConfig = (patch: Partial<CanvasConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    const sliced = history.slice(0, histIdx + 1);
    setHistory([...sliced, next]);
    setHistIdx(sliced.length);
  };

  const undo = () => {
    if (histIdx > 0) {
      setHistIdx(histIdx - 1);
      setConfig(history[histIdx - 1]);
    }
  };

  const redo = () => {
    if (histIdx < history.length - 1) {
      setHistIdx(histIdx + 1);
      setConfig(history[histIdx + 1]);
    }
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = config.bg;
    ctx.fillRect(0, 0, width, height);

    // Outer luxury editorial frame
    const pad = Math.round(width * 0.065);
    ctx.strokeStyle = config.gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(pad * 0.65, pad * 0.65, width - pad * 1.3, height - pad * 1.3);

    // Top golden thread accent line
    ctx.fillStyle = config.gold;
    ctx.fillRect(pad, pad + 18, 96, 4);

    // Brand Wordmark
    const isDarkBg = config.bg.toLowerCase() === "#682d40" || config.bg.toLowerCase() === "#1b1719" || config.bg.toLowerCase() === "#242424" || config.bg.toLowerCase() === "#3b5538";
    const textColor = isDarkBg ? "#FAF7F2" : "#1F1D1E";

    ctx.textAlign = config.align === "center" ? "center" : "left";
    const textX = config.align === "center" ? width / 2 : pad;
    const maxW = width - pad * 2;

    // Kicker
    ctx.fillStyle = isDarkBg ? "#DFC48E" : config.accent;
    ctx.font = `600 ${Math.round(width * 0.024)}px "Manrope", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(config.kicker.toUpperCase(), textX, pad + 72);

    // Headline (Playfair Display + Noto Sans Devanagari for crisp Hindi conjuncts/matras)
    const hSize = config.headlineSize || Math.round(width * 0.068);
    ctx.fillStyle = isDarkBg ? "#FAF7F2" : config.accent;
    ctx.font = `700 ${hSize}px "Playfair Display", "Noto Sans Devanagari", serif`;
    const afterHeadlineY = wrapText(ctx, config.headline, textX, Math.round(height * 0.36), maxW, Math.round(hSize * 1.24));

    // Subtext
    ctx.fillStyle = textColor;
    const subSize = Math.round(width * 0.03);
    ctx.font = `400 ${subSize}px "Manrope", "Noto Sans Devanagari", sans-serif`;
    wrapText(ctx, config.subtext, textX, afterHeadlineY + 32, maxW, Math.round(subSize * 1.55));

    // Footer bar
    ctx.strokeStyle = isDarkBg ? "rgba(250,247,242,0.25)" : "rgba(31,29,30,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, height - pad - 54);
    ctx.lineTo(width - pad, height - pad - 54);
    ctx.stroke();

    ctx.fillStyle = isDarkBg ? "#DFC48E" : config.accent;
    ctx.font = `600 ${Math.round(width * 0.022)}px "Manrope", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(config.footer, textX, height - pad - 12);
  }, [config, width, height]);

  useEffect(() => {
    if (document.fonts) {
      document.fonts.ready.then(() => drawCanvas());
    }
    drawCanvas();
  }, [drawCanvas]);

  const applyTemplate = (tpl: CreativeTemplate) => {
    setProjectTitle(tpl.name);
    setFormatKey(tpl.format_key);
    setWidth(tpl.width);
    setHeight(tpl.height);
    const next = { ...DEFAULT_CONFIG, ...tpl.canvas_data };
    setConfig(next);
    setHistory([next]);
    setHistIdx(0);
    setStatusMsg(`Loaded template "${tpl.name}" (${tpl.width}×${tpl.height}).`);
  };

  const exportImage = (type: "image/png" | "image/jpeg") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL(type, 0.94);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${type === "image/png" ? "png" : "jpg"}`;
    a.click();
    setStatusMsg(`Exported ${type === "image/png" ? "PNG" : "JPEG"} (${width}×${height}px).`);
  };

  const saveProject = async (saveAsTemplate = false) => {
    setStatusMsg(null);
    const res = await fetch("/api/admin/growth/creatives", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: projectTitle,
        format_key: formatKey,
        width,
        height,
        canvas_data: config,
        saveAsTemplate,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.message || "Failed to save creative.");
      return;
    }
    setStatusMsg(saveAsTemplate ? "Saved as reusable BEIBAC template." : "Saved creative project to Supabase.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">
            Playfair Display · Manrope · Noto Sans Devanagari
          </p>
          <h1 className="mt-1">Creative Design Studio</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Edit 12 original BEIBAC templates in English or Hindi, customize brand colours, and export crisp PNG/JPEG social graphics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={undo} disabled={histIdx === 0} aria-label="Undo" className="p-2 border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={redo} disabled={histIdx >= history.length - 1} aria-label="Redo" className="p-2 border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer">
            <Redo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => saveProject(false)} className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.12em] cursor-pointer">
            <Save className="w-3.5 h-3.5" /> Save Project
          </button>
          <button type="button" onClick={() => exportImage("image/png")} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em] cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export PNG
          </button>
          <button type="button" onClick={() => exportImage("image/jpeg")} className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-accent)] text-[var(--admin-accent)] text-xs uppercase tracking-[0.12em] cursor-pointer">
            JPEG
          </button>
        </div>
      </div>

      {statusMsg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{statusMsg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 12 Templates */}
        <div className="lg:col-span-3 admin-card p-4 space-y-3 max-h-[680px] overflow-y-auto overscroll-contain">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] font-semibold text-[var(--admin-accent)]">
            <Sparkles className="w-3.5 h-3.5" /> BEIBAC Templates ({templates.length})
          </div>
          <div className="space-y-2">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t)}
                className="w-full text-left p-2.5 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold">{t.name}</p>
                <p className="text-[0.7rem] text-[var(--admin-text-muted)]">
                  {t.format_key} · {t.width}×{t.height}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Center: Live Canvas Preview */}
        <div className="lg:col-span-5 admin-card p-4 flex flex-col items-center justify-center bg-[var(--admin-surface-alt)]">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[540px] w-auto h-auto border border-[var(--admin-border)] shadow-lg"
          />
          <p className="text-xs text-[var(--admin-text-muted)] mt-3 tabular-nums">
            Canvas: {width} × {height} px ({formatKey})
          </p>
        </div>

        {/* Right: Layer & Brand Controls */}
        <div className="lg:col-span-4 admin-card p-4 space-y-3.5">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] font-semibold text-[var(--admin-accent)]">
            <Palette className="w-3.5 h-3.5" /> Typography &amp; Layers
          </div>
          <div>
            <label htmlFor="cs-project-name" className="block text-xs font-semibold mb-1">Project Name</label>
            <input id="cs-project-name" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <label htmlFor="cs-kicker" className="block text-xs font-semibold mb-1">Kicker / Tagline</label>
            <input id="cs-kicker" value={config.kicker} onChange={(e) => updateConfig({ kicker: e.target.value })} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <label htmlFor="cs-headline" className="block text-xs font-semibold mb-1">Headline (English or हिंदी)</label>
            <textarea id="cs-headline" rows={2} value={config.headline} onChange={(e) => updateConfig({ headline: e.target.value })} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <label htmlFor="cs-subtext" className="block text-xs font-semibold mb-1">Supporting Copy</label>
            <textarea id="cs-subtext" rows={3} value={config.subtext} onChange={(e) => updateConfig({ subtext: e.target.value })} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <label htmlFor="cs-footer" className="block text-xs font-semibold mb-1">Footer Attribution</label>
            <input id="cs-footer" value={config.footer} onChange={(e) => updateConfig({ footer: e.target.value })} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <p className="text-xs font-semibold mb-1.5">BEIBAC Brand Surface Preset</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Warm Ivory", bg: "#FAF7F2" },
                { label: "Deep Burgundy", bg: "#682D40" },
                { label: "Charcoal", bg: "#1B1719" },
                { label: "Sage", bg: "#3B5538" },
              ].map((sw) => (
                <button
                  key={sw.bg}
                  type="button"
                  onClick={() => updateConfig({ bg: sw.bg })}
                  className="px-2.5 py-1 text-xs border border-[var(--admin-border)] cursor-pointer hover:border-[var(--admin-accent)]"
                >
                  {sw.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => saveProject(true)}
            className="w-full py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.12em] hover:border-[var(--admin-accent)] cursor-pointer"
          >
            Save As Reusable Template
          </button>
        </div>
      </div>
    </div>
  );
}
