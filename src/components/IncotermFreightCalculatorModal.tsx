import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Calculator,
  Ship,
  Plane,
  Truck,
  Layers,
  Phone,
  MessageSquare,
  Share2,
  Check,
  Copy,
  ShieldCheck,
  Scale,
  FileText,
  Info,
  AlertTriangle,
  Download,
  BookOpen,
  ArrowRightLeft,
  CheckSquare,
  Package,
  Globe2,
} from 'lucide-react';
import { TransportMode, Shipment } from '../data/supplyChainData';

export interface FreightQuotePayload {
  incoterm: IncotermCode;
  mode: TransportMode;
  weightKg: number;
  volumeM3: number;
  origin: string;
  destination: string;
  declaredValueEur: number;
  estimatedCostEur: number;
  sellerCostEur: number;
  buyerCostEur: number;
  cargoType: string;
  hsCode: string;
  currency: CurrencyCode;
}

interface IncotermFreightCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCommissionnairesWithQuote?: (quoteData: FreightQuotePayload) => void;
  onSendWhatsApp?: (message: string) => void;
  shipments?: Shipment[];
}

export type IncotermCode =
  | 'EXW'
  | 'FCA'
  | 'CPT'
  | 'CIP'
  | 'DAP'
  | 'DPU'
  | 'DDP'
  | 'FAS'
  | 'FOB'
  | 'CFR'
  | 'CIF';

export type CurrencyCode = 'EUR' | 'USD' | 'XOF';
type CargoRegProfile = 'general' | 'lithium_electronics' | 'pharma_cold' | 'hazmat_dg' | 'agro_wood' | 'oversized_oog';
type LoadUnitType = 'lcl' | 'fcl_20' | 'fcl_40' | 'fcl_40hc' | 'reefer_40' | 'air_gcr' | 'air_uld' | 'road_ltl' | 'road_ftl';
type InsuranceClause = 'none' | 'ICC_C' | 'ICC_B' | 'ICC_A';

interface IncotermDefinition {
  code: IncotermCode;
  name: string;
  group: 'E' | 'F' | 'C' | 'D';
  category: 'any' | 'sea_only';
  riskTransferPoint: string;
  costTransferPoint: string;
  insuranceRule: string;
  description: string;
  recommendedFor: string;
  cciWarningIfContainer?: string;
}

export const INCOTERMS_DATA: Record<IncotermCode, IncotermDefinition> = {
  EXW: {
    code: 'EXW',
    name: 'Ex Works (Départ Usine)',
    group: 'E',
    category: 'any',
    riskTransferPoint: 'Mise à disposition dans les locaux du vendeur (non chargé).',
    costTransferPoint: 'Locaux du vendeur (emballage export inclus uniquement).',
    insuranceRule: 'Aucune obligation légale ; fortement recommandée pour l’acheteur.',
    description: 'Obligation minimale pour le vendeur. L’acheteur gère le chargement, l’export, le fret et l’import.',
    recommendedFor: 'Flux domestiques ou acheteur disposant d’un transitaire local au départ.',
  },
  FCA: {
    code: 'FCA',
    name: 'Free Carrier (Franco Transporteur)',
    group: 'F',
    category: 'any',
    riskTransferPoint: 'Remise au premier transporteur désigné par l’acheteur au lieu convenu.',
    costTransferPoint: 'Après dédouanement export et remise au transporteur/terminal origine.',
    insuranceRule: 'Aucune obligation légale ; à souscrire par l’acheteur dès la remise.',
    description: 'Standard CCI 2020 recommandé pour tout fret conteneurisé (FCL/LCL), aérien et multimodal.',
    recommendedFor: 'Conteneurs maritimes, aérien et multimodal (remplace avantageusement FOB).',
  },
  CPT: {
    code: 'CPT',
    name: 'Carriage Paid To (Port Payé Jusqu’à)',
    group: 'C',
    category: 'any',
    riskTransferPoint: 'Dès la remise au premier transporteur au départ (dissocié du paiement du fret).',
    costTransferPoint: 'Lieu de destination convenu (fret principal payé par le vendeur).',
    insuranceRule: 'Aucune obligation pour le vendeur ; risque supporté par l’acheteur pendant le transit.',
    description: 'Le vendeur paie le fret principal jusqu’à destination mais les risques passent à l’acheteur dès le départ.',
    recommendedFor: 'Aérien, routier et multimodal lorsque l’acheteur dispose de sa propre police d’assurance.',
  },
  CIP: {
    code: 'CIP',
    name: 'Carriage and Insurance Paid To',
    group: 'C',
    category: 'any',
    riskTransferPoint: 'Dès la remise au premier transporteur au départ.',
    costTransferPoint: 'Lieu de destination convenu + assurance Tous Risques incluse.',
    insuranceRule: 'OBLIGATOIRE vendeur : Couverture Tous Risques ICC (A) à 110% (réforme CCI 2020).',
    description: 'Seul Incoterm imposant au vendeur une assurance maximale ICC (A) Tous Risques.',
    recommendedFor: 'Équipements industriels, électronique, pharma et marchandises à forte valeur.',
  },
  DAP: {
    code: 'DAP',
    name: 'Delivered At Place (Rendu au Lieu de Destination)',
    group: 'D',
    category: 'any',
    riskTransferPoint: 'À l’arrivée au lieu convenu, marchandise prête à être déchargée.',
    costTransferPoint: 'Site de destination (hors déchargement final et droits/taxes import).',
    insuranceRule: 'Le vendeur supporte le risque du transit ; assurance recommandée pour le vendeur.',
    description: 'Le vendeur organise toute la chaîne jusqu’au site client ; l’acheteur dédouane à l’import et décharge.',
    recommendedFor: 'Commerce B2B international avec acheteur titulaire d’un numéro EORI/importateur.',
  },
  DPU: {
    code: 'DPU',
    name: 'Delivered at Place Unloaded (Rendu Déchargé)',
    group: 'D',
    category: 'any',
    riskTransferPoint: 'Une fois la marchandise déchargée du moyen de transport à destination.',
    costTransferPoint: 'Site de destination déchargé (hors formalités et droits/taxes import).',
    insuranceRule: 'Le vendeur supporte le risque jusqu’au déchargement complet inclus.',
    description: 'Seul Incoterm 2020 (ancien DAT) imposant au vendeur les frais et risques de déchargement à destination.',
    recommendedFor: 'Livraisons de machines, projets industriels ou dépôts sans moyens de manutention.',
  },
  DDP: {
    code: 'DDP',
    name: 'Delivered Duty Paid (Rendu Droits Acquittés)',
    group: 'D',
    category: 'any',
    riskTransferPoint: 'Mise à disposition à destination, dédouané import (non déchargé).',
    costTransferPoint: 'Bout en bout : fret, douane import, droits de douane et taxes inclus.',
    insuranceRule: 'Le vendeur supporte tous les risques jusqu’à la livraison finale dédouanée.',
    description: 'Obligation maximale pour le vendeur. Exige que le vendeur soit immatriculé fiscalement à destination.',
    recommendedFor: 'Livraisons clé en main, pièces critiques et flux e-commerce DDP.',
  },
  FAS: {
    code: 'FAS',
    name: 'Free Alongside Ship (Franco le Long du Navire)',
    group: 'F',
    category: 'sea_only',
    riskTransferPoint: 'Marchandise placée le long du navire au quai d’embarquement convenu.',
    costTransferPoint: 'Le long du navire au port d’embarquement (hors mise à bord).',
    insuranceRule: 'Aucune obligation légale ; à charge de l’acheteur à partir du quai.',
    description: 'Strictement maritime/fluvial. Adapté aux cargaisons lourdes ou en vrac avant levage.',
    recommendedFor: 'Vrac solide, grumes, colis lourds conventionnels.',
    cciWarningIfContainer: 'Non adapté aux conteneurs (remis en terminal avant le navire) : privilégiez FCA.',
  },
  FOB: {
    code: 'FOB',
    name: 'Free On Board (Franco à Bord)',
    group: 'F',
    category: 'sea_only',
    riskTransferPoint: 'Lorsque la marchandise est chargée à bord du navire au port d’embarquement.',
    costTransferPoint: 'À bord du navire (douane export + THC origine inclus pour le vendeur).',
    insuranceRule: 'Aucune obligation légale ; à souscrire par l’acheteur dès la mise à bord.',
    description: 'Incoterm maritime historique. Le vendeur assume les frais portuaires d’embarquement.',
    recommendedFor: 'Maritime conventionnel, vrac ou négoce port-à-port.',
    cciWarningIfContainer: 'Selon la CCI 2020, pour les conteneurs remis en terminal (CY/CFS), FCA est juridiquement recommandé.',
  },
  CFR: {
    code: 'CFR',
    name: 'Cost and Freight (Coût et Fret)',
    group: 'C',
    category: 'sea_only',
    riskTransferPoint: 'À bord du navire au port d’embarquement (dissocié du paiement du fret).',
    costTransferPoint: 'Port de destination convenu (fret maritime principal payé par le vendeur).',
    insuranceRule: 'Aucune obligation pour le vendeur ; l’acheteur doit assurer le trajet maritime.',
    description: 'Strictement maritime. Le vendeur paie le fret maritime mais le risque passe à bord au départ.',
    recommendedFor: 'Fret maritime conventionnel avec couverture assurance gérée par l’acheteur.',
    cciWarningIfContainer: 'Pour les expéditions en conteneur, la CCI 2020 recommande CPT.',
  },
  CIF: {
    code: 'CIF',
    name: 'Cost, Insurance and Freight',
    group: 'C',
    category: 'sea_only',
    riskTransferPoint: 'À bord du navire au port d’embarquement.',
    costTransferPoint: 'Port de destination + assurance maritime minimale incluse.',
    insuranceRule: 'OBLIGATOIRE vendeur : Couverture minimale ICC (C) à 110% (extensible à ICC A sur accord).',
    description: 'Base de référence OMC pour le calcul de la valeur en douane à l’importation dans la majorité des pays.',
    recommendedFor: 'Vrac maritime, matières premières et lettres de crédit bancaires (L/C).',
    cciWarningIfContainer: 'Pour les conteneurs FCL/LCL, la CCI 2020 recommande CIP (avec couverture ICC A).',
  },
};

