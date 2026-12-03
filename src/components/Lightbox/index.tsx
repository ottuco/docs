// The docs' image viewer: an image shown large over the page.
//
//   <ZoomImage src="/img/…/page.png" alt="What it shows" />
//
// opens it on click. A component with its own button (StepShow) renders
// <Lightbox> itself while its image is open.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useBaseUrl from "@docusaurus/useBaseUrl";
import styles from "./styles.module.css";

type LightboxProps = {
  src: string;
  alt: string;
  /** A short line under the image, e.g. "Step 2 of 5". */
  label?: string;
  onClose: () => void;
  /** Drawn over the image, placed in percent of it (StepShow's ring). */
  children?: React.ReactNode;
};

/**
 * Rendered into <body>: an image can sit in a sticky or transformed box, which
 * would pin a fixed overlay to that box instead of the window. Closes on
 * Escape, the close button or a click outside the image; the page behind it
 * does not scroll while it is open, and focus returns to the image.
 */
export default function Lightbox({ src, alt, label, onClose, children }: LightboxProps): React.JSX.Element {
  const close = useRef<HTMLButtonElement>(null);
  const url = useBaseUrl(src);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Focus stays in the dialog: its close button is the only control.
      if (e.key === "Tab") {
        e.preventDefault();
        close.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      back?.focus({ preventScroll: true });
    };
  }, [onClose]);
  return createPortal(
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={alt} onClick={onClose}>
      <button ref={close} type="button" className={styles.close} onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <span className={styles.image} onClick={(e) => e.stopPropagation()}>
        <img src={url} alt={alt} />
        {children}
      </span>
      {label && <div className={styles.label}>{label}</div>}
    </div>,
    document.body,
  );
}

type ZoomButtonProps = {
  alt: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
};

/** The button around an image that opens it: zoom cursor, icon on hover. */
export function ZoomButton({ alt, onClick, className = "", children }: ZoomButtonProps): React.JSX.Element {
  return (
    <button type="button" className={`${styles.zoomable} ${className}`} aria-label={`Enlarge image: ${alt}`} onClick={onClick}>
      {children}
      <span className={styles.zoomHint} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="11" y1="8" x2="11" y2="14" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </span>
    </button>
  );
}

type ZoomImageProps = {
  src: string;
  alt: string;
  /** The frame around the image. Left out: a thin border. */
  className?: string;
};

/** An image that takes its column's width and opens large on click. */
export function ZoomImage({ src, alt, className = styles.frame }: ZoomImageProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const onClose = useCallback(() => setOpen(false), []);
  return (
    <>
      <span className={className}>
        <ZoomButton alt={alt} className={styles.fill} onClick={() => setOpen(true)}>
          <img src={useBaseUrl(src)} alt={alt} loading="lazy" />
        </ZoomButton>
      </span>
      {open && <Lightbox src={src} alt={alt} onClose={onClose} />}
    </>
  );
}
