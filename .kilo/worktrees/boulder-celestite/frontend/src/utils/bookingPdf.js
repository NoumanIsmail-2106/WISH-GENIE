const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN_X = 42;
const BOTTOM_MARGIN = 46;
const COLORS = {
  maroon: [139, 42, 92],
  deep: [45, 27, 61],
  gold: [199, 154, 61],
  cream: [255, 250, 248],
  blush: [252, 242, 238],
  soft: [112, 93, 104],
  line: [226, 203, 167],
  white: [255, 255, 255]
};

const encoder = new TextEncoder();

const toAscii = value => String(value ?? "")
  .replace(/[^\x20-\x7E]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const pdfEscape = value => toAscii(value)
  .replace(/\\/g, "\\\\")
  .replace(/\(/g, "\\(")
  .replace(/\)/g, "\\)");

const rgb = color => color.map(value => (value / 255).toFixed(3)).join(" ");
const bytesFor = value => value instanceof Uint8Array ? value : encoder.encode(value);
const byteLength = value => bytesFor(value).length;
const money = value => `PKR ${Number(value || 0).toLocaleString()}`;

const formatDate = value => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const wrapText = (value, maxChars = 72) => {
  const words = toAscii(value).split(" ").filter(Boolean);
  if (!words.length) return ["-"];
  const lines = [];
  let line = "";
  words.forEach(word => {
    if (!line) {
      line = word;
      return;
    }
    if (`${line} ${word}`.length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : ["-"];
};

const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 250);
};

const loadLogo = () => new Promise(resolve => {
  if (typeof Image === "undefined" || typeof document === "undefined") return resolve(null);
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      const maxWidth = 280;
      const ratio = Math.min(1, maxWidth / image.naturalWidth);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const context = canvas.getContext("2d");
      context.fillStyle = "#fffaf8";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      const base64 = dataUrl.split(",")[1] || "";
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      resolve({
        bytes,
        width: canvas.width,
        height: canvas.height
      });
    } catch {
      resolve(null);
    }
  };
  image.onerror = () => resolve(null);
  image.src = "/logo.1.png";
});

class PdfDocument {
  constructor() {
    this.objects = [];
  }

  reserve() {
    this.objects.push(null);
    return this.objects.length;
  }

  set(id, parts) {
    this.objects[id - 1] = Array.isArray(parts) ? parts : [parts];
  }

  blob(rootId) {
    const chunks = [];
    const offsets = [0];
    let size = 0;
    const push = part => {
      const chunk = bytesFor(part);
      chunks.push(chunk);
      size += chunk.length;
    };

    push("%PDF-1.4\n");
    this.objects.forEach((parts, index) => {
      const id = index + 1;
      offsets[id] = size;
      push(`${id} 0 obj\n`);
      (parts || [""]).forEach(push);
      push("\nendobj\n");
    });

    const xrefAt = size;
    push(`xref\n0 ${this.objects.length + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= this.objects.length; id += 1) {
      push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    }
    push(`trailer\n<< /Size ${this.objects.length + 1} /Root ${rootId} 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);

    const output = new Uint8Array(size);
    let offset = 0;
    chunks.forEach(chunk => {
      output.set(chunk, offset);
      offset += chunk.length;
    });
    return new Blob([output], {
      type: "application/pdf"
    });
  }
}

const text = (x, y, value, size = 10, font = "F1", color = COLORS.deep) => (
  `BT ${rgb(color)} rg /${font} ${size} Tf ${x} ${y} Td (${pdfEscape(value)}) Tj ET\n`
);

const rect = (x, y, width, height, fill, stroke = null, strokeWidth = 1) => {
  if (!stroke) return `q ${rgb(fill)} rg ${x} ${y} ${width} ${height} re f Q\n`;
  return `q ${rgb(fill)} rg ${rgb(stroke)} RG ${strokeWidth} w ${x} ${y} ${width} ${height} re B Q\n`;
};

