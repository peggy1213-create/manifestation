'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import type { JarState, MarbleKind } from '@/core/jar';
import { CARD_HEIGHT, CARD_WIDTH, drawJarCard } from './draw-jar-card';

/**
 * 分享我的罐子 — the jar as a picture, drawn in the browser.
 *
 * Nothing is uploaded. The canvas is drawn here, turned into a PNG here, and
 * handed to the operating system's own share sheet: the picture never passes
 * through anything of ours, because there is nothing of ours to pass through.
 *
 * The 願望 is off by default and goes in only when the box is ticked. A 足跡 is
 * not an option at all — there is no parameter for one.
 */
export function ShareJar({
  kinds,
  jar,
  wish,
  weekLine,
  fileName,
}: {
  kinds: readonly MarbleKind[];
  jar: JarState;
  wish: string;
  weekLine: string;
  fileName: string;
}) {
  const t = useTranslations('shareJar');
  const canvas = useRef<HTMLCanvasElement>(null);
  const [includeWish, setIncludeWish] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'working' | 'shared' | 'downloaded' | 'failed'>(
    'idle',
  );
  // Read after mount, never during the render that has to match the
  // prerendered HTML: the build has no user agent to read.
  const [applePhone, setApplePhone] = useState(false);
  useEffect(() => setApplePhone(isApplePhone()), []);

  const draw = useCallback(async () => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return null;

    // The subset face has to be in before the first fillText, or the counts
    // come out in the fallback font on the first draw and the right one on the
    // second.
    try {
      await document.fonts.ready;
    } catch {
      // A browser without the Font Loading API draws with whatever it has.
    }

    drawJarCard(ctx, {
      kinds,
      capacity: jar.capacity,
      brand: t('brand'),
      headline: t('headline'),
      countLine: t('countLine', { marbles: jar.inCurrentJar, capacity: jar.capacity }),
      weekLine,
      footer: t('cardFooter'),
      wish: includeWish && wish ? wish : undefined,
    });

    return element;
  }, [kinds, jar, includeWish, wish, weekLine, t]);

  // Redrawn whenever the jar or the tick box changes, so the preview on screen
  // is the picture that would be shared.
  useEffect(() => {
    let url: string | null = null;
    void draw().then((element) => {
      if (!element) return;
      url = element.toDataURL('image/png');
      setPreview(url);
    });
    return () => {
      url = null;
    };
  }, [draw]);

  async function toFile(): Promise<File | null> {
    const element = await draw();
    if (!element) return null;
    const blob = await new Promise<Blob | null>((resolve) =>
      element.toBlob((result) => resolve(result), 'image/png'),
    );
    return blob ? new File([blob], fileName, { type: 'image/png' }) : null;
  }

  async function share() {
    setState('working');
    try {
      const file = await toFile();
      if (!file) {
        setState('failed');
        return;
      }

      const data: ShareData = { files: [file], title: t('brand') };
      if (navigator.canShare?.(data)) {
        await navigator.share(data);
        setState('shared');
        return;
      }

      // No file sharing: hand it over as a download instead.
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
      setState('downloaded');
    } catch (error) {
      // A share sheet the person closed is not a failure.
      setState(error instanceof DOMException && error.name === 'AbortError' ? 'idle' : 'failed');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink/80 text-sm">{t('why')}</p>

      <canvas
        ref={canvas}
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        aria-hidden
        className="hidden"
      />

      {preview ? (
        // A data URL from our own canvas: next/image has no optimiser in a
        // static export and nothing to optimise here anyway.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt={t('previewAlt')}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          className="border-kraft/50 h-auto w-full max-w-xs self-center rounded-xl border"
        />
      ) : null}

      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={includeWish}
          onChange={(event) => setIncludeWish(event.target.checked)}
          className="accent-terracotta-strong mt-1 size-5"
        />
        <span>
          <span className="block font-bold">{t('includeWish')}</span>
          <span className="text-ink/70 block">{t('includeWishHint')}</span>
        </span>
      </label>

      <p className="text-ink/70 text-sm">{t('neverNotes')}</p>

      <Button block onClick={() => void share()} disabled={state === 'working'}>
        {state === 'working' ? t('working') : t('share')}
      </Button>

      <p aria-live="polite" className="text-ink/70 text-sm">
        {state === 'downloaded' ? t('downloaded') : state === 'failed' ? t('failed') : null}
      </p>

      {/* iOS has no download folder to speak of: the reliable way to keep the
          picture there is to press and hold the preview above. */}
      {applePhone ? <p className="text-ink/70 text-sm">{t('longPress')}</p> : null}
    </div>
  );
}

function isApplePhone(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so the touch check is what catches it.
  return /iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
