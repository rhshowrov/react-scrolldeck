import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRef, Fragment, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";

import ScrollDeck from "../src/index.js";

const renderScrollRow = (props = {}) => {
  const onClick = vi.fn();
  const { container, rerender } = render(
    <ScrollDeck {...props}>
      <button onClick={onClick}>Open</button>
    </ScrollDeck>
  );

  return {
    scrollElement: container.firstElementChild.firstElementChild,
    button: screen.getByRole("button", { name: "Open" }),
    onClick,
    rerender,
  };
};

const startDrag = (scrollElement) => {
  fireEvent.mouseDown(scrollElement, { button: 0, buttons: 1, clientX: 220 });
  fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 160 });
  expect(scrollElement.scrollLeft).toBe(60);
};

describe("ScrollDeck lifecycle", () => {
  it("cleans up observers and native listeners across StrictMode mount replay and unmount", () => {
    const observers = [];
    class Observer {
      constructor() {
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    }
    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal("MutationObserver", Observer);
    const documentAdded = vi.spyOn(document, "addEventListener");
    const documentRemoved = vi.spyOn(document, "removeEventListener");
    const windowAdded = vi.spyOn(window, "addEventListener");
    const windowRemoved = vi.spyOn(window, "removeEventListener");
    try {
      const { unmount } = render(
        <StrictMode>
          <ScrollDeck>
            <button>Control</button>
          </ScrollDeck>
        </StrictMode>
      );
      unmount();
      expect(observers.length).toBeGreaterThan(0);
      for (const observer of observers) expect(observer.disconnect).toHaveBeenCalled();
      for (const [type, handler, options] of documentAdded.mock.calls.filter(
        ([type]) => type === "mouseup"
      )) {
        expect(documentRemoved).toHaveBeenCalledWith(type, handler, options);
      }
      for (const [type, handler] of windowAdded.mock.calls.filter(
        ([type]) => type === "blur" || type === "resize"
      )) {
        expect(windowRemoved).toHaveBeenCalledWith(type, handler);
      }
    } finally {
      documentAdded.mockRestore();
      documentRemoved.mockRestore();
      windowAdded.mockRestore();
      windowRemoved.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe("ScrollDeck mouse dragging", () => {
  it("allows mouse dragging to be disabled without swallowing normal clicks", () => {
    const { scrollElement, button, onClick } = renderScrollRow({ dragEnabled: false });
    fireEvent.mouseDown(scrollElement, { button: 0, buttons: 1, clientX: 220 });
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 160 });
    fireEvent.mouseUp(scrollElement, { button: 0, buttons: 0 });
    fireEvent.click(button, { detail: 1 });

    expect(scrollElement.scrollLeft).toBe(0);
    expect(scrollElement).not.toHaveClass("cursor-grab", "cursor-grabbing");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("cancels an active drag when dragEnabled changes to false", () => {
    const { scrollElement, rerender } = renderScrollRow();
    startDrag(scrollElement);
    rerender(
      <ScrollDeck dragEnabled={false}>
        <button>Open</button>
      </ScrollDeck>
    );

    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 100 });

    expect(scrollElement.scrollLeft).toBe(60);
    expect(scrollElement).not.toHaveClass("cursor-grabbing", "select-none");
  });

  it("stops scrolling immediately after mouse release without waiting for a click", () => {
    const { scrollElement } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.mouseUp(scrollElement, { button: 0, buttons: 0, clientX: 160 });
    fireEvent.mouseMove(scrollElement, { buttons: 0, clientX: 100 });

    expect(scrollElement.scrollLeft).toBe(60);
    expect(scrollElement).toHaveClass("cursor-grab");
  });

  it("releases the drag when the mouse button is released outside the row", () => {
    const { scrollElement } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.mouseUp(document.body, { button: 0, buttons: 0 });

    expect(scrollElement).toHaveClass("cursor-grab");
    fireEvent.mouseMove(scrollElement, { buttons: 0, clientX: 100 });
    expect(scrollElement.scrollLeft).toBe(60);
  });

  it("stops if a move reports that the primary mouse button is no longer held", () => {
    const { scrollElement } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.mouseMove(scrollElement, { buttons: 0, clientX: 100 });

    expect(scrollElement.scrollLeft).toBe(60);
    expect(scrollElement).toHaveClass("cursor-grab");
  });

  it("releases the drag when the window loses focus", () => {
    const { scrollElement } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.blur(window);

    expect(scrollElement).toHaveClass("cursor-grab");
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 100 });
    expect(scrollElement.scrollLeft).toBe(60);
  });

  it("blocks the click after a drag and allows a fresh mouse click", () => {
    const { scrollElement, button, onClick } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.mouseUp(button, { button: 0, buttons: 0 });
    fireEvent.click(button, { detail: 1 });
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.mouseDown(button, { button: 0, buttons: 1, clientX: 100 });
    fireEvent.mouseUp(button, { button: 0, buttons: 0, clientX: 100 });
    fireEvent.click(button, { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not resume a finished drag when the pointer re-enters the row", () => {
    const { scrollElement } = renderScrollRow();
    startDrag(scrollElement);

    fireEvent.mouseLeave(scrollElement, { buttons: 1, clientX: 160 });
    fireEvent.mouseEnter(scrollElement, { buttons: 1, clientX: 100 });
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 80 });

    expect(scrollElement.scrollLeft).toBe(60);
    expect(scrollElement).toHaveClass("cursor-grab");
  });

  it("does not steal mouse gestures from an editable child", () => {
    const { container } = render(
      <ScrollDeck>
        <input aria-label="Search items" />
      </ScrollDeck>
    );
    const scrollElement = container.firstElementChild.firstElementChild;
    const input = screen.getByRole("textbox", { name: "Search items" });

    fireEvent.mouseDown(input, { button: 0, buttons: 1, clientX: 220 });
    fireEvent.mouseMove(input, { buttons: 1, clientX: 160 });

    expect(scrollElement.scrollLeft).toBe(0);
    expect(scrollElement).toHaveClass("cursor-grab");
  });

  it("allows keyboard activation after a drag that did not produce a mouse click", () => {
    const { scrollElement, button, onClick } = renderScrollRow();
    startDrag(scrollElement);
    fireEvent.mouseUp(scrollElement, { button: 0, buttons: 0 });

    fireEvent.click(button, { detail: 0 });

    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("ScrollDeck public props", () => {
  it("flattens nested fragments and arrays without adding extra Item wrappers", () => {
    const { container } = render(
      <ScrollDeck>
        <>
          <button>First</button>
          <Fragment>
            <ScrollDeck.Item data-testid="explicit-item">Second</ScrollDeck.Item>
            {[<button key="third">Third</button>, null, false]}
          </Fragment>
        </>
        plain text
      </ScrollDeck>
    );
    const surface = container.firstElementChild.firstElementChild;
    expect(surface.children).toHaveLength(4);
    expect(surface.children[1]).toBe(screen.getByTestId("explicit-item"));
    expect([...surface.children].map((item) => item.textContent)).toEqual([
      "First",
      "Second",
      "Third",
      "plain text",
    ]);
  });

  it("preserves child state when keyed fragments with identical inner keys are reordered", () => {
    function Counter({ name }) {
      const [count, setCount] = useState(0);
      return (
        <button onClick={() => setCount((value) => value + 1)}>
          {name}: {count}
        </button>
      );
    }
    const groups = (names) =>
      names.map((name) => (
        <Fragment key={name}>
          <ScrollDeck.Item key="item">
            <Counter name={name} />
          </ScrollDeck.Item>
        </Fragment>
      ));
    const { rerender } = render(<ScrollDeck>{groups(["A", "B"])}</ScrollDeck>);
    fireEvent.click(screen.getByRole("button", { name: "A: 0" }));
    rerender(<ScrollDeck>{groups(["B", "A"])}</ScrollDeck>);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "B: 0",
      "A: 1",
    ]);
  });

  it("supports explicit wrapper slots and retaining native scrollbars", () => {
    const { container } = render(
      <ScrollDeck
        className="max-w-full"
        wrapperClassName="max-w-[80%]"
        style={{ paddingTop: 2 }}
        wrapperStyle={{ paddingTop: 6 }}
        hideScrollbar={false}
        id="surface"
      >
        Content
      </ScrollDeck>
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass("max-w-[80%]");
    expect(wrapper).not.toHaveClass("max-w-full");
    expect(wrapper.style.paddingTop).toBe("6px");
    expect(wrapper.firstElementChild).toHaveAttribute("id", "surface");
    expect(wrapper.firstElementChild.className).not.toContain("scrollbar-width:none");
    expect(wrapper.firstElementChild.className).not.toContain("::-webkit-scrollbar");
  });

  it("keeps custom gesture controls marked with data-scrolldeck-ignore interactive", () => {
    const { container } = render(
      <ScrollDeck>
        <div data-scrolldeck-ignore>
          <span>Custom control</span>
        </div>
      </ScrollDeck>
    );
    const surface = container.firstElementChild.firstElementChild;
    const control = screen.getByText("Custom control");
    fireEvent.mouseDown(control, { button: 0, buttons: 1, clientX: 220 });
    fireEvent.mouseMove(control, { buttons: 1, clientX: 100 });
    expect(surface.scrollLeft).toBe(0);
  });

  it("hydrates the server-rendered fragment layout without recoverable errors", async () => {
    const element = (
      <ScrollDeck aria-label="Hydrated row">
        <>
          <button>First</button>
          <button>Second</button>
        </>
      </ScrollDeck>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const onRecoverableError = vi.fn();
    let root;
    try {
      await act(async () => {
        root = hydrateRoot(container, element, { onRecoverableError });
      });
      expect(container.querySelector('[aria-label="Hydrated row"]').children).toHaveLength(2);
      expect(onRecoverableError).not.toHaveBeenCalled();
    } finally {
      if (root) await act(async () => root.unmount());
      container.remove();
    }
  });

  it("applies custom styling to each slot and configurable fade values", () => {
    const { container } = render(
      <ScrollDeck
        gap="16px"
        fadeColor="#123456"
        fadeWidth="36px"
        fadeDuration={0}
        showFade={false}
        className="max-w-[75%]"
        style={{ paddingTop: 4 }}
        scrollClassName="items-center cursor-default"
        scrollStyle={{ paddingBottom: 8 }}
      >
        <ScrollDeck.Item minWidth="240px" className="min-w-0" style={{ marginRight: 3 }}>
          Open
        </ScrollDeck.Item>
      </ScrollDeck>
    );
    const wrapper = container.firstElementChild;
    const scrollElement = wrapper.firstElementChild;
    const item = scrollElement.firstElementChild;
    expect(wrapper).toHaveClass("max-w-[75%]", "before:opacity-0", "after:opacity-0");
    expect(wrapper).not.toHaveClass("max-w-full");
    expect(wrapper.style.paddingTop).toBe("4px");
    expect(wrapper.style.getPropertyValue("--scrolldeck-fade-color")).toBe("#123456");
    expect(wrapper.style.getPropertyValue("--scrolldeck-fade-width")).toBe("36px");
    expect(wrapper.style.getPropertyValue("--scrolldeck-fade-duration")).toBe("0ms");
    expect(scrollElement).toHaveClass("items-center", "cursor-default");
    expect(scrollElement).not.toHaveClass("items-stretch", "cursor-grab");
    expect(scrollElement.style.paddingBottom).toBe("8px");
    expect(scrollElement.style.getPropertyValue("--scrolldeck-gap")).toBe("16px");
    expect(item).toHaveClass("min-w-0");
    expect(item).not.toHaveClass("min-w-[var(--scrolldeck-item-min-width)]");
    expect(item.style.getPropertyValue("--scrolldeck-item-min-width")).toBe("240px");
    expect(item.style.marginRight).toBe("3px");
  });

  it("composes mouse handlers, respects cancellation, and always cleans up release", () => {
    let cancelDrag = false;
    const onMouseDown = vi.fn((event) => {
      if (cancelDrag) event.preventDefault();
    });
    const onMouseMove = vi.fn();
    const onMouseUp = vi.fn((event) => event.preventDefault());
    const { scrollElement } = renderScrollRow({ onMouseDown, onMouseMove, onMouseUp });
    startDrag(scrollElement);
    expect(onMouseDown).toHaveBeenCalledOnce();
    expect(onMouseMove).toHaveBeenCalledOnce();

    fireEvent.mouseUp(scrollElement, { button: 0, buttons: 0 });
    expect(onMouseUp).toHaveBeenCalledOnce();
    expect(scrollElement).toHaveClass("cursor-grab");
    fireEvent.mouseMove(scrollElement, { buttons: 0, clientX: 100 });
    expect(scrollElement.scrollLeft).toBe(60);

    cancelDrag = true;
    fireEvent.mouseDown(scrollElement, { button: 0, buttons: 1, clientX: 160 });
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 100 });
    expect(onMouseDown).toHaveBeenCalledTimes(2);
    expect(scrollElement.scrollLeft).toBe(60);
  });

  it("forwards native attributes, focus events, and refs to the correct elements", () => {
    const scrollRef = createRef();
    const itemRef = createRef();
    const onFocus = vi.fn();
    render(
      <ScrollDeck
        ref={scrollRef}
        id="filter-row"
        title="Filter controls"
        role="group"
        tabIndex={-1}
        aria-label="Filters"
        aria-describedby="filter-help"
        data-purpose="filters"
        onFocus={onFocus}
      >
        <ScrollDeck.Item ref={itemRef} data-testid="filter-item">
          Open
        </ScrollDeck.Item>
      </ScrollDeck>
    );
    const element = screen.getByRole("group", { name: "Filters" });
    expect(scrollRef.current).toBe(element);
    expect(itemRef.current).toBe(screen.getByTestId("filter-item"));
    expect(element).toHaveAttribute("id", "filter-row");
    expect(element).toHaveAttribute("title", "Filter controls");
    expect(element).toHaveAttribute("tabindex", "-1");
    expect(element).toHaveAttribute("aria-describedby", "filter-help");
    expect(element).toHaveAttribute("data-purpose", "filters");
    fireEvent.focus(element);
    expect(onFocus).toHaveBeenCalledOnce();
  });
});

describe("ScrollDeck overflow", () => {
  let resizeObservers;

  beforeEach(() => {
    resizeObservers = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback) {
          this.trigger = () => callback([]);
          this.observe = vi.fn();
          this.disconnect = vi.fn();
          resizeObservers.push(this);
        }
      }
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("supports disabling keyboard scrolling and choosing an arrow-key step", () => {
    const { scrollElement, rerender } = renderScrollRow({ keyboardEnabled: false });
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });
    act(() => resizeObservers[0].trigger());

    expect(scrollElement).not.toHaveAttribute("tabindex");
    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(0);

    rerender(
      <ScrollDeck scrollStep={96}>
        <button>Open</button>
      </ScrollDeck>
    );
    expect(scrollElement).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(96);
    fireEvent.keyDown(scrollElement, { key: "ArrowLeft" });
    expect(scrollElement.scrollLeft).toBe(0);
  });

  it("lets custom keyboard handlers cancel scrolling while scroll events still refresh fades", () => {
    const onKeyDown = vi.fn((event) => event.preventDefault());
    const onScroll = vi.fn((event) => event.preventDefault());
    const { scrollElement } = renderScrollRow({ onKeyDown, onScroll });
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });
    act(() => resizeObservers[0].trigger());

    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(scrollElement.scrollLeft).toBe(0);

    scrollElement.scrollLeft = 600;
    fireEvent.scroll(scrollElement);
    expect(onScroll).toHaveBeenCalledOnce();
    expect(scrollElement.parentElement).toHaveClass("before:opacity-100", "after:opacity-0");
  });

  it("uses safe numeric defaults and clamps negative transition durations to zero", () => {
    const { scrollElement } = renderScrollRow({
      dragThreshold: NaN,
      scrollStep: Infinity,
      fadeDuration: -20,
    });
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });
    act(() => resizeObservers[0].trigger());

    fireEvent.mouseDown(scrollElement, { button: 0, buttons: 1, clientX: 220 });
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 217 });
    expect(scrollElement.scrollLeft).toBe(0);
    fireEvent.mouseMove(scrollElement, { buttons: 1, clientX: 210 });
    expect(scrollElement.scrollLeft).toBe(10);
    fireEvent.mouseUp(scrollElement, { button: 0, buttons: 0 });
    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(50);
    expect(scrollElement.parentElement.style.getPropertyValue("--scrolldeck-fade-duration")).toBe(
      "0ms"
    );
  });

  it("refreshes fades when an existing item's content changes width", () => {
    const { scrollElement } = renderScrollRow();
    let contentWidth = 300;
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, get: () => contentWidth },
    });
    act(() => resizeObservers[0].trigger());
    expect(scrollElement.parentElement).toHaveClass("after:opacity-0");

    const observer = resizeObservers.find((instance) =>
      instance.observe.mock.calls.some(([element]) => element === scrollElement.firstElementChild)
    );
    expect(observer).toBeDefined();
    contentWidth = 900;
    act(() => observer.trigger());

    expect(scrollElement.parentElement).toHaveClass("after:opacity-100");
  });

  it("shows the correct physical edge fades throughout an RTL scroll", () => {
    const { scrollElement } = renderScrollRow();
    scrollElement.style.direction = "rtl";
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });

    fireEvent.scroll(scrollElement);
    expect(scrollElement.parentElement).toHaveClass("before:opacity-100", "after:opacity-0");

    scrollElement.scrollLeft = -200;
    fireEvent.scroll(scrollElement);
    expect(scrollElement.parentElement).toHaveClass("before:opacity-100", "after:opacity-100");

    scrollElement.scrollLeft = -650;
    fireEvent.scroll(scrollElement);
    expect(scrollElement.parentElement).toHaveClass("before:opacity-0", "after:opacity-100");
  });

  it("exposes overflowing content as a named, keyboard-scrollable region", () => {
    const { scrollElement, button } = renderScrollRow({ "aria-label": "Filters", dir: "ltr" });
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });
    act(() => resizeObservers[0].trigger());

    expect(screen.getByRole("region", { name: "Filters" })).toBe(scrollElement);
    expect(scrollElement).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(40);
    fireEvent.keyDown(scrollElement, { key: "End" });
    expect(scrollElement.scrollLeft).toBe(600);
    fireEvent.keyDown(scrollElement, { key: "Home" });
    expect(scrollElement.scrollLeft).toBe(0);

    fireEvent.keyDown(button, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(0);
    fireEvent.keyDown(scrollElement, { key: "ArrowRight", ctrlKey: true });
    expect(scrollElement.scrollLeft).toBe(0);
  });

  it("updates overflow and observes new items when children are added or removed", async () => {
    const { container, rerender } = render(
      <ScrollDeck>
        <button>First</button>
      </ScrollDeck>
    );
    const wrapper = container.firstElementChild;
    const scrollElement = wrapper.firstElementChild;
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, get: () => scrollElement.children.length * 200 },
    });
    act(() => resizeObservers[0].trigger());
    expect(scrollElement).not.toHaveAttribute("tabindex");

    rerender(
      <ScrollDeck>
        <button>First</button>
        <button>Second</button>
      </ScrollDeck>
    );
    await waitFor(() => expect(scrollElement).toHaveAttribute("tabindex", "0"));
    expect(wrapper).toHaveClass("after:opacity-100");
    expect(resizeObservers[0].observe).toHaveBeenCalledWith(scrollElement.children[1]);

    rerender(
      <ScrollDeck>
        <button>First</button>
      </ScrollDeck>
    );
    await waitFor(() => expect(scrollElement).not.toHaveAttribute("tabindex"));
    expect(wrapper).toHaveClass("after:opacity-0");
  });

  it("keeps keyboard scrolling within the RTL scroll bounds", () => {
    const { scrollElement } = renderScrollRow({ dir: "rtl" });
    scrollElement.style.direction = "rtl";
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });
    act(() => resizeObservers[0].trigger());
    expect(scrollElement.parentElement).toHaveAttribute("dir", "rtl");

    fireEvent.keyDown(scrollElement, { key: "ArrowLeft" });
    expect(scrollElement.scrollLeft).toBe(-40);
    fireEvent.keyDown(scrollElement, { key: "End" });
    expect(scrollElement.scrollLeft).toBe(-600);
    fireEvent.keyDown(scrollElement, { key: "ArrowLeft" });
    expect(scrollElement.scrollLeft).toBe(-600);
    fireEvent.keyDown(scrollElement, { key: "Home" });
    expect(scrollElement.scrollLeft).toBe(0);
    fireEvent.keyDown(scrollElement, { key: "ArrowRight" });
    expect(scrollElement.scrollLeft).toBe(0);
  });

  it("still updates overflow on window resize without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { scrollElement } = renderScrollRow();
    Object.defineProperties(scrollElement, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 900 },
    });

    fireEvent.resize(window);

    expect(scrollElement).toHaveAttribute("tabindex", "0");
    expect(scrollElement.parentElement).toHaveClass("after:opacity-100");
  });
});
