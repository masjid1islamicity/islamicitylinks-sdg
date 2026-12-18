import {
  SdgGoalItem,
  SdgPersonalAction,
  CharityCampaign,
  WakafTunaiPool,
  QurbanAnimalPackage,
  ImpactMatchingProject,
  BlockchainTransaction,
  WakafQurbanNftCertificate,
} from '../types';

export const MAQASHID_FILTERS: { id: 'ALL' | SdgGoalItem['maqashidPillar']; label: string }[] = [
  { id: 'ALL', label: 'Semua Pilar Maqashid' },
  { id: 'HIFZH_AN_NAFS', label: 'Hifzh an-Nafs (Jiwa & Pangan)' },
  { id: 'HIFZH_AL_AQL', label: "Hifzh al-'Aql (Pendidikan)" },
  { id: 'HIFZH_AL_MAL', label: 'Hifzh al-Mal (Ekonomi & Keadilan)' },
  { id: 'HIFZH_AL_BIAH', label: "Hifzh al-Bi'ah (Lingkungan)" },
  { id: 'HIFZH_AD_DIN', label: 'Hifzh ad-Din (Amanah & Ukhuwah)' },
];

export const SDG_GOALS: SdgGoalItem[] = [
  {
    goalNumber: 1,
    code: 'SDG 1',
    titleId: 'Tanpa Kemiskinan',
    titleEn: 'No Poverty',
    colorHex: '#E5243B',
    maqashidPillar: 'HIFZH_AN_NAFS',
    maqashidLabel: 'Hifzh an-Nafs & al-Mal',
    islamicPrinciple: 'QS. At-Taubah: 60 (8 Golongan Asnaf) & Kewajiban Zakat Maal',
    description:
      'Mengentaskan kemiskinan ekstrem melalui distribusi Zakat Maal, Zakat Fitrah, dan santunan mustahik yang terlacak real-time di Blockchain L2.',
    target2030: 'Menyalurkan dana zakat teraudit kepada 25.000+ keluarga prasejahtera di wilayah 3T.',
    baselineFundingIdr: 1850000000,
    targetFundingIdr: 4500000000,
    beneficiariesEstimate: '10.000+ Kepala Keluarga Fakir Miskin',
    kpiIndicator: '96,0% Rasio Penyaluran Efektif ke Mustahik',
    linkedTab: 'zakat-blockchain',
    linkedTabLabel: 'Tunaikan Zakat Blockchain',
    linkedProgramKeywords: ['zakat', 'fakir', 'miskin', 'dhuafa', 'yatim'],
    asnafAlignment: 'Fakir, Miskin & Gharimin',
  },
  {
    goalNumber: 2,
    code: 'SDG 2',
    titleId: 'Tanpa Kelaparan',
    titleEn: 'Zero Hunger',
    colorHex: '#DDA63A',
    maqashidPillar: 'HIFZH_AN_NAFS',
    maqashidLabel: 'Hifzh an-Nafs (Ketahanan Pangan)',
    islamicPrinciple: 'Hadits Keutamaan Memberi Makan & Syariat Qurban',
    description:
      'Menjamin gizi dan ketahanan pangan daerah rawan stunting melalui Qurban Blockchain, Kornet Superqurban tahan lama, serta bantuan pangan darurat.',
    target2030: 'Mendistribusikan 500.000+ porsi daging qurban & paket pangan bergizi.',
    baselineFundingIdr: 980000000,
    targetFundingIdr: 2800000000,
    beneficiariesEstimate: '84.000+ Penerima Manfaat Pangan',
    kpiIndicator: 'RFID Ear-Tag & JULEHA Halal Terverifikasi',
    linkedTab: 'wakaf-qurban',
    linkedTabLabel: 'Qurban Blockchain Transparan',
    linkedProgramKeywords: ['qurban', 'pangan', 'sapi', 'domba', 'kambing', 'stunting'],
    asnafAlignment: 'Fakir, Miskin & Ibnu Sabil',
  },
  {
    goalNumber: 3,
    code: 'SDG 3',
    titleId: 'Kehidupan Sehat & Sejahtera',
    titleEn: 'Good Health and Well-being',
    colorHex: '#4C9F38',
    maqashidPillar: 'HIFZH_AN_NAFS',
    maqashidLabel: 'Hifzh an-Nafs (Perlindungan Jiwa)',
    islamicPrinciple: 'Kaidah Fiqih: Laa Dharara wa Laa Dhirar (Menjaga Kesehatan Umat)',
    description:
      'Pendanaan klinik kesehatan gratis dhuafa, layanan dialisis, ambulans wakaf 24 jam, dan bantuan medis darurat bencana.',
    target2030: 'Membiayai 50.000+ layanan medis & persalinan gratis dari imbal hasil wakaf.',
    baselineFundingIdr: 1410000000,
    targetFundingIdr: 2500000000,
    beneficiariesEstimate: '34.000 Pasien Dhuafa / Tahun',
    kpiIndicator: '18 Unit Ambulans Siaga & Klinik Medika Wakaf',
    linkedTab: 'wakaf-qurban',
    linkedTabLabel: 'Wakaf Klinik Kesehatan',
    linkedProgramKeywords: ['klinik', 'kesehatan', 'ambulans', 'medis', 'lansia', 'bencana'],
    asnafAlignment: 'Fakir, Miskin & Fisabilillah',
  },
  {
    goalNumber: 4,
    code: 'SDG 4',
    titleId: 'Pendidikan Berkualitas',
    titleEn: 'Quality Education',
    colorHex: '#C5192D',
    maqashidPillar: 'HIFZH_AL_AQL',
    maqashidLabel: "Hifzh al-'Aql (Pengembangan Ilmu)",
    islamicPrinciple: 'Wahyu Pertama "Iqra" & Wakaf Ilmu Produktif',
    description:
      'Beasiswa santri tahfidz dan sains, pembangunan asrama pesantren digital 3T, serta akses materi edukasi Islam & bisnis halal di Lynk.id Hub.',
    target2030: 'Memberikan beasiswa penuh bagi 2.500+ santri yatim & 100.000+ pembelajar digital.',
    baselineFundingIdr: 1625000000,
    targetFundingIdr: 3200000000,
    beneficiariesEstimate: '1.100+ Santri & Pelajar Beasiswa',
    kpiIndicator: '100% Modul Dakwah Terverifikasi Checksum SHA-256',
    linkedTab: 'lynk-hub',
    linkedTabLabel: 'Eksplorasi Lynk.id Hub',
    linkedProgramKeywords: ['pendidikan', 'tahfidz', 'pesantren', 'beasiswa', 'madrasah', 'literasi'],
    asnafAlignment: 'Fisabilillah & Miskin',
  },
  {
    goalNumber: 6,
    code: 'SDG 6',
    titleId: 'Air Bersih & Sanitasi Layak',
    titleEn: 'Clean Water and Sanitation',
    colorHex: '#26BDE2',
    maqashidPillar: 'HIFZH_AN_NAFS',
    maqashidLabel: 'Hifzh an-Nafs (Sumber Kehidupan)',
    islamicPrinciple: 'Hadits Sa’ad bin Ubadah: "Sebaik-baik sedekah adalah memberi air minum"',
    description:
      'Pembangunan sumur bor dalam, jaringan pipa desa kekeringan NTT/pelosok, dan fasilitas sanitasi wudhu masjid dari imbal hasil Cash Waqf Linked Sukuk.',
    target2030: 'Membangun 120 titik sumur wakaf produktif bebas kekeringan.',
    baselineFundingIdr: 1845000000,
    targetFundingIdr: 3000000000,
    beneficiariesEstimate: '12.500+ Jiwa Akses Air Bersih',
    kpiIndicator: 'Imbal Hasil Sosial CWLS 6,45%/thn Abadi',
    linkedTab: 'wakaf-qurban',
    linkedTabLabel: 'Wakaf Sumur Air Bersih',
    linkedProgramKeywords: ['air', 'sumur', 'cwls', 'sanitasi'],
    asnafAlignment: 'Fisabilillah & Ibnu Sabil',
  },
  {
    goalNumber: 7,
    code: 'SDG 7',
    titleId: 'Energi Bersih & Terjangkau',
    titleEn: 'Affordable and Clean Energy',
    colorHex: '#FCC30B',
    maqashidPillar: 'HIFZH_AL_BIAH',
    maqashidLabel: "Hifzh al-Bi'ah (Kelestarian Energi)",
    islamicPrinciple: 'Konsep Khalifah fil Ardh & Efisiensi Sumber Daya Alam',
    description:
      'Elektrifikasi panel surya (PLTS) untuk masjid dan asrama pesantren di wilayah terluar melalui program Co-Financing & Wakaf Energi Terbarukan.',
    target2030: 'Mengalirkan listrik surya ramah lingkungan ke 75 masjid & pesantren 3T.',
    baselineFundingIdr: 420000000,
    targetFundingIdr: 1200000000,
    beneficiariesEstimate: '18.000+ Jamaah & Santri Wilayah 3T',
    kpiIndicator: 'Pengurangan Emisi Karbon Operasional Masjid',
    linkedTab: 'donations',
    linkedTabLabel: 'Program Impact Matching',
    linkedProgramKeywords: ['energi', 'surya', 'panel'],
    asnafAlignment: 'Fisabilillah',
  },
  {
    goalNumber: 8,
    code: 'SDG 8',
    titleId: 'Pekerjaan Layak & Ekonomi Tumbuh',
    titleEn: 'Decent Work and Economic Growth',
    colorHex: '#A21942',
    maqashidPillar: 'HIFZH_AL_MAL',
    maqashidLabel: 'Hifzh al-Mal (Pemberdayaan Tanpa Riba)',
    islamicPrinciple: 'QS. Al-Baqarah: 275 (Pengharaman Riba & Penguatan Ekonomi Riil)',
    description:
      'Modal kerja bergulir Qardhul Hasan bebas bunga bagi pedagang mikro, petani binaan, dan penguatan ekonomi kreatif kreator Muslim.',
    target2030: 'Mengubah 3.000+ mustahik menjadi muzakki mandiri melalui modal wakaf bergulir.',
    baselineFundingIdr: 924000000,
    targetFundingIdr: 1800000000,
    beneficiariesEstimate: '850+ Pelaku UMKM Mustahik',
    kpiIndicator: '96,4% Tingkat Pengembalian Dana Bergulir',
    linkedTab: 'wakaf-qurban',
    linkedTabLabel: 'Wakaf Modal UMKM',
    linkedProgramKeywords: ['umkm', 'ekonomi', 'modal', 'petani', 'usaha'],
    asnafAlignment: 'Miskin, Gharimin & Amil',
  },
  {
    goalNumber: 10,
    code: 'SDG 10',
    titleId: 'Berkurangnya Kesenjangan',
    titleEn: 'Reduced Inequalities',
    colorHex: '#DD1367',
    maqashidPillar: 'HIFZH_AL_MAL',
    maqashidLabel: 'Hifzh al-Mal (Distribusi Kekayaan Adil)',
    islamicPrinciple: 'QS. Al-Hasyr: 7 ("Agar harta tidak hanya beredar di antara orang kaya saja")',
    description:
      'Redistribusi kekayaan melalui Zakat, Infak, dan Co-Financing 1:1 untuk menjangkau komunitas disabilitas, mualaf pedalaman, dan wilayah tertinggal.',
    target2030: 'Memeratakan indeks kesejahteraan mustahik antarprovinsi di Indonesia.',
    baselineFundingIdr: 760000000,
    targetFundingIdr: 2000000000,
    beneficiariesEstimate: '22 Provinsi Cakupan Penyaluran',
    kpiIndicator: 'Matching Grant 1:1 s.d. 2:1 oleh Mitra Filantropi',
    linkedTab: 'donations',
    linkedTabLabel: 'Co-Financing Proyek Lokal',
    linkedProgramKeywords: ['kesenjangan', 'mualaf', '3t', 'pelosok', 'stunting'],
    asnafAlignment: 'Mualaf, Fakir & Miskin',
  },
  {
    goalNumber: 13,
    code: 'SDG 13',
    titleId: 'Penanganan Perubahan Iklim',
    titleEn: 'Climate Action',
    colorHex: '#3F7E44',
    maqashidPillar: 'HIFZH_AL_BIAH',
    maqashidLabel: "Hifzh al-Bi'ah (Menjaga Bumi)",
    islamicPrinciple: 'QS. Al-A’raf: 56 ("Janganlah berbuat kerusakan di muka bumi")',
    description:
      'Kesiapsiagaan tanggap darurat bencana hidrometeorologi (banjir/kekeringan), penghijauan lingkungan masjid, serta pengurangan jejak kertas lewat sertifikat digital.',
    target2030: '100% administrasi sertifikat zakat, wakaf, dan qurban bebas kertas (Paperless Web3).',
    baselineFundingIdr: 785000000,
    targetFundingIdr: 1500000000,
    beneficiariesEstimate: '5.410+ Donatur Siaga Bencana',
    kpiIndicator: 'Zero-Paper Certificate (BSZ & NFT ERC-721)',
    linkedTab: 'masjid-finder',
    linkedTabLabel: 'Radar Masjid & Komunitas',
    linkedProgramKeywords: ['bencana', 'banjir', 'iklim', 'eco'],
    asnafAlignment: 'Gharimin & Fisabilillah',
  },
  {
    goalNumber: 16,
    code: 'SDG 16',
    titleId: 'Perdamaian, Keadilan & Kelembagaan Tangguh',
    titleEn: 'Peace, Justice and Strong Institutions',
    colorHex: '#00689D',
    maqashidPillar: 'HIFZH_AD_DIN',
    maqashidLabel: 'Hifzh ad-Din & Amanah Publik',
    islamicPrinciple: 'QS. An-Nisa: 58 ("Sesungguhnya Allah menyuruh kamu menyampaikan amanah")',
    description:
      'Tata kelola dana sosial bebas korupsi menggunakan buku besar kriptografi SHA-256, Merkle Proof, IPFS publik, opini WTP, serta bantuan kemanusiaan wilayah krisis.',
    target2030: 'Audit publik 100% terbuka dan terverifikasi Dewan Pengawas Syariah secara real-time.',
    baselineFundingIdr: 1150000000,
    targetFundingIdr: 2200000000,
    beneficiariesEstimate: '100% Transparansi Node Validator',
    kpiIndicator: 'Opini WTP + Zero Gas-Fee Sharia Blockchain L2',
    linkedTab: 'analytics-audit',
    linkedTabLabel: 'Audit & Transparansi Publik',
    linkedProgramKeywords: ['audit', 'krisis', 'palestina', 'transparansi'],
    asnafAlignment: 'Seluruh 8 Golongan Asnaf',
  },
  {
    goalNumber: 17,
    code: 'SDG 17',
    titleId: 'Kemitraan untuk Mencapai Tujuan',
    titleEn: 'Partnerships for the Goals',
    colorHex: '#19486A',
    maqashidPillar: 'HIFZH_AD_DIN',
    maqashidLabel: 'Ta’awun & Ukhuwah Islamiyah',
    islamicPrinciple: 'QS. Al-Ma’idah: 2 ("Tolong-menolonglah kamu dalam kebaikan dan takwa")',
    description:
      'Sinergi lintas ekosistem antara lembaga amil resmi (BAZNAS, BWI, Dompet Dhuafa, Rumah Zakat, LAZISNU, LAZISMU), kreator Lynk.id, DKM Masjid, dan komunitas global.',
    target2030: 'Mengintegrasikan 1.000+ masjid dan 500+ kreator dalam jaringan kebaikan digital.',
    baselineFundingIdr: 1320000000,
    targetFundingIdr: 2500000000,
    beneficiariesEstimate: '5 Lembaga Resmi & Jaringan Masjid',
    kpiIndicator: 'Kolaborasi Multi-Lembaga & Co-Financing Komunitas',
    linkedTab: 'forum',
    linkedTabLabel: 'Forum Silaturahmi Umat',
    linkedProgramKeywords: ['kemitraan', 'kolaborasi', 'komunitas', 'masjid'],
    asnafAlignment: 'Kolaborasi Lintas Ekosistem',
  },
];

