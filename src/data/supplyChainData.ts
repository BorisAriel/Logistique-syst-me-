export type TransportMode = 'sea' | 'air' | 'road' | 'rail' | 'multimodal';

export type ShipmentStatus =
  | 'in_transit'
  | 'delayed'
  | 'customs_hold'
  | 'delivered'
  | 'out_for_delivery'
  | 'loading';

export type AlertSeverity = 'none' | 'low' | 'warning' | 'critical';

export interface Milestone {
  id: string;
  label: string;
  location: string;
  timestamp: string;
  completed: boolean;
  current?: boolean;
  details?: string;
  coordinates?: [number, number]; // [lat, lng]
}

export interface ContingencyPlan {
  id: string;
  title: string;
  description: string;
  impact: string; // e.g. "Gain de 24h sur ETA"
  status: 'suggested' | 'approved' | 'in_progress' | 'completed';
  actionType: 'reroute' | 'air_priority' | 'customs_fast_track' | 'carrier_switch';
}

export interface GpsTelematics {
  deviceId: string;
  deviceModel: string;
  latitude: number;
  longitude: number;
  dmsFormat: string;
  heading: number; // degrees
  headingCardinal: string;
  speed: string;
  altitudeMeters?: number;
  signalStrength: number; // %
  constellation: 'GPS + Galileo' | 'GPS L1/L5' | 'ADS-B Satellite' | 'Iridium SBD';
  batteryLevel: number; // %
  lastPingTime: string;
  geofenceStatus: 'Conforme au couloir' | 'Déviation autorisée' | 'Approche portuaire' | 'Zone sous douane';
  accuracyMeters: number;
}

export interface Shipment {
  id: string; // e.g. ATL-8942-FR
  tenantId: string;
  referenceClient: string;
  mode: TransportMode;
  carrier: {
    name: string;
    vesselOrFlight?: string;
    bookingRef: string;
  };
  origin: {
    name: string;
    code: string;
    country: string;
    departureDate: string;
    coordinates: [number, number];
  };
  destination: {
    name: string;
    code: string;
    country: string;
    coordinates: [number, number];
  };
  currentLocation: {
    name: string;
    coordinates: [number, number];
    updatedAt: string;
  };
  status: ShipmentStatus;
  statusLabel: string;
  initialEta: string;
  estimatedEta: string;
  delayHours: number;
  alertSeverity: AlertSeverity;
  alertReason?: string;
  cargoDetails: {
    type: string;
    quantity: string;
    weightKg: number;
    volumeM3?: number;
    containerNumber?: string;
    temperatureRange?: string;
    currentTemp?: string;
    specialHandling?: string;
  };
  milestones: Milestone[];
  contingencyPlans?: ContingencyPlan[];
  gpsTelematics?: GpsTelematics;
  launchedBy?: string;
  orderCreatedAt?: string;
  orderValueEur?: number;
  routeWaypoints?: AiRouteWaypoint[];
  originalRouteWaypoints?: [number, number][];
  activeAiReroute?: AiRouteModification;
  aiRerouteHistory?: AiRouteModification[];
}

export interface AiRouteWaypoint {
  name: string;
  coordinates: [number, number]; // [lat, lng]
  role: 'origin' | 'current' | 'waypoint' | 'port_call' | 'canal' | 'corridor' | 'hub' | 'destination';
  actionNote?: string;
  etaChange?: string;
}

export interface AiRouteModification {
  id: string;
  appliedAt: string;
  userInstruction: string;
  priority: 'speed' | 'safety' | 'cost_eco';
  summary: string;
  aiRationale: string;
  newEta: string;
  delayHoursImpact: number;
  distanceKmDelta: number;
  costDeltaEur: number;
  co2DeltaKg: number;
  safetyScore: number;
  waypoints: AiRouteWaypoint[];
  contingencySteps: string[];
  isApplied: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  title: string;
  department: string;
  companyName: string;
  authorizationLimitEur: number;
  ordersLaunchedCount: number;
  avatarInitials: string;
  badgeLevel: string;
  preferences: {
    preferredMode: TransportMode;
    autoAssignGpsBeacon: boolean;
    urgentDispatchEmail: boolean;
    defaultOrigin: string;
    defaultDestination: string;
  };
}

export interface CommissionnaireMessage {
  id: string;
  commissionnaireId: string;
  sender: 'user' | 'commissionnaire' | 'system';
  senderName: string;
  senderRole?: string;
  content: string;
  timestamp: string;
  relatedShipmentId?: string;
  attachments?: {
    name: string;
    type: 'pdf' | 'cmr' | 'bill_of_lading' | 'invoice' | 'customs';
    size?: string;
  }[];
  quoteDetails?: {
    priceEur: number;
    transitDays: number;
    validityUntil: string;
    mode: TransportMode;
    origin?: string;
    destination?: string;
  };
}

export interface Commissionnaire {
  id: string;
  name: string;
  code: string;
  logoBadge: string;
  type: 'Maritime' | 'Aérien' | 'Routier Express' | 'Multimodal & Douane' | 'Ferroviaire';
  contactPerson: string;
  contactTitle: string;
  email: string;
  phone: string;
  connectionStatus: 'connected' | 'edi_active' | 'busy' | 'offline';
  slaOnTimeRate: number;
  activeShipmentsCount: number;
  assignedShipmentIds: string[];
  unreadCount: number;
  lastActivity: string;
  specialization: string;
  rating: number;
  isFavorite?: boolean;
}

