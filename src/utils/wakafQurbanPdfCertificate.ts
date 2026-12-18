import { jsPDF } from 'jspdf';
import { WakafQurbanNftCertificate } from '../types';
import { generateQRCodeDataUrl } from './qrCodeHelper';
import { generateSHA256Hash } from './cryptoSim';

const TIER_NAME_MAP: Record<WakafQurbanNftCertificate['tier'], string> = {
  PERAK_AMANAH: 'Perak Amanah',
  EMAS_ISTIQOMAH: 'Emas Istiqomah',
  PLATINUM_JARIYAH: 'Platinum Jariyah',
};

/**
 * Generates a high-DPI transparent PNG digital seal / stamp ("Stempel Digital Resmi")
 * with curved text, concentric geometric rings, and cryptographic seal signature.
 */
function createOfficialDigitalStampDataUrl(
  nft: WakafQurbanNftCertificate,
  sealHash: string
): string {
  const size = 440;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  // Slight authentic official stamp tilt (-7 degrees)
  ctx.translate(cx, cy);
  ctx.rotate((-7 * Math.PI) / 180);
  ctx.translate(-cx, -cy);

  const emerald = 'rgba(27, 94, 32, 0.88)';
  const gold = 'rgba(180, 128, 12, 0.9)';

  // Outer solid thick ring
  ctx.strokeStyle = emerald;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 194, 0, Math.PI * 2);
  ctx.stroke();

  // Secondary thin dashed ring
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner ring around center seal
  ctx.strokeStyle = emerald;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.stroke();

  // Circular curved text helper
  const drawArcText = (
    text: string,
    radius: number,
    startAngle: number,
    endAngle: number,
    clockwise: boolean
  ) => {
    ctx.save();
    ctx.fillStyle = emerald;
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const chars = text.split('');
    const totalSpan = endAngle - startAngle;
    const step = chars.length > 1 ? totalSpan / (chars.length - 1) : 0;

    chars.forEach((ch, idx) => {
      const angle = startAngle + idx * step;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate(clockwise ? angle + Math.PI / 2 : angle - Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  };

  // Top & Bottom circular text
  drawArcText(
    'ISLAMICITY AUDIT-CHAIN · L2 SYARIAH',
    151,
    -Math.PI * 0.85,
    -Math.PI * 0.15,
    true
  );
  drawArcText(
    'TERVERIFIKASI BWI & DEWAN SYARIAH',
    151,
    Math.PI * 0.85,
    Math.PI * 0.15,
    false
  );

  // Side decorative stars
  ctx.fillStyle = gold;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', cx - 151, cy);
  ctx.fillText('★', cx + 151, cy);

  // Center banner rectangle
  ctx.fillStyle = 'rgba(27, 94, 32, 0.10)';
  ctx.fillRect(cx - 108, cy - 36, 216, 72);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cx - 108, cy - 36, 216, 72);

  // Center text
  ctx.fillStyle = emerald;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('STEMPEL DIGITAL', cx, cy - 13);

  ctx.fillStyle = gold;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('SAH & IMMUTABLE', cx, cy + 14);

  // Token & seal checksum inside inner circle
  ctx.fillStyle = emerald;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(nft.tokenId, cx, cy - 68);
  ctx.fillText(`SEAL: ${sealHash}`, cx, cy + 68);

  // Tiny checkmark crest at top inside inner circle
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`BLOK #${nft.blockNumber}`, cx, cy - 90);
  ctx.fillText(
    new Date(nft.mintedAt).toLocaleDateString('id-ID'),
    cx,
    cy + 90
  );

  ctx.restore();
  return canvas.toDataURL('image/png');
}