export interface EnrichedSdgMetric extends SdgGoalItem {
  realizedFundingIdr: number;
  progressPercent: number;
  activeProgramsCount: number;
}

export function computeLiveSdgMetrics(params: {
  campaigns: CharityCampaign[];
  wakafPools: WakafTunaiPool[];
  qurbanPackages: QurbanAnimalPackage[];
  impactMatchingProjects: ImpactMatchingProject[];
  blockchainTransactions: BlockchainTransaction[];
  wakafQurbanNfts: WakafQurbanNftCertificate[];
}): EnrichedSdgMetric[] {
  const {
    campaigns,
    wakafPools,
    qurbanPackages,
    impactMatchingProjects,
    blockchainTransactions,
    wakafQurbanNfts,
  } = params;

  const extraTxSum = blockchainTransactions
    .slice(0, Math.max(0, blockchainTransactions.length - 6))
    .reduce((acc, t) => acc + t.amount, 0);

  return SDG_GOALS.map(sdg => {
    let dynamicSum = 0;
    let count = 0;

    campaigns.forEach(c => {
      const text = `${c.title} ${c.category} ${c.description}`.toLowerCase();
      if (sdg.linkedProgramKeywords.some(k => text.includes(k))) {
        dynamicSum += c.collectedAmount * 0.2;
        count += 1;
      }
    });

    wakafPools.forEach(w => {
      const text = `${w.title} ${w.description} ${w.location}`.toLowerCase();
      if (sdg.linkedProgramKeywords.some(k => text.includes(k))) {
        dynamicSum += w.collectedAmount * 0.25;
        count += 1;
      }
    });

    qurbanPackages.forEach(q => {
      const text = `${q.title} ${q.description} ${q.distributionRegion}`.toLowerCase();
      if (sdg.linkedProgramKeywords.some(k => text.includes(k))) {
        dynamicSum += q.pricePerSlot * q.soldCount * 0.15;
        count += 1;
      }
    });

    impactMatchingProjects.forEach(p => {
      const text = `${p.title} ${p.description} ${p.categoryLabel}`.toLowerCase();
      if (sdg.linkedProgramKeywords.some(k => text.includes(k))) {
        dynamicSum += (p.communityCollectedAmount + p.matchedAmount) * 0.4;
        count += 1;
      }
    });

    if (sdg.goalNumber === 16) {
      dynamicSum += extraTxSum + wakafQurbanNfts.reduce((acc, n) => acc + n.amount, 0);
      count = Math.max(count, 4);
    }

    const realizedFundingIdr = Math.round(sdg.baselineFundingIdr + dynamicSum * 0.35);
    const progressPercent = Math.min(
      100,
      Math.round((realizedFundingIdr / sdg.targetFundingIdr) * 100)
    );

    return {
      ...sdg,
      realizedFundingIdr,
      progressPercent,
      activeProgramsCount: Math.max(2, count),
    };
  });
}

