import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, MessageCircle, Share2, X } from 'lucide-react';
import {
  buildWhatsAppShareText,
  renderShareCardBlob,
  triggerPngDownload,
  type ShareCardPayload,
  type ShareCardTheme,
} from '../lib/shareCardGenerator';
import { useUiPreferences } from '../lib/uiPreferences';

interface ShareScoreCardModalProps {
  payload: ShareCardPayload;
  onClose: () => void;
}

export const ShareScoreCardModal: React.FC<ShareScoreCardModalProps> = ({
  payload,
  onClose,
}) => {
  const { pushToast } = useUiPreferences();
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>('emerald_dark');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(true);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setRendering(true);

    renderShareCardBlob(payload, cardTheme)
      .then((generatedBlob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(generatedBlob);
        setBlob(generatedBlob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) pushToast('Could not render score card image.', 'error');
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [payload, cardTheme, pushToast]);

  const handleDownload = () => {
    if (!blob) return;
    triggerPngDownload(blob, payload.filenameSlug);
    pushToast('PNG card saved — ready to post on WhatsApp Status!', 'success');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppShareText(payload));
      setCopiedText(true);
      pushToast('Challenge message & invite link copied.', 'success');
      window.setTimeout(() => setCopiedText(false), 2400);
    } catch {
      pushToast('Could not access clipboard.', 'error');
    }
  };

  const handleShareWhatsApp = async () => {
    const caption = buildWhatsAppShareText(payload);

    // 1. Mobile native share sheet with PNG image attached (works seamlessly with WhatsApp on Android/iOS)
    if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const pngFile = new File([blob], `${payload.filenameSlug}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [pngFile] })) {
          await navigator.share({
            title: payload.headline,
            text: caption,
            files: [pngFile],
          });
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    // 2. Desktop / non-file-share fallback: download the PNG + copy caption + open WhatsApp share link
    if (blob) {
      triggerPngDownload(blob, payload.filenameSlug);
    }
    try {
      await navigator.clipboard.writeText(caption);
    } catch {
      // ignore clipboard errors
    }
    const waHref = `https://wa.me/?text=${encodeURIComponent(caption)}`;
    const link = document.createElement('a');
    link.href = waHref;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    pushToast('Card PNG downloaded & WhatsApp message prepared.', 'success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share score card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="my-auto w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              WhatsApp Status &amp; Class Group Card
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-slate-950 dark:text-white">
              Share Your Score &amp; Challenge Classmates
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
          {/* Card Live Preview (4:5 aspect) */}
          <div className="md:col-span-6">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
              {rendering || !previewUrl ? (
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 animate-pulse">
                  Rendering crisp 1080×1350 PNG card...
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt={`${payload.headline} score card preview`}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
          </div>

          {/* Controls & WhatsApp Actions */}
          <div className="md:col-span-6 space-y-5">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Card Style
              </span>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCardTheme('emerald_dark')}
                  className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    cardTheme === 'emerald_dark'
                      ? 'bg-[#0B6E4F] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Obsidian Emerald
                </button>
                <button
                  type="button"
                  onClick={() => setCardTheme('ivory_light')}
                  className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    cardTheme === 'ivory_light'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Ivory Editorial
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                WhatsApp Caption Preview
              </span>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {buildWhatsAppShareText(payload)}
              </pre>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={rendering || !blob}
                onClick={handleShareWhatsApp}
                className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Share on WhatsApp
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={rendering || !blob}
                  onClick={handleDownload}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F]"
                >
                  {copiedText ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy caption
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <Share2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
              <span>
                Formatted at 1080×1350 (4:5) for crisp WhatsApp Status uploads. Your personal invite
                link is embedded so classmates can jump straight in.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
