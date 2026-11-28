import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import ScrollDeck from "react-scrolldeck";
import "./styles.css";

function App() {
  const [rtl, setRtl] = useState(false);
  const [dragEnabled, setDragEnabled] = useState(true);
  const [active, setActive] = useState("All");
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(8);
  const [hideScrollbar, setHideScrollbar] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-6 font-sans text-slate-900">
      <header className="space-y-2">
        <p className="text-sm font-medium text-slate-500">Installed package example</p>
        <h1 className="text-3xl font-semibold">ScrollDeck</h1>
        <p>Drag the row, focus it and use the arrow keys, or swipe on a touch device.</p>
      </header>
      <section aria-label="Example controls" className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={rtl} onChange={(event) => setRtl(event.target.checked)} />
          RTL
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={dragEnabled}
            onChange={(event) => setDragEnabled(event.target.checked)}
          />
          Mouse dragging
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={hideScrollbar}
            onChange={(event) => setHideScrollbar(event.target.checked)}
          />
          Hide scrollbar
        </label>
        <button
          type="button"
          className="rounded border px-3 py-2"
          onClick={() => setCount((value) => value + 1)}
        >
          Add item
        </button>
        <button
          type="button"
          className="rounded border px-3 py-2"
          onClick={() => scrollRef.current?.scrollTo({ left: 0 })}
        >
          Return to start
        </button>
      </section>
      <section aria-label="Scrollable controls" className="rounded-xl border border-slate-200 p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            aria-controls="demo-scroll-row"
            className="cursor-pointer rounded border px-3 py-2 hover:bg-slate-100"
            onClick={() => scrollRef.current?.scrollBy({ left: -240 })}
          >
            Scroll left
          </button>
          <button
            type="button"
            aria-controls="demo-scroll-row"
            className="cursor-pointer rounded border px-3 py-2 hover:bg-slate-100"
            onClick={() => scrollRef.current?.scrollBy({ left: 240 })}
          >
            Scroll right
          </button>
        </div>
        <ScrollDeck
          ref={scrollRef}
          id="demo-scroll-row"
          aria-label="Demo filters"
          dir={rtl ? "rtl" : "ltr"}
          dragEnabled={dragEnabled}
          hideScrollbar={hideScrollbar}
          gap="12px"
          scrollStep={64}
          scrollClassName="items-center"
          scrollStyle={{ paddingBlock: 8 }}
        >
          <>
            {["All", "Open", "Completed"].map((label) => (
              <button
                type="button"
                key={label}
                aria-pressed={active === label}
                onClick={() => setActive(label)}
                className={`rounded-full border px-4 py-2 ${active === label ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"}`}
              >
                {label}
              </button>
            ))}
          </>
          <ScrollDeck.Item minWidth="220px">
            <input
              aria-label="Search example items"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Select or edit this text"
              className="w-full rounded border border-slate-300 px-3 py-2"
            />
          </ScrollDeck.Item>
          {Array.from({ length: count }, (_, index) => (
            <button
              type="button"
              key={index}
              onClick={() => setActive(`Item ${index + 1}`)}
              className="rounded border border-slate-300 bg-white px-4 py-2"
            >
              Item {index + 1}
            </button>
          ))}
        </ScrollDeck>
      </section>
      <p role="status">
        Selected: {active}
        {query ? ` · Search: ${query}` : ""}
      </p>
      <p className="text-sm text-slate-500">
        The example imports the local packed archive and registers its dist folder with Tailwind v4.
      </p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
