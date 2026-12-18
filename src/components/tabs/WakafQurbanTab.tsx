import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  ShieldCheck,
  Sprout,
  Coins,
  CheckCircle2,
  Search,
  MapPin,
  Tag,
  Users,
  Lock,
  ExternalLink,
  FileCheck2,
  Plus,
  Trash2,
  Layers,
  HeartHandshake,
  ArrowRight,
  Clock,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateWakafQurbanPdfCertificate } from '../../utils/wakafQurbanPdfCertificate';
import { WakafQurbanNftCertificate } from '../../types';

type SubView = 'wakaf-tunai' | 'qurban-blockchain' | 'nft-vault';

export const WakafQurbanTab: React.FC = () => {
  const {
    wakafPools,
    qurbanPackages,
    wakafQurbanNfts,
    blockchainTransactions,
    userProfile,
    mintWakafTunaiNft,
    mintQurbanNft,
    setSelectedNftCertificate,
    setSelectedExplorerData,
    setSelectedReceiptTx,
  } = useApp();

  const [subView, setSubView] = useState<SubView>('wakaf-tunai');

  // --- Wakaf Tunai Form State ---
  const [selectedPoolId, setSelectedPoolId] = useState<string>(wakafPools[0]?.id || '');
  const [wakafUnits, setWakafUnits] = useState<number>(5);
  const [customWakafAmount, setCustomWakafAmount] = useState<string>('');
  const [wakifName, setWakifName] = useState<string>(userProfile.name);
  const [wakafAtasNama, setWakafAtasNama] = useState<string>(`${userProfile.name}, Keluarga Besar`);
  const [wakafAnonymous, setWakafAnonymous] = useState<boolean>(false);
  const [wakafDoa, setWakafDoa] = useState<string>(
    'Ya Allah, jadikanlah wakaf ini amal jariyah yang terus mengalir manfaatnya bagi umat.'
  );

  // --- Qurban Form State ---
  const [selectedPkgId, setSelectedPkgId] = useState<string>(qurbanPackages[2]?.id || qurbanPackages[0]?.id || '');
  const [qurbanSlots, setQurbanSlots] = useState<number>(1);
  const [shohibulNames, setShohibulNames] = useState<string[]>([userProfile.name]);
  const [priorityRegion, setPriorityRegion] = useState<string>('Sesuai Rekomendasi Nadzir');
  const [qurbanAnonymous, setQurbanAnonymous] = useState<boolean>(false);
  const [qurbanDoa, setQurbanDoa] = useState<string>(
    'Bismillahi Allahu Akbar, Allahumma taqabbal minna qurbanana.'
  );

  // --- NFT Vault Filter State ---
  const [vaultFilter, setVaultFilter] = useState<'ALL' | 'WAKAF_TUNAI' | 'QURBAN'>('ALL');
  const [vaultSearch, setVaultSearch] = useState<string>('');
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  const selectedPool = useMemo(
    () => wakafPools.find(p => p.id === selectedPoolId) || wakafPools[0],
    [wakafPools, selectedPoolId]
  );

  const selectedPkg = useMemo(
    () => qurbanPackages.find(p => p.id === selectedPkgId) || qurbanPackages[0],
    [qurbanPackages, selectedPkgId]
  );

  const effectiveWakafAmount = useMemo(() => {
    const parsedCustom = Number(customWakafAmount.replace(/[^0-9]/g, ''));
    if (customWakafAmount.trim() && parsedCustom >= 100000) {
      return parsedCustom;
    }
    return (selectedPool?.unitAmount || 100000) * wakafUnits;
  }, [customWakafAmount, selectedPool, wakafUnits]);

  const effectiveWakafUnits = useMemo(() => {
    if (!selectedPool) return wakafUnits;
    return Math.max(1, Math.round(effectiveWakafAmount / selectedPool.unitAmount));
  }, [effectiveWakafAmount, selectedPool, wakafUnits]);

  const projectedYield1Y = Math.round(
    (effectiveWakafAmount * (selectedPool?.estimatedAnnualYieldPercent || 6.4)) / 100
  );
  const projectedYield5Y = projectedYield1Y * 5;
  const projectedYield10Y = projectedYield1Y * 10;

  // KPI Aggregates
  const totalWakafCollected = useMemo(
    () => wakafPools.reduce((acc, p) => acc + p.collectedAmount, 0),
    [wakafPools]
  );
  const totalAnnualSocialImpact = useMemo(
    () =>
      wakafPools.reduce(
        (acc, p) => acc + Math.round((p.collectedAmount * p.estimatedAnnualYieldPercent) / 100),
        0
      ),
    [wakafPools]
  );
  const totalQurbanSold = useMemo(
    () => qurbanPackages.reduce((acc, p) => acc + p.soldCount, 0),
    [qurbanPackages]
  );

  const filteredNfts = useMemo(() => {
    return wakafQurbanNfts.filter(nft => {
      if (vaultFilter !== 'ALL' && nft.category !== vaultFilter) return false;
      if (!vaultSearch.trim()) return true;
      const q = vaultSearch.toLowerCase();
      return (
        nft.tokenId.toLowerCase().includes(q) ||
        nft.programTitle.toLowerCase().includes(q) ||
        nft.nadzirName.toLowerCase().includes(q) ||
        nft.ownerName.toLowerCase().includes(q) ||
        nft.atasNamaList.some(n => n.toLowerCase().includes(q)) ||
        (nft.earTagId || '').toLowerCase().includes(q) ||
        nft.txHash.toLowerCase().includes(q) ||
        nft.distributionRegion.toLowerCase().includes(q)
      );
    });
  }, [wakafQurbanNfts, vaultFilter, vaultSearch]);

  const handleMintWakaf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPool || effectiveWakafAmount < 100000) return;
    const atasNamaArr = wakafAtasNama
      .split(/[,\n]/)
      .map(s => s.trim())
      .filter(Boolean);

    const { nft } = mintWakafTunaiNft({
      poolId: selectedPool.id,
      units: effectiveWakafUnits,
      amount: effectiveWakafAmount,
      wakifName: wakifName.trim() || userProfile.name,
      atasNamaList: atasNamaArr.length > 0 ? atasNamaArr : [wakifName.trim() || userProfile.name],
      isAnonymous: wakafAnonymous,
      doaNote: wakafDoa.trim() || undefined,
    });

    confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    setSelectedNftCertificate(nft);
  };

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    const pkg = qurbanPackages.find(p => p.id === pkgId);
    if (pkg && pkg.maxSlotsPerAnimal === 1) {
      setQurbanSlots(1);
      setShohibulNames(prev => [prev[0] || userProfile.name]);
    }
  };

  const handleQurbanSlotChange = (nextSlots: number) => {
    const clamped = Math.max(1, Math.min(7, nextSlots));
    setQurbanSlots(clamped);
    setShohibulNames(prev => {
      const copy = [...prev];
      while (copy.length < clamped) {
        copy.push('');
      }
      return copy.slice(0, Math.max(clamped, selectedPkg?.animalType === 'SAPI_UTUH_LIMOSIN' ? copy.length : clamped));
    });
  };

  const handleAddShohibulField = () => {
    if (shohibulNames.length < 7) {
      setShohibulNames(prev => [...prev, '']);
    }
  };

  const handleRemoveShohibulField = (idx: number) => {
    if (shohibulNames.length > 1) {
      setShohibulNames(prev => prev.filter((_, i) => i !== idx));
    }
  };

  const handleMintQurban = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    const validNames = shohibulNames.map(s => s.trim()).filter(Boolean);
    const { nft } = mintQurbanNft({
      packageId: selectedPkg.id,
      slots: qurbanSlots,
      shohibulNames: validNames.length > 0 ? validNames : [userProfile.name],
      isAnonymous: qurbanAnonymous,
      priorityRegion:
        priorityRegion === 'Sesuai Rekomendasi Nadzir' ? selectedPkg.distributionRegion : priorityRegion,
      doaNote: qurbanDoa.trim() || undefined,
    });

    confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    setSelectedNftCertificate(nft);
  };

  const openTxExplorerForNft = (nft: WakafQurbanNftCertificate) => {
    const tx = blockchainTransactions.find(t => t.txHash === nft.txHash);
    if (tx) setSelectedExplorerData({ tx });
  };

  const openReceiptForNft = (nft: WakafQurbanNftCertificate) => {
    const tx = blockchainTransactions.find(t => t.txHash === nft.txHash);
    if (tx) setSelectedReceiptTx(tx);
  };

  const handleDownloadNftPdf = async (nft: WakafQurbanNftCertificate) => {
    try {
      setDownloadingPdfId(nft.id);
      const { download } = await generateWakafQurbanPdfCertificate(nft);
      download();
    } finally {
      setDownloadingPdfId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header & KPI Summary */}
      <section className="rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
              <span>Smart Contract Wakaf BWI & Qurban L2</span>
              <span aria-hidden="true">·</span>
              <span>Sertifikat Digital ERC-721 + IPFS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141A14] dark:text-[#E4E8E4] tracking-tight">
              Wakaf Tunai Produktif & Qurban Blockchain Transparan
            </h1>
            <p className="text-xs sm:text-sm text-[#5A665B] dark:text-[#A0A8A0] leading-relaxed">
              Setiap ikrar wakaf tunai abadi dan amanah hewan qurban otomatis mencetak Sertifikat Digital NFT yang mencatat akad syariah, RFID Ear-Tag, jejak distribusi 4 tahap, dan arsip IPFS untuk diaudit publik selamanya.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSubView('nft-vault')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              <Award className="w-4 h-4" />
              <span>Brankas Sertifikat NFT ({wakafQurbanNfts.length})</span>
            </button>
          </div>
        </div>

        {/* 4-column KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#D8DFD8] dark:border-[#2D332D]">
          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Pokok Wakaf Tunai Abadi
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#2E7D32] dark:text-[#4CAF50] font-mono tabular-nums mt-0.5">
              Rp {(totalWakafCollected / 1000000000).toFixed(2)} M
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              {wakafPools.reduce((acc, p) => acc + p.wakifCount, 0).toLocaleString('id-ID')} Wakif Terverifikasi
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Proyeksi Manfaat Sosial / Tahun
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] font-mono tabular-nums mt-0.5">
              Rp {Math.round(totalAnnualSocialImpact / 1000000).toLocaleString('id-ID')} Juta
            </p>
            <span className="text-[11px] text-[#2E7D32] dark:text-[#4CAF50]">
              Disalurkan ke Mauquf Alaih
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Amanah Qurban Terdaftar
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] font-mono tabular-nums mt-0.5">
              {totalQurbanSold.toLocaleString('id-ID')} Slot / Ekor
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              Terpasang RFID Ear-Tag & JULEHA
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Sertifikat NFT Diterbitkan
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#2E7D32] dark:text-[#4CAF50] font-mono tabular-nums mt-0.5">
              {wakafQurbanNfts.length} Token ERC-721
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              Arsip Permanen IPFS & Merkle
            </span>
          </div>
        </div>
      </section>

      {/* Segmented Sub-View Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] w-fit">
        <button
          onClick={() => setSubView('wakaf-tunai')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
            subView === 'wakaf-tunai'
              ? 'bg-[#2E7D32] text-white'
              : 'text-[#5A665B] dark:text-[#A0A8A0] hover:bg-[#EEF3EE] dark:hover:bg-[#242924]'
          }`}
        >
          <Sprout className="w-4 h-4" />
          <span>Wakaf Tunai Produktif</span>
        </button>

        <button
          onClick={() => setSubView('qurban-blockchain')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
            subView === 'qurban-blockchain'
              ? 'bg-[#2E7D32] text-white'
              : 'text-[#5A665B] dark:text-[#A0A8A0] hover:bg-[#EEF3EE] dark:hover:bg-[#242924]'
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Qurban Blockchain</span>
        </button>

        <button
          onClick={() => setSubView('nft-vault')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
            subView === 'nft-vault'
              ? 'bg-[#2E7D32] text-white'
              : 'text-[#5A665B] dark:text-[#A0A8A0] hover:bg-[#EEF3EE] dark:hover:bg-[#242924]'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Brankas Sertifikat NFT ({wakafQurbanNfts.length})</span>
        </button>
      </div>

      {/* ==================== SUB-VIEW 1: WAKAF TUNAI PRODUKTIF ==================== */}
      {subView === 'wakaf-tunai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Wakaf Pools Directory */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#141A14] dark:text-[#E4E8E4]">
                  Pilihan Kolam Wakaf Tunai Resmi (LKSPWU & BWI)
                </h2>
                <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                  Pilih program wakaf uang produktif untuk mencetak Sertifikat Wakaf Digital (NFT).
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {wakafPools.map(pool => {
                const isSelected = pool.id === selectedPool?.id;
                const pct = Math.min(100, Math.round((pool.collectedAmount / pool.targetAmount) * 100));
                return (
                  <div
                    key={pool.id}
                    onClick={() => setSelectedPoolId(pool.id)}
                    className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                      isSelected
                        ? 'bg-[#EEF3EE]/80 dark:bg-[#242924] border-[#2E7D32] ring-1 ring-[#2E7D32]/30'
                        : 'bg-white dark:bg-[#1A1D1A] border-[#D8DFD8] dark:border-[#2D332D] hover:border-[#2E7D32]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                      <span className="font-semibold text-[#2E7D32] dark:text-[#4CAF50]">
                        {pool.nadzirName}
                      </span>
                      <span>
                        {pool.akadType === 'WAKAF_TUNAI_ABADI' ? 'Wakaf Abadi' : 'Wakaf Berjangka 5 Tahun'} · Imbal Hasil {pool.estimatedAnnualYieldPercent}%/thn
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4] mt-1.5">
                      {pool.title}
                    </h3>

                    <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-1.5 leading-relaxed">
                      {pool.description}
                    </p>

                    {/* Progress */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="font-bold text-[#2E7D32] dark:text-[#4CAF50]">
                          Rp {pool.collectedAmount.toLocaleString('id-ID')}
                        </span>
                        <span className="text-[#5A665B] dark:text-[#A0A8A0]">
                          Target Rp {pool.targetAmount.toLocaleString('id-ID')} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#D8DFD8] dark:bg-[#2D332D] overflow-hidden">
                        <div
                          className="h-full bg-[#2E7D32] dark:bg-[#4CAF50] rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#D8DFD8]/80 dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-[#5A665B] dark:text-[#A0A8A0]">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                          {pool.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                          {pool.wakifCount.toLocaleString('id-ID')} Wakif
                        </span>
                      </div>

                      <span className="font-mono text-[11px] text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
                        Min. Rp {pool.unitAmount.toLocaleString('id-ID')} / unit
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Wakaf Tunai Calculator & NFT Minting Form */}
          <div className="lg:col-span-5">
            {selectedPool && (
              <form
                onSubmit={handleMintWakaf}
                className="rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 space-y-5 sticky top-24 shadow-sm"
              >
                <div className="pb-4 border-b border-[#D8DFD8] dark:border-[#2D332D]">
                  <span className="text-xs font-semibold text-[#2E7D32] dark:text-[#4CAF50]">
                    Ikrar Wakaf Tunai On-Chain
                  </span>
                  <h3 className="text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] mt-0.5">
                    {selectedPool.title}
                  </h3>
                  <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-1">
                    {selectedPool.nadzirLicense} · {selectedPool.fatwaReference}
                  </p>
                </div>

                {/* Unit Quick Presets */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block">
                    Pilih Jumlah Unit Sertifikat Wakaf (Rp {selectedPool.unitAmount.toLocaleString('id-ID')} / unit)
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 5, 10, 25, 50].map(u => {
                      const active = !customWakafAmount.trim() && wakafUnits === u;
                      return (
                        <button
                          type="button"
                          key={u}
                          onClick={() => {
                            setCustomWakafAmount('');
                            setWakafUnits(u);
                          }}
                          className={`py-2 rounded-xl text-xs font-bold border transition-colors tabular-nums ${
                            active
                              ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                              : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#141A14] dark:text-[#E4E8E4] border-[#D8DFD8] dark:border-[#2D332D] hover:border-[#2E7D32]'
                          }`}
                        >
                          {u} Unit
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Nominal */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block">
                    Atau Masukkan Nominal Wakaf Tunai (Min. Rp 100.000)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#5A665B]">
                      Rp
                    </span>
                    <input
                      type="text"
                      value={customWakafAmount}
                      onChange={e => setCustomWakafAmount(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder={(selectedPool.unitAmount * wakafUnits).toLocaleString('id-ID')}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-sm font-mono font-bold text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                    />
                  </div>
                </div>

                {/* Perpetual Yield Simulation */}
                <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#141A14] dark:text-[#E4E8E4]">
                      Proyeksi Manfaat Sosial Abadi ({selectedPool.estimatedAnnualYieldPercent}%/thn)
                    </span>
                    <span className="font-mono font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                      Rp {effectiveWakafAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2 rounded-xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D]">
                      <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">1 Tahun</span>
                      <span className="text-xs font-mono font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                        Rp {projectedYield1Y.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D]">
                      <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">5 Tahun</span>
                      <span className="text-xs font-mono font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                        Rp {projectedYield5Y.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D]">
                      <span className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] block">10 Tahun</span>
                      <span className="text-xs font-mono font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                        Rp {projectedYield10Y.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
                    Pokok wakaf utuh 100% abadi; hanya hasil pengelolaannya yang disalurkan kepada {selectedPool.beneficiariesTarget}.
                  </p>
                </div>

                {/* Wakif Identity & Atas Nama */}
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block mb-1">
                      Nama Wakif Utama
                    </label>
                    <input
                      type="text"
                      value={wakifName}
                      onChange={e => setWakifName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block mb-1">
                      Atas Nama / Niat Wakaf (Pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={wakafAtasNama}
                      onChange={e => setWakafAtasNama(e.target.value)}
                      placeholder="Contoh: Ahmad Fauzan, Alm. H. Abdullah"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block mb-1">
                      Doa & Niat Ikrar Wakaf
                    </label>
                    <textarea
                      rows={2}
                      value={wakafDoa}
                      onChange={e => setWakafDoa(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wakafAnonymous}
                      onChange={e => setWakafAnonymous(e.target.checked)}
                      className="rounded border-[#D8DFD8] text-[#2E7D32] focus:ring-[#2E7D32]"
                    />
                    <span>Sembunyikan nama di audit publik (Hamba Allah · Enkripsi E2EE)</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Ikrar Wakaf & Cetak Sertifikat NFT</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 2: QURBAN BLOCKCHAIN TRANSPARAN ==================== */}
      {subView === 'qurban-blockchain' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Qurban Animal Packages */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#141A14] dark:text-[#E4E8E4]">
                Paket Hewan Qurban Terverifikasi RFID & JULEHA
              </h2>
              <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                Setiap hewan tercatat pada Smart Contract dengan Ear-Tag unik, laporan kesehatan SKKH, dan bukti distribusi mustahik.
              </p>
            </div>

            <div className="space-y-4">
              {qurbanPackages.map(pkg => {
                const isSelected = pkg.id === selectedPkg?.id;
                return (
                  <div
                    key={pkg.id}
                    onClick={() => handleSelectPackage(pkg.id)}
                    className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                      isSelected
                        ? 'bg-[#EEF3EE]/80 dark:bg-[#242924] border-[#2E7D32] ring-1 ring-[#2E7D32]/30'
                        : 'bg-white dark:bg-[#1A1D1A] border-[#D8DFD8] dark:border-[#2D332D] hover:border-[#2E7D32]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                      <span className="font-semibold text-[#2E7D32] dark:text-[#4CAF50]">
                        {pkg.nadzirOperator}
                      </span>
                      <span>
                        {pkg.speciesLabel} · Bobot {pkg.weightRangeKg}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-1.5">
                      <h3 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4]">
                        {pkg.title}
                      </h3>
                      <span className="text-base font-extrabold font-mono text-[#2E7D32] dark:text-[#4CAF50] tabular-nums shrink-0">
                        Rp {pkg.pricePerSlot.toLocaleString('id-ID')}
                        <span className="text-[11px] font-normal text-[#5A665B] dark:text-[#A0A8A0]">
                          {pkg.maxSlotsPerAnimal > 1 ? ' / bagian' : ' / ekor'}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-1.5 leading-relaxed">
                      {pkg.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#D8DFD8]/80 dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                        {pkg.distributionRegion}
                      </span>
                      <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                        <span>±{pkg.estimatedPortions} Porsi Mustahik</span>
                        <span>·</span>
                        <span className="text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
                          Sisa Kuota: {pkg.availableQuota}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Shohibul Qurban Form & Minting */}
          <div className="lg:col-span-5">
            {selectedPkg && (
              <form
                onSubmit={handleMintQurban}
                className="rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 space-y-5 sticky top-24 shadow-sm"
              >
                <div className="pb-4 border-b border-[#D8DFD8] dark:border-[#2D332D]">
                  <span className="text-xs font-semibold text-[#2E7D32] dark:text-[#4CAF50]">
                    Akad Wakalah Qurban & Pencatatan NFT
                  </span>
                  <h3 className="text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] mt-0.5">
                    {selectedPkg.title}
                  </h3>
                  <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-1">
                    {selectedPkg.shariaStandard}
                  </p>
                </div>

                {/* Slot / Ekor Quantity */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block">
                    {selectedPkg.animalType === 'SAPI_PATUNGAN_1_7'
                      ? 'Jumlah Bagian Patungan Sapi (Maks 7 Bagian)'
                      : 'Jumlah Hewan Qurban'}
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, ...(selectedPkg.animalType === 'SAPI_PATUNGAN_1_7' ? [4, 7] : [])].map(
                      count => (
                        <button
                          type="button"
                          key={count}
                          onClick={() => handleQurbanSlotChange(count)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors tabular-nums ${
                            qurbanSlots === count
                              ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                              : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#141A14] dark:text-[#E4E8E4] border-[#D8DFD8] dark:border-[#2D332D]'
                          }`}
                        >
                          {count} {selectedPkg.animalType === 'SAPI_PATUNGAN_1_7' ? 'Bagian' : 'Ekor'}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Dynamic Shohibul Qurban Names */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4]">
                      Daftar Nama Shohibul Qurban ({shohibulNames.length}/7)
                    </label>
                    {shohibulNames.length < 7 && (
                      <button
                        type="button"
                        onClick={handleAddShohibulField}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] dark:text-[#4CAF50] hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Nama</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {shohibulNames.map((name, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs font-mono text-[#5A665B] w-5 text-right shrink-0">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={name}
                          onChange={e => {
                            const val = e.target.value;
                            setShohibulNames(prev => prev.map((item, i) => (i === idx ? val : item)));
                          }}
                          placeholder={`Nama Shohibul Qurban ke-${idx + 1}`}
                          required={idx === 0}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                        />
                        {shohibulNames.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveShohibulField(idx)}
                            className="p-2 rounded-lg text-[#5A665B] hover:text-red-600 transition-colors"
                            aria-label="Hapus nama"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Priority Distribution Region */}
                <div>
                  <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block mb-1">
                    Prioritas Wilayah Penyaluran Daging
                  </label>
                  <select
                    value={priorityRegion}
                    onChange={e => setPriorityRegion(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                  >
                    <option value="Sesuai Rekomendasi Nadzir">Sesuai Rekomendasi Nadzir ({selectedPkg.distributionRegion})</option>
                    <option value="Desa Stunting Kupang & Sumba, NTT">Desa Stunting Kupang & Sumba, NTT</option>
                    <option value="Pesantren Pelosok 3T Kalimantan & Papua">Pesantren Pelosok 3T Kalimantan & Papua</option>
                    <option value="Kampung Pesisir & Terdampak Bencana Jawa Barat">Kampung Pesisir & Terdampak Bencana Jawa Barat</option>
                    <option value="Koridor Kemanusiaan Palestina (Cold-Chain)">Koridor Kemanusiaan Palestina (Cold-Chain)</option>
                  </select>
                </div>

                {/* Doa */}
                <div>
                  <label className="text-xs font-bold text-[#141A14] dark:text-[#E4E8E4] block mb-1">
                    Niat & Doa Penyembelihan (Dibacakan JULEHA)
                  </label>
                  <input
                    type="text"
                    value={qurbanDoa}
                    onChange={e => setQurbanDoa(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qurbanAnonymous}
                    onChange={e => setQurbanAnonymous(e.target.checked)}
                    className="rounded border-[#D8DFD8] text-[#2E7D32] focus:ring-[#2E7D32]"
                  />
                  <span>Sembunyikan nama di papan publik (Tetap dibacakan saat penyembelihan)</span>
                </label>

                {/* Total Summary */}
                <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#5A665B] dark:text-[#A0A8A0] block">Total Amanah Qurban</span>
                    <span className="text-[11px] text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
                      Termasuk biaya pemeliharaan, JULEHA & RFID Ear-Tag
                    </span>
                  </div>
                  <span className="text-lg font-extrabold font-mono text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                    Rp {(selectedPkg.pricePerSlot * qurbanSlots).toLocaleString('id-ID')}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Tag className="w-4 h-4" />
                  <span>Tunaikan Qurban & Terbitkan Sertifikat NFT</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 3: BRANKAS SERTIFIKAT NFT & AUDIT PUBLIK ==================== */}
      {subView === 'nft-vault' && (
        <div className="space-y-5">
          {/* Search & Filter Toolbar */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#A0A8A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={vaultSearch}
                onChange={e => setVaultSearch(e.target.value)}
                placeholder="Cari Token ID, Ear-Tag RFID, nama wakif/shohibul, atau TxHash..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'Semua Sertifikat' },
                  { id: 'WAKAF_TUNAI', label: 'Wakaf Tunai' },
                  { id: 'QURBAN', label: 'Qurban' },
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  onClick={() => setVaultFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    vaultFilter === f.id
                      ? 'bg-[#2E7D32] text-white'
                      : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#5A665B] dark:text-[#A0A8A0] hover:text-[#141A14] dark:hover:text-[#E4E8E4]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* NFT Certificates Grid */}
          {filteredNfts.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-12 text-center space-y-3">
              <Award className="w-10 h-10 text-[#A0A8A0] mx-auto" />
              <h3 className="font-bold text-sm text-[#141A14] dark:text-[#E4E8E4]">
                Belum Ada Sertifikat NFT yang Cocok
              </h3>
              <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] max-w-md mx-auto">
                Sesuaikan kata kunci pencarian atau mulai ikrar Wakaf Tunai maupun Qurban untuk menerbitkan sertifikat digital pertama Anda.
              </p>
              <button
                onClick={() => {
                  setVaultSearch('');
                  setVaultFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-bold"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredNfts.map(nft => {
                const completedCount = nft.milestones.filter(m => m.status === 'COMPLETED').length;
                const progressPct = Math.round((completedCount / nft.milestones.length) * 100);
                return (
                  <div
                    key={nft.id}
                    className="rounded-2xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-5 flex flex-col justify-between gap-4 hover:border-[#2E7D32]/60 transition-colors"
                  >
                    <div className="space-y-3">
                      {/* Top unboxed metadata */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
                          <span>{nft.category === 'WAKAF_TUNAI' ? 'Wakaf Tunai' : 'Qurban Syariah'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-bold">{nft.tokenId}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
                          Blok #{nft.blockNumber}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4]">
                          {nft.programTitle}
                        </h3>
                        <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-0.5">
                          {nft.nadzirName}
                        </p>
                      </div>

                      {/* Key Attributes */}
                      <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#EEF3EE]/70 dark:bg-[#242924] text-xs">
                        <div>
                          <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                            Atas Nama
                          </span>
                          <span className="font-semibold text-[#141A14] dark:text-[#E4E8E4] truncate block">
                            {nft.isAnonymous ? 'Hamba Allah (E2EE)' : nft.atasNamaList.join(', ')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                            Nominal Amanah
                          </span>
                          <span className="font-mono font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                            Rp {nft.amount.toLocaleString('id-ID')}
                          </span>
                        </div>

                        {nft.earTagId ? (
                          <div>
                            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                              RFID Ear-Tag
                            </span>
                            <span className="font-mono font-semibold text-[#141A14] dark:text-[#E4E8E4]">
                              {nft.earTagId}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                              Estimasi Hasil Sosial
                            </span>
                            <span className="font-mono font-semibold text-[#141A14] dark:text-[#E4E8E4] tabular-nums">
                              Rp {(nft.annualSocialYieldEstimate || 0).toLocaleString('id-ID')}/thn
                            </span>
                          </div>
                        )}

                        <div>
                          <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                            Wilayah Penyaluran
                          </span>
                          <span className="text-[#141A14] dark:text-[#E4E8E4] truncate block">
                            {nft.distributionRegion}
                          </span>
                        </div>
                      </div>

                      {/* Milestone Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-semibold text-[#141A14] dark:text-[#E4E8E4]">
                            {completedCount === nft.milestones.length ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            )}
                            Tahap Audit: {completedCount} / {nft.milestones.length} Terverifikasi
                          </span>
                          <span className="font-mono text-[11px] text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                            {progressPct}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#D8DFD8] dark:bg-[#2D332D] overflow-hidden">
                          <div
                            className="h-full bg-[#2E7D32] dark:bg-[#4CAF50] rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#5A665B] dark:text-[#A0A8A0]">
                        <Lock className="w-3 h-3 shrink-0 text-[#2E7D32] dark:text-[#4CAF50]" />
                        <span className="truncate">IPFS: {nft.ipfsCid}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-3 border-t border-[#D8DFD8] dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedNftCertificate(nft)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold transition-colors"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Lihat Sertifikat</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => handleDownloadNftPdf(nft)}
                          disabled={downloadingPdfId === nft.id}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-xs font-semibold text-[#141A14] dark:text-[#E4E8E4] transition-colors disabled:opacity-60"
                          title="Unduh Sertifikat Resmi PDF dengan Stempel Digital"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                          <span>{downloadingPdfId === nft.id ? 'PDF...' : 'PDF Resmi'}</span>
                        </button>

                        <button
                          onClick={() => openTxExplorerForNft(nft)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-xs font-semibold text-[#141A14] dark:text-[#E4E8E4] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                          <span>Explorer</span>
                        </button>

                        <button
                          onClick={() => openReceiptForNft(nft)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-xs font-semibold text-[#141A14] dark:text-[#E4E8E4] transition-colors"
                        >
                          <FileCheck2 className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />
                          <span>BSZ</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
