'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

let modalStack = 0;
const BASE_Z_INDEX = 50;
const Z_INDEX_STEP = 10;

const SIZE_CLASSNAMES = {
  xs: 'max-w-sm',
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  "2xl": 'max-w-5xl',
  full: 'max-w-[min(100vw-2rem,90rem)]'
};

export default function Modal({
  isOpen = true,
  onClose,
  children,
  title,
  description,
  overlayClassName = '',
  contentClassName = '',
  bodyClassName = 'px-6 py-5',
  size = 'md',
  align = 'center',
  showCloseButton = true,
  closeButtonLabel = 'Fermer la fenêtre modale',
  initialFocusRef,
  footer,
  header,
  closeOnOverlay = true,
  variant = 'default'
}) {
  const modalRef = useRef(null);
  const [zIndex, setZIndex] = useState(BASE_Z_INDEX);
  const [isClient, setIsClient] = useState(false);
  const generatedId = useId();

  const titleId = title ? `${generatedId}-title` : undefined;
  const descriptionId = description ? `${generatedId}-description` : undefined;
  const sizeClassName = SIZE_CLASSNAMES[size] || SIZE_CLASSNAMES.md;
  const alignmentClassName = align === 'start'
    ? 'items-start pt-10 md:pt-16'
    : 'items-center';

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    modalStack += 1;
    setZIndex(BASE_Z_INDEX + (modalStack * Z_INDEX_STEP));

    const { style } = document.body;
    const previousOverflow = style.overflow;
    style.overflow = 'hidden';

    return () => {
      modalStack = Math.max(0, modalStack - 1);
      if (modalStack === 0) {
        style.overflow = previousOverflow || '';
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !modalRef.current) {
      return undefined;
    }

    const previousActiveElement = document.activeElement;
    const focusTarget = initialFocusRef?.current || modalRef.current;
    focusTarget.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose?.();
        return;
      }

      if (event.key === 'Tab') {
        const focusableElements = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements.length) {
          event.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    const rootElements = Array.from(document.body.children)
      .filter((element) => element.id !== 'modal-root');

    rootElements.forEach((element) => element.setAttribute('aria-hidden', 'true'));
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      if (previousActiveElement instanceof HTMLElement) {
        previousActiveElement.focus();
      }

      rootElements.forEach((element) => element.removeAttribute('aria-hidden'));
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [initialFocusRef, isOpen, onClose]);

  const handleOverlayClick = (event) => {
    if (!closeOnOverlay) {
      return;
    }

    if (event.target === event.currentTarget) {
      onClose?.();
    }
  };

  if (!isClient || !isOpen) {
    return null;
  }

  let modalRoot = document.getElementById('modal-root');
  if (!modalRoot) {
    modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.appendChild(modalRoot);
  }

  const shouldRenderHeader = header !== undefined || title || description || showCloseButton;

  // Apply variant-specific styles
  const variantStyles = variant === 'form' ? {
    maxHeight: 'max-h-[85vh] md:max-h-[90vh]',
    flexDirection: 'flex flex-col',
    bodyPadding: 'px-4 py-4 md:px-6 md:py-5',
    bodyScroll: 'scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100 dark:scrollbar-thumb-slate-600 dark:scrollbar-track-slate-800'
  } : {};

  return createPortal(
    <div
      className={`fixed inset-0 flex justify-center px-2 sm:px-4 md:px-6 ${alignmentClassName} bg-black/55 backdrop-blur-sm ${overlayClassName}`}
      style={{ zIndex }}
      onMouseDown={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <div
        ref={modalRef}
        className={`relative flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-2xl outline-none transition-all dark:border-slate-700/60 dark:bg-slate-900 ${sizeClassName} ${variantStyles.maxHeight || ''} ${variantStyles.flexDirection || ''} ${contentClassName}`}
        tabIndex={-1}
      >
        {shouldRenderHeader && (
          <div className="flex items-start justify-between gap-4 border-b border-slate-200/70 px-6 py-4 dark:border-slate-700/60">
            <div className="min-w-0 flex-1">
              {header !== undefined ? (
                header
              ) : (
                <>
                  {title && (
                    <h2 id={titleId} className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p id={descriptionId} className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {description}
                    </p>
                  )}
                </>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:hover:bg-slate-800 dark:text-slate-300 dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-900"
                aria-label={closeButtonLabel}
              >
                <span aria-hidden="true" className="text-2xl leading-none">×</span>
              </button>
            )}
          </div>
        )}

        <div className={`flex-1 overflow-y-auto ${variant === 'form' ? variantStyles.bodyScroll : ''} ${variant === 'form' ? variantStyles.bodyPadding : bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <div className="border-t border-slate-200/70 bg-slate-50 px-6 py-4 dark:border-slate-700/60 dark:bg-slate-900/60">
            {footer}
          </div>
        )}
      </div>
    </div>,
    modalRoot
  );
}


