import jsPDF from 'jspdf';
import type { DashboardJob } from '@/types/jobOrder';
import { statusLabel } from '@/lib/status';

const fmtDate = (v?: string) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};
const omr = (n?: number) => (n == null ? '—' : `OMR ${n.toFixed(3)}`);

/** Builds a one-page A4 job sheet and saves it. Long descriptions shrink to fit the page. */
export function downloadJobSheetPdf(job: DashboardJob): void {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const L = 14, R = 196, W = R - L;
  let y = 16;

  pdf.setFillColor(109, 40, 217);
  pdf.rect(0, 0, 210, 6, 'F');
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.setTextColor(20);
  pdf.text('Job Sheet', L, y + 4);
  pdf.setFontSize(12); pdf.setTextColor(109, 40, 217);
  pdf.text(`Job Order #${job.jobOrderNumber}`, R, y + 4, { align: 'right' });
  y += 12;
  pdf.setDrawColor(220); pdf.line(L, y, R, y); y += 7;

  const status = statusLabel(job.status);
  const fields: [string, string][] = [
    ['Job title', job.title || '—'],
    ['Customer', job.customer || '—'],
    ['Branch', job.branch || '—'],
    ['Salesman', job.salesman || '—'],
    ['Status', status],
    ['Priority', job.priority || '—'],
    ['Created', fmtDate(job.createdAt)],
    ['Due date', fmtDate(job.dueDate)],
    ['Delivered', fmtDate(job.deliveredAt)],
    ['Invoice no.', job.invoiceNumber || '—'],
  ];
  const colW = W / 2;
  fields.forEach(([k, v], i) => {
    const x = L + (i % 2) * colW;
    const rowY = y + Math.floor(i / 2) * 11;
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(120);
    pdf.text(k.toUpperCase(), x, rowY);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10.5); pdf.setTextColor(25);
    pdf.text(pdf.splitTextToSize(String(v), colW - 4)[0] ?? '', x, rowY + 5);
  });
  y += Math.ceil(fields.length / 2) * 11 + 3;

  // Items
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11); pdf.setTextColor(20);
  pdf.text('Job Order Items', L, y); y += 4;
  pdf.setFillColor(245, 243, 255); pdf.rect(L, y, W, 7, 'F');
  pdf.setFontSize(8.5); pdf.setTextColor(80);
  const cols = [L + 2, L + 110, L + 135, R - 2];
  pdf.text('ITEM', cols[0], y + 4.8);
  pdf.text('QTY', cols[1], y + 4.8);
  pdf.text('UNIT PRICE', cols[2], y + 4.8);
  pdf.text('TOTAL', cols[3], y + 4.8, { align: 'right' });
  y += 7;
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.setTextColor(25);
  pdf.text(pdf.splitTextToSize(job.title || 'Job', 104)[0] ?? '', cols[0], y + 5.5);
  pdf.text('1', cols[1], y + 5.5);
  pdf.text(omr(job.totalValue), cols[2], y + 5.5);
  pdf.text(omr(job.totalValue), cols[3], y + 5.5, { align: 'right' });
  y += 8; pdf.line(L, y, R, y); y += 6;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Total value', cols[2], y);
  pdf.text(omr(job.totalValue), cols[3], y, { align: 'right' });
  y += 10;

  // Description, shrunk to fit above the footer
  pdf.setFontSize(11); pdf.text('Job Description', L, y); y += 6;
  const desc = (job.jobOrderDetails || '—').replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').trim();
  const bottom = 280;
  let size = 10, lines: string[] = [];
  for (; size >= 5; size -= 0.5) {
    pdf.setFontSize(size);
    lines = pdf.splitTextToSize(desc, W);
    if (lines.length * size * 0.42 <= bottom - y) break;
  }
  const maxLines = Math.floor((bottom - y) / (size * 0.42));
  if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += ' …'; }
  pdf.setFont('helvetica', 'normal'); pdf.setTextColor(40);
  pdf.text(lines, L, y, { lineHeightFactor: 1.2 });

  pdf.setFontSize(7); pdf.setTextColor(140);
  const prefix = 'Design & Developed by ';
  const x = 105 - pdf.getTextWidth(prefix + 'Seyed Ussain') / 2;
  pdf.text(prefix, x, 290);
  pdf.setTextColor(109, 40, 217);
  pdf.textWithLink('Seyed Ussain', x + pdf.getTextWidth(prefix), 290, { url: 'https://amitynode.com' });

  pdf.save(`job-sheet-${job.jobOrderNumber}.pdf`);
}
