"use client";

/* Documentation: README.md — public props, styling, and interaction contracts. */
import {
  Children,
  Fragment,
  isValidElement,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { twMerge } from "tailwind-merge";

const composeEventHandlers =
  (customHandler, internalHandler, alwaysRun = false) =>
  (event) => {
    customHandler?.(event);
    if (alwaysRun || !event.defaultPrevented) internalHandler(event);
  };

const getScrollMetrics = (element) => {
  const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
  const isRtl = element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl";
  const offset = Math.min(maxScroll, Math.max(0, isRtl ? -element.scrollLeft : element.scrollLeft));

  return { maxScroll, isRtl, offset };
};

const Item = forwardRef(function ScrollDeckItem(
  { children, className, style, minWidth, ...props },
  ref
) {
  return (
    /* Non-shrinking scroll item */
    <div
      {...props}
      ref={ref}
      className={twMerge("flex-none min-w-[var(--scrolldeck-item-min-width)]", className)}
      style={{ "--scrolldeck-item-min-width": minWidth ?? "max-content", ...style }}
    >
      {children}
    </div>
  );
});

// Children.map composes returned-array keys with the enclosing fragment's key.
// Keeping that scope preserves state when keyed fragments are reordered.
const wrapItems = (children) =>
  Children.map(children, (child) => {
    if (child == null) return child;
    if (isValidElement(child) && child.type === Fragment) return wrapItems(child.props.children);
    return isValidElement(child) && child.type === Item ? child : <Item>{child}</Item>;
  });

const ScrollDeck = forwardRef(function ScrollDeck(
  {
    children,
    className,
    style,
    scrollClassName,
    scrollStyle,
    gap = "8px",
    dragEnabled = true,
    dragThreshold = 6,
    keyboardEnabled = true,
    scrollStep = 40,
    fadeColor = "#ffffff",
    fadeWidth = "24px",
    fadeDuration = 160,
    showFade = true,
    hideScrollbar = true,
    wrapperClassName,
    wrapperStyle,
    onScroll,
    onKeyDown,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onMouseLeave,
    onClickCapture,
    onDragStart,
    dir,
    role,
    tabIndex,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...scrollProps
  },
  forwardedRef
) {
  const scrollRef = useRef(null);
  const dragState = useRef(null);
  const preventNextClick = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showLeftFade, setShowLeftFade] = useState(false);
  const [showRightFade, setShowRightFade] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const keyboardStep = Number.isFinite(scrollStep) ? Math.max(0, scrollStep) : 40;
  const threshold = Number.isFinite(dragThreshold) ? Math.max(0, dragThreshold) : 6;
  const fadeDurationMs = Number.isFinite(fadeDuration) ? Math.max(0, fadeDuration) : 160;
  const idleCursorClass = dragEnabled ? "cursor-grab" : "cursor-auto";

  useImperativeHandle(forwardedRef, () => scrollRef.current, []);

  const updateFadeState = useCallback(() => {
    const scrollElement = scrollRef.current;

    if (!scrollElement) return;

    const { maxScroll, isRtl, offset } = getScrollMetrics(scrollElement);
    const hasBefore = offset > 1;
    const hasAfter = offset < maxScroll - 1;
    setHasOverflow(maxScroll > 1);
    setShowLeftFade(isRtl ? hasAfter : hasBefore);
    setShowRightFade(isRtl ? hasBefore : hasAfter);
  }, []);

  useEffect(() => {
    updateFadeState();

    const scrollElement = scrollRef.current;
    if (!scrollElement) return undefined;

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateFadeState);
    const observeItems = () => {
      resizeObserver?.disconnect();
      resizeObserver?.observe(scrollElement);
      for (const item of scrollElement.children) resizeObserver?.observe(item);
    };
    observeItems();

    const mutationObserver =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver((records) => {
            if (
              records.some(
                (record) => record.type === "childList" && record.target === scrollElement
              )
            ) {
              observeItems();
            }
            updateFadeState();
          });
    mutationObserver?.observe(scrollElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "dir", "hidden"],
    });
    // Language switching may change direction on an ancestor without resizing the row.
    for (let ancestor = scrollElement.parentElement; ancestor; ancestor = ancestor.parentElement) {
      mutationObserver?.observe(ancestor, { attributes: true, attributeFilter: ["dir"] });
    }

    const ownerWindow = scrollElement.ownerDocument.defaultView;
    ownerWindow?.addEventListener("resize", updateFadeState);

    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      ownerWindow?.removeEventListener("resize", updateFadeState);
    };
  }, [updateFadeState]);

  const handleKeyDown = (event) => {
    if (
      !keyboardEnabled ||
      event.target !== event.currentTarget ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;

    const element = event.currentTarget;
    const { maxScroll, isRtl } = getScrollMetrics(element);
    if (maxScroll <= 1) return;

    let position;
    switch (event.key) {
      case "ArrowLeft":
        position = element.scrollLeft - keyboardStep;
        break;
      case "ArrowRight":
        position = element.scrollLeft + keyboardStep;
        break;
      case "Home":
        position = 0;
        break;
      case "End":
        position = isRtl ? -maxScroll : maxScroll;
        break;
      default:
        return;
    }

    event.preventDefault();
    element.scrollLeft = Math.min(
      isRtl ? 0 : maxScroll,
      Math.max(isRtl ? -maxScroll : 0, position)
    );
    updateFadeState();
  };

  const handleMouseDown = (event) => {
    if (!dragEnabled || event.button !== 0 || !event.currentTarget.contains(event.target)) return;

    preventNextClick.current = false;
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.target.closest?.(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"], [role="slider"], [data-scrolldeck-ignore]'
      )
    )
      return;

    dragState.current = {
      startX: event.clientX,
      startScrollLeft: scrollRef.current?.scrollLeft || 0,
      moved: false,
    };
  };

  const handleMouseMove = (event) => {
    const state = dragState.current;
    const scrollElement = scrollRef.current;

    if (!dragEnabled || !state || !scrollElement) return;

    if ((event.buttons & 1) === 0) {
      stopDragging();
      return;
    }

    const distance = event.clientX - state.startX;
    if (!state.moved && Math.abs(distance) < threshold) return;

    state.moved = true;
    setIsDragging(true);
    event.preventDefault();
    scrollElement.scrollLeft = state.startScrollLeft - distance;
  };

  const stopDragging = useCallback(() => {
    if (!dragState.current) return;

    // Click protection must not keep the released drag active.
    preventNextClick.current = dragState.current.moved;
    dragState.current = null;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (!dragEnabled) {
      stopDragging();
      preventNextClick.current = false;
    }
  }, [dragEnabled, stopDragging]);

  useEffect(() => {
    if (!dragEnabled) return undefined;
    const ownerDocument = scrollRef.current?.ownerDocument;
    if (!ownerDocument) return undefined;

    const ownerWindow = ownerDocument.defaultView;
    ownerDocument.addEventListener("mouseup", stopDragging, true);
    ownerWindow?.addEventListener("blur", stopDragging);

    return () => {
      ownerDocument.removeEventListener("mouseup", stopDragging, true);
      ownerWindow?.removeEventListener("blur", stopDragging);
    };
  }, [dragEnabled, stopDragging]);

  const handleClickCapture = (event) => {
    if (!event.currentTarget.contains(event.target) || !preventNextClick.current) return;

    preventNextClick.current = false;
    if (event.detail === 0) return;

    event.preventDefault();
    event.stopPropagation();
  };

  const handleDragStart = (event) => {
    if (dragState.current && event.currentTarget.contains(event.target)) event.preventDefault();
  };

  const items = wrapItems(children);

  return (
    /* Scroll boundary and non-interactive overflow fades */
    <div
      dir={dir}
      className={twMerge(
        [
          "relative w-full min-w-0 max-w-full overflow-hidden",
          "before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-[2] before:w-[var(--scrolldeck-fade-width)] before:content-['']",
          "before:bg-[linear-gradient(90deg,var(--scrolldeck-fade-color)_0%,rgba(255,255,255,0)_100%)] before:transition-opacity before:duration-[var(--scrolldeck-fade-duration)] before:ease-[ease] motion-reduce:before:transition-none",
          "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-[2] after:w-[var(--scrolldeck-fade-width)] after:content-['']",
          "after:bg-[linear-gradient(270deg,var(--scrolldeck-fade-color)_0%,rgba(255,255,255,0)_100%)] after:transition-opacity after:duration-[var(--scrolldeck-fade-duration)] after:ease-[ease] motion-reduce:after:transition-none",
          showFade && showLeftFade ? "before:opacity-100" : "before:opacity-0",
          showFade && showRightFade ? "after:opacity-100" : "after:opacity-0",
        ].join(" "),
        className,
        wrapperClassName
      )}
      style={{
        "--scrolldeck-fade-color": fadeColor ?? "#ffffff",
        "--scrolldeck-fade-width": fadeWidth ?? "24px",
        "--scrolldeck-fade-duration": `${fadeDurationMs}ms`,
        ...style,
        ...wrapperStyle,
      }}
    >
      {/* Native touch scrolling and mouse drag surface */}
      <div
        {...scrollProps}
        dir={dir}
        ref={scrollRef}
        role={role ?? (ariaLabel || ariaLabelledBy ? "region" : undefined)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={tabIndex ?? (keyboardEnabled && hasOverflow ? 0 : undefined)}
        className={twMerge(
          [
            "flex w-full min-w-0 max-w-full items-stretch gap-[var(--scrolldeck-gap)] overflow-x-auto overflow-y-hidden overscroll-x-contain touch-auto scroll-auto",
            "[-webkit-overflow-scrolling:touch]",
            hideScrollbar
              ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar]:h-0 [&::-webkit-scrollbar]:w-0"
              : "",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current",
            dragEnabled && isDragging ? "cursor-grabbing select-none" : idleCursorClass,
          ].join(" "),
          scrollClassName
        )}
        style={{ "--scrolldeck-gap": gap ?? "8px", ...scrollStyle }}
        onScroll={composeEventHandlers(onScroll, updateFadeState, true)}
        onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
        onMouseDown={composeEventHandlers(onMouseDown, handleMouseDown)}
        onMouseMove={composeEventHandlers(onMouseMove, handleMouseMove)}
        onMouseUp={composeEventHandlers(onMouseUp, stopDragging, true)}
        onMouseLeave={composeEventHandlers(onMouseLeave, stopDragging, true)}
        onDragStart={composeEventHandlers(onDragStart, handleDragStart)}
        onClickCapture={composeEventHandlers(onClickCapture, handleClickCapture)}
      >
        {items}
      </div>
    </div>
  );
});

ScrollDeck.Item = Item;

export default ScrollDeck;
