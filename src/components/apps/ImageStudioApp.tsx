import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Eraser,
  Download,
  Loader2,
  Upload,
  CheckCircle2,
  Sliders,
  Zap,
  Wand2,
} from 'lucide-react';
import { playHoloClick } from '../../services/audioFx';

interface ImageStudioAppProps {
  onSpeakText: (text: string) => void;
}

/**
 * Genuine HTML5 Canvas smart background remover:
 * - Renders PNG/JPG/WebP/SVG data URLs cleanly onto an offscreen canvas
 * - Samples the four corners + edge midpoints to determine background color(s)
 * - Runs fast edge-seeded BFS flood-fill + anti-aliased alpha feathering so the main subject stays crisp
 */
async function removeBackgroundCanvas(
  imageSrc: string,
  tolerance = 38
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width || 512, img.height || 512));
        const w = Math.max(1, Math.round((img.width || 512) * scale));
        const h = Math.max(1, Math.round((img.height || 512) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('No se pudo inicializar el motor gráfico Canvas.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Collect border reference palette
        const sampleCoords: [number, number][] = [
          [1, 1],
          [w - 2, 1],
          [1, h - 2],
          [w - 2, h - 2],
          [Math.floor(w / 2), 1],
          [Math.floor(w / 2), h - 2],
          [1, Math.floor(h / 2)],
          [w - 2, Math.floor(h / 2)],
        ];
        const refs = sampleCoords.map(([x, y]) => {
          const idx = (y * w + x) * 4;
          return [data[idx], data[idx + 1], data[idx + 2]] as [number, number, number];
        });

        const tolDist = tolerance * 1.9;
        const featherBand = tolDist * 0.42;

        const minColorDist = (r: number, g: number, b: number) => {
          let best = 999;
          for (let i = 0; i < refs.length; i++) {
            const dr = r - refs[i][0];
            const dg = g - refs[i][1];
            const db = b - refs[i][2];
            const d = Math.sqrt(dr * dr + dg * dg + db * db);
            if (d < best) best = d;
          }
          return best;
        };

        // BFS flood-fill from image border so enclosed subject highlights of similar color stay intact
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let qHead = 0;
        let qTail = 0;

        const enqueue = (idx: number) => {
          if (visited[idx]) return;
          visited[idx] = 1;
          queue[qTail++] = idx;
        };

        for (let x = 0; x < w; x++) {
          enqueue(x);
          enqueue((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueue(y * w);
          enqueue(y * w + (w - 1));
        }

        while (qHead < qTail) {
          const p = queue[qHead++];
          const px = p * 4;
          const dist = minColorDist(data[px], data[px + 1], data[px + 2]);

          if (dist <= tolDist) {
            data[px + 3] = 0;
            const x = p % w;
            const y = (p - x) / w;
            if (x > 0) enqueue(p - 1);
            if (x < w - 1) enqueue(p + 1);
            if (y > 0) enqueue(p - w);
            if (y < h - 1) enqueue(p + w);
          } else if (dist <= tolDist + featherBand) {
            const ratio = (dist - tolDist) / featherBand;
            data[px + 3] = Math.round(data[px + 3] * Math.max(0, Math.min(1, ratio)));
          }
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    img.src = imageSrc;
  });
}

export const ImageStudioApp: React.FC<ImageStudioAppProps> = ({ onSpeakText }) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'removeBg'>('generate');

  // Generation state
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('1:1');
  const [selectedStyle, setSelectedStyle] = useState('Hiperrealista 4K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [genModelLabel, setGenModelLabel] = useState<string>('');
  const [genError, setGenError] = useState<string | null>(null);

  // Background removal state
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [transparentImageUrl, setTransparentImageUrl] = useState<string | null>(null);
  const [tolerance, setTolerance] = useState(40);
  const [bgError, setBgError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const styleBadges = [
    'Hiperrealista 4K',
    'Holograma Stark',
    'Retrato Estudio',
    'Render 3D Sci-Fi',
    'Ilustración Anime',
  ];

  const stylePresets = [
    'Fotografía cinematográfica hiperrealista 4K, iluminación volumétrica de Stark Industries',
    'Retrato profesional de estudio sobre fondo limpio uniforme, nitidez editorial',
    'Armadura futurista de titanio dorado y rojo carmesí con reactor brillante',
    'Logo holográfico neón cian y azul cobalto sobre fondo oscuro limpio',
    'Paisaje espacial cósmico de nebulosa con estrellas brillantes',
  ];

  const handleGenerateImage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;
    playHoloClick();
    setIsGenerating(true);
    setGenError(null);

    try {
      const fullPrompt = `${prompt.trim()}. Estilo visual: ${selectedStyle}.`;
      const resp = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: fullPrompt, aspectRatio }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Error generando la imagen.');
      }
      if (data?.imageUrl) {
        setGeneratedImageUrl(data.imageUrl);
        setGenModelLabel(data.modelUsed || 'J.A.R.V.I.S. Studio');
        onSpeakText('Imagen generada con éxito en el estudio holográfico, señor.');
      } else {
        throw new Error('No se recibió la imagen generada.');
      }
    } catch (err: any) {
      setGenError(err?.message || 'No se pudo completar la generación de la foto.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    playHoloClick();
    const reader = new FileReader();
    reader.onload = async () => {
      const result = reader.result as string;
      setSourceImage(result);
      setTransparentImageUrl(null);
      setBgError(null);
      // Automatic 1-tap background removal immediately upon selection ("de un solo")
      await runBackgroundRemoval(result, tolerance, true);
    };
    reader.readAsDataURL(file);
  };

  const runBackgroundRemoval = async (
    imgUrl: string,
    tolValue: number,
    speakSuccess = true
  ) => {
    setIsRemovingBg(true);
    setBgError(null);
    try {
      const transparentPng = await removeBackgroundCanvas(imgUrl, tolValue);
      setTransparentImageUrl(transparentPng);
      if (speakSuccess) {
        onSpeakText('Fondo eliminado al instante con éxito, señor.');
      }
    } catch (err: any) {
      setBgError(err?.message || 'No se pudo eliminar el fondo de la imagen.');
    } finally {
      setIsRemovingBg(false);
    }
  };

  const handleInstantRemoveFromGenerated = async () => {
    if (!generatedImageUrl) return;
    playHoloClick();
    setSourceImage(generatedImageUrl);
    setActiveTab('removeBg');
    await runBackgroundRemoval(generatedImageUrl, tolerance, true);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Header */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Estudio Super-Avanzado Fotos IA & Quita-Fondo Instantáneo</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Generación avanzada gratuita con recorte de fondo transparente en un solo toque.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setActiveTab('generate');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'generate'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Generador IA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setActiveTab('removeBg');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'removeBg'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Quitar Fondo de un Solo</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {activeTab === 'generate' ? (
          <div className="max-w-4xl mx-auto space-y-4">
            <form onSubmit={handleGenerateImage} className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/30 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Prompt Fotográfico / Artístico</span>
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe exactamente la foto, objeto, personaje o diseño que deseas crear..."
                  rows={3}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400 resize-none"
                />
              </div>

              {/* Style Matrix */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-400">Motor de Estilo:</span>
                <div className="flex flex-wrap gap-1.5">
                  {styleBadges.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        setSelectedStyle(st);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        selectedStyle === st
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-cyan-500/40'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Prompts */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Ideas Rápidas:</span>
                <div className="flex flex-wrap gap-1.5">
                  {stylePresets.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        setPrompt(preset);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/40 text-[11px] text-slate-300 transition-colors text-left cursor-pointer"
                    >
                      {preset.slice(0, 38)}...
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 font-medium">Formato:</span>
                  {(['1:1', '16:9', '9:16', '4:3'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        setAspectRatio(ratio);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-colors ${
                        aspectRatio === ratio
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-950 text-slate-300 border border-slate-800'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  <span>{isGenerating ? 'Generando Foto...' : 'Crear Foto IA'}</span>
                </button>
              </div>

              {genError && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                  {genError}
                </div>
              )}
            </form>

            {/* Result Preview with 1-Tap Quitar Fondo */}
            {generatedImageUrl && (
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 space-y-3 text-center">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Foto Lista {genModelLabel ? `· ${genModelLabel}` : ''}</span>
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleInstantRemoveFromGenerated}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eraser className="w-4 h-4" />
                      <span>Quitar Fondo de un Solo</span>
                    </button>
                    <a
                      href={generatedImageUrl}
                      download="jarvis-ai-photo.png"
                      className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar Foto</span>
                    </a>
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 max-h-[500px] flex items-center justify-center p-2">
                  <img
                    src={generatedImageUrl}
                    alt="AI Generated"
                    className="max-h-[460px] w-auto object-contain rounded-lg shadow-lg"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-cyan-500/30 space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 mx-auto">
                <Eraser className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Quitar Fondo de un Solo (Canvas PNG Real)</h3>
                <p className="text-xs text-slate-300 max-w-lg mx-auto">
                  Sube cualquier imagen o envía aquí tu foto generada. J.A.R.V.I.S. elimina el fondo automáticamente dejando transparencia real descargable en PNG.
                </p>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />

              <div className="max-w-xs mx-auto space-y-1 text-left">
                <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                  <span className="flex items-center gap-1">
                    <Sliders className="w-3 h-3" />
                    Precisión de Recorte
                  </span>
                  <span>{tolerance}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="flex justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    fileInputRef.current?.click();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>Subir Foto (Auto-Quita Fondo)</span>
                </button>

                {sourceImage && (
                  <button
                    type="button"
                    disabled={isRemovingBg}
                    onClick={() => {
                      playHoloClick();
                      runBackgroundRemoval(sourceImage, tolerance, true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {isRemovingBg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eraser className="w-4 h-4" />}
                    <span>{isRemovingBg ? 'Recortando...' : 'Recortar Fondo Ahora'}</span>
                  </button>
                )}
              </div>

              {bgError && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                  {bgError}
                </div>
              )}
            </div>

            {sourceImage && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-slate-400">Original</span>
                  <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 h-72 flex items-center justify-center p-2">
                    <img src={sourceImage} alt="Original" className="max-h-full w-auto object-contain" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-300">Sin Fondo (Transparente PNG)</span>
                    {transparentImageUrl && (
                      <a
                        href={transparentImageUrl}
                        download="jarvis-sin-fondo.png"
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar PNG</span>
                      </a>
                    )}
                  </div>
                  <div
                    className="rounded-xl overflow-hidden border border-cyan-500/30 h-72 flex items-center justify-center p-2"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      backgroundColor: '#0f172a',
                    }}
                  >
                    {isRemovingBg ? (
                      <div className="text-center space-y-2 text-cyan-400">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                        <p className="text-xs">Aislando sujeto y borrando fondo...</p>
                      </div>
                    ) : transparentImageUrl ? (
                      <img src={transparentImageUrl} alt="Sin fondo" className="max-h-full w-auto object-contain drop-shadow-xl" />
                    ) : (
                      <p className="text-xs text-slate-400">Pulsa Recortar Fondo Ahora.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
