import {
  WakafTunaiPool,
  QurbanAnimalPackage,
  WakafQurbanNftCertificate,
  NftDistributionMilestone,
  NftCertificateTier,
} from '../types';
import { generateSHA256Hash } from '../utils/cryptoSim';

export const WAKAF_TUNAI_POOLS: WakafTunaiPool[] = [
  {
    id: 'wqf-pool-swu-bwi',
    title: 'Cash Waqf Linked Sukuk (CWLS) & Sumur Wakaf Produktif',
    programType: 'WAKAF_TUNAI_SWU',
    nadzirName: 'Badan Wakaf Indonesia (BWI) x BAZNAS RI',
    nadzirLicense: 'SK-BWI No. 3.3.00142/2026 · LKSPWU Resmi',
    charityId: 'baznas-ri',
    description:
      'Pokok dana wakaf tunai dijaga abadi (Al-Ashl Baqin) melalui instrumen Sukuk Negara Syariah bebas riba. Imbal hasil dikelola untuk pembangunan sumur bor bersih daerah kekeringan dan beasiswa tahfidz.',
    location: 'Nusa Tenggara Timur & Jawa Barat',
    unitAmount: 100000,
    collectedAmount: 1845000000,
    targetAmount: 3000000000,
    estimatedAnnualYieldPercent: 6.45,
    beneficiariesTarget: '12.500 Jiwa Akses Air Bersih & 420 Santri',
    wakifCount: 2840,
    smartContractAddress: '0xWQF88A2...BWI_CWLS_PERPETUAL',
    akadType: 'WAKAF_TUNAI_ABADI',
    fatwaReference: 'Fatwa DSN-MUI No. 02/2002 tentang Wakaf Uang',
    shariaAuditYear: 2026,
    impactSummary: 'Imbal hasil disalurkan otomatis tiap kuartal tanpa mengurangi nilai pokok wakaf.',
  },
  {
    id: 'wqf-pool-umkm',
    title: 'Wakaf Tunai Modal Produktif UMKM & Petani Desa',
    programType: 'WAKAF_PRODUKTIF_UMKM',
    nadzirName: 'Dompet Dhuafa Wakaf (DDW)',
    nadzirLicense: 'SK-BWI No. 3.3.00018/2025 · Nadzir Terakreditasi A',
    charityId: 'dompet-dhuafa',
    description:
      'Penyaluran pembiayaan Qardhul Hasan tanpa bunga bagi pedagang kecil dan lumbung pangan petani binaan. Angsuran pokok berputar kembali menjadi wakaf bergulir abadi.',
    location: 'Jawa Tengah, Lampung & Sulawesi Selatan',
    unitAmount: 100000,
    collectedAmount: 924000000,
    targetAmount: 1500000000,
    estimatedAnnualYieldPercent: 7.2,
    beneficiariesTarget: '850 Pelaku Usaha Mikro Mustahik',
    wakifCount: 1620,
    smartContractAddress: '0xWQF41D9...DDW_QARDHUL_HASAN',
    akadType: 'WAKAF_TUNAI_ABADI',
    fatwaReference: 'UU No. 41 Tahun 2004 tentang Wakaf',
    shariaAuditYear: 2026,
    impactSummary: '96,4% tingkat pengembalian dana bergulir diaudit on-chain.',
  },
  {
    id: 'wqf-pool-klinik',
    title: 'Wakaf Tunai Klinik Kesehatan Dhuafa & Ambulans Gratis',
    programType: 'WAKAF_KESEHATAN_KLINIK',
    nadzirName: 'Rumah Zakat Wakaf Indonesia',
    nadzirLicense: 'SK-BWI No. 3.3.00207/2026 · Nadzir Nasional',
    charityId: 'rumah-zakat',
    description:
      'Pengadaan peralatan dialisis, klinik bersalin gratis bagi keluarga prasejahtera, serta operasional 18 unit ambulans wakaf siaga 24 jam.',
    location: 'Bandung, Surabaya, Medan & Makassar',
    unitAmount: 250000,
    collectedAmount: 1410000000,
    targetAmount: 2200000000,
    estimatedAnnualYieldPercent: 6.8,
    beneficiariesTarget: '34.000 Pasien Dhuafa / Tahun',
    wakifCount: 1930,
    smartContractAddress: '0xWQF72C4...RZ_MEDIKA_WAQF',
    akadType: 'WAKAF_TUNAI_ABADI',
    fatwaReference: 'PP No. 42 Tahun 2006 Pelaksanaan UU Wakaf',
    shariaAuditYear: 2026,
    impactSummary: 'Layanan medis gratis 100% dibiayai dari surplus wakaf produktif.',
  },
  {
    id: 'wqf-pool-pesantren',
    title: 'Wakaf Abadi Asrama Tahfidz & Perpustakaan Digital',
    programType: 'WAKAF_PENDIDIKAN_PESANTREN',
    nadzirName: 'Yayasan Islamicity Wakaf Nusantara',
    nadzirLicense: 'SK-BWI No. 3.3.00319/2026 · Nadzir Terverifikasi',
    charityId: 'baznas-ri',
    description:
      'Pembangunan gedung wakaf produktif berpanel surya dan beasiswa penuh bagi santri yatim penghafal Al-Qur’an di wilayah 3T.',
    location: 'Aceh, Kalimantan Barat & Lombok',
    unitAmount: 100000,
    collectedAmount: 685000000,
    targetAmount: 1200000000,
    estimatedAnnualYieldPercent: 6.1,
    beneficiariesTarget: '600 Santri Penghafal Al-Qur’an',
    wakifCount: 1145,
    smartContractAddress: '0xWQF93E1...ISLAMICITY_TAHFIDZ',
    akadType: 'WAKAF_BERJANGKA_5_TAHUN',
    fatwaReference: 'Fatwa MUI tentang Wakaf Uang & Manfaat Pendidikan',
    shariaAuditYear: 2026,
    impactSummary: 'Setiap 1 juta wakaf tunai membiayai 1 bulan operasional kitab & pangan santri.',
  },
];