const line = (x1, y1, x2, y2, color = COLORS.line, width = 1) => (
  `q ${rgb(color)} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S Q\n`
);

const imageCommand = (logo, x, y, maxWidth, maxHeight) => {
  if (!logo) return "";
  const ratio = Math.min(maxWidth / logo.width, maxHeight / logo.height);
  const width = logo.width * ratio;
  const height = logo.height * ratio;
  return `q ${width.toFixed(2)} 0 0 ${height.toFixed(2)} ${x.toFixed(2)} ${(y + (maxHeight - height) / 2).toFixed(2)} cm /Logo Do Q\n`;
};

const normalizeServices = services => (Array.isArray(services) ? services : []).map(service => ({
  category: toAscii(service.categoryLabel || service.category || "Service"),
  name: toAscii(service.name || service.title || service.category || "Selected service"),
  description: toAscii(service.description || ""),
  options: Array.isArray(service.options) ? service.options.map(toAscii).filter(Boolean) : [],
  price: Number(service.price ?? service.selectedPrice ?? 0)
}));

const sanitizeSummary = summary => ({
  bookingId: toAscii(summary?.bookingId || summary?.trackingId || "Pending"),
  status: toAscii(summary?.status || "Pending Review"),
  title: toAscii(summary?.title || "WishGenie event booking"),
  description: toAscii(summary?.description || ""),
  generatedAt: summary?.generatedAt || new Date().toISOString(),
  bookingDate: summary?.bookingDate,
  eventDate: summary?.eventDate,
  customer: summary?.customer || {},
  eventRows: (Array.isArray(summary?.eventRows) ? summary.eventRows : []).filter(row => row?.label && row?.value),
  services: normalizeServices(summary?.services),
  subtotal: Number(summary?.subtotal || 0),
  tax: Number(summary?.tax || 0),
  total: Number(summary?.total ?? summary?.totalAmount ?? summary?.subtotal ?? 0),
  notes: toAscii(summary?.notes || "")
});

