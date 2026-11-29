import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import styles from './App.module.css';

export default function ResponsiveSongTable({ children, hidden }: { children: ReactNode; hidden: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const viewport = viewportRef.current!;
    const table = tableRef.current!;
    let active = true;
    const fit = () => {
      if (!active) return;
      const width = viewport.getBoundingClientRect().width;
      if (width > 0) {
        // Measure intrinsic text widths in unzoomed CSS pixels. Only rendered
        // rows participate, so filtering can shrink the column again.
        for (const [contentClass, widthProperty] of [
          ['song-title', '--song-column-width'],
          ['combination-content', '--combination-column-width'],
        ]) {
          let columnWidth = 0;
          table.querySelectorAll<HTMLElement>(`.${styles[contentClass]}`).forEach(content => {
            const cellStyle = getComputedStyle(content.parentElement!);
            columnWidth = Math.max(columnWidth, content.offsetWidth
              + parseFloat(cellStyle.paddingLeft) + parseFloat(cellStyle.paddingRight)
              + parseFloat(cellStyle.borderLeftWidth) + parseFloat(cellStyle.borderRightWidth));
          });
          table.style.setProperty(widthProperty, `${Math.ceil(columnWidth)}px`);
        }
        const style = getComputedStyle(table);
        const memberWidth = parseFloat(style.getPropertyValue('--member-column-width'));
        // Fit the two information columns and positions 1–5. Positions 6–10
        // retain the same scale and remain accessible through page scrolling.
        const initialWidth = parseFloat(style.width) - 5 * memberWidth;
        setScale(Math.min(1, width / initialWidth));
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    // Web fonts can change text metrics after the first render.
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      active = false;
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [children, hidden]);

  return <div ref={viewportRef} className={styles['table-viewport']} hidden={hidden}>
    <div ref={tableRef} className={styles['table-container']} style={{ zoom: scale }} role="region" aria-label="歌曲站位结果表格">
      {children}
    </div>
  </div>;
}
