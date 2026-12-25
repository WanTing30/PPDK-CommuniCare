const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const PDFDocument = require('pdfkit');

// Colours and page layout (A4 is 595 x 842 points)
const INK = '#1e293b';
const MUTED = '#64748b';
const TEAL = '#0f766e';
const TINT = '#f0fdfa';
const LINE = '#dbe4ea';
const LEFT = 45;
const WIDTH = 505;
const PAD = 14;
const GAP = 11;
const PAGE_BOTTOM = 795;
const TITLE_HEIGHT = 32;

// Folders that symbol pictures may be read from
const PICTURE_FOLDERS = {
  '/symbols/': path.join(__dirname, '../../../client/public/symbols'),
  '/uploads/': path.join(__dirname, '../../../uploads')
};
const MAX_PICTURE_BYTES = 3 * 1024 * 1024;

const formatDay = (day, withYear = true) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', timeZone: 'UTC',
    ...(withYear && { year: 'numeric' })
  });

const formatStat = ({ value, unit = '' }) =>
  value === null || value === undefined
    ? '-'
    : `${value}${unit === '%' ? '%' : unit && ` ${unit}`}`;

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function readStats(metrics, key) {
  const metric = metrics.find((item) => item.key === key);
  return Object.fromEntries((metric?.data || []).map((stat) => [stat.id, stat.value]));
}

function getTotals(metrics) {
  return {
    sessions: readStats(metrics, 'participation').sessions || 0,
    activities: readStats(metrics, 'activityCompletion').completed || 0
  };
}

// Facts only: the report describes what was recorded and does not judge the child
function writeSummary(student, metrics) {
  const participation = readStats(metrics, 'participation');
  const activities = readStats(metrics, 'activityCompletion');
  const top = metrics.find((item) => item.key === 'frequentSymbols')?.data?.[0];

  if (!participation.activeDays) {
    return `No activity was recorded for ${student.name} in this period.`;
  }

  const sentences = [
    `${student.name} was active on ${plural(participation.activeDays, 'day')}, with ` +
      `${plural(participation.sessions, 'communication board session')} and ` +
      `${plural(participation.selections, 'symbol selection')}.`
  ];
  if (top) {
    sentences.push(`The most selected symbol was "${top.label}" (${plural(top.value, 'time')}).`);
  }
  if (activities.completed) {
    sentences.push(`${plural(activities.completed, 'activity set')} completed.`);
  }
  if (typeof activities.accuracy === 'number') {
    sentences.push(`${activities.accuracy}% of feelings questions were answered correctly.`);
  }
  return sentences.join(' ');
}

function describeChange({ value, previous, unit }) {
  if (typeof value !== 'number' || typeof previous !== 'number') return 'No earlier data';
  const change = Math.round((value - previous) * 10) / 10;
  if (change === 0) return 'Same as before';
  return `${change > 0 ? 'Up' : 'Down'} from ${formatStat({ value: previous, unit })}`;
}

// Returns a picture that is safe to draw, or null if it is missing or damaged
function openPicture(doc, imagePath) {
  try {
    const [prefix, folder] = Object.entries(PICTURE_FOLDERS)
      .find(([start]) => imagePath.startsWith(start));
    const file = path.resolve(folder, decodeURIComponent(imagePath.slice(prefix.length)));
    if (!file.startsWith(folder + path.sep)) return null;
    if (fs.statSync(file).size > MAX_PICTURE_BYTES) return null;

    const picture = doc.openImage(file);
    // Unpack PNG data here, because pdfkit cannot recover from a damaged file later
    if (picture.image?.imgData) zlib.inflateSync(picture.image.imgData);
    return picture;
  } catch {
    return null;
  }
}

function drawPicture(doc, item, x, y, size) {
  const picture = item.image && openPicture(doc, item.image);
  if (picture) {
    doc.image(picture, x, y, { fit: [size, size], align: 'center', valign: 'center' });
    return;
  }
  doc.circle(x + size / 2, y + size / 2, size / 2).fill(TINT);
  doc.font('Helvetica-Bold').fontSize(10).fillColor(TEAL)
    .text(item.label.slice(0, 1).toUpperCase(), x, y + size / 2 - 4, { width: size, align: 'center' });
}