const CORRIDOR_PRESETS = [
  {
    id: 'cn-fr',
    label: 'Chine (Shenzhen) -> France (Le Havre / Cergy)',
    origin: 'Port de Shenzhen (Yantian), Chine',
    destination: 'Port du Havre / Cergy, France',
    distanceKm: 18400,
    defaultDutyPct: 4.2,
    defaultVatPct: 20,
    requiresIcs2: true,
    requiresBesc: false,
  },
  {
    id: 'cn-bj',
    label: 'Chine (Shanghai) -> Bénin (Port de Cotonou)',
    origin: 'Port de Shanghai (Yangshan), Chine',
    destination: 'Port Autonome de Cotonou, Bénin',
    distanceKm: 19800,
    defaultDutyPct: 10.0,
    defaultVatPct: 18,
    requiresIcs2: false,
    requiresBesc: true,
  },
  {
    id: 'fr-bj',
    label: 'France (Le Havre / Roissy) -> Bénin (Cotonou)',
    origin: 'Le Havre / Roissy CDG, France',
    destination: 'Cotonou (Port / Aéroport), Bénin',
    distanceKm: 4950,
    defaultDutyPct: 10.0,
    defaultVatPct: 18,
    requiresIcs2: false,
    requiresBesc: true,
  },
  {
    id: 'tw-de',
    label: 'Taïwan (Taipei TPE) -> Allemagne (Francfort FRA)',
    origin: 'Aéroport Taoyuan (TPE), Taïwan',
    destination: 'Hub Cargo Francfort (FRA), Allemagne',
    distanceKm: 9400,
    defaultDutyPct: 3.5,
    defaultVatPct: 19,
    requiresIcs2: true,
    requiresBesc: false,
  },
  {
    id: 'us-fr',
    label: 'États-Unis (New York) -> France (Marseille-Fos)',
    origin: 'Port de New York / NJ, États-Unis',
    destination: 'Port de Marseille-Fos, France',
    distanceKm: 7200,
    defaultDutyPct: 4.5,
    defaultVatPct: 20,
    requiresIcs2: true,
    requiresBesc: false,
  },
  {
    id: 'be-fr',
    label: 'Belgique (Anvers) -> France (Lyon)',
    origin: 'Port d’Anvers, Belgique',
    destination: 'Plateforme Logistique Lyon, France',
    distanceKm: 780,
    defaultDutyPct: 0.0,
    defaultVatPct: 20,
    requiresIcs2: false,
    requiresBesc: false,
  },
];

const CARGO_PROFILES: Record<
  CargoRegProfile,
  {
    label: string;
    defaultHs: string;
    normRef: string;
    surchargePerUnitEur: number;
    packingMultiplier: number;
    defaultDutyPct: number;
    mandatoryDocs: string[];
    regulations: string[];
  }
> = {
  general: {
    label: 'Marchandise Générale / Manufacturée',
    defaultHs: '8471.50.00',
    normRef: 'ISO 668 / Règles générales OMC',
    surchargePerUnitEur: 0,
    packingMultiplier: 1.0,
    defaultDutyPct: 3.5,
    mandatoryDocs: ['Facture Commerciale', 'Liste de Colisage (Packing List)', 'Certificat d’Origine / EUR.1'],
    regulations: ['Conformité marquage CE / pays d’importation', 'Code SH (Système Harmonisé OMD)'],
  },
  lithium_electronics: {
    label: 'Électronique & Batteries Lithium (Classe 9)',
    defaultHs: '8507.60.00',
    normRef: 'IATA DGR PI 965-970 / IMDG / ADR Classe 9',
    surchargePerUnitEur: 185,
    packingMultiplier: 1.45,
    defaultDutyPct: 2.7,
    mandatoryDocs: [
      'Déclaration Marchandises Dangereuses (DGD / IMO)',
      'Rapport de test ONU UN38.3',
      'FDS / MSDS (Fiche de Données de Sécurité)',
    ],
    regulations: [
      'Norme ONU UN38.3 obligatoire pour cellules/batteries Lithium',
      'Limitation SoC ≤ 30% en fret aérien (IATA DGR)',
      'Emballage homologué ONU + étiquettes Classe 9',
    ],
  },
  pharma_cold: {
    label: 'Pharmaceutique & Chaîne du Froid (+2/+8°C ou -20°C)',
    defaultHs: '3004.90.00',
    normRef: 'GDP OMS / UE (2013/C 343/01) / IATA TCR',
    surchargePerUnitEur: 340,
    packingMultiplier: 1.65,
    defaultDutyPct: 0.0,
    mandatoryDocs: [
      'Certificat de Conformité GDP / Lot (CoA)',
      'Relevé Enregistreur Température (T-Logger)',
      'Autorisation d’Importation Sanitaire / ANSM',
    ],
    regulations: [
      'Bonnes Pratiques de Distribution (GDP) sous température dirigée',
      'Surveillance continue télémétrique & alarme dérive thermique',
      'Priorité tarmac / prise électrique Reefer portuaire',
    ],
  },
  hazmat_dg: {
    label: 'Matières Dangereuses Chimiques (ADR / IMDG / IATA)',
    defaultHs: '3824.99.92',
    normRef: 'ADR / Code IMDG OMI / IATA DGR',
    surchargePerUnitEur: 290,
    packingMultiplier: 1.55,
    defaultDutyPct: 6.5,
    mandatoryDocs: [
      'Déclaration de Marchandises Dangereuses (DGD / Multimodal)',
      'FDS 16 rubriques (REACH / CLP)',
      'Certificat d’empotage conteneur (CTU Code)',
    ],
    regulations: [
      'Classification UN / Classe de danger / Groupe d’emballage (I, II, III)',
      'Code CTU OMI/OIT/CEE-ONU (arrimage et séparation chimiques)',
      'Placardage règlementaire véhicule & conteneur',
    ],
  },
  agro_wood: {
    label: 'Agroalimentaire / Bois & Végétaux (NIMP-15)',
    defaultHs: '4407.11.90',
    normRef: 'NIMP-15 (CIPV/FAO) / Règlement UE SPS',
    surchargePerUnitEur: 125,
    packingMultiplier: 1.25,
    defaultDutyPct: 5.0,
    mandatoryDocs: [
      'Certificat Phytosanitaire / Sanitaire officiel',
      'Attestation Traitement Thermique NIMP-15 (ISPM-15)',
      'Certificat de fumigation ou d’origine préférentielle',
    ],
    regulations: [
      'Norme internationale NIMP-15 (marquage IPPC HT/MB sur bois)',
      'Contrôle aux postes frontaliers sanitaires (TRACES NT / SPS)',
    ],
  },
  oversized_oog: {
    label: 'Machines Lourdes / Hors-Gabarit (OOG)',
    defaultHs: '8429.52.10',
    normRef: 'Code CSS OMI / Directive Arrimage EN 12195-1',
    surchargePerUnitEur: 420,
    packingMultiplier: 1.8,
    defaultDutyPct: 1.7,
    mandatoryDocs: [
      'Plan de colisage & centre de gravité (Lashing Plan)',
      'Autorisation convoi exceptionnel (si routier > 2,55m / 40t)',
      'Certificat d’arrimage certifié',
    ],
    regulations: [
      'Norme d’arrimage EN 12195-1 / Code CSS de l’OMI',
      'Surcharge hors-gabarit portuaire & manutention grue lourde',
    ],
  },
};

const CURRENCY_META: Record<CurrencyCode, { symbol: string; rateFromEur: number; label: string }> = {
  EUR: { symbol: '€', rateFromEur: 1, label: 'EUR (€)' },
  USD: { symbol: '$', rateFromEur: 1.08, label: 'USD ($)' },
  XOF: { symbol: 'FCFA', rateFromEur: 655.957, label: 'XOF (FCFA)' },
};

const LOAD_UNITS: Record<
  LoadUnitType,
  { label: string; modes: TransportMode[]; maxKg: number; maxM3: number; baseContainerEur?: number }
