// Outline painter
//
// Draws the highlighted-column strips and the month outline over the grid.
// Every day cell sits inside its slot with a 2px margin (.litsycal-day-btn),
// and the grid has 1px padding around the slots (.litsycal-grid), so a 2px
// line centred on any slot boundary clears every cell by 1px. The outline
// follows those boundaries, so it never touches a cell's own background
// (today, selection, hover).

const LINE_WIDTH = 2;
const RADIUS     = 5;

export class OutlinePainter {
    configure(isDark, highlightCols) {
        this._isDark        = isDark;
        this._highlightCols = highlightCols;
    }

    // width/height: the drawing area. xs: the 8 column boundaries, ys: the
    // numRows + 1 row boundaries (see _slotBoundaries() in calendarWidget.js).
    paint(ctx, width, height, xs, ys, firstCol, lastCol, lastRow) {
        const dark  = this._isDark;
        const shade = dark ? 1 : 0;

        // One rectangle per run of adjacent columns, so a weekend reads as a
        // single strip without an anti-aliased seam between its columns. An
        // edge column's strip runs over the grid padding too, to line up
        // with its day-name cell above.
        for (let c = 0; c < 7; c++) {
            if (!this._highlightCols.has(c))
                continue;
            let end = c;
            while (end + 1 < 7 && this._highlightCols.has(end + 1))
                end++;
            const left  = c === 0 ? 0 : xs[c];
            const right = end === 6 ? width : xs[end + 1];
            ctx.rectangle(left, 0, right - left, height);
            c = end;
        }
        ctx.setSourceRGBA(shade, shade, shade, dark ? 0.07 : 0.06);
        ctx.fill();

        // Whole-pixel positions keep the 2px line crisp.
        const X = c => Math.round(xs[c]);
        const Y = r => Math.round(ys[r]);

        // The month is one run of days, so its outline is a single polygon,
        // listed clockwise from the first day's top-left corner.
        const pts = [[X(firstCol), Y(0)], [X(7), Y(0)]];
        if (lastCol < 6)
            pts.push([X(7), Y(lastRow)], [X(lastCol + 1), Y(lastRow)], [X(lastCol + 1), Y(lastRow + 1)]);
        else
            pts.push([X(7), Y(lastRow + 1)]);
        pts.push([X(0), Y(lastRow + 1)]);
        if (firstCol > 0)
            pts.push([X(0), Y(1)], [X(firstCol), Y(1)]);

        this._roundedPolygon(ctx, pts);
        ctx.setLineWidth(LINE_WIDTH);
        ctx.setSourceRGBA(shade, shade, shade, dark ? 0.38 : 0.28);
        ctx.stroke();
        ctx.$dispose();
    }

    // Closed path through pts with every corner rounded. Starts halfway
    // along the last edge so the first corner is rounded like the others.
    _roundedPolygon(ctx, pts) {
        const n = pts.length;
        const [lx, ly] = pts[n - 1];
        const [fx, fy] = pts[0];
        ctx.moveTo((lx + fx) / 2, (ly + fy) / 2);

        for (let i = 0; i < n; i++) {
            const [px, py] = pts[(i + n - 1) % n];
            const [x, y]   = pts[i];
            const [nx, ny] = pts[(i + 1) % n];
            const inLen  = Math.hypot(x - px, y - py);
            const outLen = Math.hypot(nx - x, ny - y);
            const r = Math.min(RADIUS, inLen / 2, outLen / 2);
            ctx.lineTo(x - (x - px) / inLen * r, y - (y - py) / inLen * r);
            ctx.curveTo(x, y, x, y, x + (nx - x) / outLen * r, y + (ny - y) / outLen * r);
        }
        ctx.closePath();
    }
}