// Each kind has a height and a draw function that starts at the given y
const VIEWS = {
  stats: {
    height: () => 56,
    draw(doc, data, y) {
      const width = (WIDTH - PAD * 2 - 8 * (data.length - 1)) / data.length;
      data.forEach((stat, index) => {
        const x = LEFT + PAD + index * (width + 8);
        const text = { width: width - 16, height: 12, ellipsis: true };
        doc.roundedRect(x, y, width, 56, 8).fill(TINT);
        doc.font('Helvetica').fontSize(8.5).fillColor(MUTED).text(stat.label, x + 8, y + 7, text);
        doc.font('Helvetica-Bold').fontSize(18).fillColor(INK)
          .text(formatStat(stat), x + 8, y + 19, { width: width - 16, lineBreak: false });
        doc.font('Helvetica').fontSize(8).fillColor(MUTED)
          .text(describeChange(stat), x + 8, y + 42, text);
      });
    }
  },

  series: {
    height: () => 96,
    draw(doc, data, y) {
      const left = LEFT + PAD;
      const width = WIDTH - PAD * 2;
      const base = y + 80;
      const max = Math.max(...data.map((point) => point.value));
      const step = width / data.length;
      const labelEvery = Math.ceil(data.length / 7);
      const peak = data.findIndex((point) => point.value === max);

      [0, 0.5, 1].forEach((part) => {
        const lineY = base - part * 66;
        doc.moveTo(left, lineY).lineTo(left + width, lineY).lineWidth(0.5).stroke(LINE);
      });

      data.forEach((point, index) => {
        const x = left + index * step;
        const barWidth = Math.min(24, step * 0.75);
        const barHeight = max ? (point.value / max) * 66 : 0;
        doc.font('Helvetica').fontSize(8);
        if (barHeight) {
          const barX = x + (step - barWidth) / 2;
          doc.rect(barX, base - barHeight, barWidth, barHeight).fill(TEAL);
          // Label every bar when there is room, otherwise only the highest day
          if (data.length <= 7 || index === peak) {
            doc.fillColor(INK).text(String(point.value), x + step / 2 - 15, base - barHeight - 10, {
              width: 30, align: 'center', lineBreak: false
            });
          }
        }
        if (index % labelEvery === 0) {
          const wide = data.length <= 7;
          doc.fillColor(MUTED).text(formatDay(point.label, false), x, base + 6, {
            width: wide ? step : 50, align: wide ? 'center' : 'left', lineBreak: false
          });
        }
      });
    }
  },

  bars: {
    height: (data) => data.length * 24 - 2,
    draw(doc, data, y) {
      const max = Math.max(...data.map((item) => item.value));
      const barX = LEFT + PAD + 130;
      const space = WIDTH - PAD * 2 - 130 - 30;
      data.forEach((item, index) => {
        const rowY = y + index * 24;
        const width = Math.max(4, (item.value / max) * space);
        drawPicture(doc, item, LEFT + PAD, rowY, 22);
        doc.font('Helvetica-Bold').fontSize(10).fillColor(INK)
          .text(item.label, LEFT + PAD + 32, rowY + 7, { width: 92, height: 12, ellipsis: true });
        doc.rect(barX, rowY + 5, width, 12).fill(TEAL);
        doc.font('Helvetica-Bold').fontSize(10).fillColor(INK)
          .text(String(item.value), barX + width + 7, rowY + 7, { lineBreak: false });
      });
    }
  }
};

function drawHeader(doc, { student, range, createdAt }) {
  doc.rect(0, 0, doc.page.width, 104).fill(TEAL);
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#ccfbf1').text('PPDK CommuniCare', LEFT, 20);
  doc.fontSize(23).fillColor('#ffffff').text('Student Progress Report', LEFT, 34);
  doc.font('Helvetica').fontSize(10).fillColor('#ccfbf1')
    .text(`${formatDay(range.from)} to ${formatDay(range.to)}`, LEFT, 63);

  // Student card, overlapping the coloured header
  doc.roundedRect(LEFT, 84, WIDTH, 54, 10).fillAndStroke('#ffffff', LINE);
  doc.circle(LEFT + 34, 111, 18).fill(TEAL);
  doc.font('Helvetica-Bold').fontSize(17).fillColor('#ffffff')
    .text(student.name.slice(0, 1).toUpperCase(), LEFT + 15, 105, { width: 38, align: 'center' });
  doc.fontSize(15).fillColor(INK)
    .text(student.name, LEFT + 66, 97, { width: 270, height: 17, ellipsis: true });
  doc.font('Helvetica').fontSize(10).fillColor(MUTED)
    .text(`Age ${student.age ?? '-'}   |   ${student.communication_level || '-'} level`, LEFT + 66, 116)
    .text(`Created ${formatDay(createdAt)}`, LEFT + WIDTH - 164, 106, { width: 150, align: 'right' });
  return 138 + GAP;
}

function drawSummary(doc, text, y) {
  doc.font('Helvetica').fontSize(10.5);
  const height = doc.heightOfString(text, { width: WIDTH - PAD * 2, lineGap: 2 }) + 38;
  doc.roundedRect(LEFT, y, WIDTH, height, 10).fill(TINT);
  doc.font('Helvetica-Bold').fontSize(12).fillColor(TEAL).text('Summary', LEFT + PAD, y + 11);
  doc.font('Helvetica').fontSize(10.5).fillColor(INK)
    .text(text, LEFT + PAD, y + 28, { width: WIDTH - PAD * 2, lineGap: 2 });
  return y + height + GAP;
}

