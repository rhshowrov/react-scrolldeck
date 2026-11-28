import type {
  CSSProperties,
  ForwardRefExoticComponent,
  HTMLAttributes,
  RefAttributes,
} from "react";

export type ScrollDeckStyle = CSSProperties & {
  [property: `--${string}`]: string | number | undefined;
};

export interface ScrollDeckProps extends Omit<HTMLAttributes<HTMLDivElement>, "style"> {
  /** Outer-wrapper styles. Native HTML attributes target the inner scroll surface. */
  style?: ScrollDeckStyle;
  /** Explicit outer-wrapper class slot; merged after className. */
  wrapperClassName?: string;
  /** Explicit outer-wrapper style slot; merged after style. */
  wrapperStyle?: ScrollDeckStyle;
  /** Scrolling surface classes. Native attributes, events and ref target this surface. */
  scrollClassName?: string;
  scrollStyle?: ScrollDeckStyle;
  /** CSS gap between direct items. Default: "8px". */
  gap?: string;
  /** Enable mouse dragging. Default: true. */
  dragEnabled?: boolean;
  /** Pixels required to start dragging. Default: 6. */
  dragThreshold?: number;
  /** Built-in key handling and automatic overflowing-row Tab stop. Default: true. */
  keyboardEnabled?: boolean;
  /** Pixels moved by Left/Right. Default: 40. */
  scrollStep?: number;
  /** Fade surface color. Default: "#ffffff". */
  fadeColor?: string;
  /** CSS fade width. Default: "24px". */
  fadeWidth?: string;
  /** Fade duration in milliseconds. Default: 160. Reduced motion takes priority. */
  fadeDuration?: number;
  showFade?: boolean;
  /** Hide native scrollbars. Default: true. Use false to retain native scroll controls. */
  hideScrollbar?: boolean;
}

export interface ScrollDeckItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "style"> {
  style?: ScrollDeckStyle;
  /** CSS minimum width. Default: "max-content". */
  minWidth?: string;
}

export declare const ScrollDeckItem: ForwardRefExoticComponent<
  ScrollDeckItemProps & RefAttributes<HTMLDivElement>
>;

export declare const ScrollDeck: ForwardRefExoticComponent<
  ScrollDeckProps & RefAttributes<HTMLDivElement>
> & { Item: typeof ScrollDeckItem };

export default ScrollDeck;
