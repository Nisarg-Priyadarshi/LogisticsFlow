const escapeCsvValue = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);

  let str = String(value);
  // Neutralize potential spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsvRow = (cells) => cells.map(escapeCsvValue).join(',');

export const buildAnalyticsCsvReport = (report) => {
  const lines = [];
  const { dateRange, summary, statusDistribution, driverPerformance, dailyTrends, generatedAt } =
    report;

  lines.push(toCsvRow(['LogisticsFlow Analytics & Operational Report']));
  lines.push(toCsvRow(['Date Filter', dateRange.presetLabel]));
  lines.push(toCsvRow(['Selected Date Range', `${dateRange.startDate} to ${dateRange.endDate}`]));
  lines.push(toCsvRow(['Filter Basis', 'Delivery creation date (createdAt)']));
  lines.push(toCsvRow(['Generated At', generatedAt]));
  lines.push('');

  lines.push(toCsvRow(['Delivery Performance Summary']));
  lines.push(toCsvRow(['Metric', 'Value']));
  lines.push(toCsvRow(['Total Deliveries', summary.totalDeliveries]));
  lines.push(toCsvRow(['Successfully Delivered', summary.deliveredSuccessfully]));
  lines.push(toCsvRow(['Failed Deliveries', summary.failedDeliveries]));
  lines.push(toCsvRow(['Returned Deliveries', summary.returnedDeliveries]));
  lines.push(toCsvRow(['Pending Deliveries', summary.pendingDeliveries]));
  lines.push(toCsvRow(['In Transit Deliveries', summary.inTransitDeliveries]));
  lines.push(toCsvRow(['Delayed Active Deliveries', summary.delayedDeliveries]));
  lines.push(toCsvRow(['Delivery Success Rate (%)', summary.deliverySuccessRate]));
  lines.push('');

  lines.push(toCsvRow(['Delivery Status Distribution']));
  lines.push(toCsvRow(['Status', 'Count', 'Share (%)']));
  for (const item of statusDistribution) {
    const share =
      summary.totalDeliveries > 0
        ? Number(((item.value / summary.totalDeliveries) * 100).toFixed(1))
        : 0;
    lines.push(toCsvRow([item.name, item.value, share]));
  }
  lines.push('');

  lines.push(toCsvRow(['Driver Performance Report (Reassigned deliveries counted once via latest active assignment)']));
  lines.push(
    toCsvRow([
      'Driver Name',
      'Vehicle Number',
      'Vehicle Type',
      'Total Assigned Deliveries',
      'Successfully Delivered',
      'Failed Deliveries',
      'Returned Deliveries',
      'Delivery Success Rate (%)',
    ])
  );
  for (const driver of driverPerformance) {
    lines.push(
      toCsvRow([
        driver.driverName,
        driver.vehicleNumber,
        driver.vehicleType,
        driver.totalAssignedDeliveries,
        driver.successfullyDelivered,
        driver.failedDeliveries,
        driver.returnedDeliveries,
        driver.deliverySuccessRate,
      ])
    );
  }
  lines.push('');

  lines.push(toCsvRow(['Daily Delivery Trends']));
  lines.push(
    toCsvRow([
      'Date',
      'Total Dispatched',
      'Delivered',
      'Failed',
      'Returned',
      'In Transit',
      'Pending',
    ])
  );
  for (const day of dailyTrends) {
    lines.push(
      toCsvRow([
        day.date,
        day.total,
        day.delivered,
        day.failed,
        day.returned,
        day.inTransit,
        day.pending,
      ])
    );
  }

  return `${lines.join('\r\n')}\r\n`;
};

const sanitizePdfText = (value) => {
  const str = String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, '?');
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
};

const truncateText = (value, maxChars) => {
  const str = String(value ?? '');
  if (str.length <= maxChars) return str;
  if (maxChars <= 3) return str.slice(0, maxChars);
  return `${str.slice(0, maxChars - 3)}...`;
};