function drawMetric(doc, metric, startY) {
  const isEmpty = !metric.data?.length || metric.data.every((item) => !item.value);
  // Numbers are still useful when they are 0, but an empty chart is not
  const view = metric.data?.length && (metric.kind === 'stats' || !isEmpty) && VIEWS[metric.kind];
  const height = (view ? view.height(metric.data) : 14) + TITLE_HEIGHT + 12;

  let y = startY;
  if (y + height > PAGE_BOTTOM) {
    doc.addPage();
    y = LEFT;
  }

  doc.roundedRect(LEFT, y, WIDTH, height, 10).lineWidth(0.8).stroke(LINE);
  doc.font('Helvetica-Bold').fontSize(12).fillColor(INK).text(metric.title, LEFT + PAD, y + 13);
  if (view) {
    view.draw(doc, metric.data, y + TITLE_HEIGHT);
  } else {
    doc.font('Helvetica').fontSize(10).fillColor(MUTED)
      .text(metric.failed ? 'Could not be calculated.' : 'No data in this period.', LEFT + PAD, y + TITLE_HEIGHT);
  }
  return y + height + GAP;
}

function drawNotesBox(doc, y, height) {
  doc.roundedRect(LEFT, y, WIDTH, height, 10).lineWidth(0.8).stroke(LINE);
  doc.font('Helvetica-Bold').fontSize(12).fillColor(INK).text("Teacher's notes", LEFT + PAD, y + 13);
}

// Saved notes, newest first. They continue on the next page when they do not fit.
function drawNotes(doc, notes, startY) {
  let y = startY;
  if (notes === null) {
    drawNotesBox(doc, y, 56);
    doc.font('Helvetica').fontSize(10).fillColor(MUTED)
      .text('Notes could not be loaded.', LEFT + PAD, y + TITLE_HEIGHT);
    return y + 56 + GAP;
  }

  const options = { width: WIDTH - PAD * 2, lineGap: 2 };
  doc.font('Helvetica').fontSize(10.5);
  const waiting = (notes || []).map((item) => {
    const textHeight = Math.min(doc.heightOfString(item.note, options), 640);
    return { ...item, textHeight, height: textHeight + 22 };
  });

  while (waiting.length) {
    const page = [];
    let height = TITLE_HEIGHT + 6;
    while (waiting.length && y + height + waiting[0].height <= PAGE_BOTTOM) {
      height += waiting[0].height;
      page.push(waiting.shift());
    }
    if (page.length) {
      drawNotesBox(doc, y, height);
      let noteY = y + TITLE_HEIGHT;
      page.forEach((item) => {
        doc.font('Helvetica').fontSize(8.5).fillColor(MUTED)
          .text(`${formatDay(item.day)}  |  ${item.author}`, LEFT + PAD, noteY, {
            width: options.width, height: 11, ellipsis: true
          });
        doc.fontSize(10.5).fillColor(INK).text(item.note, LEFT + PAD, noteY + 12, {
          ...options, height: item.textHeight + 1, ellipsis: true
        });
        noteY += item.height;
      });
      y += height + GAP;
    }
    if (waiting.length) {
      doc.addPage();
      y = LEFT;
    }
  }
  return y;
}

// Without saved notes: lines to write on the printed report, if the last page has room
function drawBlankNotes(doc, y) {
  const height = Math.min(150, PAGE_BOTTOM - y);
  if (height < 80) return;
  drawNotesBox(doc, y, height);
  for (let lineY = y + 52; lineY < y + height - 8; lineY += 24) {
    doc.moveTo(LEFT + PAD, lineY).lineTo(LEFT + WIDTH - PAD, lineY).lineWidth(0.5).stroke(LINE);
  }
}

function drawFooters(doc, student) {
  const { count } = doc.bufferedPageRange();
  for (let page = 0; page < count; page++) {
    doc.switchToPage(page);
    doc.font('Helvetica').fontSize(8).fillColor(MUTED)
      .text(`${student.name}  |  Private student record`, LEFT, 808, { lineBreak: false })
      .text(`Page ${page + 1} of ${count}`, LEFT + WIDTH - 100, 808, {
        width: 100, align: 'right', lineBreak: false
      });
  }
}

function buildPdf(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0, // every position is set by hand
      bufferPages: true,
      info: { Title: `Progress report - ${report.student.name}` }
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    let y = drawHeader(doc, report);
    y = drawSummary(doc, report.text, y);
    report.metrics.forEach((metric) => { y = drawMetric(doc, metric, y); });
    y = drawNotes(doc, report.notes, y);
    if (report.notes?.length === 0) drawBlankNotes(doc, y);
    drawFooters(doc, report.student);
    doc.end();
  });
}

module.exports = { getTotals, writeSummary, buildPdf };