export const QURBAN_ANIMAL_PACKAGES: QurbanAnimalPackage[] = [
  {
    id: 'qrb-domba-standar',
    title: 'Domba Qurban Amanah (Grade A)',
    animalType: 'DOMBA_STANDAR',
    speciesLabel: 'Domba Jawa / Priangan',
    weightRangeKg: '24 – 28 Kg',
    pricePerSlot: 2450000,
    maxSlotsPerAnimal: 1,
    distributionRegion: 'Pedesaan Jawa Barat, Jawa Tengah & Banten',
    nadzirOperator: 'BAZNAS Tanggap Qurban',
    nadzirLicense: 'SKKH-Kementan & Audit Syariah MUI',
    charityId: 'baznas-ri',
    description:
      'Domba sehat berusia >1 tahun (musinnah/jadzaah), lolos uji kesehatan hewan (SKKH), dilengkapi RFID Ear-Tag dan laporan koordinat penyembelihan real-time.',
    shariaStandard: 'Sesuai Kriteria Hewan Qurban Fatwa MUI No. 32/2022',
    smartContractAddress: '0xQRB10F2...BAZNAS_DOMBA_2026',
    availableQuota: 420,
    soldCount: 289,
    estimatedPortions: 35,
  },
  {
    id: 'qrb-kambing-premium',
    title: 'Kambing Etawa Super (Bobot Besar)',
    animalType: 'KAMBING_PREMIUM',
    speciesLabel: 'Kambing Kacang / Etawa Jantan',
    weightRangeKg: '32 – 38 Kg',
    pricePerSlot: 3350000,
    maxSlotsPerAnimal: 1,
    distributionRegion: 'Pesantren Pelosok & Kampung Pemulung Jabodetabek',
    nadzirOperator: 'Dompet Dhuafa Tebar Hewan Kurban',
    nadzirLicense: 'SK-Kementan No. 114/PKH/2026',
    charityId: 'dompet-dhuafa',
    description:
      'Pemberdayaan peternak lokal mandiri. Penyembelihan sesuai syariat oleh juru sembelih halal (JULEHA) bersertifikat BNSP dengan bukti foto ber-timestamp on-chain.',
    shariaStandard: 'Sertifikasi JULEHA Halal MUI & Bebas PMK',
    smartContractAddress: '0xQRB22A9...DD_THK_KAMBING',
    availableQuota: 310,
    soldCount: 214,
    estimatedPortions: 50,
  },
  {
    id: 'qrb-sapi-patungan',
    title: 'Patungan Sapi 1/7 (Kolektif 7 Shohibul Qurban)',
    animalType: 'SAPI_PATUNGAN_1_7',
    speciesLabel: 'Sapi Bali / PO Pilihan',
    weightRangeKg: '260 – 310 Kg (Utuh)',
    pricePerSlot: 2850000,
    maxSlotsPerAnimal: 7,
    distributionRegion: 'Desa Stunting NTT, NTB & Sulawesi Tenggara',
    nadzirOperator: 'Rumah Zakat Superqurban',
    nadzirLicense: 'SK-MUI-LPPOM Halal & SNI RPH',
    charityId: 'rumah-zakat',
    description:
      '1 ekor sapi untuk 7 nama Shohibul Qurban yang dipadankan otomatis dalam Smart Contract pool. Sebagian daging diolah menjadi kornet kaleng tahan 2 tahun untuk wilayah bencana.',
    shariaStandard: 'Akad Patungan Sapi 1/7 Sah Menurut 4 Mazhab',
    smartContractAddress: '0xQRB77S1...RZ_PATUNGAN_SAPI',
    availableQuota: 280,
    soldCount: 196,
    estimatedPortions: 45,
  },
  {
    id: 'qrb-sapi-utuh',
    title: 'Sapi Limosin Utuh (1–7 Nama Keluarga)',
    animalType: 'SAPI_UTUH_LIMOSIN',
    speciesLabel: 'Sapi Limosin / Simmental',
    weightRangeKg: '380 – 450 Kg',
    pricePerSlot: 19500000,
    maxSlotsPerAnimal: 7,
    distributionRegion: 'Wilayah Bencana, Pesisir & Pesantren 3T Indonesia',
    nadzirOperator: 'BAZNAS RI x Islamicity Qurban Chain',
    nadzirLicense: 'SKKH-Resmi & Auditor Independen Syariah',
    charityId: 'baznas-ri',
    description:
      'Paket sapi besar utuh yang dapat diatasnamakan hingga 7 anggota keluarga dalam satu sertifikat NFT terpadu dengan pelacakan GPS kandang hingga distribusi daging.',
    shariaStandard: 'Jaminan Hewan Sehat, Cukup Umur (>2 Tahun), Tanpa Cacat',
    smartContractAddress: '0xQRB99L8...LIMOSIN_UTUH_2026',
    availableQuota: 65,
    soldCount: 41,
    estimatedPortions: 320,
  },
  {
    id: 'qrb-wilayah-krisis',
    title: 'Qurban Kemanusiaan Wilayah Krisis & Pengungsi',
    animalType: 'QURBAN_WILAYAH_KRISIS',
    speciesLabel: 'Domba / Sapi Cold-Chain Internasional',
    weightRangeKg: '30 – 35 Kg (Setara Domba Besar)',
    pricePerSlot: 3750000,
    maxSlotsPerAnimal: 1,
    distributionRegion: 'Palestina (Gaza/Yordania) & Pengungsi Rohingya',
    nadzirOperator: 'Islamicity Global Relief x BAZNAS Internasional',
    nadzirLicense: 'Izin Resmi Kemenlu & Kemenag RI 2026',
    charityId: 'baznas-ri',
    description:
      'Penyaluran daging qurban beku/segar melalui koridor kemanusiaan resmi dengan bukti manifest bea cukai dan sertifikat hash IPFS yang tidak dapat dimanipulasi.',
    shariaStandard: 'Fatwa MUI Ketentuan Qurban Lintas Negara & Cold-Chain',
    smartContractAddress: '0xQRB55G4...GLOBAL_CRISIS_RELIEF',
    availableQuota: 150,
    soldCount: 112,
    estimatedPortions: 60,
  },
];