export async function generateWakafQurbanPdfCertificate(
  nft: WakafQurbanNftCertificate
): Promise<{
  doc: jsPDF;
  certificateNumber: string;
  sealHash: string;
  download: () => void;
}> {
  const isWakaf = nft.category === 'WAKAF_TUNAI';
  const sealPayload = `${nft.tokenId}|${nft.txHash}|${nft.ipfsCid}|${nft.blockNumber}|${nft.amount}`;
  const sealHash = generateSHA256Hash(sealPayload).substring(2, 14).toUpperCase();
  const certificateNumber = `SERT/${isWakaf ? 'WQF' : 'QRB'}/${nft.blockNumber}/${sealHash.substring(0, 6)}`;

  const qrPayload = JSON.stringify({
    protocol: 'ISLAMICITY_NFT_AUDIT_V1',
    certificateNumber,
    tokenId: nft.tokenId,
    category: nft.category,
    txHash: nft.txHash,
    blockNumber: nft.blockNumber,
    ipfsCid: nft.ipfsCid,
    sealHash,
  });

  const [qrDataUrl, stampDataUrl] = await Promise.all([
    generateQRCodeDataUrl(qrPayload, 260),
    Promise.resolve(createOfficialDigitalStampDataUrl(nft, sealHash)),
  ]);

  // A4 Portrait (210mm x 297mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // --- Outer Certificate Ornamental Borders ---
  doc.setFillColor(252, 253, 252);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setDrawColor(31, 61, 34); // Deep Emerald
  doc.setLineWidth(1.2);
  doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

  doc.setDrawColor(212, 160, 23); // Gold
  doc.setLineWidth(0.5);
  doc.rect(8.5, 8.5, pageWidth - 17, pageHeight - 17);

  // Corner geometric accents
  const corners = [
    [8.5, 8.5],
    [pageWidth - 8.5, 8.5],
    [8.5, pageHeight - 8.5],
    [pageWidth - 8.5, pageHeight - 8.5],
  ];
  doc.setFillColor(31, 61, 34);
  corners.forEach(([x, y]) => {
    doc.circle(x, y, 1.8, 'F');
  });

  // --- Header Banner ---
  doc.setFillColor(24, 52, 28);
  doc.rect(margin, 12, contentWidth, 32, 'F');
  doc.setFillColor(212, 160, 23);
  doc.rect(margin, 44, contentWidth, 1.5, 'F');

  doc.setTextColor(167, 243, 208);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    'ISLAMICITYLINK x LYNK.ID · INFRASTRUKTUR WAKAF & QURBAN SYARIAH L2',
    margin + 6,
    20
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(
    isWakaf
      ? 'SERTIFIKAT RESMI NFT WAKAF TUNAI ABADI'
      : 'SERTIFIKAT RESMI NFT QURBAN BLOCKCHAIN',
    margin + 6,
    28.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    isWakaf
      ? 'Akta Ikrar Wakaf Uang Digital (Al-Ashl Baqin) · Standar ERC-721 Syariah'
      : 'Piagam Amanah Penyembelihan & Distribusi Qurban Transparan · Standar ERC-721 Syariah',
    margin + 6,
    35.5
  );

  // Right Token ID pill in header
  doc.setFillColor(46, 125, 50);
  doc.roundedRect(pageWidth - margin - 52, 16, 47, 22, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(nft.tokenId, pageWidth - margin - 49, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(253, 224, 71);
  doc.text(`Tier: ${TIER_NAME_MAP[nft.tier]}`, pageWidth - margin - 49, 29);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(220, 252, 231);
  doc.text(`Blok #${nft.blockNumber}`, pageWidth - margin - 49, 34.5);

  let y = 52;

  // --- Sub-header Reference Line ---
  doc.setTextColor(90, 102, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`Nomor Dokumen Resmi: ${certificateNumber}`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Diterbitkan: ${new Date(nft.mintedAt).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })} WIB`,
    pageWidth - margin,
    y,
    { align: 'right' }
  );

  y += 5;

  // --- Section 1: Certificate Particulars Card ---
  const boxHeight = nft.doaNote ? 78 : 70;
  doc.setFillColor(244, 247, 244);
  doc.setDrawColor(200, 212, 200);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2.5, 2.5, 'FD');

  let rowY = y + 7;
  const labelX = margin + 5;
  const valueX = margin + 56;

  const drawField = (label: string, value: string, highlight = false) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(85, 98, 86);
    doc.text(label, labelX, rowY);

    doc.setFont('helvetica', highlight ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    if (highlight) {
      doc.setTextColor(31, 94, 38);
    } else {
      doc.setTextColor(20, 26, 20);
    }
    const maxW = contentWidth - 62;
    const lines = doc.splitTextToSize(value, maxW);
    doc.text(lines[0] || '', valueX, rowY);
    rowY += 6.2;
  };

  drawField('Program / Paket Amanah', nft.programTitle, true);
  drawField(
    isWakaf ? 'Nadzir Resmi (BWI)' : 'Operator / Lembaga Qurban',
    `${nft.nadzirName} (${nft.nadzirLicense})`
  );
  drawField(
    isWakaf ? 'Atas Nama Wakif' : 'Nama Shohibul Qurban',
    nft.isAnonymous
      ? 'Hamba Allah (Identitas Terenkripsi E2EE)'
      : nft.atasNamaList.join(', '),
    true
  );
  drawField('Akad Syariah', nft.akadName);
  drawField(
    'Nilai Amanah & Unit',
    `Rp ${nft.amount.toLocaleString('id-ID')} (${nft.unitsOrSlots} ${
      isWakaf ? 'Unit Sertifikat Wakaf Uang' : 'Slot / Ekor Qurban'
    })`,
    true
  );
  drawField('Wilayah Penyaluran', nft.distributionRegion);

  if (isWakaf) {
    drawField(
      'Proyeksi Manfaat Sosial',
      `Rp ${(nft.annualSocialYieldEstimate || 0).toLocaleString('id-ID')} / tahun (Pokok Wakaf Utuh Abadi)`
    );
  } else {
    drawField(
      'RFID Ear-Tag & Bobot',
      `${nft.earTagId || '-'} · ${nft.animalWeightKg || '-'}`
    );
  }

  if (nft.doaNote) {
    drawField('Niat & Doa Ikrar', `"${nft.doaNote}"`);
  }

  y += boxHeight + 7;

  // --- Section 2: 4-Stage On-Chain Realization Milestones ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(31, 61, 34);
  doc.text('JEJAK REALISASI & AUDIT DISTRIBUSI ON-CHAIN (4 TAHAP)', margin, y);

  y += 3.5;

  // Table header
  doc.setFillColor(31, 61, 34);
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('Tahap & Keterangan Milestone', margin + 3, y + 5);
  doc.text('Status Audit', margin + 96, y + 5);
  doc.text('Node Validator & Bukti Hash', margin + 126, y + 5);
  y += 7.5;

  nft.milestones.forEach((ms, idx) => {
    const rowH = 14.5;
    if (idx % 2 === 0) {
      doc.setFillColor(250, 252, 250);
    } else {
      doc.setFillColor(242, 246, 242);
    }
    doc.setDrawColor(218, 226, 218);
    doc.rect(margin, y, contentWidth, rowH, 'FD');

    // Step Title & Desc
    doc.setTextColor(20, 26, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.text(`${ms.step}. ${ms.title}`, margin + 3, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(85, 98, 86);
    const descLine = doc.splitTextToSize(ms.description, 88)[0] || '';
    doc.text(descLine, margin + 3, y + 10.2);

    // Status
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    if (ms.status === 'COMPLETED') {
      doc.setTextColor(46, 125, 50);
      doc.text('TERVERIFIKASI', margin + 96, y + 5.5);
      if (ms.completedAt) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(90, 102, 91);
        doc.text(
          new Date(ms.completedAt).toLocaleDateString('id-ID'),
          margin + 96,
          y + 10.2
        );
      }
    } else if (ms.status === 'IN_PROGRESS') {
      doc.setTextColor(180, 100, 10);
      doc.text('PROSES AUDIT', margin + 96, y + 5.5);
    } else {
      doc.setTextColor(130, 140, 130);
      doc.text('MENUNGGU', margin + 96, y + 5.5);
    }

    // Validator & Evidence Hash
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(30, 41, 30);
    doc.text(ms.validatorNode || 'Menunggu Antrean Node', margin + 126, y + 5.5);
    doc.setTextColor(46, 125, 50);
    doc.text(
      ms.evidenceHash ? `Hash: ${ms.evidenceHash}` : ms.locationNote || '-',
      margin + 126,
      y + 10.2
    );

    y += rowH;
  });

  y += 7;

  // --- Section 3: Cryptographic Proof, QR Verification & Official Digital Stamp ---
  const proofBoxH = 66;
  doc.setFillColor(246, 249, 246);
  doc.setDrawColor(46, 125, 50);
  doc.setLineWidth(0.45);
  doc.roundedRect(margin, y, contentWidth, proofBoxH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(31, 61, 34);
  doc.text(
    'PENGESAHAN KRIPTOGRAFI BLOCKCHAIN & STEMPEL DIGITAL RESMI',
    margin + 5,
    y + 6.5
  );

  // QR Image on left inside proof box
  if (qrDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + 5, y + 10, 34, 34, 'F');
    doc.addImage(qrDataUrl, 'PNG', margin + 6, y + 11, 32, 32);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(85, 98, 86);
    doc.text('Pindai QR Audit Publik', margin + 22, y + 48, { align: 'center' });
  }

  // Middle Cryptographic Details
  const cryptoX = margin + 43;
  let cY = y + 13;
  const drawCryptoLine = (k: string, v: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(90, 102, 91);
    doc.text(k, cryptoX, cY);
    cY += 3.5;
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(20, 26, 20);
    doc.text(v.length > 56 ? v.substring(0, 56) + '...' : v, cryptoX, cY);
    cY += 5.2;
  };

  drawCryptoLine('Smart Contract ERC-721:', nft.smartContractAddress);
  drawCryptoLine('Transaction Hash (SHA-256):', nft.txHash);
  drawCryptoLine('IPFS Content ID (CID):', nft.ipfsCid);
  drawCryptoLine('Merkle Proof & Validator Signature:', `${nft.merkleProof} · ${nft.shariaValidatorSignature}`);
  drawCryptoLine('Kode Segel Digital Resmi:', `SEAL-${sealHash} (Tanda Tangan Elektronik Sah)`);

  // Right Official Digital Stamp ("Stempel Digital Resmi")
  const stampCenterX = pageWidth - margin - 26;
  if (stampDataUrl) {
    doc.addImage(stampDataUrl, 'PNG', stampCenterX - 20, y + 8, 40, 40);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(31, 61, 34);
  doc.text(nft.nadzirName.split('(')[0].trim().substring(0, 28), stampCenterX, y + 53, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(90, 102, 91);
  doc.text('Disahkan Secara Elektronik & Syariah', stampCenterX, y + 57.5, {
    align: 'center',
  });

  // --- Bottom Legal & Compliance Notice ---
  const footerY = pageHeight - 16;
  doc.setDrawColor(216, 223, 216);
  doc.setLineWidth(0.25);
  doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.6);
  doc.setTextColor(85, 98, 86);
  doc.text(
    isWakaf
      ? 'Sertifikat ini merupakan bukti elektronik sah sesuai UU No. 41 Tahun 2004 tentang Wakaf, Fatwa DSN-MUI No. 02/2002, dan UU ITE No. 11/2008.'
      : 'Sertifikat ini merupakan bukti amanah qurban elektronik sah sesuai Fatwa MUI No. 32/2022 tentang Hewan Qurban dan UU ITE No. 11/2008.',
    margin,
    footerY + 1
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(110, 120, 110);
  doc.text(
    `IslamicityLink x Lynk.id Audit Chain L2 · No. Sertifikat ${certificateNumber}`,
    margin,
    footerY + 5
  );

  return {
    doc,
    certificateNumber,
    sealHash,
    download: () => {
      const cleanToken = nft.tokenId.replace(/[^A-Za-z0-9-]/g, '');
      doc.save(`Sertifikat-Resmi-${cleanToken}.pdf`);
    },
  };
}