export const INITIAL_COMMISSIONNAIRES: Commissionnaire[] = [
  {
    id: 'comm-kuehne',
    name: 'Kuehne+Nagel Ocean Freight',
    code: 'KN-OCEAN',
    logoBadge: 'K+N',
    type: 'Maritime',
    contactPerson: 'Valérie Dupont',
    contactTitle: 'Desk Lead Sea Freight Yantian - Le Havre',
    email: 'valerie.dupont@kuehne-nagel.com',
    phone: '+33 1 41 83 20 10',
    connectionStatus: 'connected',
    slaOnTimeRate: 98.2,
    activeShipmentsCount: 2,
    assignedShipmentIds: ['ATL-8942-FR', 'ATL-1092-ES'],
    unreadCount: 1,
    lastActivity: 'Aujourd\'hui 11:24',
    specialization: 'FCL/LCL Asie-Europe, Dédouanement OEA',
    rating: 4.9,
    isFavorite: true,
  },
  {
    id: 'comm-dhl',
    name: 'DHL Global Forwarding Air',
    code: 'DHL-AIR',
    logoBadge: 'DHL',
    type: 'Aérien',
    contactPerson: 'Marcus Weber',
    contactTitle: 'Senior Operations Manager Air Freight',
    email: 'marcus.weber@dhl.com',
    phone: '+49 69 690 71020',
    connectionStatus: 'edi_active',
    slaOnTimeRate: 99.1,
    activeShipmentsCount: 1,
    assignedShipmentIds: ['ATL-2041-DE'],
    unreadCount: 0,
    lastActivity: 'Hier 18:45',
    specialization: 'Fret Aérien Express, Produits Haute Valeur & Pharma',
    rating: 4.8,
    isFavorite: true,
  },
  {
    id: 'comm-dachser',
    name: 'Dachser European Logistics',
    code: 'DCH-ROAD',
    logoBadge: 'DCH',
    type: 'Routier Express',
    contactPerson: 'Jean-Marc Laval',
    contactTitle: 'Directeur de Compte Fret Routier Europe',
    email: 'jm.laval@dachser.fr',
    phone: '+33 4 72 18 60 00',
    connectionStatus: 'connected',
    slaOnTimeRate: 98.8,
    activeShipmentsCount: 1,
    assignedShipmentIds: ['ATL-5502-CN'],
    unreadCount: 0,
    lastActivity: 'Aujourd\'hui 09:15',
    specialization: 'Groupage Routier Européen & GPS Temp Réel',
    rating: 4.7,
  },
  {
    id: 'comm-bollore',
    name: 'Bolloré Logistics Transit',
    code: 'BOL-MULTI',
    logoBadge: 'BOL',
    type: 'Multimodal & Douane',
    contactPerson: 'Clarisse N\'Diaye',
    contactTitle: 'Responsable Douane & Transit International',
    email: 'c.ndiaye@bollore-logistics.com',
    phone: '+33 1 49 93 30 00',
    connectionStatus: 'busy',
    slaOnTimeRate: 96.5,
    activeShipmentsCount: 1,
    assignedShipmentIds: ['ATL-4401-US'],
    unreadCount: 0,
    lastActivity: 'Hier 14:10',
    specialization: 'Transit Amériques & Réglementation Douanière ITN',
    rating: 4.6,
  },
  {
    id: 'comm-geodis',
    name: 'Geodis Freight Solutions',
    code: 'GEO-FR',
    logoBadge: 'GEO',
    type: 'Routier Express',
    contactPerson: 'Thomas Bernard',
    contactTitle: 'Chargé de Compte Key Accounts',
    email: 'thomas.bernard@geodis.com',
    phone: '+33 1 56 76 20 00',
    connectionStatus: 'connected',
    slaOnTimeRate: 97.9,
    activeShipmentsCount: 0,
    assignedShipmentIds: [],
    unreadCount: 0,
    lastActivity: '12 Octobre 15:30',
    specialization: 'Distribution Nationale & Fret Palettisé Europe',
    rating: 4.8,
  },
];

export const INITIAL_COMMISSIONNAIRE_MESSAGES: Record<string, CommissionnaireMessage[]> = {
  'comm-kuehne': [
    {
      id: 'msg-kn-1',
      commissionnaireId: 'comm-kuehne',
      sender: 'commissionnaire',
      senderName: 'Valérie Dupont (Kuehne+Nagel)',
      senderRole: 'Desk Lead Sea Freight',
      content: 'Bonjour M. Ahomadegbe. Le conteneur CMAU-918237190 pour l\'expédition ATL-8942-FR a passé le contrôle de douane export à Shenzhen Yantian. Le chargement sur le navire est confirmé.',
      timestamp: '04 Oct 2026 à 14:45 UTC',
      relatedShipmentId: 'ATL-8942-FR',
      attachments: [
        { name: 'Bill_of_Lading_ATL8942.pdf', type: 'bill_of_lading', size: '1.2 MB' },
        { name: 'Certificat_Origine_EUR1.pdf', type: 'customs', size: '640 KB' },
      ],
    },
    {
      id: 'msg-kn-2',
      commissionnaireId: 'comm-kuehne',
      sender: 'user',
      senderName: 'Ariel Ahomadegbe',
      senderRole: 'Directeur Logistique & Opérations Globales',
      content: 'Parfait Valérie. Merci pour la réactivité. Avez-vous une visibilité sur l\'escale au canal de Suez ? La balise GPS indique une vitesse de 18.4 nœuds.',
      timestamp: '04 Oct 2026 à 15:10 UTC',
      relatedShipmentId: 'ATL-8942-FR',
    },
    {
      id: 'msg-kn-3',
      commissionnaireId: 'comm-kuehne',
      sender: 'commissionnaire',
      senderName: 'Valérie Dupont (Kuehne+Nagel)',
      senderRole: 'Desk Lead Sea Freight',
      content: 'Absolument Ariel ! Le passage du canal est programmé sans attente. Le slot au terminal de Port-Saïd est garanti. Je vous transmets notre mise à jour télématique dédiée.',
      timestamp: 'Aujourd\'hui à 11:24 UTC',
      relatedShipmentId: 'ATL-8942-FR',
    },
  ],
  'comm-dhl': [
    {
      id: 'msg-dhl-1',
      commissionnaireId: 'comm-dhl',
      sender: 'commissionnaire',
      senderName: 'Marcus Weber (DHL Air)',
      senderRole: 'Senior Operations Manager',
      content: 'Guten Tag Ariel, l\'expédition aérienne ATL-2041-DE (Batteries Lithium-Ion) a été inspectée conformément aux normes IATA DGR. Vol LH8220 réservé pour Francfort.',
      timestamp: 'Hier à 18:45 UTC',
      relatedShipmentId: 'ATL-2041-DE',
      attachments: [
        { name: 'Declaration_Marchandises_Dangereuses_IATA.pdf', type: 'customs', size: '2.1 MB' },
      ],
    },
  ],
  'comm-dachser': [
    {
      id: 'msg-dch-1',
      commissionnaireId: 'comm-dachser',
      sender: 'commissionnaire',
      senderName: 'Jean-Marc Laval (Dachser)',
      senderRole: 'Directeur Fret Routier',
      content: 'Bonjour M. Ahomadegbe, le camion frigorifique pour l\'expédition ATL-5502-CN est positionné sur la plate-forme de Lyon avec la température réglée à +4.2°C.',
      timestamp: 'Aujourd\'hui à 09:15 UTC',
      relatedShipmentId: 'ATL-5502-CN',
      attachments: [
        { name: 'Lettre_de_Voiture_CMR_88321.pdf', type: 'cmr', size: '820 KB' },
      ],
    },
  ],
};

