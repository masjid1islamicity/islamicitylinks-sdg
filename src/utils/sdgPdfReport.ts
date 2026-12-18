import { jsPDF } from 'jspdf';
import { EnrichedSdgMetric } from '../data/sdgData';
import { generateSHA256Hash } from './cryptoSim';

export function generateSdgImpactPdfReport(params: {
  donorName: string;
  sdgMetrics: EnrichedSdgMetric[];
  personalScore: number;
  completedActionsCount: number;
  totalActionsCount: number;
}): { doc: jsPDF; reportId: string; download: () => void } {
  const {
    donorName,
    sdgMetrics,
    personalScore,
    completedActionsCount,
    totalActionsCount,
  } = params;

  const generatedAt = new Date();
  const reportId = `SDG-${generatedAt.getFullYear()}-${generateSHA256Hash(
    donorName + generatedAt.toISOString()
  )
    .substring(2, 8)
    .toUpperCase()}`;

  const totalRealized = sdgMetrics.reduce((acc, s) => acc + s.realizedFundingIdr, 0);
  const avgProgress = Math.round(
    sdgMetrics.reduce((acc, s) => acc + s.progressPercent, 0) / Math.max(1, sdgMetrics.length)
  );

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // Header
  doc.setFillColor(24, 52, 28);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setFillColor(212, 160, 23);
  doc.rect(0, 36, pageWidth, 1.5, 'F');

  doc.setTextColor(167, 243, 208);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ISLAMICITYLINK · AGENDA PEMBANGUNAN BERKELANJUTAN (UN SDGs 2030)', margin, 12);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LAPORAN KONTRIBUSI SDGs & MAQASHID SYARIAH', margin, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  doc.text(
    `Pelapor: ${donorName} · ID Dokumen: ${reportId} · Dicetak: ${generatedAt.toLocaleDateString('id-ID')}`,
    margin,
    28.5
  );

  let y = 44;

  // Summary box
  doc.setFillColor(244, 247, 244);
  doc.setDrawColor(200, 212, 200);
  doc.roundedRect(margin, y, contentWidth, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(31, 61, 34);
  doc.text('TOTAL DANA TERPETAKAN SDGs', margin + 5, y + 7);
  doc.text('CAPAIAN TARGET 2030', margin + 74, y + 7);
  doc.text('SKOR AKSI SDGs PRIBADI', margin + 132, y + 7);

  doc.setFontSize(11);
  doc.setTextColor(20, 26, 20);
  doc.text(`Rp ${(totalRealized / 1000000000).toFixed(2)} Miliar`, margin + 5, y + 15);
  doc.text(`${avgProgress}% (${sdgMetrics.length} SDGs Aktif)`, margin + 74, y + 15);
  doc.text(`${personalScore} Poin (${completedActionsCount}/${totalActionsCount} Aksi)`, margin + 132, y + 15);

  y += 28;

  // Table header
  doc.setFillColor(31, 61, 34);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('Tujuan SDGs', margin + 3, y + 5.2);
  doc.text('Pilar Maqashid Syariah', margin + 56, y + 5.2);
  doc.text('Realisasi Dana (IDR)', margin + 114, y + 5.2);
  doc.text('Capaian', margin + 152, y + 5.2);
  doc.text('Modul', margin + 170, y + 5.2);
  y += 8;

  sdgMetrics.forEach((item, idx) => {
    const rowH = 14;
    doc.setFillColor(idx % 2 === 0 ? 250 : 243, idx % 2 === 0 ? 252 : 246, idx % 2 === 0 ? 250 : 243);
    doc.setDrawColor(218, 226, 218);
    doc.rect(margin, y, contentWidth, rowH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(20, 26, 20);
    doc.text(`${item.code}: ${item.titleId}`, margin + 3, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(90, 102, 91);
    doc.text(item.asnafAlignment, margin + 3, y + 10.5);

    doc.setFontSize(7.2);
    doc.setTextColor(31, 61, 34);
    doc.text(item.maqashidLabel, margin + 56, y + 6.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(20, 26, 20);
    doc.text(`Rp ${item.realizedFundingIdr.toLocaleString('id-ID')}`, margin + 114, y + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(46, 125, 50);
    doc.text(`${item.progressPercent}%`, margin + 154, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(80, 90, 80);
    doc.text(item.linkedTab, margin + 168, y + 7.5);

    y += rowH;
  });

  // Footer
  doc.setDrawColor(216, 223, 216);
  doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 110, 100);
  doc.text(
    `IslamicityLink SDGs & Maqashid Syariah Alignment Report · ID: ${reportId}`,
    margin,
    pageHeight - 9
  );

  return {
    doc,
    reportId,
    download: () => {
      doc.save(`Laporan-SDGs-IslamicityLink-${reportId}.pdf`);
    },
  };
}
