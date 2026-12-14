const MONTH_NAMES_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function toTitleCase(str) {
  return str.replace(/\w\S*/g, (word) => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

function parseFlexibleDate(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const trimmed = String(raw).trim();

  // Excel serial date number (e.g. 46000) in local midnight to avoid UTC-negative day shift
  if (/^\d{5}(\.\d+)?$/.test(trimmed)) {
    const serial = Number(trimmed);
    if (serial > 20000 && serial < 90000) {
      const d = new Date(1899, 11, 30 + Math.floor(serial));
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const d = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // DD/MM/YYYY (or MM/DD/YYYY when second part > 12)
  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    const day = second > 12 ? second : first;
    const month = second > 12 ? first : second;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateValue(raw, format) {
  if (!format || format === "none") return raw;
  const date = parseFlexibleDate(raw);
  if (!date) return raw;

  const day = date.getDate();
  const monthIdx = date.getMonth();
  const year = date.getFullYear();
  const dd = String(day).padStart(2, "0");
  const mm = String(monthIdx + 1).padStart(2, "0");

  switch (format) {
    case "DD MMMM YYYY":
      return `${day} ${MONTH_NAMES_FULL[monthIdx]} ${year}`;
    case "MMMM D, YYYY":
      return `${MONTH_NAMES_FULL[monthIdx]} ${day}, ${year}`;
    case "MMM D, YYYY":
      return `${MONTH_NAMES_SHORT[monthIdx]} ${day}, ${year}`;
    case "YYYY-MM-DD":
      return `${year}-${mm}-${dd}`;
    case "DD/MM/YYYY":
      return `${dd}/${mm}/${year}`;
    case "MM/DD/YYYY":
      return `${mm}/${dd}/${year}`;
    default:
      return raw;
  }
}

export function formatNumberValue(raw, format) {
  if (!format || format === "none") return raw;
  const num = Number(String(raw).replace(/,/g, "").trim());
  if (Number.isNaN(num)) return raw;

  switch (format) {
    case "integer":
      return Math.round(num).toLocaleString("en-US");
    case "decimal2":
      return num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    case "percent":
      return `${num}%`;
    default:
      return raw;
  }
}

export function formatValue(rawValue, formatting = {}) {
  if (rawValue === null || rawValue === undefined) return "";
  let out = String(rawValue);

  if (formatting.trim !== false) {
    out = out.trim();
  }
  if (!out) return "";

  if (formatting.dateFormat && formatting.dateFormat !== "none") {
    out = formatDateValue(out, formatting.dateFormat);
  }
  if (formatting.numberFormat && formatting.numberFormat !== "none") {
    out = formatNumberValue(out, formatting.numberFormat);
  }

  switch (formatting.textCase) {
    case "upper":
      out = out.toUpperCase();
      break;
    case "lower":
      out = out.toLowerCase();
      break;
    case "title":
      out = toTitleCase(out);
      break;
    default:
      break;
  }

  const prefix = formatting.prefix ? String(formatting.prefix) : "";
  const suffix = formatting.suffix ? String(formatting.suffix) : "";
  return `${prefix}${out}${suffix}`;
}