> = {
  lcl: { label: 'Groupage Maritime (LCL - Unité Payante)', modes: ['sea', 'multimodal'], maxKg: 20000, maxM3: 30 },
  fcl_20: { label: 'Conteneur 20\' Dry (ISO 1CC)', modes: ['sea', 'multimodal'], maxKg: 28200, maxM3: 33.2, baseContainerEur: 1850 },
  fcl_40: { label: 'Conteneur 40\' Dry (ISO 1AA)', modes: ['sea', 'multimodal'], maxKg: 28800, maxM3: 67.7, baseContainerEur: 2850 },
  fcl_40hc: { label: 'Conteneur 40\' High Cube (ISO 1AAA)', modes: ['sea', 'multimodal'], maxKg: 28600, maxM3: 76.3, baseContainerEur: 3100 },
  reefer_40: { label: 'Conteneur 40\' Reefer (Froid Dirigé)', modes: ['sea', 'multimodal'], maxKg: 27700, maxM3: 67.0, baseContainerEur: 4450 },
  air_gcr: { label: 'Fret Aérien Standard / Consolidé (GCR)', modes: ['air'], maxKg: 10000, maxM3: 45 },
  air_uld: { label: 'Palette / Conteneur ULD Aérien (PMC/AKE)', modes: ['air'], maxKg: 4600, maxM3: 11.5, baseContainerEur: 5200 },
  road_ltl: { label: 'Groupage Routier (LTL - Palettes)', modes: ['road', 'multimodal'], maxKg: 15000, maxM3: 45 },
  road_ftl: { label: 'Camion Complet (FTL Semi-Remorque 13,6m)', modes: ['road'], maxKg: 24000, maxM3: 90, baseContainerEur: 1650 },
};

function getPaidByForIncoterm(
  incoterm: IncotermCode,
  itemId: string
): 'seller' | 'buyer' {
  switch (incoterm) {
    case 'EXW':
      return itemId === 'packing' ? 'seller' : 'buyer';
    case 'FCA':
      return ['packing', 'vgm_security', 'pre_carriage', 'customs_export'].includes(itemId)
        ? 'seller'
        : 'buyer';
    case 'FAS':
      return ['packing', 'vgm_security', 'pre_carriage', 'customs_export'].includes(itemId)
        ? 'seller'
        : 'buyer';
    case 'FOB':
      return ['packing', 'vgm_security', 'pre_carriage', 'customs_export', 'thc_origin'].includes(itemId)
        ? 'seller'
        : 'buyer';
    case 'CPT':
    case 'CFR':
      return [
        'packing',
        'vgm_security',
        'pre_carriage',
        'customs_export',
        'thc_origin',
        'main_freight',
        'surcharges',
        'ics2_besc',
      ].includes(itemId)
        ? 'seller'
        : 'buyer';
    case 'CIP':
    case 'CIF':
      return [
        'packing',
        'vgm_security',
        'pre_carriage',
        'customs_export',
        'thc_origin',
        'main_freight',
        'surcharges',
        'ics2_besc',
        'insurance',
      ].includes(itemId)
        ? 'seller'
        : 'buyer';
    case 'DAP':
      return ['customs_import', 'duties', 'vat_import', 'unloading_dest'].includes(itemId)
        ? 'buyer'
        : 'seller';
    case 'DPU':
      return ['customs_import', 'duties', 'vat_import'].includes(itemId) ? 'buyer' : 'seller';
    case 'DDP':
      return itemId === 'unloading_dest' ? 'buyer' : 'seller';
  }
}

