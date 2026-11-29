import { useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './App.module.css';

export default function ResponsiveSongTable({ children, hidden }: { children: ReactNode; hidden: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const viewport = viewportRef.current!;
    const frame = frameRef.current!;
    const container = tableRef.current!;
    const table = container.querySelector('table')!;
    let active = true;
    let scale = 1;
    let combinationWidth = 0;
    let memberWidth = 0;
    let scrollFrame = 0;
    let resizeFrame = 0;
    let viewportWidth = 0;

    // Native sticky offsets are calculated before transforms. Apply offsets in
    // table coordinates so the header and song column still pin to the page.
    const pinCells = () => {
      if (!active || !viewport.getClientRects().length) return;
      const rect = table.getBoundingClientRect();
      const headerHeight = table.tHead?.offsetHeight ?? 0;
      const visualTop = window.visualViewport?.offsetTop ?? 0;
      const visualLeft = window.visualViewport?.offsetLeft ?? 0;
      const top = Math.min(Math.max(0, (visualTop - rect.top) / scale), table.offsetHeight - headerHeight);
      const left = Math.min(Math.max(0, (visualLeft - rect.left) / scale - combinationWidth), 10 * memberWidth);
      container.style.setProperty('--sticky-top', `${Math.max(0, top)}px`);
      container.style.setProperty('--sticky-left', `${left}px`);
    };
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        pinCells();
      });
    };
    const fit = () => {
      if (!active) return;
      const width = viewport.getBoundingClientRect().width;
      viewportWidth = width;
      if (width <= 0) return;

      // Transforms leave intrinsic text metrics unchanged. Only rendered rows
      // participate, so both columns shrink again when the results change.
      let informationWidth = 0;
      for (const [contentClass, widthProperty] of [
        ['song-title', '--song-column-width'],
        ['combination-content', '--combination-column-width'],
      ]) {
        let columnWidth = 0;
        container.querySelectorAll<HTMLElement>(`.${styles[contentClass]}`).forEach(content => {
          const cellStyle = getComputedStyle(content.parentElement!);
          columnWidth = Math.max(columnWidth, content.offsetWidth
            + parseFloat(cellStyle.paddingLeft) + parseFloat(cellStyle.paddingRight)
            + parseFloat(cellStyle.borderLeftWidth) + parseFloat(cellStyle.borderRightWidth));
        });
        const measuredWidth = Math.ceil(columnWidth);
        container.style.setProperty(widthProperty, `${measuredWidth}px`);
        informationWidth += measuredWidth;
        if (contentClass === 'combination-content') combinationWidth = measuredWidth;
      }
      const style = getComputedStyle(container);
      memberWidth = parseFloat(style.getPropertyValue('--member-column-width'));
      const borderWidth = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
      // Reserve all ten member columns before scaling; fit the first five.
      const fullWidth = informationWidth + 10 * memberWidth;
      container.style.setProperty('--table-width', `${fullWidth}px`);
      const initialWidth = informationWidth + 5 * memberWidth + borderWidth;
      scale = Math.min(1, Math.max(1, Math.floor(width) - 1) / initialWidth);
      container.style.transform = `scale(${scale})`;
      // Give the transformed table its actual page footprint, without an inner
      // scroll area or the blank overflow from its unscaled layout dimensions.
      frame.style.width = `${(fullWidth + borderWidth) * scale}px`;
      frame.style.height = `${container.offsetHeight * scale}px`;
      pinCells();
    };
    fit();
    // Updating the frame also changes the viewport height. Only a width change
    // needs another fit; otherwise ResizeObserver would feed back into itself.
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== viewportWidth) {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(fit);
      }
    });
    observer.observe(viewport);
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener('loadingdone', fit);
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.visualViewport?.addEventListener('scroll', onScroll, { passive: true });
    window.visualViewport?.addEventListener('resize', onScroll);
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(resizeFrame);
      document.fonts.removeEventListener('loadingdone', fit);
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', onScroll);
      window.visualViewport?.removeEventListener('scroll', onScroll);
      window.visualViewport?.removeEventListener('resize', onScroll);
    };
  }, [children, hidden]);

  return <div ref={viewportRef} className={styles['table-viewport']} hidden={hidden}>
    <div ref={frameRef} className={styles['table-frame']}>
      <div ref={tableRef} className={styles['table-container']} role="region" aria-label="歌曲站位结果表格">
        {children}
      </div>
    </div>
  </div>;
}