export const INITIAL_SDG_ACTIONS: SdgPersonalAction[] = [
  {
    id: 'sdg-act-1',
    sdgCode: 'SDG 1',
    goalNumber: 1,
    title: 'Menghitung Nisab & Menunaikan Zakat Tepat Haul',
    description: 'Pastikan harta produktif bersih yang melewati nisab 85g emas disalurkan kepada 8 Asnaf.',
    impactPoints: 25,
    linkedTab: 'zakat-blockchain',
    isCompleted: true,
  },
  {
    id: 'sdg-act-2',
    sdgCode: 'SDG 6',
    goalNumber: 6,
    title: 'Berwakaf Tunai untuk Sumur Air Bersih (Al-Ashl Baqin)',
    description: 'Miliki minimal 1 unit sertifikat wakaf uang abadi untuk akses air bersih daerah kekeringan.',
    impactPoints: 25,
    linkedTab: 'wakaf-qurban',
    isCompleted: false,
  },
  {
    id: 'sdg-act-3',
    sdgCode: 'SDG 2',
    goalNumber: 2,
    title: 'Partisipasi Qurban / Ketahanan Pangan Mustahik',
    description: 'Salurkan hewan qurban atau patungan sapi 1/7 terverifikasi RFID ke desa rawan stunting.',
    impactPoints: 20,
    linkedTab: 'wakaf-qurban',
    isCompleted: false,
  },
  {
    id: 'sdg-act-4',
    sdgCode: 'SDG 4',
    goalNumber: 4,
    title: 'Dukung Literasi & Kreator Edukasi Syariah',
    description: 'Akses dan dukung materi dakwah, kitab, dan bisnis halal di Lynk.id Resource Hub.',
    impactPoints: 15,
    linkedTab: 'lynk-hub',
    isCompleted: false,
  },
  {
    id: 'sdg-act-5',
    sdgCode: 'SDG 13',
    goalNumber: 13,
    title: 'Gunakan Sertifikat Digital Tanpa Kertas & Eco-Masjid',
    description: 'Optimalkan BSZ elektronik dan Sertifikat NFT tanpa cetak kertas berlebih serta hadir kajian terdekat.',
    impactPoints: 15,
    linkedTab: 'masjid-finder',
    isCompleted: true,
  },
];

const SDG_ACTIONS_STORAGE_KEY = 'islamicity_sdg_personal_actions_v1';

export const SdgActionStorage = {
  getActions(): SdgPersonalAction[] {
    try {
      const raw = localStorage.getItem(SDG_ACTIONS_STORAGE_KEY);
      if (!raw) return INITIAL_SDG_ACTIONS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SDG_ACTIONS;
    } catch {
      return INITIAL_SDG_ACTIONS;
    }
  },
  saveActions(actions: SdgPersonalAction[]) {
    try {
      localStorage.setItem(SDG_ACTIONS_STORAGE_KEY, JSON.stringify(actions));
    } catch {
      // ignore storage errors
    }
  },
};