export function buildInitialMilestones(
  category: 'WAKAF_TUNAI' | 'QURBAN',
  stageCompletedUpTo: number,
  mintedIso: string,
  txHash: string,
  region: string,
  nadzirName: string
): NftDistributionMilestone[] {
  const baseDate = new Date(mintedIso);
  const fmt = (offsetHours: number) =>
    new Date(baseDate.getTime() + offsetHours * 3600 * 1000).toISOString();

  if (category === 'WAKAF_TUNAI') {
    const defs = [
      {
        title: 'Ikrar Wakaf & Escrow Smart Contract',
        description: `Dana wakaf tunai dikunci ke Smart Contract abadi milik ${nadzirName} dan NFT Sertifikat Wakaf diterbitkan.`,
        node: 'BAZNAS-BWI-VALIDATOR-01',
        loc: 'Islamicity L2 Sharia Chain',
      },
      {
        title: 'Verifikasi Nadzir & Alokasi Pokok Abadi',
        description: 'Pokok wakaf ditempatkan ke instrumen syariah terjamin (CWLS / Qardhul Hasan produktif) sesuai akad.',
        node: 'BWI-SUPERVISORY-NODE-02',
        loc: 'Direktorat Pemberdayaan Wakaf RI',
      },
      {
        title: 'Realisasi Proyek & Imbal Hasil Sosial',
        description: `Hasil pengelolaan wakaf mulai membiayai program produktif di ${region}.`,
        node: 'AUDIT-SHARIA-COUNCIL-03',
        loc: region,
      },
      {
        title: 'Laporan Audit Mauquf Alaih Terpublikasi',
        description: 'Laporan penerima manfaat & arus kas wakaf diarsipkan permanen ke IPFS untuk audit publik.',
        node: 'IPFS-PUBLIC-ATTESTOR-04',
        loc: `${region} · Terbuka untuk Publik`,
      },
    ];

    return defs.map((d, idx) => ({
      step: idx + 1,
      title: d.title,
      description: d.description,
      status:
        idx <= stageCompletedUpTo
          ? 'COMPLETED'
          : idx === stageCompletedUpTo + 1
          ? 'IN_PROGRESS'
          : 'PENDING',
      completedAt: idx <= stageCompletedUpTo ? fmt(idx * 6) : undefined,
      validatorNode: idx <= stageCompletedUpTo ? d.node : undefined,
      evidenceHash:
        idx <= stageCompletedUpTo
          ? '0x' + generateSHA256Hash(txHash + '-wqf-step-' + idx).substring(2, 18).toUpperCase()
          : undefined,
      locationNote: d.loc,
    }));
  }

  const qurbanDefs = [
    {
      title: 'Akad Wakalah & Penetapan Ear-Tag RFID',
      description: `Hewan qurban dialokasikan dan ditandai RFID Ear-Tag unik atas nama Shohibul Qurban oleh ${nadzirName}.`,
      node: 'QURBAN-ESCROW-NODE-01',
      loc: 'Kandang Mitra Peternak Lokal',
    },
    {
      title: 'Pemeriksaan Dokter Hewan & SKKH',
      description: 'Hewan lulus verifikasi umur syariat, bobot ideal, dan bebas penyakit menular (SKKH Kementan).',
      node: 'VET-SHARIA-INSPECTOR-02',
      loc: 'Pos Kesehatan Hewan Terverifikasi',
    },
    {
      title: 'Penyembelihan Halal JULEHA Ber-Timestamp',
      description: 'Penyembelihan dipimpin Juru Sembelih Halal (JULEHA) dengan pembacaan nama Shohibul Qurban.',
      node: 'JULEHA-RPH-WITNESS-03',
      loc: region,
    },
    {
      title: 'Distribusi Daging ke Mustahik & Bukti IPFS',
      description: `Paket daging qurban selesai dibagikan kepada warga prasejahtera di ${region} dengan tanda terima digital.`,
      node: 'MUSTAHIK-DIST-ORACLE-04',
      loc: `${region} · Terverifikasi GPS`,
    },
  ];

  return qurbanDefs.map((d, idx) => ({
    step: idx + 1,
    title: d.title,
    description: d.description,
    status:
      idx <= stageCompletedUpTo
        ? 'COMPLETED'
        : idx === stageCompletedUpTo + 1
        ? 'IN_PROGRESS'
        : 'PENDING',
    completedAt: idx <= stageCompletedUpTo ? fmt(idx * 12) : undefined,
    validatorNode: idx <= stageCompletedUpTo ? d.node : undefined,
    evidenceHash:
      idx <= stageCompletedUpTo
        ? '0x' + generateSHA256Hash(txHash + '-qrb-step-' + idx).substring(2, 18).toUpperCase()
        : undefined,
    locationNote: d.loc,
  }));
}

