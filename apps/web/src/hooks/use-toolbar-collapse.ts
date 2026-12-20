import { useEffect, useId, useRef, useState } from 'react';

const COLLAPSIBLE_SELECTOR =
  ':scope :has(input:not([type=date],[type=number],[type=checkbox],[type=hidden])) > div:not([data-filter-keep]):not(:has(input:not([type=date],[type=number],[type=checkbox],[type=hidden])))';

export function useToolbarCollapse() {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [collapsible, setCollapsible] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setCollapsible(el.querySelectorAll(COLLAPSIBLE_SELECTOR).length > 0);
    update();
    const observer = new MutationObserver(update);
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return {
    id,
    ref,
    collapsible,
    expanded,
    collapsed: collapsible && !expanded,
    toggle: () => setExpanded((v) => !v),
  };
}
