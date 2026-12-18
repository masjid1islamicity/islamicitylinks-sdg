import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Image as ImageIcon,
  Award,
  MapPin,
  Tag,
  Sprout,
  RefreshCw,
  X,
  Lock,
  Check,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateQRCodeDataUrl } from '../../utils/qrCodeHelper';
import { generateWakafQurbanPdfCertificate } from '../../utils/wakafQurbanPdfCertificate';
import { WakafQurbanNftCertificate } from '../../types';

const TIER_LABELS: Record<WakafQurbanNftCertificate['tier'], { label: string; accent: string }> = {
  PERAK_AMANAH: {
    label: 'Perak Amanah',
    accent: 'from-slate-700 via-slate-800 to-slate-900 border-slate-500/40',
  },
  EMAS_ISTIQOMAH: {
    label: 'Emas Istiqomah',
    accent: 'from-emerald-900 via-[#17351B] to-[#0F2212] border-amber-400/40',
  },
  PLATINUM_JARIYAH: {
    label: 'Platinum Jariyah',
    accent: 'from-[#163020] via-[#1B4332] to-[#0B1D13] border-emerald-400/50',
  },
};

export const NftCertificateDetailModal: React.FC = () => {
  const {
    selectedNftCertificate,
    setSelectedNftCertificate,
    blockchainTransactions,
    setSelectedExplorerData,
    advanceNftMilestone,
  } = useApp();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfSuccessMsg, setPdfSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!selectedNftCertificate) {
      setQrDataUrl('');
      return;
    }

    const payload = JSON.stringify({
      protocol: 'ISLAMICITY_NFT_AUDIT_V1',
      tokenId: selectedNftCertificate.tokenId,
      category: selectedNftCertificate.category,
      txHash: selectedNftCertificate.txHash,
      blockNumber: selectedNftCertificate.blockNumber,
      ipfsCid: selectedNftCertificate.ipfsCid,
      earTagId: selectedNftCertificate.earTagId,
      amount: selectedNftCertificate.amount,
    });

    generateQRCodeDataUrl(payload, 220).then(url => {
      if (active) setQrDataUrl(url);
    });

    return () => {
      active = false;
    };
  }, [selectedNftCertificate]);

  if (!selectedNftCertificate) return null;

  const nft = selectedNftCertificate;
  const tierInfo = TIER_LABELS[nft.tier];
  const isFinalStageCompleted =
    nft.currentStageIndex >= nft.milestones.length - 1 &&
    nft.milestones[nft.milestones.length - 1]?.status === 'COMPLETED';

  const handleCopy = (field: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownloadOfficialPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const { certificateNumber, download } = await generateWakafQurbanPdfCertificate(nft);
      download();
      setPdfSuccessMsg(`Dokumen ${certificateNumber} berhasil diunduh.`);
      setTimeout(() => setPdfSuccessMsg(null), 4000);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleOpenExplorer = () => {
    const matchingTx = blockchainTransactions.find(t => t.txHash === nft.txHash);
    if (matchingTx) {
      setSelectedNftCertificate(null);
      setSelectedExplorerData({ tx: matchingTx });
    }
  };

  const handleDownloadJsonMetadata = () => {
    const metadata = {
      name: `Sertifikat Digital ${nft.tokenId} — ${nft.programTitle}`,
      description: `Sertifikat kepemilikan amanah ${
        nft.category === 'WAKAF_TUNAI' ? 'Wakaf Tunai Produktif' : 'Qurban Syariah Blockchain'
      } yang dikelola oleh ${nft.nadzirName}.`,
      image: `ipfs://${nft.ipfsCid}`,
      external_url: `https://islamicity.audit/nft/${encodeURIComponent(nft.tokenId)}`,
      attributes: [
        { trait_type: 'Kategori', value: nft.category },
        { trait_type: 'Tier Sertifikat', value: tierInfo.label },
        { trait_type: 'Nominal (IDR)', value: nft.amount },
        { trait_type: 'Unit / Bagian', value: nft.unitsOrSlots },
        { trait_type: 'Nadzir / Pengelola', value: nft.nadzirName },
        { trait_type: 'Wilayah Penyaluran', value: nft.distributionRegion },
        ...(nft.earTagId ? [{ trait_type: 'RFID Ear-Tag Hewan', value: nft.earTagId }] : []),
        ...(nft.animalWeightKg ? [{ trait_type: 'Bobot Hewan', value: nft.animalWeightKg }] : []),
        ...(nft.annualSocialYieldEstimate
          ? [{ trait_type: 'Estimasi Manfaat Sosial / Tahun (IDR)', value: nft.annualSocialYieldEstimate }]
          : []),
      ],
      blockchain_proof: {
        network: 'Islamicity-Audit-Chain L2',
        standard: nft.tokenStandard,
        smart_contract: nft.smartContractAddress,
        block_number: nft.blockNumber,
        tx_hash: nft.txHash,
        merkle_proof: nft.merkleProof,
        ipfs_cid: nft.ipfsCid,
        validator_signature: nft.shariaValidatorSignature,
      },
      atas_nama: nft.atasNamaList,
      milestones: nft.milestones,
    };

    const blob = new Blob([JSON.stringify(metadata, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ERC721-Metadata-${nft.tokenId.replace(/[^A-Za-z0-9-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPngCertificate = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 760);
    grad.addColorStop(0, '#0F2415');
    grad.addColorStop(0.55, '#1A3A22');
    grad.addColorStop(1, '#101A12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 760);

    // Double border frame
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1144, 704);
    ctx.strokeStyle = 'rgba(76, 175, 80, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 42, 1116, 676);

    // Header
    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('ISLAMICITY AUDIT-CHAIN L2 · SERTIFIKAT DIGITAL ERC-721 SYARIAH', 72, 92);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(
      nft.category === 'WAKAF_TUNAI'
        ? 'SERTIFIKAT NFT WAKAF TUNAI ABADI'
        : 'SERTIFIKAT NFT QURBAN BLOCKCHAIN',
      72,
      142
    );

    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${nft.tokenId}  ·  ${tierInfo.label}`, 72, 184);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(72, 212);
    ctx.lineTo(1128, 212);
    ctx.stroke();

    // Details
    const rows: [string, string][] = [
      ['Program / Paket', nft.programTitle],
      ['Nadzir / Pengelola', `${nft.nadzirName} (${nft.nadzirLicense})`],
      ['Atas Nama (Wakif / Shohibul)', nft.isAnonymous ? 'Hamba Allah (Terenkripsi E2EE)' : nft.atasNamaList.join(', ')],
      ['Akad Syariah', nft.akadName],
      ['Nilai Amanah', `Rp ${nft.amount.toLocaleString('id-ID')} (${nft.unitsOrSlots} ${nft.category === 'WAKAF_TUNAI' ? 'Unit' : 'Slot/Ekor'})`],
      ['Wilayah Penyaluran', nft.distributionRegion],
      ...(nft.earTagId ? [['RFID Ear-Tag & Bobot', `${nft.earTagId} · ${nft.animalWeightKg || ''}`] as [string, string]] : []),
      ...(nft.annualSocialYieldEstimate
        ? [['Proyeksi Manfaat Sosial / Tahun', `Rp ${nft.annualSocialYieldEstimate.toLocaleString('id-ID')} / tahun (Abadi)`] as [string, string]]
        : []),
    ];

    let y = 258;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '16px sans-serif';
      ctx.fillText(k, 72, y);
      ctx.fillStyle = '#F9FAFB';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(v.length > 68 ? v.substring(0, 65) + '...' : v, 360, y);
      y += 42;
    });

    // Proof box
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(72, 582, 860, 108);
    ctx.strokeStyle = 'rgba(76, 175, 80, 0.4)';
    ctx.strokeRect(72, 582, 860, 108);

    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`TX HASH : ${nft.txHash}`, 92, 614);
    ctx.fillText(`IPFS CID: ${nft.ipfsCid}`, 92, 642);
    ctx.fillText(`BLOCK   : #${nft.blockNumber} · MERKLE: ${nft.merkleProof}`, 92, 670);

    const finishDownload = () => {
      const link = document.createElement('a');
      link.download = `Sertifikat-NFT-${nft.tokenId.replace(/[^A-Za-z0-9-]/g, '')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    if (qrDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(960, 540, 160, 160);
        ctx.drawImage(img, 968, 548, 144, 144);
        finishDownload();
      };
      img.onerror = finishDownload;
      img.src = qrDataUrl;
    } else {
      finishDownload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] rounded-3xl max-w-4xl w-full shadow-2xl text-[#141A14] dark:text-[#E4E8E4] my-6 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8DFD8] dark:border-[#2D332D]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2E7D32]/15 text-[#2E7D32] dark:text-[#4CAF50] flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#141A14] dark:text-[#E4E8E4]">
                Sertifikat Digital NFT & Jejak Audit On-Chain
              </h3>
              <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                {nft.tokenId} · {nft.tokenStandard} · Blok #{nft.blockNumber}
              </p>
            </div>
          </div>

          <button
            onClick={() => setSelectedNftCertificate(null)}
            aria-label="Tutup modal sertifikat NFT"
            className="p-2 rounded-full hover:bg-[#EEF3EE] dark:hover:bg-[#242924] text-[#5A665B] dark:text-[#A0A8A0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Holographic NFT Visual Card */}
          <div
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tierInfo.accent} border p-6 text-white shadow-lg`}
          >
            {/* Geometric Islamic Octagram SVG Motif */}
            <svg
              className="absolute right-0 top-0 h-full w-64 opacity-10 pointer-events-none"
              viewBox="0 0 200 200"
              fill="none"
            >
              <g stroke="currentColor" strokeWidth="1.5">
                <rect x="40" y="40" width="120" height="120" />
                <rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)" />
                <circle cx="100" cy="100" r="78" />
                <circle cx="100" cy="100" r="42" />
              </g>
            </svg>

            <div className="relative z-10 flex flex-col md:flex-row justify-between gap-6">
              <div className="space-y-4 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200">
                  <span>{nft.category === 'WAKAF_TUNAI' ? 'NFT Wakaf Tunai Produktif' : 'NFT Qurban Syariah'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-amber-300">{nft.tokenId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tierInfo.label}</span>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    {nft.programTitle}
                  </h2>
                  <p className="text-xs text-emerald-100/80 mt-1">
                    Nadzir / Operator: <span className="font-semibold text-white">{nft.nadzirName}</span> · {nft.nadzirLicense}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/15 text-xs">
                  <div>
                    <span className="text-emerald-200/70 block">
                      {nft.category === 'WAKAF_TUNAI' ? 'Atas Nama Wakif / Jariyah' : 'Nama Shohibul Qurban'}
                    </span>
                    <p className="font-semibold text-white mt-0.5">
                      {nft.isAnonymous ? 'Hamba Allah (Privasi E2EE)' : nft.atasNamaList.join(', ')}
                    </p>
                  </div>

                  <div>
                    <span className="text-emerald-200/70 block">Nominal Amanah & Akad</span>
                    <p className="font-mono font-bold text-amber-300 text-sm mt-0.5 tabular-nums">
                      Rp {nft.amount.toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] text-emerald-100/80">{nft.akadName}</p>
                  </div>

                  <div>
                    <span className="text-emerald-200/70 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Wilayah Penyaluran
                    </span>
                    <p className="font-medium text-white mt-0.5">{nft.distributionRegion}</p>
                  </div>

                  {nft.category === 'QURBAN' && nft.earTagId ? (
                    <div>
                      <span className="text-emerald-200/70 flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" /> RFID Ear-Tag & Bobot Hewan
                      </span>
                      <p className="font-mono font-bold text-emerald-300 mt-0.5">
                        {nft.earTagId} · {nft.animalWeightKg}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-emerald-200/70 flex items-center gap-1">
                        <Sprout className="w-3.5 h-3.5" /> Estimasi Imbal Hasil Sosial / Tahun
                      </span>
                      <p className="font-mono font-bold text-emerald-300 mt-0.5 tabular-nums">
                        Rp {(nft.annualSocialYieldEstimate || 0).toLocaleString('id-ID')} / tahun (Pokok Abadi)
                      </p>
                    </div>
                  )}
                </div>

                {nft.doaNote && (
                  <p className="text-xs italic text-emerald-100/90 pt-2 border-t border-white/10">
                    “{nft.doaNote}”
                  </p>
                )}
              </div>

              {/* QR Verification Stamp */}
              <div className="flex flex-col items-center justify-center bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/15 shrink-0">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Verifikasi ${nft.tokenId}`}
                    className="w-32 h-32 rounded-lg bg-white p-1.5"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-white/20 animate-pulse" />
                )}
                <span className="text-[11px] font-mono text-emerald-200 mt-2 text-center">
                  Pindai untuk Audit Publik
                </span>
                <span className="text-[10px] text-white/70">
                  {new Date(nft.mintedAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* 4-Stage Transparent Distribution Milestones */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-[#141A14] dark:text-[#E4E8E4]">
                  Pelacakan Realisasi & Audit Penyaluran (4 Tahap On-Chain)
                </h4>
                <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                  Setiap tahapan divalidasi oleh node pengawas syariah independen dan diarsipkan di IPFS.
                </p>
              </div>

              {!isFinalStageCompleted && (
                <button
                  onClick={() => advanceNftMilestone(nft.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Simulasikan Verifikasi Tahap Berikutnya</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {nft.milestones.map(ms => {
                const isDone = ms.status === 'COMPLETED';
                const isRunning = ms.status === 'IN_PROGRESS';
                return (
                  <div
                    key={ms.step}
                    className={`p-4 rounded-2xl border transition-colors ${
                      isDone
                        ? 'bg-[#EEF3EE]/70 dark:bg-[#242924] border-[#2E7D32]/35'
                        : isRunning
                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-400/50'
                        : 'bg-white dark:bg-[#161916] border-[#D8DFD8] dark:border-[#2D332D] opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50] shrink-0" />
                        ) : (
                          <Clock
                            className={`w-4 h-4 shrink-0 ${
                              isRunning ? 'text-amber-600 dark:text-amber-400' : 'text-[#A0A8A0]'
                            }`}
                          />
                        )}
                        <span className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4]">
                          Tahap {ms.step}: {ms.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold whitespace-nowrap ${
                          isDone
                            ? 'text-[#2E7D32] dark:text-[#4CAF50]'
                            : isRunning
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-[#A0A8A0]'
                        }`}
                      >
                        {isDone ? 'Terverifikasi' : isRunning ? 'Sedang Berlangsung' : 'Menunggu'}
                      </span>
                    </div>

                    <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-2 leading-relaxed">
                      {ms.description}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-[#D8DFD8]/70 dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#5A665B] dark:text-[#A0A8A0]">
                      <span>{ms.locationNote}</span>
                      {ms.evidenceHash && (
                        <span className="text-[#2E7D32] dark:text-[#4CAF50]">
                          Bukti: {ms.evidenceHash}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cryptographic Ledger Metadata */}
          <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#141A14] dark:text-[#E4E8E4]">
              <Lock className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50]" />
              <span>Metadata Kriptografi Smart Contract & IPFS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#1A1D1A] px-3 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">TxHash (SHA-256)</span>
                  <span className="font-mono text-[11px] truncate block">{nft.txHash}</span>
                </div>
                <button
                  onClick={() => handleCopy('tx', nft.txHash)}
                  className="p-1.5 rounded-lg hover:bg-[#EEF3EE] dark:hover:bg-[#242924] text-[#2E7D32] dark:text-[#4CAF50] shrink-0"
                  title="Salin TxHash"
                >
                  {copiedField === 'tx' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#1A1D1A] px-3 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">IPFS Content ID (CID)</span>
                  <span className="font-mono text-[11px] truncate block">{nft.ipfsCid}</span>
                </div>
                <button
                  onClick={() => handleCopy('ipfs', nft.ipfsCid)}
                  className="p-1.5 rounded-lg hover:bg-[#EEF3EE] dark:hover:bg-[#242924] text-[#2E7D32] dark:text-[#4CAF50] shrink-0"
                  title="Salin IPFS CID"
                >
                  {copiedField === 'ipfs' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#1A1D1A] px-3 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">Smart Contract</span>
                  <span className="font-mono text-[11px] truncate block">{nft.smartContractAddress}</span>
                </div>
                <button
                  onClick={() => handleCopy('contract', nft.smartContractAddress)}
                  className="p-1.5 rounded-lg hover:bg-[#EEF3EE] dark:hover:bg-[#242924] text-[#2E7D32] dark:text-[#4CAF50] shrink-0"
                  title="Salin Alamat Smart Contract"
                >
                  {copiedField === 'contract' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#1A1D1A] px-3 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">Tanda Tangan Validator Syariah</span>
                  <span className="font-mono text-[11px] truncate block">{nft.shariaValidatorSignature}</span>
                </div>
                <ShieldCheck className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50] shrink-0" />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#EEF3EE]/60 dark:bg-[#121412] border-t border-[#D8DFD8] dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleOpenExplorer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D] bg-white dark:bg-[#1A1D1A] text-xs font-semibold hover:bg-[#EEF3EE] dark:hover:bg-[#242924] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
              <span>Buka di Explorer</span>
            </button>

            {pdfSuccessMsg && (
              <span className="text-xs font-semibold text-[#2E7D32] dark:text-[#4CAF50] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {pdfSuccessMsg}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadJsonMetadata}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D] bg-white dark:bg-[#1A1D1A] text-xs font-semibold hover:bg-[#EEF3EE] dark:hover:bg-[#242924] transition-colors"
            >
              <FileJson className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
              <span>Metadata JSON</span>
            </button>

            <button
              onClick={handleDownloadPngCertificate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D] bg-white dark:bg-[#1A1D1A] text-xs font-semibold hover:bg-[#EEF3EE] dark:hover:bg-[#242924] transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
              <span>Sertifikat PNG</span>
            </button>

            <button
              onClick={handleDownloadOfficialPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256629] disabled:opacity-60 text-white text-xs font-bold transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF Resmi (Stempel Digital)'}</span>
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
