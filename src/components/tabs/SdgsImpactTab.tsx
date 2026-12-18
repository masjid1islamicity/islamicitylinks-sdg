import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  Globe,
  CheckCircle2,
  ArrowRight,
  Search,
  Target,
  ShieldCheck,
  FileDown,
  X,
  Compass,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  MAQASHID_FILTERS,
  computeLiveSdgMetrics,
  EnrichedSdgMetric,
  SdgActionStorage,
} from '../../data/sdgData';
import { MaqashidPillar, SdgPersonalAction } from '../../types';
import { generateSdgImpactPdfReport } from '../../utils/sdgPdfReport';

export const SdgsImpactTab: React.FC = () => {
  const {
    campaigns,
    wakafPools,
    qurbanPackages,
    impactMatchingProjects,
    blockchainTransactions,
    wakafQurbanNfts,
    userProfile,
    setActiveTab,
  } = useApp();

  const [selectedPillar, setSelectedPillar] = useState<'ALL' | MaqashidPillar>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSdg, setSelectedSdg] = useState<EnrichedSdgMetric | null>(null);
  const [personalActions, setPersonalActions] = useState<SdgPersonalAction[]>(() =>
    SdgActionStorage.getActions()
  );
  const [lastPdfId, setLastPdfId] = useState<string | null>(null);

  const sdgMetrics = useMemo(
    () =>
      computeLiveSdgMetrics({
        campaigns,
        wakafPools,
        qurbanPackages,
        impactMatchingProjects,
        blockchainTransactions,
        wakafQurbanNfts,
      }),
    [
      campaigns,
      wakafPools,
      qurbanPackages,
      impactMatchingProjects,
      blockchainTransactions,
      wakafQurbanNfts,
    ]
  );

  const filteredSdgs = useMemo(() => {
    return sdgMetrics.filter(s => {
      if (selectedPillar !== 'ALL' && s.maqashidPillar !== selectedPillar) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        s.code.toLowerCase().includes(q) ||
        s.titleId.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.maqashidLabel.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [sdgMetrics, selectedPillar, searchTerm]);

  const totalRealizedSdgFunds = useMemo(
    () => sdgMetrics.reduce((acc, s) => acc + s.realizedFundingIdr, 0),
    [sdgMetrics]
  );

  const avgGoalProgress = useMemo(() => {
    if (sdgMetrics.length === 0) return 0;
    return Math.round(
      sdgMetrics.reduce((acc, s) => acc + s.progressPercent, 0) / sdgMetrics.length
    );
  }, [sdgMetrics]);

  const personalScore = useMemo(
    () => personalActions.filter(a => a.isCompleted).reduce((acc, a) => acc + a.impactPoints, 0),
    [personalActions]
  );

  const completedActionsCount = useMemo(
    () => personalActions.filter(a => a.isCompleted).length,
    [personalActions]
  );

  const chartData = useMemo(
    () =>
      sdgMetrics.map(s => ({
        name: s.code,
        title: s.titleId,
        realisasiJuta: Math.round(s.realizedFundingIdr / 1000000),
        targetJuta: Math.round(s.targetFundingIdr / 1000000),
        progress: s.progressPercent,
        colorHex: s.colorHex,
      })),
    [sdgMetrics]
  );

  const togglePersonalAction = (id: string) => {
    setPersonalActions(prev => {
      const updated = prev.map(a =>
        a.id === id ? { ...a, isCompleted: !a.isCompleted } : a
      );
      SdgActionStorage.saveActions(updated);
      return updated;
    });
  };

  const handleDownloadSdgPdf = () => {
    const { reportId, download } = generateSdgImpactPdfReport({
      donorName: userProfile.name,
      sdgMetrics,
      personalScore,
      completedActionsCount,
      totalActionsCount: personalActions.length,
    });
    download();
    setLastPdfId(reportId);
    setTimeout(() => setLastPdfId(null), 4000);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Hero & Executive Summary */}
      <section className="rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#2E7D32] dark:text-[#4CAF50] font-semibold">
              <Globe className="w-4 h-4" />
              <span>Penyelarasan Maqashid Syariah × UN SDGs 2030</span>
              <span aria-hidden="true">·</span>
              <span>Terintegrasi Buku Besar L2</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141A14] dark:text-[#E4E8E4] tracking-tight">
              Peta Dampak SDGs & Maqashid Syariah IslamicityLink
            </h1>
            <p className="text-xs sm:text-sm text-[#5A665B] dark:text-[#A0A8A0] leading-relaxed">
              Setiap transaksi Zakat Blockchain, Wakaf Tunai Produktif, Qurban NFT, dan Impact Matching dipetakan langsung ke 11 Tujuan Pembangunan Berkelanjutan PBB (SDGs) untuk mengukur maslahat nyata bagi umat dan bumi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleDownloadSdgPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Laporan SDGs (PDF)</span>
            </button>
          </div>
        </div>

        {lastPdfId && (
          <div className="mt-4 px-4 py-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#2E7D32]/30 text-xs text-[#2E7D32] dark:text-[#4CAF50] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Laporan SDGs & Maqashid Syariah ({lastPdfId}) berhasil diunduh.</span>
          </div>
        )}

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#D8DFD8] dark:border-[#2D332D]">
          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Total Dana Terpetakan SDGs
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#2E7D32] dark:text-[#4CAF50] font-mono tabular-nums mt-0.5">
              Rp {(totalRealizedSdgFunds / 1000000000).toFixed(2)} M
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              Sinkron dari Zakat, Wakaf & Qurban
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Cakupan Tujuan SDGs Aktif
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] font-mono tabular-nums mt-0.5">
              {sdgMetrics.length} Tujuan Utama
            </p>
            <span className="text-[11px] text-[#2E7D32] dark:text-[#4CAF50]">
              5 Pilar Maqashid Syariah
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Rata-Rata Capaian Target 2030
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4] font-mono tabular-nums mt-0.5">
              {avgGoalProgress}% Tercapai
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              Audit Transparan Berkelanjutan
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EEF3EE]/70 dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D]">
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
              Skor Komitmen SDG Pribadi
            </span>
            <p className="text-base sm:text-lg font-extrabold text-[#2E7D32] dark:text-[#4CAF50] font-mono tabular-nums mt-0.5">
              {personalScore} / 100 Poin
            </p>
            <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              {completedActionsCount} dari {personalActions.length} aksi selesai
            </span>
          </div>
        </div>
      </section>

      {/* Chart + Personal SDG Action Commitments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Realized Funding by SDG Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 flex flex-col justify-between">
          <div className="space-y-1 mb-4">
            <h2 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4]">
              Distribusi Realisasi Dana Lintas Tujuan SDGs (Juta IDR)
            </h2>
            <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
              Nilai kontribusi terhimpun secara otomatis dari kampanye, kolam wakaf tunai, dan amanah qurban aktif.
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D8DFD8" opacity={0.45} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#5A665B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5A665B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${v}Jt`}
                />
                <Tooltip
                  formatter={(value: any, _name: any, props: any) => [
                    `Rp ${Number(value).toLocaleString('id-ID')} Juta (${props?.payload?.progress || 0}%)`,
                    props?.payload?.title || 'Realisasi',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #D8DFD8',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="realisasiJuta" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.colorHex} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Personal SDG Action Checklist */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4]">
                Komitmen Aksi SDGs Pribadi
              </h2>
              <span className="font-mono text-xs font-bold text-[#2E7D32] dark:text-[#4CAF50] tabular-nums">
                {completedActionsCount}/{personalActions.length} Selesai
              </span>
            </div>
            <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] mt-1">
              Tandai kontribusi nyata Anda untuk mendukung agenda SDGs berbasis syariah.
            </p>
          </div>

          <div className="space-y-2.5 flex-1">
            {personalActions.map(action => (
              <div
                key={action.id}
                className={`p-3 rounded-2xl border transition-colors flex items-start gap-3 ${
                  action.isCompleted
                    ? 'bg-[#EEF3EE]/80 dark:bg-[#242924] border-[#2E7D32]/35'
                    : 'bg-white dark:bg-[#161916] border-[#D8DFD8] dark:border-[#2D332D]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={action.isCompleted}
                  onChange={() => togglePersonalAction(action.id)}
                  className="mt-1 rounded border-[#D8DFD8] text-[#2E7D32] focus:ring-[#2E7D32] cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#2E7D32] dark:text-[#4CAF50]">
                      {action.sdgCode}
                    </span>
                    <span className="font-mono text-[#5A665B] dark:text-[#A0A8A0] tabular-nums">
                      +{action.impactPoints} Poin
                    </span>
                  </div>
                  <p
                    className={`text-xs font-bold mt-0.5 ${
                      action.isCompleted
                        ? 'line-through text-[#5A665B] dark:text-[#A0A8A0]'
                        : 'text-[#141A14] dark:text-[#E4E8E4]'
                    }`}
                  >
                    {action.title}
                  </p>
                  <button
                    onClick={() => setActiveTab(action.linkedTab)}
                    className="text-[11px] font-semibold text-[#2E7D32] dark:text-[#4CAF50] hover:underline mt-1 inline-flex items-center gap-1"
                  >
                    <span>Jalankan di modul terkait</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {MAQASHID_FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setSelectedPillar(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                selectedPillar === f.id
                  ? 'bg-[#2E7D32] text-white'
                  : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#5A665B] dark:text-[#A0A8A0] hover:text-[#141A14] dark:hover:text-[#E4E8E4]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#A0A8A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Cari nomor atau tema SDGs..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs text-[#141A14] dark:text-[#E4E8E4] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
          />
        </div>
      </div>

      {/* 11-Goal SDGs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredSdgs.map(sdg => (
          <div
            key={sdg.goalNumber}
            className="rounded-2xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] p-5 flex flex-col justify-between gap-4 hover:border-[#2E7D32]/60 transition-colors"
          >
            <div className="space-y-3">
              {/* Official SDG Emblem Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex flex-col items-center justify-center text-white font-black shrink-0 shadow-sm"
                    style={{ backgroundColor: sdg.colorHex }}
                  >
                    <span className="text-[10px] leading-none opacity-90">SDG</span>
                    <span className="text-lg leading-tight tabular-nums">{sdg.goalNumber}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#141A14] dark:text-[#E4E8E4] leading-snug">
                      {sdg.titleId}
                    </h3>
                    <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
                      {sdg.titleEn} · {sdg.maqashidLabel}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] leading-relaxed">
                {sdg.description}
              </p>

              {/* Progress toward 2030 Target */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="font-bold text-[#2E7D32] dark:text-[#4CAF50]">
                    Rp {(sdg.realizedFundingIdr / 1000000).toLocaleString('id-ID')} Jt
                  </span>
                  <span className="text-[#5A665B] dark:text-[#A0A8A0]">
                    {sdg.progressPercent}% Target 2030
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#EEF3EE] dark:bg-[#242924] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${sdg.progressPercent}%`,
                      backgroundColor: sdg.colorHex,
                    }}
                  />
                </div>
              </div>

              {/* Clean unboxed metadata */}
              <div className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] space-y-1 pt-1 border-t border-[#D8DFD8]/70 dark:border-[#2D332D]">
                <div className="flex items-center justify-between gap-2">
                  <span>Penerima Manfaat:</span>
                  <span className="font-semibold text-[#141A14] dark:text-[#E4E8E4]">
                    {sdg.beneficiariesEstimate}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Asnaf Terkait:</span>
                  <span className="font-semibold text-[#2E7D32] dark:text-[#4CAF50]">
                    {sdg.asnafAlignment}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D8DFD8] dark:border-[#2D332D] flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedSdg(sdg)}
                className="px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-xs font-semibold text-[#141A14] dark:text-[#E4E8E4] transition-colors"
              >
                Rincian Maqashid
              </button>

              <button
                onClick={() => setActiveTab(sdg.linkedTab)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <span>{sdg.linkedTabLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* SDG Detail Modal */}
      {selectedSdg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D8DFD8] dark:border-[#2D332D]">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex flex-col items-center justify-center text-white font-black shrink-0"
                  style={{ backgroundColor: selectedSdg.colorHex }}
                >
                  <span className="text-[10px] leading-none">SDG</span>
                  <span className="text-lg leading-tight">{selectedSdg.goalNumber}</span>
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#141A14] dark:text-[#E4E8E4]">
                    {selectedSdg.code}: {selectedSdg.titleId}
                  </h3>
                  <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                    {selectedSdg.titleEn} · {selectedSdg.maqashidLabel}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedSdg(null)}
                className="p-1.5 rounded-full hover:bg-[#EEF3EE] dark:hover:bg-[#242924] text-[#5A665B]"
                aria-label="Tutup detail SDG"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] space-y-1.5">
                <span className="font-bold text-[#2E7D32] dark:text-[#4CAF50] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Landasan Dalil & Maqashid Syariah
                </span>
                <p className="text-[#141A14] dark:text-[#E4E8E4] font-medium">
                  {selectedSdg.islamicPrinciple}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-[#141A14] dark:text-[#E4E8E4] block">
                  Deskripsi Integrasi Program
                </span>
                <p className="text-[#5A665B] dark:text-[#A0A8A0] leading-relaxed">
                  {selectedSdg.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                  <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                    Target Agenda 2030 IslamicityLink
                  </span>
                  <p className="font-semibold text-[#141A14] dark:text-[#E4E8E4] mt-1">
                    {selectedSdg.target2030}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D]">
                  <span className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                    Indikator Kinerja Terverifikasi
                  </span>
                  <p className="font-semibold text-[#2E7D32] dark:text-[#4CAF50] mt-1">
                    {selectedSdg.kpiIndicator}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#D8DFD8] dark:border-[#2D332D] flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedSdg(null)}
                className="px-4 py-2 rounded-xl border border-[#D8DFD8] dark:border-[#2D332D] text-xs font-semibold"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  const tab = selectedSdg.linkedTab;
                  setSelectedSdg(null);
                  setActiveTab(tab);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white text-xs font-bold"
              >
                <span>{selectedSdg.linkedTabLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