export const CURRENT_USER_PROFILE: UserProfile = {
  id: 'usr-ariel-01',
  fullName: 'Ariel Ahomadegbe',
  email: 'arielahomadegbe@gmail.com',
  phone: '+229 01 96 41 18 01',
  title: 'Directeur Logistique & Opérations Globales',
  department: 'Direction Supply Chain & Douanes',
  companyName: 'Acme Electronics Corp',
  authorizationLimitEur: 500000,
  ordersLaunchedCount: 14,
  avatarInitials: 'AA',
  badgeLevel: 'Signataire Certifié OEA / IATA (Tier 3)',
  preferences: {
    preferredMode: 'sea',
    autoAssignGpsBeacon: true,
    urgentDispatchEmail: true,
    defaultOrigin: 'Port de Shenzhen (Yantian)',
    defaultDestination: 'Entrepôt Central Acme (Cergy)',
  },
};

export interface Tenant {
  id: string;
  name: string;
  industry: string;
  headquarters: string;
  accountManager: string;
  activeRole: string;
  userEmail: string;
  badgeColor: string;
  stats: {
    activeShipments: number;
    onTimeRate: number;
    criticalAlerts: number;
  };
}

export const TENANTS: Tenant[] = [
  {
    id: 'acme-tech',
    name: 'Acme Electronics Corp',
    industry: 'High-Tech & Semi-conducteurs',
    headquarters: 'Paris & Shenzhen',
    accountManager: 'Sophie Vasseur',
    activeRole: 'Directeur Logistique & Supply Chain',
    userEmail: 'arielahomadegbe@gmail.com',
    badgeColor: 'blue',
    stats: {
      activeShipments: 4,
      onTimeRate: 75,
      criticalAlerts: 1,
    },
  },
  {
    id: 'pharmacare',
    name: 'PharmaCare Global SA',
    industry: 'Santé & Produits Pharmaceutiques',
    headquarters: 'Bâle & Lyon',
    accountManager: 'Jean-Marc Dubois',
    activeRole: 'Responsable Chaîne du Froid & Conformité',
    userEmail: 'arielahomadegbe@gmail.com',
    badgeColor: 'emerald',
    stats: {
      activeShipments: 3,
      onTimeRate: 100,
      criticalAlerts: 0,
    },
  },
  {
    id: 'nordic-timber',
    name: 'Nordic Timber & Materials',
    industry: 'Sylviculture & Matériaux Écologiques',
    headquarters: 'Göteborg & Rotterdam',
    accountManager: 'Lars Lindqvist',
    activeRole: 'Coordinateur Export Maritime',
    userEmail: 'arielahomadegbe@gmail.com',
    badgeColor: 'amber',
    stats: {
      activeShipments: 2,
      onTimeRate: 100,
      criticalAlerts: 0,
    },
  },
];