export const downloadProfessionalBookingPdf = async ({
  summary,
  fileName
}) => {
  const data = sanitizeSummary(summary);
  const logo = await loadLogo();
  const doc = new PdfDocument();
  const catalogObject = doc.reserve();
  const pagesObject = doc.reserve();
  const fontRegular = doc.reserve();
  const fontBold = doc.reserve();
  let logoObject = null;

  doc.set(fontRegular, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  doc.set(fontBold, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  if (logo) {
    logoObject = doc.reserve();
    doc.set(logoObject, [
      `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n`,
      logo.bytes,
      "\nendstream"
    ]);
  }

  const pages = [];
  let commands = "";
  let y = 0;

  const header = pageNumber => {
    let output = "";
    output += rect(0, 732, PAGE_WIDTH, 110, COLORS.deep);
    output += rect(0, 728, PAGE_WIDTH, 4, COLORS.gold);
    output += rect(42, 777, 64, 36, COLORS.cream, COLORS.gold, 0.75);
    output += logo ? imageCommand(logo, 48, 781, 52, 28) : text(58, 790, "WG", 14, "F2", COLORS.maroon);
    output += text(120, 798, "WishGenie", 23, "F2", COLORS.white);
    output += text(120, 780, "Professional event booking document", 9.5, "F1", [239, 220, 177]);
    output += text(390, 806, "Booking ID", 8.5, "F1", [239, 220, 177]);
    output += text(390, 789, data.bookingId, 12, "F2", COLORS.white);
    output += text(390, 769, `Generated ${formatDate(data.generatedAt)}`, 8.5, "F1", [239, 220, 177]);
    output += line(42, 31, 553, 31, [228, 213, 190], 0.8);
    output += text(42, 18, "WishGenie booking document", 7.8, "F1", COLORS.soft);
    output += text(522, 18, `Page ${pageNumber}`, 7.8, "F1", COLORS.soft);
    return output;
  };

  const startPage = () => {
    commands = header(pages.length + 1);
    y = 700;
  };

  const finishPage = () => {
    pages.push(commands);
  };

  const ensure = height => {
    if (y - height < BOTTOM_MARGIN) {
      finishPage();
      startPage();
    }
  };

  const addTitleBlock = () => {
    const titleLines = wrapText(data.title, 54);
    const descriptionLines = data.description ? wrapText(data.description, 88).slice(0, 3) : [];
    const height = 58 + titleLines.length * 17 + descriptionLines.length * 11;
    ensure(height);
    commands += rect(MARGIN_X, y - height, 511, height, COLORS.white, COLORS.line, 0.6);
    commands += text(MARGIN_X + 18, y - 25, "Confirmed event plan", 8.5, "F2", COLORS.maroon);
    titleLines.forEach((lineText, index) => {
      commands += text(MARGIN_X + 18, y - 46 - index * 17, lineText, 17, "F2", COLORS.deep);
    });
    let detailY = y - 48 - titleLines.length * 17;
    descriptionLines.forEach(lineText => {
      commands += text(MARGIN_X + 18, detailY, lineText, 8.8, "F1", COLORS.soft);
      detailY -= 11;
    });
    commands += rect(424, y - 38, 112, 21, COLORS.blush, COLORS.gold, 0.5);
    commands += text(439, y - 31, data.status, 9, "F2", COLORS.maroon);
    y -= height + 18;
  };

  const cardHeight = rows => 34 + rows.reduce((sum, row) => sum + Math.max(1, wrapText(row.value, 32).length) * 12 + 4, 0);

  const addCard = (x, top, width, title, rows, height) => {
    commands += rect(x, top - height, width, height, COLORS.white, COLORS.line, 0.6);
    commands += text(x + 14, top - 22, title, 11, "F2", COLORS.maroon);
    let rowY = top - 42;
    rows.forEach(row => {
      commands += text(x + 14, rowY, `${row.label}:`, 8.2, "F2", COLORS.deep);
      const lines = wrapText(row.value || "-", 31);
      lines.forEach((lineText, index) => {
        commands += text(x + 96, rowY - index * 12, lineText, 8.2, "F1", COLORS.soft);
      });
      rowY -= Math.max(1, lines.length) * 12 + 4;
    });
  };

  const addOverviewCards = () => {
    const userRows = [
      { label: "Name", value: data.customer.fullName || data.customer.name || "-" },
      { label: "Email", value: data.customer.email || "-" },
      { label: "Phone", value: data.customer.phone || "-" },
      { label: "Contact", value: data.customer.preferredContact || "-" }
    ];
    const summaryRows = [
      { label: "Booking ID", value: data.bookingId },
      { label: "Booking Date", value: formatDate(data.bookingDate) },
      { label: "Event Date", value: formatDate(data.eventDate) },
      { label: "Status", value: data.status }
    ];
    const height = Math.max(cardHeight(userRows), cardHeight(summaryRows), 124);
    ensure(height + 12);
    addCard(MARGIN_X, y, 247, "User Details", userRows, height);
    addCard(306, y, 247, "Booking Summary", summaryRows, height);
    y -= height + 22;
  };

  const addSectionTitle = title => {
    ensure(34);
    commands += text(MARGIN_X, y, title, 14, "F2", COLORS.maroon);
    commands += line(MARGIN_X, y - 8, 553, y - 8, COLORS.gold, 0.8);
    y -= 25;
  };

  const addRows = rows => {
    rows.forEach(row => {
      const valueLines = wrapText(row.value || "-", 68);
      const height = Math.max(22, valueLines.length * 11 + 12);
      ensure(height);
      commands += text(MARGIN_X, y - 10, `${row.label}:`, 8.8, "F2", COLORS.deep);
      valueLines.forEach((lineText, index) => {
        commands += text(186, y - 10 - index * 11, lineText, 8.8, "F1", COLORS.soft);
      });
      y -= height;
    });
    y -= 4;
  };

  const addService = service => {
    const optionLines = [
      ...(service.description ? [`Description: ${service.description}`] : []),
      ...service.options
    ].flatMap(option => wrapText(option, 84)).slice(0, 16);
    const height = 42 + optionLines.length * 10;
    ensure(height + 8);
    commands += rect(MARGIN_X, y - height, 511, height, COLORS.white, COLORS.line, 0.5);
    commands += text(MARGIN_X + 14, y - 18, service.category, 7.8, "F2", COLORS.maroon);
    commands += text(MARGIN_X + 14, y - 33, service.name, 10.5, "F2", COLORS.deep);
    commands += text(464, y - 27, money(service.price), 9.2, "F2", COLORS.maroon);
    let lineY = y - 49;
    optionLines.forEach(option => {
      commands += text(MARGIN_X + 24, lineY, option, 7.8, "F1", COLORS.soft);
      lineY -= 10;
    });
    y -= height + 10;
  };

  const addPricing = () => {
    const rows = [
      { label: "Subtotal", value: money(data.subtotal || data.total) },
      data.tax ? { label: "Tax", value: money(data.tax) } : null,
      { label: "Total Amount", value: money(data.total || data.subtotal) },
      { label: "Booking Status", value: data.status },
      { label: "Booking ID", value: data.bookingId }
    ].filter(Boolean);
    const height = 42 + rows.length * 17;
    ensure(height + 8);
    commands += rect(MARGIN_X, y - height, 511, height, COLORS.blush, COLORS.gold, 0.75);
    commands += text(MARGIN_X + 16, y - 23, "Pricing Summary", 12, "F2", COLORS.maroon);
    let rowY = y - 47;
    rows.forEach((row, index) => {
      commands += text(MARGIN_X + 18, rowY, row.label, index === 2 ? 11 : 9, index === 2 ? "F2" : "F1", COLORS.deep);
      commands += text(430, rowY, row.value, index === 2 ? 11 : 9, "F2", COLORS.maroon);
      rowY -= 17;
    });
    y -= height + 12;
  };

  startPage();
  addTitleBlock();
  addOverviewCards();
  addSectionTitle("Event Details");
  addRows(data.eventRows.length ? data.eventRows : [{ label: "Event", value: data.title }]);
  if (data.customer.address) addRows([{ label: "Address", value: data.customer.address }]);
  if (data.notes) addRows([{ label: "Special Request", value: data.notes }]);
  addSectionTitle("Selected Services");
  if (data.services.length) data.services.forEach(addService);
  else addRows([{ label: "Services", value: "No selected services were stored for this booking." }]);
  addPricing();
  finishPage();

  const pageKids = [];
  pages.forEach(content => {
    const contentObject = doc.reserve();
    const pageObject = doc.reserve();
    pageKids.push(`${pageObject} 0 R`);
    doc.set(contentObject, [`<< /Length ${byteLength(content)} >>\nstream\n${content}\nendstream`]);
    doc.set(pageObject, `<< /Type /Page /Parent ${pagesObject} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >>${logoObject ? ` /XObject << /Logo ${logoObject} 0 R >>` : ""} >> /Contents ${contentObject} 0 R >>`);
  });

  doc.set(pagesObject, `<< /Type /Pages /Kids [${pageKids.join(" ")}] /Count ${pageKids.length} >>`);
  doc.set(catalogObject, `<< /Type /Catalog /Pages ${pagesObject} 0 R >>`);

  const safeId = data.bookingId.replace(/[^a-z0-9-]+/gi, "-").replace(/^-+|-+$/g, "") || "summary";
  downloadBlob(doc.blob(catalogObject), fileName || `wishgenie-booking-${safeId}.pdf`);
};
