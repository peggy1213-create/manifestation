'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

/**
 * A sheet up from the bottom edge: where a 小行動 is written down on a phone
 * without leaving the page behind it. Escape and the backdrop both close it,
 * focus moves in on open and back to the opener on close, and it is capped so
 * the top of the page stays visible.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;

    opener.current = document.activeElement;
    panel.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* The backdrop is a button so a pointer and a screen reader get the
          same way out; the sheet itself carries the dialog role. */}
      <button
        type="button"
        aria-label={title}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/40"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        className="bg-paper border-kraft/60 relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-x border-t px-5 pt-3 pb-6 shadow-2xl"
      >
        <div aria-hidden className="bg-kraft/60 mx-auto mb-4 h-1 w-10 rounded-full" />
        <h2 id={`${id}-title`} className="text-xl font-bold">
          {title}
        </h2>
        <div className="mt-4">{children}</div>
        {footer ? <div className="mt-6 flex flex-col gap-2">{footer}</div> : null}
      </div>
    </div>
  );
}