export const INITIAL_SHIPMENTS: Shipment[] = [
  // --- ACME ELECTRONICS CORP ---
  {
    id: 'ATL-8942-FR',
    tenantId: 'acme-tech',
    referenceClient: 'PO-2026-SEMI-089',
    mode: 'sea',
    launchedBy: 'Ariel Ahomadegbe',
    orderCreatedAt: '04 Octobre 2026 14:30 UTC',
    orderValueEur: 285000,
    carrier: {
      name: 'CMA CGM',
      vesselOrFlight: 'CMA CGM Palais Royal (IMO 9839179)',
      bookingRef: 'CMAU-918237190',
    },
    origin: {
      name: 'Port de Shenzhen (Yantian)',
      code: 'CNSZX',
      country: 'Chine',
      departureDate: '04 Octobre 2026 16:00 UTC',
      coordinates: [22.576, 114.275],
    },
    destination: {
      name: 'Entrepôt Central Acme (Cergy)',
      code: 'FRCER',
      country: 'France',
      coordinates: [49.036, 2.078],
    },
    currentLocation: {
      name: 'Océan Indien / Détroit de Malacca (en mer)',
      coordinates: [5.95, 95.2],
      updatedAt: '13 Octobre 2026 18:30 UTC',
    },
    status: 'in_transit',
    statusLabel: 'En transit maritime régulier',
    initialEta: '24 Octobre 2026 14:00',
    estimatedEta: '24 Octobre 2026 14:00',
    delayHours: 0,
    alertSeverity: 'none',
    cargoDetails: {
      type: 'Composants semi-conducteurs & microcontrôleurs',
      quantity: '1x Conteneur 40ft High Cube',
      weightKg: 18450,
      volumeM3: 67.5,
      containerNumber: 'TGHU-772190-4',
      temperatureRange: '15°C - 25°C (Ambiant contrôlé)',
      currentTemp: '20.4°C',
      specialHandling: 'Antistatique & Étanche aux embruns salins',
    },
    milestones: [
      {
        id: 'm1',
        label: 'Prise en charge usine & empotage',
        location: 'Shenzhen Hub Logistics',
        timestamp: '02 Oct 2026 - 08:30',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Dédouanement export & chargement à quai',
        location: 'Port de Yantian (Quai 4)',
        timestamp: '04 Oct 2026 - 16:00',
        completed: true,
      },
      {
        id: 'm3',
        label: 'Navigation Océan Indien (Cap de Bonne-Espérance)',
        location: 'Océan Indien - En route',
        timestamp: '13 Oct 2026 - En cours',
        completed: false,
        current: true,
        details: 'Vitesse de croisière 18.2 nœuds. Conditions météo favorables.',
      },
      {
        id: 'm4',
        label: 'Accostage et déchargement portuaire',
        location: 'Port 2000, Le Havre (France)',
        timestamp: '22 Oct 2026 - 06:00 (Prévu)',
        completed: false,
      },
      {
        id: 'm5',
        label: 'Dédouanement import & traction routière',
        location: 'Terminal Le Havre -> Cergy',
        timestamp: '23 Oct 2026 - 11:00 (Prévu)',
        completed: false,
      },
      {
        id: 'm6',
        label: 'Livraison finale & émargement CMR',
        location: 'Entrepôt Central Acme, Cergy-Pontoise',
        timestamp: '24 Oct 2026 - 14:00 (ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'SAT-AIS-CMAU-9182',
      deviceModel: 'Inmarsat-C Dual GNSS / FleetBroadband 250',
      latitude: 5.95,
      longitude: 95.2,
      dmsFormat: '05°57\'00"N, 95°12\'00"E',
      heading: 114,
      headingCardinal: 'ESE (114°)',
      speed: '18.2 kts',
      signalStrength: 96,
      constellation: 'Iridium SBD',
      batteryLevel: 94,
      lastPingTime: '13 Octobre 2026 20:30 UTC (Il y a 4 min)',
      geofenceStatus: 'Conforme au couloir',
      accuracyMeters: 3.2,
    },
  },
  {
    id: 'ATL-2041-DE',
    tenantId: 'acme-tech',
    referenceClient: 'PO-2026-BAT-742',
    mode: 'air',
    launchedBy: 'Ariel Ahomadegbe',
    orderCreatedAt: '12 Octobre 2026 17:15 UTC',
    orderValueEur: 195000,
    carrier: {
      name: 'Lufthansa Cargo',
      vesselOrFlight: 'Vol LH-8401 (Boeing 777F)',
      bookingRef: '020-94182041',
    },
    origin: {
      name: 'Aéroport Taoyuan (Taipei)',
      code: 'TPE',
      country: 'Taïwan',
      departureDate: '12 Octobre 2026 19:00 UTC',
      coordinates: [25.077, 121.232],
    },
    destination: {
      name: 'Hub Logistique Acme Europe (Francfort)',
      code: 'DEFRA',
      country: 'Allemagne',
      coordinates: [50.033, 8.57],
    },
    currentLocation: {
      name: 'Terminal Fret Taoyuan (TPE Cargo Zone B)',
      coordinates: [25.077, 121.232],
      updatedAt: '13 Octobre 2026 19:45 UTC',
    },
    status: 'delayed',
    statusLabel: 'Retard critique - Documentation & Congestion Typhon',
    initialEta: '14 Octobre 2026 09:00',
    estimatedEta: '16 Octobre 2026 18:00',
    delayHours: 57,
    alertSeverity: 'critical',
    alertReason:
      'Blocage temporaire documentation douanière IATA UN38.3 & congestion aéroportuaire à Taipei TPE suite au typhon Malakas.',
    cargoDetails: {
      type: 'Modules batteries Lithium-Ion Classe 9 ADR/IATA',
      quantity: '8 Palettes sécurisées',
      weightKg: 4200,
      containerNumber: 'PMC-89102-LH',
      temperatureRange: '18°C - 24°C',
      currentTemp: '21.0°C',
      specialHandling: 'Matières dangereuses DGR Classe 9 - Certificat UN38.3 requis',
    },
    contingencyPlans: [
      {
        id: 'plan-air-tk',
        title: 'Bascule sur vol charter Turkish Cargo TK-6429 via Istanbul',
        description:
          'Réallocation immédiate des 8 palettes sur le vol cargo de secours partant de Taipei ce soir à 23h45.',
        impact: 'Gain estimé de 28 heures sur la nouvelle ETA.',
        status: 'suggested',
        actionType: 'reroute',
      },
      {
        id: 'plan-customs-fast',
        title: 'Procédure Dédouanement Express en Ligne (DEL) à Francfort',
        description:
          'Télétransmission anticipée du certificat UN38.3 mis à jour auprès des douanes de Francfort dès le décollage.',
        impact: 'Levée immédiate du blocage documentaire sans inspection physique.',
        status: 'suggested',
        actionType: 'customs_fast_track',
      },
      {
        id: 'plan-road-priority',
        title: 'Navette routière dédiée Francfort -> Site final avec double chauffeur',
        description:
          'Remplacement de la ligne groupage par un camion dédié avec double équipage pour livraison non-stop.',
        impact: 'Récupération de 6 heures supplémentaires.',
        status: 'suggested',
        actionType: 'carrier_switch',
      },
    ],
    milestones: [
      {
        id: 'm1',
        label: 'Conditionnement & Contrôle Classe 9 DGR',
        location: 'Taipei Hsinchu Science Park',
        timestamp: '11 Oct 2026 - 14:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Arrivée Hub Fret Aérien Taipei TPE',
        location: 'Aéroport International de Taoyuan',
        timestamp: '12 Oct 2026 - 18:00',
        completed: true,
      },
      {
        id: 'm3',
        label: 'Alerte : Rétention douanière IATA & Vol annulé pour typhon',
        location: 'Terminal Fret Taoyuan (TPE Cargo)',
        timestamp: '13 Oct 2026 - 04:30',
        completed: false,
        current: true,
        details: 'En attente validation télématique UN38.3 et reprogrammation de vol.',
      },
      {
        id: 'm4',
        label: 'Embarquement vol charter de substitution',
        location: 'Taipei TPE -> Istanbul IST -> Francfort FRA',
        timestamp: '13 Oct 2026 - 23:45 (Estimé)',
        completed: false,
      },
      {
        id: 'm5',
        label: 'Arrivée et dédouanement prioritaire Francfort',
        location: 'Aéroport de Francfort (FRA Cargo City Süd)',
        timestamp: '15 Oct 2026 - 14:00 (Estimé)',
        completed: false,
      },
      {
        id: 'm6',
        label: 'Livraison finale Hub Europe',
        location: 'Hub Logistique Acme Europe, Francfort',
        timestamp: '16 Oct 2026 - 18:00 (Nouvelle ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'ADS-B-LH8401-TPE',
      deviceModel: 'Honeywell Transpondeur ADS-B Mode S + GPS GNSS L1/L5',
      latitude: 25.077,
      longitude: 121.232,
      dmsFormat: '25°04\'37"N, 121°13\'55"E',
      heading: 0,
      headingCardinal: 'Sol / Stationné (0°)',
      speed: '0 km/h (Parking Cargo TPE)',
      signalStrength: 98,
      constellation: 'GPS + Galileo',
      batteryLevel: 100,
      lastPingTime: '13 Octobre 2026 20:32 UTC (Il y a 2 min)',
      geofenceStatus: 'Zone sous douane',
      accuracyMeters: 1.8,
    },
  },
  {
    id: 'ATL-4491-NL',
    tenantId: 'acme-tech',
    referenceClient: 'PO-2026-DISP-302',
    mode: 'road',
    carrier: {
      name: 'Girteka Logistics',
      vesselOrFlight: 'Camion Euro 6 (Immat: 3-BKV-892)',
      bookingRef: 'GIR-904123',
    },
    origin: {
      name: 'Port d’Anvers (Hub Deurganck)',
      code: 'BEANR',
      country: 'Belgique',
      departureDate: '13 Octobre 2026 06:00 UTC',
      coordinates: [51.285, 4.28],
    },
    destination: {
      name: 'Plateforme Logistique Régionale (Lyon)',
      code: 'FRLYS',
      country: 'France',
      coordinates: [45.72, 4.96],
    },
    currentLocation: {
      name: 'Autoroute A6 - Hauteur de Beaune',
      coordinates: [47.026, 4.84],
      updatedAt: '13 Octobre 2026 19:15 UTC',
    },
    status: 'out_for_delivery',
    statusLabel: 'En cours d’acheminement final',
    initialEta: '14 Octobre 2026 08:30',
    estimatedEta: '14 Octobre 2026 08:30',
    delayHours: 0,
    alertSeverity: 'none',
    cargoDetails: {
      type: 'Écrans tactiles industriels & capteurs optiques',
      quantity: '26 Palettes Euro',
      weightKg: 9150,
      temperatureRange: 'Ambiant sec',
      specialHandling: 'Fragile - Pas de gerbage',
    },
    milestones: [
      {
        id: 'm1',
        label: 'Enlèvement Entrepôt sous douane Anvers',
        location: 'Anvers Port Logistics Center',
        timestamp: '13 Oct 2026 - 06:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Passage frontière Franco-Belge (A1)',
        location: 'Frontière Rekkem / Tourcoing',
        timestamp: '13 Oct 2026 - 09:45',
        completed: true,
      },
      {
        id: 'm3',
        label: 'Relais chauffeur & contrôle tachygraphe',
        location: 'Aire de repos Beaune-Tailly (A6)',
        timestamp: '13 Oct 2026 - 19:00',
        completed: false,
        current: true,
        details: 'Chauffeur 2 en rotation. Véhicule en route vers Lyon.',
      },
      {
        id: 'm4',
        label: 'Livraison finale & déchargement quai',
        location: 'Plateforme Logistique Saint-Priest, Lyon',
        timestamp: '14 Oct 2026 - 08:30 (ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'TEL-FMC650-EUR6-892',
      deviceModel: 'Teltonika FMC650 CAN/GNSS + 4G/LTE Cat-M1',
      latitude: 47.026,
      longitude: 4.84,
      dmsFormat: '47°01\'34"N, 04°50\'24"E',
      heading: 178,
      headingCardinal: 'Sud (178°)',
      speed: '84 km/h',
      signalStrength: 94,
      constellation: 'GPS L1/L5',
      batteryLevel: 100,
      lastPingTime: '13 Octobre 2026 20:33 UTC (Temps réel)',
      geofenceStatus: 'Conforme au couloir',
      accuracyMeters: 1.2,
    },
  },
  {
    id: 'ATL-7108-US',
    tenantId: 'acme-tech',
    referenceClient: 'PO-2026-CHIP-990',
    mode: 'sea',
    carrier: {
      name: 'Maersk Line',
      vesselOrFlight: 'Maersk Mc-Kinney Moller (IMO 9619907)',
      bookingRef: 'MSKU-48190320',
    },
    origin: {
      name: 'Port de New York / New Jersey (Maher)',
      code: 'USNYC',
      country: 'États-Unis',
      departureDate: '07 Octobre 2026 12:00 UTC',
      coordinates: [40.67, -74.15],
    },
    destination: {
      name: 'Port de Marseille-Fos (2XL)',
      code: 'FRMRS',
      country: 'France',
      coordinates: [43.43, 4.9],
    },
    currentLocation: {
      name: 'Atlantique Nord (Lat 38.4°N, Lon 28.1°W - près des Açores)',
      coordinates: [38.4, -28.1],
      updatedAt: '13 Octobre 2026 17:00 UTC',
    },
    status: 'in_transit',
    statusLabel: 'En transit - Retard modéré (+12h météo)',
    initialEta: '20 Octobre 2026 06:00',
    estimatedEta: '20 Octobre 2026 18:00',
    delayHours: 12,
    alertSeverity: 'warning',
    alertReason: 'Vagues de houle Atlantique nécessitant une réduction de vitesse de 2.5 nœuds pour sécurité des pontées.',
    cargoDetails: {
      type: 'Serveurs racks & unités d’alimentation redondantes',
      quantity: '2x Conteneurs 20ft Dry',
      weightKg: 24300,
      containerNumber: 'MSKU-821944-1 / MSKU-821945-7',
      specialHandling: 'Capteurs de choc 3 axes connectés IoT',
    },
    contingencyPlans: [
      {
        id: 'plan-fos-express',
        title: 'Créneau prioritaire de déchargement terminal Fos 2XL',
        description: 'Pré-réservation du créneau grue portique pour déchargement dès la mise à quai.',
        impact: 'Permet de rattraper 8h sur le temps d’attente rade.',
        status: 'approved',
        actionType: 'reroute',
      },
    ],
    milestones: [
      {
        id: 'm1',
        label: 'Embarquement terminal Port Newark',
        location: 'New Jersey, USA',
        timestamp: '07 Oct 2026 - 12:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Traversée transatlantique',
        location: 'Atlantique Nord',
        timestamp: '13 Oct 2026 - En cours',
        completed: false,
        current: true,
        details: 'Passage au large des Açores. Vitesse actuelle 15.8 nœuds.',
      },
      {
        id: 'm3',
        label: 'Franchissement Détroit de Gibraltar',
        location: 'Détroit de Gibraltar',
        timestamp: '18 Oct 2026 - 02:00 (Prévu)',
        completed: false,
      },
      {
        id: 'm4',
        label: 'Arrivée à quai Marseille-Fos',
        location: 'Bassin Ouest Fos 2XL',
        timestamp: '20 Oct 2026 - 18:00 (ETA révisée)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'MSK-RCM-IOT-4819',
      deviceModel: 'Maersk Remote Container Management (RCM) Dual-Sat',
      latitude: 38.4,
      longitude: -28.1,
      dmsFormat: '38°24\'00"N, 28°06\'00"W',
      heading: 88,
      headingCardinal: 'Est (88°)',
      speed: '15.8 kts',
      signalStrength: 88,
      constellation: 'Iridium SBD',
      batteryLevel: 87,
      lastPingTime: '13 Octobre 2026 20:25 UTC (Il y a 9 min)',
      geofenceStatus: 'Conforme au couloir',
      accuracyMeters: 4.1,
    },
  },

  // --- PHARMACARE GLOBAL SA (ISOLATED TENANT) ---
  {
    id: 'PHA-9921-CH',
    tenantId: 'pharmacare',
    referenceClient: 'MED-2026-BIO-101',
    mode: 'air',
    carrier: {
      name: 'Swiss WorldCargo',
      vesselOrFlight: 'Vol LX-52 (Airbus A330-300)',
      bookingRef: '724-81920019',
    },
    origin: {
      name: 'Aéroport EuroAirport Bâle-Mulhouse',
      code: 'BSL',
      country: 'Suisse',
      departureDate: '13 Octobre 2026 13:30 UTC',
      coordinates: [47.59, 7.53],
    },
    destination: {
      name: 'Centre Biomédical de Cambridge (Boston)',
      code: 'USCAM',
      country: 'États-Unis',
      coordinates: [42.36, -71.09],
    },
    currentLocation: {
      name: 'En vol au-dessus de l’Atlantique Nord (FL360)',
      coordinates: [52.1, -35.4],
      updatedAt: '13 Octobre 2026 19:30 UTC',
    },
    status: 'in_transit',
    statusLabel: 'En vol régulier - Chaîne du froid 100% conforme',
    initialEta: '14 Octobre 2026 02:30',
    estimatedEta: '14 Octobre 2026 02:30',
    delayHours: 0,
    alertSeverity: 'none',
    cargoDetails: {
      type: 'Vaccins pédiatriques & biomédicaments thermosensibles',
      quantity: '4 Conteneurs Envirotainer e2 RKN',
      weightKg: 2800,
      containerNumber: 'RKN-66290-LX',
      temperatureRange: '+2°C à +8°C',
      currentTemp: '+4.1°C',
      specialHandling: 'GDP Pharma Certified - Enregistreur de données T-Logger temps réel',
    },
    milestones: [
      {
        id: 'm1',
        label: 'Prise en charge Hub Pharma Bâle',
        location: 'Bâle EuroAirport Cargo',
        timestamp: '13 Oct 2026 - 10:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Décollage Vol LX-52',
        location: 'EuroAirport Piste 15',
        timestamp: '13 Oct 2026 - 13:30',
        completed: true,
      },
      {
        id: 'm3',
        label: 'Vol transatlantique en cours',
        location: 'Atlantique Nord FL360',
        timestamp: '13 Oct 2026 - En vol',
        completed: false,
        current: true,
        details: 'Température conteneur stable à +4.1°C. Batterie Envirotainer à 96%.',
      },
      {
        id: 'm4',
        label: 'Atterrissage Boston Logan (BOS)',
        location: 'Boston Logan International Airport',
        timestamp: '13 Oct 2026 - 22:45 UTC (Prévu)',
        completed: false,
      },
      {
        id: 'm5',
        label: 'Livraison finale en camion frigorifique dédié',
        location: 'Centre Biomédical de Cambridge (MA)',
        timestamp: '14 Oct 2026 - 02:30 UTC (ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'ENV-RKN-GPS-662',
      deviceModel: 'Envirotainer e2 Multi-Sensor GNSS + Temp DataLogger',
      latitude: 52.1,
      longitude: -35.4,
      dmsFormat: '52°06\'00"N, 35°24\'00"W',
      heading: 260,
      headingCardinal: 'Ouest (260°)',
      speed: '890 km/h (Vitesse Sol)',
      altitudeMeters: 10970,
      signalStrength: 99,
      constellation: 'ADS-B Satellite',
      batteryLevel: 96,
      lastPingTime: '13 Octobre 2026 20:31 UTC (Il y a 3 min)',
      geofenceStatus: 'Conforme au couloir',
      accuracyMeters: 2.1,
    },
  },
  {
    id: 'PHA-3304-JP',
    tenantId: 'pharmacare',
    referenceClient: 'MED-2026-API-440',
    mode: 'sea',
    carrier: {
      name: 'Ocean Network Express (ONE)',
      vesselOrFlight: 'ONE Apus (IMO 9806079)',
      bookingRef: 'ONEY-7821033',
    },
    origin: {
      name: 'Port du Havre',
      code: 'FRLEH',
      country: 'France',
      departureDate: '28 Septembre 2026 18:00 UTC',
      coordinates: [49.48, 0.11],
    },
    destination: {
      name: 'Port de Yokohama',
      code: 'JPYOK',
      country: 'Japon',
      coordinates: [35.44, 139.64],
    },
    currentLocation: {
      name: 'Mer d’Arabie / Océan Indien',
      coordinates: [14.2, 62.8],
      updatedAt: '13 Octobre 2026 14:00 UTC',
    },
    status: 'in_transit',
    statusLabel: 'En transit - Surveillance reefer active',
    initialEta: '04 Novembre 2026 09:00',
    estimatedEta: '04 Novembre 2026 09:00',
    delayHours: 0,
    alertSeverity: 'low',
    alertReason: 'Micro-fluctuation de tension électrique résolue par l’ingénieur de bord. Température restée sous le seuil maximal.',
    cargoDetails: {
      type: 'Principes actifs purs (API) lyophilisés',
      quantity: '1x Conteneur Reefer 40ft',
      weightKg: 14200,
      containerNumber: 'ONER-991204-8',
      temperatureRange: '-20°C (+/- 2°C)',
      currentTemp: '-19.8°C',
    },
    milestones: [
      {
        id: 'm1',
        label: 'Embarquement Le Havre Quai de Bougainville',
        location: 'Le Havre, France',
        timestamp: '28 Sep 2026 - 18:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Traversée Méditerranée & Canal de Suez',
        location: 'Port Saïd / Suez',
        timestamp: '05 Oct 2026 - 11:00',
        completed: true,
      },
      {
        id: 'm3',
        label: 'Transit Océan Indien vers Singapour',
        location: 'Mer d’Arabie',
        timestamp: '13 Oct 2026 - En cours',
        completed: false,
        current: true,
      },
      {
        id: 'm4',
        label: 'Escale technique Singapour PSA',
        location: 'Singapour',
        timestamp: '22 Oct 2026 - Prévu',
        completed: false,
      },
      {
        id: 'm5',
        label: 'Arrivée Yokohama et déchargement',
        location: 'Port de Yokohama, Japon',
        timestamp: '04 Nov 2026 - 09:00 (ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'ONE-REEF-SAT-9912',
      deviceModel: 'ONE Reefer Cold-Track AIS / Inmarsat-C',
      latitude: 14.2,
      longitude: 62.8,
      dmsFormat: '14°12\'00"N, 62°48\'00"E',
      heading: 98,
      headingCardinal: 'Est (98°)',
      speed: '17.1 kts',
      signalStrength: 91,
      constellation: 'Iridium SBD',
      batteryLevel: 98,
      lastPingTime: '13 Octobre 2026 20:28 UTC (Il y a 6 min)',
      geofenceStatus: 'Conforme au couloir',
      accuracyMeters: 3.5,
    },
  },

  // --- NORDIC TIMBER & MATERIALS (ISOLATED TENANT) ---
  {
    id: 'NOR-5520-SE',
    tenantId: 'nordic-timber',
    referenceClient: 'WOOD-2026-FSC-991',
    mode: 'sea',
    carrier: {
      name: 'Wallenius Wilhelmsen',
      vesselOrFlight: 'Tonsberg (IMO 9515383)',
      bookingRef: 'WW-4491028',
    },
    origin: {
      name: 'Port de Göteborg',
      code: 'SEGOT',
      country: 'Suède',
      departureDate: '14 Octobre 2026 08:00 UTC',
      coordinates: [57.7, 11.96],
    },
    destination: {
      name: 'Port de Tanger Med',
      code: 'MAPTM',
      country: 'Maroc',
      coordinates: [35.89, -5.5],
    },
    currentLocation: {
      name: 'Terminal Bois Göteborg (Quai Älvsborg)',
      coordinates: [57.7, 11.96],
      updatedAt: '13 Octobre 2026 16:30 UTC',
    },
    status: 'loading',
    statusLabel: 'En cours de chargement à quai',
    initialEta: '27 Octobre 2026 11:00',
    estimatedEta: '27 Octobre 2026 11:00',
    delayHours: 0,
    alertSeverity: 'none',
    cargoDetails: {
      type: 'Poutres lamellé-collé certifiées FSC & Épicéa scandinave',
      quantity: '3 500 m³ en vrac arrimé',
      weightKg: 1750000,
      specialHandling: 'Bâchage haute résistance contre l’humidité marine',
    },
    milestones: [
      {
        id: 'm1',
        label: 'Arrivée par train des scieries du Värmland',
        location: 'Göteborg Rail Hub',
        timestamp: '12 Oct 2026 - 15:00',
        completed: true,
      },
      {
        id: 'm2',
        label: 'Chargement à bord du navire',
        location: 'Quai Älvsborg, Göteborg',
        timestamp: '13 Oct 2026 - En cours',
        completed: false,
        current: true,
      },
      {
        id: 'm3',
        label: 'Appareillage et navigation Mer du Nord',
        location: 'Göteborg -> Skagerrak',
        timestamp: '14 Oct 2026 - 08:00 (Prévu)',
        completed: false,
      },
      {
        id: 'm4',
        label: 'Arrivée et déchargement Tanger Med',
        location: 'Tanger Med Terminal Vrac, Maroc',
        timestamp: '27 Oct 2026 - 11:00 (ETA)',
        completed: false,
      },
    ],
    gpsTelematics: {
      deviceId: 'WW-BULK-SAT-4491',
      deviceModel: 'Wallenius Wilhelmsen Vessel Transponder Class A AIS',
      latitude: 57.7,
      longitude: 11.96,
      dmsFormat: '57°42\'00"N, 11°57\'36"E',
      heading: 245,
      headingCardinal: 'WSW (245° - À quai)',
      speed: '0 kts (À quai)',
      signalStrength: 97,
      constellation: 'GPS + Galileo',
      batteryLevel: 100,
      lastPingTime: '13 Octobre 2026 20:20 UTC (Il y a 14 min)',
      geofenceStatus: 'Approche portuaire',
      accuracyMeters: 1.5,
    },
  },
];

export interface AlertNotificationSettings {
  emailRecipient: string;
  secondaryEmails: string[];
  enabled: boolean;
  notifyOnCriticalDelay: boolean;
  notifyOnColdChainBreach: boolean;
  notifyOnCustomsHold: boolean;
  notifyOnGeofenceDeviation: boolean;
  notifyOnContingencyPlanProposed: boolean;
  frequency: 'instant' | 'hourly_digest';
  includeMilestonesSummary: boolean;
}

export interface DispatchedAlertEmail {
  id: string;
  timestamp: string;
  recipient: string;
  shipmentId: string;
  alertType: string;
  subject: string;
  status: 'sent' | 'delivered';
  deliveryChannel?: 'gmail_live' | 'simulated';
  gmailMessageId?: string;
}

export const DEFAULT_ALERT_SETTINGS: Record<string, AlertNotificationSettings> = {
  'acme-tech': {
    emailRecipient: 'arielahomadegbe@gmail.com',
    secondaryEmails: ['logistique-astreinte@acme-electronics.com'],
    enabled: true,
    notifyOnCriticalDelay: true,
    notifyOnColdChainBreach: false,
    notifyOnCustomsHold: true,
    notifyOnGeofenceDeviation: true,
    notifyOnContingencyPlanProposed: true,
    frequency: 'instant',
    includeMilestonesSummary: true,
  },
  pharmacare: {
    emailRecipient: 'arielahomadegbe@gmail.com',
    secondaryEmails: ['coldchain-qa@pharmacare-global.com'],
    enabled: true,
    notifyOnCriticalDelay: true,
    notifyOnColdChainBreach: true,
    notifyOnCustomsHold: true,
    notifyOnGeofenceDeviation: false,
    notifyOnContingencyPlanProposed: true,
    frequency: 'instant',
    includeMilestonesSummary: true,
  },
  'nordic-timber': {
    emailRecipient: 'arielahomadegbe@gmail.com',
    secondaryEmails: ['shipping@nordic-timber.se'],
    enabled: true,
    notifyOnCriticalDelay: true,
    notifyOnColdChainBreach: false,
    notifyOnCustomsHold: false,
    notifyOnGeofenceDeviation: true,
    notifyOnContingencyPlanProposed: true,
    frequency: 'hourly_digest',
    includeMilestonesSummary: true,
  },
};

export const INITIAL_DISPATCHED_EMAILS: DispatchedAlertEmail[] = [
  {
    id: 'mail-01',
    timestamp: '13 Octobre 2026 19:48 UTC',
    recipient: 'arielahomadegbe@gmail.com',
    shipmentId: 'ATL-2041-DE',
    alertType: 'Retard Critique (+57h)',
    subject: '[ALERTE SUPPLY CHAIN] Retard critique détecté sur le fret ATL-2041-DE (Taipei -> Francfort)',
    status: 'delivered',
  },
];

export interface WhatsAppMessage {
  id: string;
  sender: 'user' | 'contact';
  senderName: string;
  phoneNumber: string;
  content: string;
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read';
  relatedShipmentId?: string;
  isCallLog?: boolean;
}