export const IncotermFreightCalculatorModal: React.FC<IncotermFreightCalculatorModalProps> = ({
  isOpen,
  onClose,
  onOpenCommissionnairesWithQuote,
  onSendWhatsApp,
  shipments = [],
}) => {
  // All Hooks declared unconditionally at top-level (prevents React hook count mismatch)
  const [activeTab, setActiveTab] = useState<'calculator' | 'comparator' | 'compliance'>('calculator');
  const [transportMode, setTransportMode] = useState<TransportMode>('sea');
  const [loadUnit, setLoadUnit] = useState<LoadUnitType>('lcl');
  const [unitCount, setUnitCount] = useState<number>(1);
  const [selectedIncoterm, setSelectedIncoterm] = useState<IncotermCode>('FOB');
  const [corridorId, setCorridorId] = useState<string>('cn-fr');
  const [origin, setOrigin] = useState('Port de Shenzhen (Yantian), Chine');
  const [destination, setDestination] = useState('Port du Havre / Cergy, France');
  const [distanceKm, setDistanceKm] = useState<number>(18400);

  // Dimensions vs direct input
  const [useDimensions, setUseDimensions] = useState<boolean>(false);
  const [pkgCount, setPkgCount] = useState<number>(12);
  const [lengthCm, setLengthCm] = useState<number>(120);
  const [widthCm, setWidthCm] = useState<number>(100);
  const [heightCm, setHeightCm] = useState<number>(100);

  const [grossWeightKg, setGrossWeightKg] = useState<number>(2450);
  const [volumeM3, setVolumeM3] = useState<number>(14.5);
  const [declaredValueEur, setDeclaredValueEur] = useState<number>(68000);
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');

  // Regulations & Customs parameters
  const [cargoProfile, setCargoProfile] = useState<CargoRegProfile>('lithium_electronics');
  const [hsCode, setHsCode] = useState<string>('8507.60.00');
  const [dutyRatePct, setDutyRatePct] = useState<number>(4.2);
  const [vatRatePct, setVatRatePct] = useState<number>(20);
  const [reverseChargeVat, setReverseChargeVat] = useState<boolean>(false);
  const [insuranceClause, setInsuranceClause] = useState<InsuranceClause>('ICC_A');

  const [isNimp15Required, setIsNimp15Required] = useState<boolean>(true);
  const [isVgmRequired, setIsVgmRequired] = useState<boolean>(true);
  const [isIcs2Required, setIsIcs2Required] = useState<boolean>(true);
  const [isBescRequired, setIsBescRequired] = useState<boolean>(false);
  const [isAeoCertified, setIsAeoCertified] = useState<boolean>(true);

  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('');
  const [whatsappCopied, setWhatsappCopied] = useState(false);

  const WHATSAPP_NUMBER = '+2290196411801';
  const WHATSAPP_DIGITS = '2290196411801';

  // Auto-calculate volume if dimensional mode is active
  useEffect(() => {
    if (useDimensions) {
      const calcVol = (pkgCount * lengthCm * widthCm * heightCm) / 1_000_000;
      setVolumeM3(Math.max(0.1, Number(calcVol.toFixed(2))));
    }
  }, [useDimensions, pkgCount, lengthCm, widthCm, heightCm]);

  // Ensure loadUnit matches transportMode when mode changes
  useEffect(() => {
    const validUnits = (Object.keys(LOAD_UNITS) as LoadUnitType[]).filter((u) =>
      LOAD_UNITS[u].modes.includes(transportMode)
    );
    if (validUnits.length > 0 && !validUnits.includes(loadUnit)) {
      setLoadUnit(validUnits[0]);
    }
    setIsVgmRequired(transportMode === 'sea' || transportMode === 'multimodal');
  }, [transportMode, loadUnit]);

  // Enforce mandatory insurance clause under CIP (ICC A) and CIF (at least ICC C)
  useEffect(() => {
    if (selectedIncoterm === 'CIP' && insuranceClause !== 'ICC_A') {
      setInsuranceClause('ICC_A');
    } else if (selectedIncoterm === 'CIF' && insuranceClause === 'none') {
      setInsuranceClause('ICC_C');
    }
  }, [selectedIncoterm, insuranceClause]);

  const handleApplyCorridor = (id: string) => {
    setCorridorId(id);
    const preset = CORRIDOR_PRESETS.find((c) => c.id === id);
    if (preset) {
      setOrigin(preset.origin);
      setDestination(preset.destination);
      setDistanceKm(preset.distanceKm);
      setDutyRatePct(preset.defaultDutyPct);
      setVatRatePct(preset.defaultVatPct);
      setIsIcs2Required(preset.requiresIcs2);
      setIsBescRequired(preset.requiresBesc);
    }
  };

  const handleLoadFromShipment = (shipmentId: string) => {
    setSelectedShipmentId(shipmentId);
    const s = shipments.find((item) => item.id === shipmentId);
    if (!s) return;
    setTransportMode(s.mode);
    setOrigin(`${s.origin.name}, ${s.origin.country}`);
    setDestination(`${s.destination.name}, ${s.destination.country}`);
    setGrossWeightKg(s.cargoDetails.weightKg || 1000);
    setVolumeM3(s.cargoDetails.volumeM3 || Math.max(2, Number((s.cargoDetails.weightKg / 450).toFixed(1))));
    setDeclaredValueEur(s.orderValueEur || 50000);
    setUseDimensions(false);
    const typeLower = s.cargoDetails.type.toLowerCase();
    if (typeLower.includes('batterie') || typeLower.includes('semi-conducteur') || typeLower.includes('électr')) {
      setCargoProfile('lithium_electronics');
      setHsCode('8507.60.00');
    } else if (typeLower.includes('vaccin') || typeLower.includes('pharma') || typeLower.includes('biomédic')) {
      setCargoProfile('pharma_cold');
      setHsCode('3004.90.00');
    } else if (typeLower.includes('bois') || typeLower.includes('épicéa')) {
      setCargoProfile('agro_wood');
      setHsCode('4407.11.90');
    } else {
      setCargoProfile('general');
      setHsCode('8471.50.00');
    }
  };

  const handleCargoProfileChange = (profile: CargoRegProfile) => {
    setCargoProfile(profile);
    const cfg = CARGO_PROFILES[profile];
    setHsCode(cfg.defaultHs);
    setDutyRatePct(cfg.defaultDutyPct);
    if (profile === 'pharma_cold' && transportMode === 'sea') {
      setLoadUnit('reefer_40');
    }
  };

  // Compute Chargeable Weight & Unit Load compliance
  const weightMetrics = useMemo(() => {
    const safeWeight = Math.max(1, grossWeightKg);
    const safeVolume = Math.max(0.1, volumeM3);
    let ratioLabel = '1 m³ = 1 000 kg (FIATA Maritime UP)';
    let volumetricKg = safeVolume * 1000;

    if (transportMode === 'air') {
      ratioLabel = '1 m³ = 166,67 kg (Norme IATA L×l×H / 6000)';
      volumetricKg = Math.round(safeVolume * 166.67);
    } else if (transportMode === 'road') {
      ratioLabel = '1 m³ = 333 kg (Norme Routière LTL / CMR)';
      volumetricKg = Math.round(safeVolume * 333);
    } else if (transportMode === 'multimodal') {
      ratioLabel = '1 m³ = 500 kg (Ratio Multimodal Combiné)';
      volumetricKg = Math.round(safeVolume * 500);
    } else {
      volumetricKg = Math.round(safeVolume * 1000);
    }

    const chargeableKg = Math.max(safeWeight, volumetricKg);
    const payUnitsUP = Number(Math.max(safeWeight / 1000, safeVolume).toFixed(2));
    const unitSpec = LOAD_UNITS[loadUnit];
    const totalMaxKg = unitSpec.maxKg * Math.max(1, unitCount);
    const totalMaxM3 = unitSpec.maxM3 * Math.max(1, unitCount);
    const weightOverload = safeWeight > totalMaxKg;
    const volumeOverload = safeVolume > totalMaxM3;

    return {
      safeWeight,
      safeVolume,
      volumetricKg,
      chargeableKg,
      payUnitsUP,
      ratioLabel,
      weightOverload,
      volumeOverload,
      totalMaxKg,
      totalMaxM3,
    };
  }, [transportMode, grossWeightKg, volumeM3, loadUnit, unitCount]);

  // Compliance / CCI 2020 warnings
  const cciCompliance = useMemo(() => {
    const def = INCOTERMS_DATA[selectedIncoterm];
    const isInvalidModeForIncoterm = def.category === 'sea_only' && transportMode !== 'sea';
    const suggestedIncoterm: IncotermCode | null =
      selectedIncoterm === 'FOB' || selectedIncoterm === 'FAS'
        ? 'FCA'
        : selectedIncoterm === 'CFR'
        ? 'CPT'
        : selectedIncoterm === 'CIF'
        ? 'CIP'
        : null;

    const isContainerizedSea =
      transportMode === 'sea' &&
      ['fcl_20', 'fcl_40', 'fcl_40hc', 'reefer_40', 'lcl'].includes(loadUnit) &&
      def.category === 'sea_only';

    const mandatoryInsuranceViolation =
      (selectedIncoterm === 'CIP' && insuranceClause !== 'ICC_A') ||
      (selectedIncoterm === 'CIF' && insuranceClause === 'none');

    return {
      isInvalidModeForIncoterm,
      suggestedIncoterm,
      isContainerizedSea,
      mandatoryInsuranceViolation,
    };
  }, [selectedIncoterm, transportMode, loadUnit, insuranceClause]);

  // Full 14-item cost computation function (reusable for current selection & all 11 comparator rows)
  const computeCostForIncoterm = useMemo(() => {
    const unitSpec = LOAD_UNITS[loadUnit];
    const profileCfg = CARGO_PROFILES[cargoProfile];
    const distanceFactor = Math.max(0.55, Math.min(1.65, distanceKm / 12000));
    const units = Math.max(1, unitCount);

    // 1. Packing & NIMP-15
    const packingEur = Math.round(
      (160 + weightMetrics.safeVolume * 14) * profileCfg.packingMultiplier + (isNimp15Required ? 85 : 0)
    );

    // 2. SOLAS VGM / Security screening
    const vgmSecurityEur = isVgmRequired ? Math.round(55 * units + (transportMode === 'air' ? 95 : 0)) : transportMode === 'air' ? 95 : 0;

    // 3. Pre-carriage
    const preCarriageEur = Math.round(240 + weightMetrics.safeWeight * 0.035 + weightMetrics.safeVolume * 8);

    // 4. Customs export (EX-A / EUR.1) - AEO reduces processing fees
    const customsExportEur = Math.round((isAeoCertified ? 95 : 145) + (cargoProfile === 'hazmat_dg' || cargoProfile === 'lithium_electronics' ? 60 : 0));

    // 5. THC Origin
    const thcOriginEur =
      transportMode === 'sea'
        ? unitSpec.baseContainerEur
          ? 245 * units
          : Math.round(65 + weightMetrics.payUnitsUP * 14)
        : transportMode === 'air'
        ? Math.round(90 + weightMetrics.chargeableKg * 0.08)
        : 110;

    // 6. Main Freight
    let mainFreightEur = 0;
    if (unitSpec.baseContainerEur) {
      mainFreightEur = Math.round(unitSpec.baseContainerEur * units * distanceFactor);
    } else if (transportMode === 'air') {
      const ratePerKg = distanceKm > 6000 ? 4.4 : 2.6;
      mainFreightEur = Math.round(Math.max(380, weightMetrics.chargeableKg * ratePerKg));
    } else if (transportMode === 'road') {
      mainFreightEur = Math.round(Math.max(320, weightMetrics.chargeableKg * 0.95 * Math.max(0.6, distanceKm / 1200)));
    } else if (transportMode === 'multimodal') {
      mainFreightEur = Math.round(Math.max(450, weightMetrics.payUnitsUP * 155 * distanceFactor));
    } else {
      // LCL Sea
      mainFreightEur = Math.round(Math.max(290, weightMetrics.payUnitsUP * 118 * distanceFactor));
    }

    // 7. Carrier & Regulatory Surcharges (BAF/LSF IMO 2020 + ISPS + Cargo Regulation Surcharge)
    const fuelSurchargePct = transportMode === 'air' ? 0.19 : 0.16; // IMO 2020 / FSC
    const surchargesEur = Math.round(
      mainFreightEur * fuelSurchargePct + 45 * units + profileCfg.surchargePerUnitEur * units
    );

    // 8. Security & Cargo Tracking Filings (ICS2 / ENS / BESC-ECTN)
    const ics2BescEur = (isIcs2Required ? 45 : 0) + (isBescRequired ? 165 * units : 0);

    // 9. Insurance (110% CIP/CIF Basis per ICC Institute Cargo Clauses)
    const effectiveClause: InsuranceClause =
      insuranceClause === 'none' ? 'none' : insuranceClause;
    const insuranceRate =
      effectiveClause === 'ICC_A'
        ? 0.0045
        : effectiveClause === 'ICC_B'
        ? 0.0032
        : effectiveClause === 'ICC_C'
        ? 0.0022
        : 0;
    const cifBaseBeforeIns =
      declaredValueEur +
      packingEur +
      vgmSecurityEur +
      preCarriageEur +
      customsExportEur +
      thcOriginEur +
      mainFreightEur +
      surchargesEur +
      ics2BescEur;
    const insuredValue110 = Math.round(cifBaseBeforeIns * 1.1);
    const insuranceEur =
      effectiveClause === 'none' ? 0 : Math.round(Math.max(75, insuredValue110 * insuranceRate));

    // 10. THC Destination
    const thcDestEur =
      transportMode === 'sea'
        ? unitSpec.baseContainerEur
          ? 275 * units
          : Math.round(75 + weightMetrics.payUnitsUP * 16)
        : transportMode === 'air'
        ? Math.round(105 + weightMetrics.chargeableKg * 0.09)
        : 120;

    // 11. Customs Import & Brokerage
    const customsImportEur = Math.round((isAeoCertified ? 125 : 195) + (cargoProfile === 'agro_wood' || cargoProfile === 'pharma_cold' ? 75 : 0));

    // 12. Customs Duties (WTO / OMC CIF Border Valuation Standard!)
    const customsValueCifEur = cifBaseBeforeIns + insuranceEur;
    const dutiesEur = Math.round(customsValueCifEur * (Math.max(0, dutyRatePct) / 100));

    // 13. Import VAT (Base = CIF + Duties)
    const vatBaseEur = customsValueCifEur + dutiesEur;
    const vatEur = Math.round(vatBaseEur * (Math.max(0, vatRatePct) / 100));

    // 14. Post-carriage & Destination Unloading (key distinction DAP vs DPU)
    const postCarriageEur = Math.round(290 + weightMetrics.safeVolume * 13);
    const unloadingDestEur = Math.round(140 + (unitSpec.baseContainerEur ? 90 * units : weightMetrics.safeWeight * 0.015));

    const baseItems = [
      {
        id: 'packing',
        label: '1. Emballage Export, Marquage ONU / NIMP-15',
        norm: isNimp15Required ? 'NIMP-15 / ISO' : 'Standard Export',
        cost: packingEur,
        category: 'origin' as const,
      },
      {
        id: 'vgm_security',
        label: '2. Pesée Certifiée VGM / Contrôle Sûreté Départ',
        norm: isVgmRequired ? 'SOLAS VGM' : 'Sûreté Fret',
        cost: vgmSecurityEur,
        category: 'origin' as const,
      },
      {
        id: 'pre_carriage',
        label: '3. Pré-acheminement Origine (Usine -> Terminal)',
        norm: 'CMR / National',
        cost: preCarriageEur,
        category: 'origin' as const,
      },
      {
        id: 'customs_export',
        label: '4. Douane Export & Certificats (EX-A / EUR.1)',
        norm: isAeoCertified ? 'Statut OEA' : 'Code Douanes',
        cost: customsExportEur,
        category: 'origin' as const,
      },
      {
        id: 'thc_origin',
        label: '5. THC Origine & Mise à Quai / À Bord',
        norm: 'Port / Aéroport',
        cost: thcOriginEur,
        category: 'origin' as const,
      },
      {
        id: 'main_freight',
        label: `6. Fret Principal (${LOAD_UNITS[loadUnit].label.split('(')[0].trim()})`,
        norm: transportMode === 'air' ? 'IATA TACT' : transportMode === 'sea' ? 'FIATA / B/L' : 'CMR / CIM',
        cost: mainFreightEur,
        category: 'transit' as const,
      },
      {
        id: 'surcharges',
        label: '7. Surcharges Carburant/Soufre & Réglementaires',
        norm: 'IMO 2020 / BAF / DGR',
        cost: surchargesEur,
        category: 'transit' as const,
      },
      {
        id: 'ics2_besc',
        label: '8. Déclarations Sûreté & Suivi (ICS2 / BESC-ECTN)',
        norm: isBescRequired ? 'ICS2 + BESC/ECTN' : isIcs2Required ? 'ICS2 UE' : 'Standard',
        cost: ics2BescEur,
        category: 'transit' as const,
      },
      {
        id: 'insurance',
        label: `9. Assurance Cargo (${effectiveClause === 'none' ? 'Non souscrite' : effectiveClause.replace('_', ' ')}) — 110% CIF`,
        norm: effectiveClause === 'none' ? 'Sans couverture' : `110% = ${insuredValue110.toLocaleString('fr-FR')} €`,
        cost: insuranceEur,
        category: 'transit' as const,
      },
      {
        id: 'thc_dest',
        label: '10. THC Destination & Manutention Terminal',
        norm: 'Port / Aéroport POD',
        cost: thcDestEur,
        category: 'destination' as const,
      },
      {
        id: 'customs_import',
        label: '11. Dédouanement Import & Honoraires Commissionnaire',
        norm: isAeoCertified ? 'OEA / DAU' : 'DAU / IM-A',
        cost: customsImportEur,
        category: 'destination' as const,
      },
      {
        id: 'duties',
        label: `12. Droits de Douane (${dutyRatePct}% sur Valeur CIF OMC)`,
        norm: `Base CIF ${customsValueCifEur.toLocaleString('fr-FR')} €`,
        cost: dutiesEur,
        category: 'destination' as const,
      },
      {
        id: 'vat_import',
        label: `13. TVA à l’Importation (${vatRatePct}%${reverseChargeVat ? ' — Autoliquidée' : ''})`,
        norm: reverseChargeVat ? 'Autoliquidation' : 'Débours Douane',
        cost: reverseChargeVat ? 0 : vatEur,
        cashlessVatEur: reverseChargeVat ? vatEur : 0,
        category: 'destination' as const,
      },
      {
        id: 'post_carriage',
        label: '14. Post-acheminement vers Site Client',
        norm: 'Livraison Finale',
        cost: postCarriageEur,
        category: 'destination' as const,
      },
      {
        id: 'unloading_dest',
        label: '15. Déchargement Final sur Site (Critique pour DPU)',
        norm: 'Manutention Quai',
        cost: unloadingDestEur,
        category: 'destination' as const,
      },
    ];

    return (incotermCode: IncotermCode) => {
      let sellerTotal = 0;
      let buyerTotal = 0;
      const evaluatedItems = baseItems.map((item) => {
        const paidBy = getPaidByForIncoterm(incotermCode, item.id);
        if (paidBy === 'seller') sellerTotal += item.cost;
        else buyerTotal += item.cost;
        return { ...item, paidBy };
      });
      const grandTotal = sellerTotal + buyerTotal;
      const sellerPercent = grandTotal > 0 ? Math.round((sellerTotal / grandTotal) * 100) : 0;
      const buyerPercent = Math.max(0, 100 - sellerPercent);

      return {
        evaluatedItems,
        sellerTotal,
        buyerTotal,
        grandTotal,
        sellerPercent,
        buyerPercent,
        customsValueCifEur,
        dutiesEur,
        vatEur,
        sellerInvoiceAmountEur: declaredValueEur + sellerTotal,
        totalLandedCostEur: declaredValueEur + grandTotal,
        def: INCOTERMS_DATA[incotermCode],
      };
    };
  }, [
    loadUnit,
    cargoProfile,
    distanceKm,
    unitCount,
    weightMetrics,
    isNimp15Required,
    isVgmRequired,
    transportMode,
    isAeoCertified,
    isIcs2Required,
    isBescRequired,
    insuranceClause,
    declaredValueEur,
    dutyRatePct,
    vatRatePct,
    reverseChargeVat,
  ]);

  const currentResult = useMemo(
    () => computeCostForIncoterm(selectedIncoterm),
    [computeCostForIncoterm, selectedIncoterm]
  );

  const comparatorRows = useMemo(() => {
    return (Object.keys(INCOTERMS_DATA) as IncotermCode[]).map((code) => {
      const res = computeCostForIncoterm(code);
      const compatible = INCOTERMS_DATA[code].category === 'any' || transportMode === 'sea';
      return {
        code,
        compatible,
        ...res,
      };
    });
  }, [computeCostForIncoterm, transportMode]);

  const checklistDocs = useMemo(() => {
    const profileDocs = CARGO_PROFILES[cargoProfile].mandatoryDocs;
    const docs: { doc: string; norm: string; owner: 'Vendeur' | 'Acheteur' }[] = [
      { doc: 'Facture Commerciale & Liste de Colisage', norm: 'Code Commerce / Douane', owner: 'Vendeur' },
      {
        doc:
          transportMode === 'sea'
            ? 'Connaissement Maritime (Bill of Lading B/L)'
            : transportMode === 'air'
            ? 'Lettre de Transport Aérien (AWB / LTA)'
            : 'Lettre de Voiture Internationale (CMR)',
        norm: transportMode === 'sea' ? 'Règles Hambourg/La Haye' : transportMode === 'air' ? 'Convention Montréal' : 'Convention CMR',
        owner: ['EXW', 'FCA', 'FAS', 'FOB'].includes(selectedIncoterm) ? 'Acheteur' : 'Vendeur',
      },
      {
        doc: 'Déclaration Douane Export (EX-A / DAU)',
        norm: 'Code Douanes Export',
        owner: selectedIncoterm === 'EXW' ? 'Acheteur' : 'Vendeur',
      },
      {
        doc: 'Déclaration Douane Import (IM-A / DAU)',
        norm: 'OMC Valeur CIF',
        owner: selectedIncoterm === 'DDP' ? 'Vendeur' : 'Acheteur',
      },
    ];

    if (isVgmRequired) {
      docs.push({
        doc: 'Certificat de Masse Brute Vérifiée (VGM)',
        norm: 'Convention SOLAS VI/2',
        owner: selectedIncoterm === 'EXW' ? 'Acheteur' : 'Vendeur',
      });
    }
    if (insuranceClause !== 'none') {
      docs.push({
        doc: `Certificat d’Assurance Cargo (${insuranceClause.replace('_', ' ')})`,
        norm: 'Institute Cargo Clauses 110%',
        owner: ['CIP', 'CIF', 'DAP', 'DPU', 'DDP'].includes(selectedIncoterm) ? 'Vendeur' : 'Acheteur',
      });
    }
    if (isIcs2Required) {
      docs.push({
        doc: 'Déclaration Sommaire d’Entrée Sûreté (ENS / ICS2)',
        norm: 'Règlement UE 2015/2446',
        owner: ['EXW', 'FCA', 'FAS', 'FOB'].includes(selectedIncoterm) ? 'Acheteur' : 'Vendeur',
      });
    }
    if (isBescRequired) {
      docs.push({
        doc: 'Bordereau Électronique de Suivi Cargaison (BESC / ECTN)',
        norm: 'Réglementation Portuaire Afrique Ouest/Centrale',
        owner: ['EXW', 'FCA', 'FOB'].includes(selectedIncoterm) ? 'Acheteur' : 'Vendeur',
      });
    }
    profileDocs.forEach((pd) => {
      docs.push({
        doc: pd,
        norm: CARGO_PROFILES[cargoProfile].normRef,
        owner: 'Vendeur',
      });
    });

    return docs;
  }, [cargoProfile, transportMode, selectedIncoterm, isVgmRequired, insuranceClause, isIcs2Required, isBescRequired]);

  if (!isOpen) return null;

  const formatMoney = (eurAmount: number) => {
    const meta = CURRENCY_META[currency];
    const converted = Math.round(eurAmount * meta.rateFromEur);
    return `${converted.toLocaleString('fr-FR')} ${meta.symbol}`;
  };

  const generateWhatsAppMessage = () => {
    return (
      `*DEVIS FRET & CONFORMITÉ INCOTERM ${selectedIncoterm} (CCI 2020)*\n` +
      `Demandeur : Ariel Ahomadegbe (${WHATSAPP_NUMBER})\n` +
      `Trajet : ${origin} -> ${destination} (${distanceKm.toLocaleString('fr-FR')} km)\n` +
      `Mode & Unité : ${transportMode.toUpperCase()} | ${LOAD_UNITS[loadUnit].label} (x${unitCount})\n` +
      `Poids Brut : ${weightMetrics.safeWeight.toLocaleString('fr-FR')} kg | Volume : ${weightMetrics.safeVolume} m³\n` +
      `Poids Taxable : ${weightMetrics.chargeableKg.toLocaleString('fr-FR')} kg (${weightMetrics.payUnitsUP} UP)\n` +
      `Marchandise : ${CARGO_PROFILES[cargoProfile].label} | Code SH : ${hsCode}\n` +
      `Assurance : ${insuranceClause === 'none' ? 'Aucune' : insuranceClause.replace('_', ' ')} | Douane : ${dutyRatePct}% | TVA : ${vatRatePct}%${reverseChargeVat ? ' (Autoliquidée)' : ''}\n` +
      `----------------------------------------\n` +
      `Part Vendeur (${selectedIncoterm}) : ${formatMoney(currentResult.sellerTotal)} (${currentResult.sellerPercent}%)\n` +
      `Part Acheteur : ${formatMoney(currentResult.buyerTotal)} (${currentResult.buyerPercent}%)\n` +
      `Base Douane CIF (OMC) : ${formatMoney(currentResult.customsValueCifEur)}\n` +
      `Total Chaîne Logistique : ${formatMoney(currentResult.grandTotal)}\n` +
      `Coût de Revient Total (Landed Cost) : ${formatMoney(currentResult.totalLandedCostEur)}\n` +
      `Transfert de risque : ${currentResult.def.riskTransferPoint}`
    );
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(generateWhatsAppMessage());
    setWhatsappCopied(true);
    setTimeout(() => setWhatsappCopied(false), 2500);
  };

  const handleDownloadCsv = () => {
    const rows = [
      ['Poste', 'Norme / Référence', 'Rubrique', 'Montant (EUR)', `Payeur (${selectedIncoterm})`],
      ...currentResult.evaluatedItems.map((item) => [
        item.label.replace(/,/g, ' '),
        item.norm.replace(/,/g, ' '),
        item.category,
        String(item.cost),
        item.paidBy === 'seller' ? 'Vendeur' : 'Acheteur',
      ]),
      ['TOTAL VENDEUR', '', '', String(currentResult.sellerTotal), 'Vendeur'],
      ['TOTAL ACHETEUR', '', '', String(currentResult.buyerTotal), 'Acheteur'],
      ['BASE DOUANE CIF (OMC)', '', '', String(currentResult.customsValueCifEur), 'Base fiscale'],
      ['LANDED COST TOTAL', '', '', String(currentResult.totalLandedCostEur), 'Complet'],
    ];
    const csvContent = rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `devis_fret_${selectedIncoterm}_${hsCode.replace(/\./g, '')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const availableUnits = (Object.keys(LOAD_UNITS) as LoadUnitType[]).filter((u) =>
    LOAD_UNITS[u].modes.includes(transportMode)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-6xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Top Bar */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Calculateur de Fret International, Normes & Incoterms 2020
              </h2>
              <p className="text-xs text-slate-400">
                Règles CCI 2020 · Poids taxable IATA/FIATA/CMR · Base douane CIF OMC · Sûreté SOLAS, DGR, NIMP-15 & BESC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Segmented Tab Switcher */}
            <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('calculator')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition ${
                  activeTab === 'calculator'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Calcul & Réglementation
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('comparator')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                  activeTab === 'comparator'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Comparatif 11 Incoterms</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('compliance')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                  activeTab === 'compliance'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Normes & Documents ({checklistDocs.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              aria-label="Fermer le calculateur"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm text-slate-200">
          {/* Quick Pre-fill & Currency Strip */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {shipments.length > 0 && (
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-cyan-400 shrink-0" />
                  <select
                    value={selectedShipmentId}
                    onChange={(e) => handleLoadFromShipment(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Importer une expédition active...</option>
                    {shipments.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.origin.code} → {s.destination.code} ({s.cargoDetails.weightKg.toLocaleString('fr-FR')} kg)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={corridorId}
                  onChange={(e) => handleApplyCorridor(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {CORRIDOR_PRESETS.map((c) => (
                    <option key={c.id} value={c.id}>
                      Corridor : {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-auto">
              <span className="text-xs text-slate-400">Devise :</span>
              <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                {(['EUR', 'USD', 'XOF'] as CurrencyCode[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setCurrency(cur)}
                    className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition ${
                      currency === cur ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* TAB 1: CALCULATOR & REGULATIONS */}
          {activeTab === 'calculator' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN (7 cols): Mode, Colisage, Réglementations, Fiscalité */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Section 1: Mode, Unit & Weights */}
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <span className="font-semibold text-slate-100 text-xs flex items-center gap-2">
                        <Layers className="w-4 h-4 text-cyan-400" />
                        1. Mode de Transport, Colisage & Poids Taxable
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{weightMetrics.ratioLabel}</span>
                    </div>

                    {/* Transport Mode Tabs */}
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'sea', label: 'Maritime', icon: Ship, color: 'text-cyan-400' },
                        { id: 'air', label: 'Aérien', icon: Plane, color: 'text-indigo-400' },
                        { id: 'road', label: 'Routier', icon: Truck, color: 'text-amber-400' },
                        { id: 'multimodal', label: 'Multimodal', icon: Layers, color: 'text-emerald-400' },
                      ].map((m) => {
                        const IconComp = m.icon;
                        const active = transportMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setTransportMode(m.id as TransportMode)}
                            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition ${
                              active
                                ? 'bg-blue-600/20 border-blue-500 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <IconComp className={`w-4 h-4 ${m.color}`} />
                            <span>{m.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Load Unit & Quantity */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Unité de Charge / Conteneur (Norme ISO / ULD)
                        </label>
                        <select
                          value={loadUnit}
                          onChange={(e) => setLoadUnit(e.target.value as LoadUnitType)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                        >
                          {availableUnits.map((u) => (
                            <option key={u} value={u}>
                              {LOAD_UNITS[u].label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Nombre d’unités</label>
                        <input
                          type="number"
                          min={1}
                          value={unitCount}
                          onChange={(e) => setUnitCount(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Toggle Dimensions Calculation */}
                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useDimensions}
                          onChange={(e) => setUseDimensions(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-0"
                        />
                        <span>Calculer le volume depuis les dimensions colis (L × l × H en cm)</span>
                      </label>
                    </div>

                    {useDimensions && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Nb Colis</label>
                          <input
                            type="number"
                            min={1}
                            value={pkgCount}
                            onChange={(e) => setPkgCount(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono tabular-nums text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Longueur (cm)</label>
                          <input
                            type="number"
                            min={1}
                            value={lengthCm}
                            onChange={(e) => setLengthCm(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono tabular-nums text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Largeur (cm)</label>
                          <input
                            type="number"
                            min={1}
                            value={widthCm}
                            onChange={(e) => setWidthCm(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono tabular-nums text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Hauteur (cm)</label>
                          <input
                            type="number"
                            min={1}
                            value={heightCm}
                            onChange={(e) => setHeightCm(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono tabular-nums text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {/* Weight / Volume / Value */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Poids Brut Total (kg)</label>
                        <input
                          type="number"
                          min={1}
                          value={grossWeightKg}
                          onChange={(e) => setGrossWeightKg(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Volume Total (m³)</label>
                        <input
                          type="number"
                          step="0.1"
                          min={0.1}
                          value={volumeM3}
                          disabled={useDimensions}
                          onChange={(e) => setVolumeM3(Math.max(0.1, Number(e.target.value) || 0.1))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs disabled:opacity-60 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Valeur Marchandise (€)</label>
                        <input
                          type="number"
                          min={100}
                          value={declaredValueEur}
                          onChange={(e) => setDeclaredValueEur(Math.max(100, Number(e.target.value) || 100))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Chargeable Weight Summary + SOLAS VGM Overload Check */}
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Scale className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div className="text-xs">
                          <span className="font-semibold text-slate-200">Poids Taxable (Chargeable Weight) : </span>
                          <span className="font-mono tabular-nums font-bold text-cyan-300">
                            {weightMetrics.chargeableKg.toLocaleString('fr-FR')} kg
                          </span>
                          <span className="text-slate-400"> · </span>
                          <span className="font-mono tabular-nums text-slate-300">
                            {weightMetrics.payUnitsUP} UP
                          </span>
                        </div>
                      </div>
                      {(weightMetrics.weightOverload || weightMetrics.volumeOverload) && (
                        <span className="text-[11px] text-amber-300 flex items-center gap-1 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                          Dépassement capacité {LOAD_UNITS[loadUnit].label.split('(')[0]} (max {weightMetrics.totalMaxKg.toLocaleString('fr-FR')} kg / {weightMetrics.totalMaxM3} m³) — augmentez le nombre d’unités
                        </span>
                      )}
                    </div>

                    {/* Route & Distance */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Origine (POL / Aéroport / Usine)</label>
                        <input
                          type="text"
                          value={origin}
                          onChange={(e) => setOrigin(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Destination (POD / Entrepôt)</label>
                        <input
                          type="text"
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Distance (km)</label>
                        <input
                          type="number"
                          min={50}
                          value={distanceKm}
                          onChange={(e) => setDistanceKm(Math.max(50, Number(e.target.value) || 50))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Regulations, Customs, HS Code & Insurance */}
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <span className="font-semibold text-slate-100 text-xs flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        2. Réglementations, Normes, Douane & Assurance
                      </span>
                      <span className="text-[11px] text-slate-400">OMC · IATA DGR · SOLAS · NIMP-15</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Profil Réglementaire Marchandise</label>
                        <select
                          value={cargoProfile}
                          onChange={(e) => handleCargoProfileChange(e.target.value as CargoRegProfile)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                        >
                          {(Object.keys(CARGO_PROFILES) as CargoRegProfile[]).map((key) => (
                            <option key={key} value={key}>
                              {CARGO_PROFILES[key].label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Code SH (HS Code OMD)</label>
                        <input
                          type="text"
                          value={hsCode}
                          onChange={(e) => setHsCode(e.target.value)}
                          placeholder="ex. 8507.60.00"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs"
                        />
                      </div>
                    </div>

                    {/* Duties, VAT & Insurance Clause */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Droits de Douane (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={60}
                          value={dutyRatePct}
                          onChange={(e) => setDutyRatePct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">TVA Import (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={30}
                          value={vatRatePct}
                          onChange={(e) => setVatRatePct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono tabular-nums text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Couverture Assurance (ICC)</label>
                        <select
                          value={insuranceClause}
                          onChange={(e) => setInsuranceClause(e.target.value as InsuranceClause)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                        >
                          <option value="ICC_A" disabled={false}>ICC (A) — Tous Risques (110%)</option>
                          <option value="ICC_B" disabled={selectedIncoterm === 'CIP'}>ICC (B) — Risques Étendus (110%)</option>
                          <option value="ICC_C" disabled={selectedIncoterm === 'CIP'}>ICC (C) — Risques Majeurs (110%)</option>
                          <option value="none" disabled={selectedIncoterm === 'CIP' || selectedIncoterm === 'CIF'}>Aucune assurance</option>
                        </select>
                      </div>
                    </div>

                    {/* Regulatory Checkboxes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isNimp15Required}
                          onChange={(e) => setIsNimp15Required(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>Palettes bois traitées NIMP-15 (ISPM-15)</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isVgmRequired}
                          onChange={(e) => setIsVgmRequired(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>Pesée certifiée SOLAS VGM (Maritime)</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isIcs2Required}
                          onChange={(e) => setIsIcs2Required(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>Déclaration sûreté ICS2 / ENS / AMS</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isBescRequired}
                          onChange={(e) => setIsBescRequired(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>BESC / ECTN (Afrique de l’Ouest & Centrale)</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isAeoCertified}
                          onChange={(e) => setIsAeoCertified(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>Statut OEA / AEO (Dédouanement simplifié)</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={reverseChargeVat}
                          onChange={(e) => setReverseChargeVat(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-600"
                        />
                        <span>Autoliquidation TVA Import (Sans décaissement)</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (5 cols): 11 Incoterms Selection + CCI Validation + Cost Summary */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <span className="font-semibold text-slate-100 text-xs">
                        3. Choix de l’Incoterm® 2020 (CCI)
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">Groupe {currentResult.def.group}</span>
                    </div>

                    {/* Group 1: Any mode */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-400 block">Tous modes de transport (7 règles)</span>
                      <div className="grid grid-cols-7 gap-1.5">
                        {(['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'] as IncotermCode[]).map((code) => {
                          const isSelected = selectedIncoterm === code;
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setSelectedIncoterm(code)}
                              className={`py-2 rounded-lg text-xs font-bold font-mono transition border ${
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-400'
                                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                              }`}
                              title={INCOTERMS_DATA[code].name}
                            >
                              {code}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Group 2: Sea & Inland Waterway only */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-400 block">
                        Maritime & voies navigables uniquement (4 règles)
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['FAS', 'FOB', 'CFR', 'CIF'] as IncotermCode[]).map((code) => {
                          const isSelected = selectedIncoterm === code;
                          const nonSea = transportMode !== 'sea';
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setSelectedIncoterm(code)}
                              className={`py-2 rounded-lg text-xs font-bold font-mono transition border ${
                                isSelected
                                  ? nonSea
                                    ? 'bg-amber-600/30 text-amber-200 border-amber-500'
                                    : 'bg-blue-600 text-white border-blue-400'
                                  : nonSea
                                  ? 'bg-slate-900/50 text-slate-500 border-slate-800 hover:text-amber-300'
                                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                              }`}
                              title={INCOTERMS_DATA[code].name}
                            >
                              {code}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* CCI 2020 Regulatory Alerts */}
                    {cciCompliance.isInvalidModeForIncoterm && cciCompliance.suggestedIncoterm && (
                      <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <span>
                            <strong>Non-conformité CCI 2020 :</strong> L’Incoterm <strong>{selectedIncoterm}</strong> est réservé au transport maritime. Pour le mode <strong>{transportMode.toUpperCase()}</strong>, la CCI impose <strong>{cciCompliance.suggestedIncoterm}</strong>.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedIncoterm(cciCompliance.suggestedIncoterm!)}
                          className="px-3 py-1.5 bg-amber-500 text-slate-950 font-semibold rounded-md text-xs hover:bg-amber-400 transition"
                        >
                          Basculer vers {cciCompliance.suggestedIncoterm} (Conforme)
                        </button>
                      </div>
                    )}

                    {!cciCompliance.isInvalidModeForIncoterm && cciCompliance.isContainerizedSea && currentResult.def.cciWarningIfContainer && cciCompliance.suggestedIncoterm && (
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300 flex items-start justify-between gap-2">
                        <span>{currentResult.def.cciWarningIfContainer}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedIncoterm(cciCompliance.suggestedIncoterm!)}
                          className="text-blue-400 hover:text-blue-300 font-semibold whitespace-nowrap shrink-0 underline"
                        >
                          Utiliser {cciCompliance.suggestedIncoterm}
                        </button>
                      </div>
                    )}

                    {/* Selected Incoterm Legal Summary */}
                    <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {currentResult.def.code} · {currentResult.def.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {currentResult.def.description}
                      </p>
                      <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px] text-slate-300">
                        <div>
                          <span className="text-slate-400">Transfert des risques : </span>
                          {currentResult.def.riskTransferPoint}
                        </div>
                        <div>
                          <span className="text-slate-400">Transfert des frais : </span>
                          {currentResult.def.costTransferPoint}
                        </div>
                        <div>
                          <span className="text-slate-400">Règle d’assurance : </span>
                          {currentResult.def.insuranceRule}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financial Summary Card */}
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                        <span className="text-[11px] text-emerald-400 block">Part Vendeur ({selectedIncoterm})</span>
                        <span className="font-mono tabular-nums text-base font-bold text-white">
                          {formatMoney(currentResult.sellerTotal)}
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono tabular-nums">
                          {currentResult.sellerPercent}% des frais · Facture : {formatMoney(currentResult.sellerInvoiceAmountEur)}
                        </span>
                      </div>
                      <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                        <span className="text-[11px] text-cyan-400 block">Part Acheteur ({selectedIncoterm})</span>
                        <span className="font-mono tabular-nums text-base font-bold text-white">
                          {formatMoney(currentResult.buyerTotal)}
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono tabular-nums">
                          {currentResult.buyerPercent}% des frais (à décaisser)
                        </span>
                      </div>
                    </div>

                    {/* Split Bar */}
                    <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden flex border border-slate-800">
                      <div
                        style={{ width: `${currentResult.sellerPercent}%` }}
                        className="bg-emerald-500 h-full"
                        title={`Vendeur : ${currentResult.sellerPercent}%`}
                      />
                      <div
                        style={{ width: `${currentResult.buyerPercent}%` }}
                        className="bg-cyan-500 h-full"
                        title={`Acheteur : ${currentResult.buyerPercent}%`}
                      />
                    </div>

                    {/* WTO CIF Base & Landed Cost */}
                    <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Base Valeur en Douane (Norme CIF OMC) :</span>
                        <span className="font-mono tabular-nums text-slate-200 font-semibold">
                          {formatMoney(currentResult.customsValueCifEur)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Frais Logistiques & Douane :</span>
                        <span className="font-mono tabular-nums text-emerald-400 font-bold">
                          {formatMoney(currentResult.grandTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-800/80">
                        <span className="text-white font-semibold">Coût de Revient Total (Landed Cost) :</span>
                        <span className="font-mono tabular-nums text-white font-bold">
                          {formatMoney(currentResult.totalLandedCostEur)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 15-Item Detailed Table */}
              <div className="bg-slate-950/60 rounded-xl border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-xs text-slate-100 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    4. Ventilation Réglementaire des 15 Postes de Coût ({selectedIncoterm})
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exporter CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400">
                        <th className="py-2.5 px-4 font-medium">Poste de dépense</th>
                        <th className="py-2.5 px-3 font-medium">Norme / Base de calcul</th>
                        <th className="py-2.5 px-3 font-medium text-right">Montant ({currency})</th>
                        <th className="py-2.5 px-4 font-medium text-center">Imputation ({selectedIncoterm})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-xs">
                      {currentResult.evaluatedItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-900/40 transition">
                          <td className="py-2.5 px-4 font-medium text-slate-200">{item.label}</td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-400 font-mono">{item.norm}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-right text-slate-100">
                            {formatMoney(item.cost)}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            {item.paidBy === 'seller' ? (
                              <span className="text-emerald-400 font-semibold">Vendeur (Expéditeur)</span>
                            ) : (
                              <span className="text-cyan-400 font-semibold">Acheteur (Client)</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: 11 INCOTERMS COMPARATOR */}
          {activeTab === 'comparator' && (
            <div className="bg-slate-950/60 rounded-xl border border-slate-800 overflow-hidden">
              <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-xs sm:text-sm text-white">
                    Comparatif Financier & Juridique des 11 Incoterms® 2020
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Cliquez sur une ligne pour appliquer cet Incoterm au calcul détaillé.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-300">
                  Mode actuel : {transportMode.toUpperCase()} · {weightMetrics.chargeableKg.toLocaleString('fr-FR')} kg taxables
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400">
                      <th className="py-2.5 px-4">Incoterm</th>
                      <th className="py-2.5 px-3">Compatibilité</th>
                      <th className="py-2.5 px-3">Transfert de risque</th>
                      <th className="py-2.5 px-3 text-right">Part Vendeur</th>
                      <th className="py-2.5 px-3 text-right">Part Acheteur</th>
                      <th className="py-2.5 px-3 text-right">Facture Vendeur</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {comparatorRows.map((row) => {
                      const active = row.code === selectedIncoterm;
                      return (
                        <tr
                          key={row.code}
                          className={`transition ${
                            active ? 'bg-blue-600/15' : 'hover:bg-slate-900/50'
                          }`}
                        >
                          <td className="py-2.5 px-4">
                            <span className="font-mono font-bold text-white">{row.code}</span>
                            <span className="block text-[11px] text-slate-400">{row.def.name}</span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px]">
                            {row.compatible ? (
                              <span className="text-emerald-400">Conforme ({row.def.category === 'sea_only' ? 'Maritime' : 'Tous modes'})</span>
                            ) : (
                              <span className="text-amber-400">Maritime requis</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-300 max-w-xs">
                            {row.def.riskTransferPoint}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-400 font-semibold">
                            {formatMoney(row.sellerTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-cyan-400 font-semibold">
                            {formatMoney(row.buyerTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white font-semibold">
                            {formatMoney(row.sellerInvoiceAmountEur)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedIncoterm(row.code);
                                setActiveTab('calculator');
                              }}
                              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                                active
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              {active ? 'Sélectionné' : 'Choisir'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: REGULATIONS & MANDATORY DOCUMENTS */}
          {activeTab === 'compliance' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                <h3 className="font-semibold text-xs sm:text-sm text-white flex items-center gap-2 border-b border-slate-800 pb-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Normes & Réglementations Appliquées
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  <li>
                    <strong className="text-white block">Règles CCI Incoterms® 2020</strong>
                    Répartition légale des frais, risques, assurance ({currentResult.def.insuranceRule}) et dédouanement.
                  </li>
                  <li>
                    <strong className="text-white block">Norme Marchandise ({CARGO_PROFILES[cargoProfile].normRef})</strong>
                    {CARGO_PROFILES[cargoProfile].regulations.join(' · ')}
                  </li>
                  <li>
                    <strong className="text-white block">Évaluation en Douane OMC (Art. VII GATT)</strong>
                    Droits de douane ({dutyRatePct}%) calculés sur la valeur CIF frontière ({formatMoney(currentResult.customsValueCifEur)}).
                  </li>
                  {isVgmRequired && (
                    <li>
                      <strong className="text-white block">Convention SOLAS (Pesée VGM)</strong>
                      Déclaration obligatoire de la masse brute vérifiée avant embarquement maritime.
                    </li>
                  )}
                  {isNimp15Required && (
                    <li>
                      <strong className="text-white block">Norme Phytosanitaire NIMP-15 (ISPM-15)</strong>
                      Traitement thermique HT et marquage IPPC obligatoires pour palettes et caisses en bois brut.
                    </li>
                  )}
                  {isBescRequired && (
                    <li>
                      <strong className="text-white block">BESC / ECTN (Cargo Tracking Note)</strong>
                      Validation électronique obligatoire avant l’arrivée au port de destination (Cotonou / Afrique de l’Ouest).
                    </li>
                  )}
                </ul>
              </div>

              <div className="lg:col-span-7 bg-slate-950/60 rounded-xl border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                  <span className="font-semibold text-xs sm:text-sm text-white flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-cyan-400" />
                    Checklist Documentaire selon {selectedIncoterm}
                  </span>
                  <span className="text-[11px] text-slate-400">{checklistDocs.length} documents requis</span>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400">
                      <th className="py-2.5 px-4">Document requis</th>
                      <th className="py-2.5 px-3">Référence normative</th>
                      <th className="py-2.5 px-4 text-right">Responsable ({selectedIncoterm})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {checklistDocs.map((d, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/40">
                        <td className="py-2.5 px-4 text-slate-200 font-medium">{d.doc}</td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-400 font-mono">{d.norm}</td>
                        <td className="py-2.5 px-4 text-right">
                          <span className={d.owner === 'Vendeur' ? 'text-emerald-400 font-semibold' : 'text-cyan-400 font-semibold'}>
                            {d.owner}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Direct WhatsApp Share & Dispatch Strip */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="font-semibold text-white text-xs sm:text-sm">
                  Ligne WhatsApp Directe · {WHATSAPP_NUMBER}
                </h4>
                <p className="text-xs text-slate-400">
                  Transférez ce calcul réglementaire et le coût Incoterm {selectedIncoterm} dans votre fil WhatsApp ou vers vos commissionnaires.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium whitespace-nowrap transition"
              >
                {whatsappCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{whatsappCopied ? 'Copié' : 'Copier le devis'}</span>
              </button>

              {onSendWhatsApp ? (
                <button
                  type="button"
                  onClick={() => {
                    const msg = generateWhatsAppMessage();
                    onClose();
                    onSendWhatsApp(msg);
                  }}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg whitespace-nowrap transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Envoyer sur WhatsApp</span>
                </button>
              ) : (
                <a
                  href={`https://wa.me/${WHATSAPP_DIGITS}?text=${encodeURIComponent(generateWhatsAppMessage())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg whitespace-nowrap transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Envoyer sur WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Ariel Ahomadegbe · Direction Logistique & Conformité Douanière</span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCommissionnairesWithQuote && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCommissionnairesWithQuote({
                    incoterm: selectedIncoterm,
                    mode: transportMode,
                    weightKg: weightMetrics.chargeableKg,
                    volumeM3: weightMetrics.safeVolume,
                    origin,
                    destination,
                    declaredValueEur,
                    estimatedCostEur: currentResult.grandTotal,
                    sellerCostEur: currentResult.sellerTotal,
                    buyerCostEur: currentResult.buyerTotal,
                    cargoType: `${CARGO_PROFILES[cargoProfile].label} (SH ${hsCode} · ${selectedIncoterm})`,
                    hsCode,
                    currency,
                  });
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold whitespace-nowrap transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Transmettre aux Commissionnaires</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold whitespace-nowrap transition"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