const formatPdfTimestamp = (isoString) => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString || '');
  return `${date.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
};

/**
 * Generates a clean multi-page PDF 1.4 operational report using core Helvetica fonts
 * without external binary dependencies.
 */
export const buildAnalyticsPdfReport = (report) => {
  const PAGE_WIDTH = 595;
  const PAGE_HEIGHT = 842;
  const MARGIN_X = 40;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
  const BOTTOM_LIMIT = 56;

  const pages = [];
  let ops = [];
  let cursorY = PAGE_HEIGHT - 44;

  const startNewPage = () => {
    if (ops.length > 0) {
      pages.push(ops.join('\n'));
    }
    ops = [];
    cursorY = PAGE_HEIGHT - 48;
  };

  const ensureSpace = (neededHeight) => {
    if (cursorY - neededHeight < BOTTOM_LIMIT) {
      startNewPage();
      return true;
    }
    return false;
  };

  const drawRect = (x, yBottom, w, h, fillRgb) => {
    const [r, g, b] = fillRgb;
    ops.push(`${r} ${g} ${b} rg`);
    ops.push(`${x} ${yBottom} ${w} ${h} re f`);
  };

  const drawStrokeRect = (x, yBottom, w, h, strokeRgb, lineWidth = 0.75) => {
    const [r, g, b] = strokeRgb;
    ops.push(`${lineWidth} w`);
    ops.push(`${r} ${g} ${b} RG`);
    ops.push(`${x} ${yBottom} ${w} ${h} re S`);
  };

  const drawLine = (x1, y1, x2, y2, strokeRgb, lineWidth = 0.6) => {
    const [r, g, b] = strokeRgb;
    ops.push(`${lineWidth} w`);
    ops.push(`${r} ${g} ${b} RG`);
    ops.push(`${x1} ${y1} m ${x2} ${y2} l S`);
  };

  const drawText = (
    text,
    x,
    y,
    { font = 'F1', size = 10, color = [0.06, 0.09, 0.16] } = {}
  ) => {
    const [r, g, b] = color;
    ops.push('BT');
    ops.push(`/${font} ${size} Tf`);
    ops.push(`${r} ${g} ${b} rg`);
    ops.push(`1 0 0 1 ${x} ${y} Tm`);
    ops.push(`(${sanitizePdfText(text)}) Tj`);
    ops.push('ET');
  };

  const drawSectionHeading = (title, subtitle = '') => {
    ensureSpace(44);
    drawText(title, MARGIN_X, cursorY, {
      font: 'F2',
      size: 12,
      color: [0.06, 0.09, 0.16],
    });
    cursorY -= 14;
    if (subtitle) {
      drawText(subtitle, MARGIN_X, cursorY, {
        font: 'F1',
        size: 8.5,
        color: [0.39, 0.45, 0.55],
      });
      cursorY -= 12;
    }
    drawLine(MARGIN_X, cursorY + 4, PAGE_WIDTH - MARGIN_X, cursorY + 4, [0.89, 0.91, 0.94]);
    cursorY -= 10;
  };

  const { dateRange, summary, statusDistribution, driverPerformance, dailyTrends, generatedAt } =
    report;

  // Report Header Banner
  const bannerHeight = 68;
  drawRect(MARGIN_X, PAGE_HEIGHT - 36 - bannerHeight, CONTENT_WIDTH, bannerHeight, [
    0.04, 0.09, 0.16,
  ]);
  drawText('LogisticsFlow - Analytics & Operational Report', MARGIN_X + 16, PAGE_HEIGHT - 60, {
    font: 'F2',
    size: 15,
    color: [1, 1, 1],
  });
  drawText(
    `Date Filter: ${dateRange.presetLabel} (${dateRange.startDate} to ${dateRange.endDate})`,
    MARGIN_X + 16,
    PAGE_HEIGHT - 78,
    {
      font: 'F1',
      size: 9.5,
      color: [0.8, 0.86, 0.95],
    }
  );
  drawText(
    `Basis: Delivery creation date (createdAt)  |  Generated: ${formatPdfTimestamp(generatedAt)}`,
    MARGIN_X + 16,
    PAGE_HEIGHT - 92,
    {
      font: 'F1',
      size: 8.5,
      color: [0.64, 0.72, 0.82],
    }
  );

  cursorY = PAGE_HEIGHT - 36 - bannerHeight - 24;

  // KPI Summary Cards Grid (4 columns x 2 rows)
  drawSectionHeading(
    'Delivery Performance Summary',
    'Operational totals and success rate across the selected reporting period'
  );

  const kpiCards = [
    { label: 'Total Deliveries', value: String(summary.totalDeliveries) },
    { label: 'Successfully Delivered', value: String(summary.deliveredSuccessfully) },
    { label: 'Delivery Success Rate', value: `${summary.deliverySuccessRate}%` },
    { label: 'In Transit', value: String(summary.inTransitDeliveries) },
    { label: 'Pending Deliveries', value: String(summary.pendingDeliveries) },
    { label: 'Failed Deliveries', value: String(summary.failedDeliveries) },
    { label: 'Returned Deliveries', value: String(summary.returnedDeliveries) },
    { label: 'Delayed Active', value: String(summary.delayedDeliveries) },
  ];

  const cardGap = 10;
  const cardWidth = (CONTENT_WIDTH - cardGap * 3) / 4;
  const cardHeight = 42;

  for (let row = 0; row < 2; row += 1) {
    ensureSpace(cardHeight + 12);
    const yBottom = cursorY - cardHeight;
    for (let col = 0; col < 4; col += 1) {
      const idx = row * 4 + col;
      const card = kpiCards[idx];
      const x = MARGIN_X + col * (cardWidth + cardGap);
      drawRect(x, yBottom, cardWidth, cardHeight, [0.97, 0.98, 0.99]);
      drawStrokeRect(x, yBottom, cardWidth, cardHeight, [0.89, 0.91, 0.94]);
      drawText(card.label, x + 8, yBottom + 27, {
        font: 'F1',
        size: 8,
        color: [0.39, 0.45, 0.55],
      });
      drawText(card.value, x + 8, yBottom + 10, {
        font: 'F2',
        size: 13,
        color: [0.06, 0.09, 0.16],
      });
    }
    cursorY = yBottom - 12;
  }

  cursorY -= 8;

  // Generic table renderer with automatic page breaks
  const drawTable = ({ title, subtitle, columns, rows, emptyMessage }) => {
    drawSectionHeading(title, subtitle);

    if (!rows.length) {
      ensureSpace(24);
      drawText(emptyMessage, MARGIN_X, cursorY, {
        font: 'F1',
        size: 9.5,
        color: [0.39, 0.45, 0.55],
      });
      cursorY -= 20;
      return;
    }

    const headerHeight = 22;
    const rowHeight = 19;

    const renderHeader = () => {
      const yBottom = cursorY - headerHeight;
      drawRect(MARGIN_X, yBottom, CONTENT_WIDTH, headerHeight, [0.94, 0.96, 0.98]);
      drawStrokeRect(MARGIN_X, yBottom, CONTENT_WIDTH, headerHeight, [0.85, 0.88, 0.92]);
      let x = MARGIN_X + 8;
      for (const col of columns) {
        drawText(truncateText(col.label, col.maxChars || 24), x, yBottom + 7, {
          font: 'F2',
          size: 8.5,
          color: [0.2, 0.25, 0.33],
        });
        x += col.width;
      }
      cursorY = yBottom;
    };

    ensureSpace(headerHeight + rowHeight);
    renderHeader();

    rows.forEach((row, index) => {
      if (cursorY - rowHeight < BOTTOM_LIMIT) {
        startNewPage();
        drawText(`${title} (continued)`, MARGIN_X, cursorY, {
          font: 'F2',
          size: 10.5,
          color: [0.06, 0.09, 0.16],
        });
        cursorY -= 14;
        renderHeader();
      }

      const yBottom = cursorY - rowHeight;
      if (index % 2 === 1) {
        drawRect(MARGIN_X, yBottom, CONTENT_WIDTH, rowHeight, [0.98, 0.99, 1]);
      }
      drawLine(MARGIN_X, yBottom, PAGE_WIDTH - MARGIN_X, yBottom, [0.92, 0.94, 0.96], 0.5);

      let x = MARGIN_X + 8;
      for (const col of columns) {
        drawText(truncateText(row[col.key] ?? '', col.maxChars || 24), x, yBottom + 6, {
          font: 'F1',
          size: 8.5,
          color: [0.12, 0.16, 0.23],
        });
        x += col.width;
      }
      cursorY = yBottom;
    });

    cursorY -= 18;
  };

  // Status Distribution Table
  drawTable({
    title: 'Delivery Status Breakdown',
    subtitle: 'Distribution of deliveries created in the selected range by current status',
    columns: [
      { key: 'name', label: 'Status', width: 220, maxChars: 34 },
      { key: 'count', label: 'Deliveries', width: 140, maxChars: 16 },
      { key: 'share', label: 'Share of Total', width: 140, maxChars: 16 },
    ],
    rows: statusDistribution.map((item) => ({
      name: item.name,
      count: String(item.value),
      share: `${
        summary.totalDeliveries > 0
          ? ((item.value / summary.totalDeliveries) * 100).toFixed(1)
          : '0.0'
      }%`,
    })),
    emptyMessage: 'No delivery records found in this date range.',
  });

  // Driver Performance Table
  drawTable({
    title: 'Driver Performance Report',
    subtitle:
      'Assigned deliveries, outcomes, and success rate (reassigned deliveries counted once via latest active assignment)',
    columns: [
      { key: 'driverName', label: 'Driver Name', width: 132, maxChars: 22 },
      { key: 'vehicleNumber', label: 'Vehicle No.', width: 84, maxChars: 14 },
      { key: 'assigned', label: 'Assigned', width: 62, maxChars: 10 },
      { key: 'delivered', label: 'Delivered', width: 62, maxChars: 10 },
      { key: 'failed', label: 'Failed', width: 52, maxChars: 8 },
      { key: 'returned', label: 'Returned', width: 58, maxChars: 8 },
      { key: 'rate', label: 'Success Rate', width: 65, maxChars: 10 },
    ],
    rows: driverPerformance.map((driver) => ({
      driverName: driver.driverName,
      vehicleNumber: driver.vehicleNumber,
      assigned: String(driver.totalAssignedDeliveries),
      delivered: String(driver.successfullyDelivered),
      failed: String(driver.failedDeliveries),
      returned: String(driver.returnedDeliveries),
      rate: `${driver.deliverySuccessRate}%`,
    })),
    emptyMessage: 'No active drivers found.',
  });

  // Daily Delivery Trends Table (non-zero days first, or latest 31 days to keep PDF concise)
  const trendRows = dailyTrends.filter(
    (d) => d.total > 0 || d.delivered > 0 || d.failed > 0 || d.returned > 0
  );
  drawTable({
    title: 'Daily Delivery Activity',
    subtitle: 'Days with dispatch or outcome activity in the selected range',
    columns: [
      { key: 'date', label: 'Date', width: 110, maxChars: 14 },
      { key: 'total', label: 'Total', width: 75, maxChars: 10 },
      { key: 'delivered', label: 'Delivered', width: 85, maxChars: 10 },
      { key: 'failed', label: 'Failed', width: 80, maxChars: 10 },
      { key: 'returned', label: 'Returned', width: 80, maxChars: 10 },
      { key: 'inTransit', label: 'In Transit', width: 85, maxChars: 10 },
    ],
    rows: trendRows.map((d) => ({
      date: d.date,
      total: String(d.total),
      delivered: String(d.delivered),
      failed: String(d.failed),
      returned: String(d.returned),
      inTransit: String(d.inTransit),
    })),
    emptyMessage: 'No daily delivery activity recorded in this date range.',
  });

  if (ops.length > 0) {
    pages.push(ops.join('\n'));
  }

  // Add page footers to every page
  const totalPages = pages.length;
  const finalizedStreams = pages.map((stream, index) => {
    const footerOps = [
      '0.5 w',
      '0.89 0.91 0.94 RG',
      `${MARGIN_X} 38 m ${PAGE_WIDTH - MARGIN_X} 38 l S`,
      'BT',
      '/F1 8 Tf',
      '0.45 0.51 0.6 rg',
      `1 0 0 1 ${MARGIN_X} 24 Tm`,
      `(${sanitizePdfText(`LogisticsFlow Operational Analytics  |  ${dateRange.startDate} to ${dateRange.endDate}`)}) Tj`,
      'ET',
      'BT',
      '/F1 8 Tf',
      '0.45 0.51 0.6 rg',
      `1 0 0 1 ${PAGE_WIDTH - MARGIN_X - 55} 24 Tm`,
      `(${sanitizePdfText(`Page ${index + 1} of ${totalPages}`)}) Tj`,
      'ET',
    ].join('\n');
    return `${stream}\n${footerOps}`;
  });

  // Assemble PDF objects
  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogObjId = addObject(''); // placeholder 1
  const pagesObjId = addObject(''); // placeholder 2
  const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageObjIds = [];
  for (const contentStream of finalizedStreams) {
    const streamBytes = Buffer.byteLength(contentStream, 'utf8');
    const contentObjId = addObject(
      `<< /Length ${streamBytes} >>\nstream\n${contentStream}\nendstream`
    );
    const pageObjId = addObject(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    pageObjIds.push(pageObjId);
  }

  objects[catalogObjId - 1] = `<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`;
  objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};
