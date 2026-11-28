import { createRef } from "react";
import ScrollDeck, {
  ScrollDeck as NamedScrollDeck,
  ScrollDeckItem,
  type ScrollDeckProps,
} from "react-scrolldeck";

const ref = createRef<HTMLDivElement>();
const options: ScrollDeckProps = {
  dragEnabled: true,
  scrollStep: 64,
  style: { "--scrolldeck-fade-color": "white" },
};
export const valid = (
  <ScrollDeck
    {...options}
    ref={ref}
    id="filters"
    role="region"
    tabIndex={-1}
    aria-label="Filters"
    data-purpose="filters"
    scrollClassName="items-center"
    wrapperClassName="rounded"
    wrapperStyle={{ "--scrolldeck-fade-color": "black" }}
    hideScrollbar={false}
    scrollStyle={{ paddingBottom: 4 }}
    onScroll={(event) => void event.currentTarget.scrollLeft}
  >
    <ScrollDeck.Item minWidth="200px" ref={ref}>
      All
    </ScrollDeck.Item>
    <ScrollDeckItem>Open</ScrollDeckItem>
  </ScrollDeck>
);
export const named = <NamedScrollDeck />;
// @ts-expect-error keyboard step is numeric
export const invalidStep = <ScrollDeck scrollStep="fast" />;
// @ts-expect-error the ref must target a div
export const invalidRef = <ScrollDeck ref={createRef<HTMLButtonElement>()} />;