export function determineNftTier(amount: number): NftCertificateTier {
  if (amount >= 5000000) return 'PLATINUM_JARIYAH';
  if (amount >= 1000000) return 'EMAS_ISTIQOMAH';
  return 'PERAK_AMANAH';
}

export function generateIpfsCid(seed: string): string {
  const hex = generateSHA256Hash('ipfs-' + seed).replace(/^0x/, '');
  return 'bafybeig' + hex.substring(0, 38).toLowerCase();
}

export function generateEarTagId(region: string, seed: string): string {
  const code = region.replace(/[^A-Za-z]/g, '').substring(0, 4).toUpperCase() || 'IDN';
  const num = (parseInt(generateSHA256Hash(seed).substring(2, 8), 16) % 9000) + 1000;
  return `RFID-${code}-${num}`;
}

export const INITIAL_WAKAF_QURBAN_NFTS: WakafQurbanNftCertificate[] = [
  {
    id: 'nft-wqf-seed-01',
    tokenId: '#ISL-WQF-2026-0041',
    category: 'WAKAF_TUNAI',
    programId: 'wqf-pool-swu-bwi',
    programTitle: 'Cash Waqf Linked Sukuk (CWLS) & Sumur Wakaf Produktif',
    nadzirName: 'Badan Wakaf Indonesia (BWI) x BAZNAS RI',
    nadzirLicense: 'SK-BWI No. 3.3.00142/2026 · LKSPWU Resmi',
    charityId: 'baznas-ri',
    ownerName: 'Dr. Ahmad Fauzan, S.E.I.',
    atasNamaList: ['Dr. Ahmad Fauzan, S.E.I.', 'Alm. H. Abdullah Malik'],
    isAnonymous: false,
    amount: 2000000,
    unitsOrSlots: 20,
    akadName: 'Akad Wakaf Tunai Abadi (Al-Ashl Baqin)',
    tier: 'EMAS_ISTIQOMAH',
    mintedAt: '2026-08-19T08:30:00Z',
    txHash: '0x94C81A7F552E310B490D882F129AA04C3B678F1290C4E12D9807A33109EF8241',
    blockNumber: 148291,
    merkleProof: '0x71E9A0024F1B883C2199D40290AB77C1',
    smartContractAddress: '0xWQF88A2...BWI_CWLS_PERPETUAL',
    tokenStandard: 'ERC-721-SYARIAH-L2',
    ipfsCid: 'bafybeig4c91f8820a3d7b9e11204c5a77f20e19d8a4b2c7',
    distributionRegion: 'Nusa Tenggara Timur & Jawa Barat',
    annualSocialYieldEstimate: 129000,
    milestones: buildInitialMilestones(
      'WAKAF_TUNAI',
      2,
      '2026-08-19T08:30:00Z',
      '0x94C81A7F552E310B490D882F129AA04C3B678F1290C4E12D9807A33109EF8241',
      'Nusa Tenggara Timur & Jawa Barat',
      'Badan Wakaf Indonesia (BWI) x BAZNAS RI'
    ),
    currentStageIndex: 2,
    shariaValidatorSignature: 'ECDSA-BWI-SYARIAH-VERIFIED-2026',
    doaNote: 'Semoga menjadi amal jariyah abadi bagi orang tua dan keluarga.',
  },
  {
    id: 'nft-qrb-seed-02',
    tokenId: '#ISL-QRB-2026-0118',
    category: 'QURBAN',
    programId: 'qrb-sapi-patungan',
    programTitle: 'Patungan Sapi 1/7 (Kolektif 7 Shohibul Qurban)',
    nadzirName: 'Rumah Zakat Superqurban',
    nadzirLicense: 'SK-MUI-LPPOM Halal & SNI RPH',
    charityId: 'rumah-zakat',
    ownerName: 'Dr. Ahmad Fauzan, S.E.I.',
    atasNamaList: ['Dr. Ahmad Fauzan, S.E.I.', 'Hj. Siti Aminah'],
    isAnonymous: false,
    amount: 5700000,
    unitsOrSlots: 2,
    akadName: 'Akad Wakalah Qurban Sapi Kolektif 2/7 Bagian',
    tier: 'PLATINUM_JARIYAH',
    mintedAt: '2026-08-22T14:10:00Z',
    txHash: '0x38D47C12008E941A77B201F449C018D2A773E90112BC5490FA331892C7019E11',
    blockNumber: 148292,
    merkleProof: '0x52B1C890E432A109F8821D3477BC910A',
    smartContractAddress: '0xQRB77S1...RZ_PATUNGAN_SAPI',
    tokenStandard: 'ERC-721-SYARIAH-L2',
    ipfsCid: 'bafybeig9a22d4409c8e1f3376a12b09c84e12f7a9d31c8',
    earTagId: 'RFID-NTT-7418',
    animalWeightKg: '295 Kg (Sapi Bali Grade A)',
    distributionRegion: 'Desa Stunting Kupang, NTT',
    milestones: buildInitialMilestones(
      'QURBAN',
      1,
      '2026-08-22T14:10:00Z',
      '0x38D47C12008E941A77B201F449C018D2A773E90112BC5490FA331892C7019E11',
      'Desa Stunting Kupang, NTT',
      'Rumah Zakat Superqurban'
    ),
    currentStageIndex: 1,
    shariaValidatorSignature: 'ECDSA-JULEHA-MUI-VERIFIED-2026',
    doaNote: 'Bismillahi Allahu Akbar, taqabbal minna ya Karim.',
  },
];

const STORAGE_KEY_NFTS = 'islamicity_wakaf_qurban_nfts_v1';

export const WakafQurbanStorage = {
  getNfts(): WakafQurbanNftCertificate[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NFTS);
      if (!raw) return INITIAL_WAKAF_QURBAN_NFTS;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
      return INITIAL_WAKAF_QURBAN_NFTS;
    } catch {
      return INITIAL_WAKAF_QURBAN_NFTS;
    }
  },
  saveNfts(list: WakafQurbanNftCertificate[]) {
    try {
      localStorage.setItem(STORAGE_KEY_NFTS, JSON.stringify(list));
    } catch {
      // ignore storage quota errors
    }
  },
};
