export type ContinentId = 'all' | 'africa' | 'asia' | 'americas' | 'europe' | 'oceania';
export type HubCategory = 'port' | 'airport' | 'boarding';

export interface LogisticsHub {
  id: string;
  name: string;
  code: string; // UN/LOCODE or IATA
  country: string;
  continent: Exclude<ContinentId, 'all'>;
  category: HubCategory;
  coordinates: [number, number]; // [lat, lng]
  capacityLabel: string;
  keyServices: string[];
  networkRoutes: string[];
  details: string;
}

export interface NetworkRoute {
  id: string;
  name: string;
  mode: 'maritime' | 'air';
  color: string;
  continents: Exclude<ContinentId, 'all'>[];
  transitDays: string;
  description: string;
  path: [number, number][]; // [lat, lng][]
}

export const CONTINENT_VIEWS: Record<
  ContinentId,
  { label: string; center: { lat: number; lng: number }; zoom: number }
> = {
  all: { label: 'Monde entier', center: { lat: 16, lng: 18 }, zoom: 2 },
  africa: { label: 'Afrique', center: { lat: 3.5, lng: 18.0 }, zoom: 3 },
  europe: { label: 'Europe', center: { lat: 48.5, lng: 9.0 }, zoom: 4 },
  asia: { label: 'Asie', center: { lat: 21.0, lng: 102.0 }, zoom: 3 },
  americas: { label: 'Amérique', center: { lat: 12.0, lng: -78.0 }, zoom: 3 },
  oceania: { label: 'Océanie', center: { lat: -25.0, lng: 148.0 }, zoom: 4 },
};

export const GLOBAL_LOGISTICS_HUBS: LogisticsHub[] = [
  // ===================== AFRIQUE =====================
  {
    id: 'af-port-cotonou',
    name: 'Port Autonome de Cotonou',
    code: 'BJCOT',
    country: 'Bénin',
    continent: 'africa',
    category: 'port',
    coordinates: [6.349, 2.429],
    capacityLabel: 'Hub Golfe de Guinée · Corridor Niger/Burkina',
    keyServices: ['Conteneurs FCL/LCL', 'Ro-Ro', 'BESC / ECTN', 'Transit Hinterland'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Asie ↔ Cap & Afrique'],
    details: 'Port stratégique d’Afrique de l’Ouest desservant le Bénin et les pays enclavés de l’UEMOA.',
  },
  {
    id: 'af-board-cotonou',
    name: 'Bénin Terminal — Quai Conteneurs Cotonou',
    code: 'BJCOT-T1',
    country: 'Bénin',
    continent: 'africa',
    category: 'boarding',
    coordinates: [6.345, 2.435],
    capacityLabel: 'Point d’embarquement FCL · Tirant d’eau 15m',
    keyServices: ['Empotage certifié SOLAS VGM', 'Portiques STS', 'Zone sous douane'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest'],
    details: 'Point d’embarquement conteneurs et zone de chargement export/import au Port de Cotonou.',
  },
  {
    id: 'af-air-cotonou',
    name: 'Aéroport International Cardinal Bernardin Gantin',
    code: 'COO',
    country: 'Bénin',
    continent: 'africa',
    category: 'airport',
    coordinates: [6.357, 2.384],
    capacityLabel: 'Fret Aérien Express & Pharma',
    keyServices: ['Fret IATA DGR', 'Chambre froide', 'Dédouanement express'],
    networkRoutes: ['Europe ↔ Afrique (Cargo Aérien)'],
    details: 'Plateforme aéroportuaire internationale de Cotonou pour fret urgent et pièces critiques.',
  },
  {
    id: 'af-port-tangermed',
    name: 'Port de Tanger Med',
    code: 'MAPTM',
    country: 'Maroc',
    continent: 'africa',
    category: 'port',
    coordinates: [35.891, -5.502],
    capacityLabel: '9M+ EVP/an · 1er port d’Afrique',
    keyServices: ['Transbordement Détroit Gibraltar', 'Ro-Ro', 'Zone Franche Logistique'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Asie ↔ Europe (Suez)', 'Atlantique Sud'],
    details: 'Méga-hub de transbordement reliant plus de 180 ports mondiaux à l’entrée de la Méditerranée.',
  },
  {
    id: 'af-board-tangermed',
    name: 'Terminal à Conteneurs TC1/TC4 Tanger Med',
    code: 'MAPTM-TC4',
    country: 'Maroc',
    continent: 'africa',
    category: 'boarding',
    coordinates: [35.896, -5.493],
    capacityLabel: 'Embarquement navires ULCV 24 000 EVP',
    keyServices: ['Quai eau profonde 18m', 'Embarquement direct feeder Afrique'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest'],
    details: 'Point d’embarquement et de transbordement conteneurisé haute cadence.',
  },
  {
    id: 'af-port-abidjan',
    name: 'Port Autonome d’Abidjan',
    code: 'CIABJ',
    country: 'Côte d’Ivoire',
    continent: 'africa',
    category: 'port',
    coordinates: [5.286, -4.013],
    capacityLabel: 'Terminal TC2 · Hub CEDEAO',
    keyServices: ['Conteneurs Reefer', 'Cacao/Agro NIMP-15', 'Transbordement'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Asie ↔ Cap & Afrique'],
    details: 'Poumon maritime de la Côte d’Ivoire et hub majeur de la côte ouest-africaine.',
  },
  {
    id: 'af-port-lome',
    name: 'Port Autonome de Lomé',
    code: 'TGLFW',
    country: 'Togo',
    continent: 'africa',
    category: 'port',
    coordinates: [6.137, 1.284],
    capacityLabel: 'Port en eau profonde 16,6m · Hub LCT',
    keyServices: ['Transbordement MSC/TIL', 'Corridor Sahel'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest'],
    details: 'Seul port naturel en eau profonde de la sous-région capable d’accueillir des porte-conteneurs de 3e génération.',
  },
  {
    id: 'af-port-lagos',
    name: 'Port de Lagos (Apapa & Lekki Deep Sea)',
    code: 'NGLOS',
    country: 'Nigeria',
    continent: 'africa',
    category: 'port',
    coordinates: [6.443, 3.368],
    capacityLabel: 'Plus grand marché Afrique de l’Ouest',
    keyServices: ['FCL/LCL', 'Vrac industriel', 'Terminal Lekki eau profonde'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Asie ↔ Cap & Afrique'],
    details: 'Complexe portuaire majeur desservant le Nigeria et le Golfe de Guinée.',
  },
  {
    id: 'af-port-dakar',
    name: 'Port Autonome de Dakar',
    code: 'SNDKR',
    country: 'Sénégal',
    continent: 'africa',
    category: 'port',
    coordinates: [14.682, -17.428],
    capacityLabel: 'Porte d’entrée Atlantique Ouest-Africaine',
    keyServices: ['Ro-Ro', 'Conteneurs', 'Corridor Mali'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Atlantique Sud'],
    details: 'Escale stratégique à la pointe ouest de l’Afrique sur les routes Europe et Amérique du Sud.',
  },
  {
    id: 'af-port-durban',
    name: 'Port de Durban',
    code: 'ZADUR',
    country: 'Afrique du Sud',
    continent: 'africa',
    category: 'port',
    coordinates: [-29.873, 31.028],
    capacityLabel: '2,9M EVP/an · Hub Afrique Australe',
    keyServices: ['Conteneurs', 'Automobile Ro-Ro', 'Route Cap de Bonne-Espérance'],
    networkRoutes: ['Asie ↔ Cap & Afrique', 'Europe ↔ Afrique de l’Ouest'],
    details: 'Principal terminal à conteneurs d’Afrique australe sur la route du Cap.',
  },
  {
    id: 'af-port-mombasa',
    name: 'Port de Mombasa',
    code: 'KEMBA',
    country: 'Kenya',
    continent: 'africa',
    category: 'port',
    coordinates: [-4.054, 39.654],
    capacityLabel: 'Hub Océan Indien · Corridor Afrique de l’Est',
    keyServices: ['Conteneurs Kilindini', 'Rail SGR vers Nairobi/Ouganda'],
    networkRoutes: ['Asie ↔ Cap & Afrique', 'Golfe Persique ↔ Afrique de l’Est'],
    details: 'Porte maritime principale de l’Afrique de l’Est vers le Kenya, l’Ouganda et le Rwanda.',
  },
  {
    id: 'af-port-suez',
    name: 'Port-Saïd Est / Canal de Suez',
    code: 'EGPSD',
    country: 'Égypte',
    continent: 'africa',
    category: 'port',
    coordinates: [31.246, 32.339],
    capacityLabel: 'Point névralgique 12% du commerce mondial',
    keyServices: ['Transbordement Suez SCCT', 'Transit Canal de Suez'],
    networkRoutes: ['Asie ↔ Europe (Suez)'],
    details: 'Verrou stratégique reliant la Mer Rouge à la Méditerranée.',
  },
  {
    id: 'af-board-djibouti',
    name: 'Terminal Doraleh — Point d’Embarquement Mer Rouge',
    code: 'DJJIB-DCT',
    country: 'Djibouti',
    continent: 'africa',
    category: 'boarding',
    coordinates: [11.599, 43.095],
    capacityLabel: 'Bab el-Mandeb · Rail vers Addis-Abeba',
    keyServices: ['Embarquement FCL', 'Zone Franche DIFTZ', 'Transbordement Mer Rouge'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Golfe Persique ↔ Afrique de l’Est'],
    details: 'Point d’embarquement multimodal à l’entrée sud de la Mer Rouge.',
  },
  {
    id: 'af-air-addis',
    name: 'Aéroport International Addis-Abeba Bole (Cargo Hub)',
    code: 'ADD',
    country: 'Éthiopie',
    continent: 'africa',
    category: 'airport',
    coordinates: [8.978, 38.799],
    capacityLabel: '1er Hub Fret Aérien d’Afrique',
    keyServices: ['Ethiopian Cargo', 'Chaîne du froid Pharma GDP', 'Flotte B777F'],
    networkRoutes: ['Europe ↔ Afrique (Cargo Aérien)', 'Asie ↔ Afrique (Cargo Aérien)'],
    details: 'Plus grand terminal cargo aérien du continent africain avec liaisons intercontinentales.',
  },
  {
    id: 'af-air-jnb',
    name: 'Aéroport International O.R. Tambo (Johannesburg)',
    code: 'JNB',
    country: 'Afrique du Sud',
    continent: 'africa',
    category: 'airport',
    coordinates: [-26.139, 28.246],
    capacityLabel: 'Hub Cargo Afrique Australe',
    keyServices: ['Fret haute valeur', 'Périssables', 'Transit SADC'],
    networkRoutes: ['Europe ↔ Afrique (Cargo Aérien)', 'Asie ↔ Afrique (Cargo Aérien)'],
    details: 'Plateforme aéroportuaire majeure pour l’Afrique australe.',
  },
  {
    id: 'af-air-cmn',
    name: 'Aéroport Casablanca Mohammed V (Cargo)',
    code: 'CMN',
    country: 'Maroc',
    continent: 'africa',
    category: 'airport',
    coordinates: [33.367, -7.589],
    capacityLabel: 'Passerelle aérienne Europe ↔ Afrique',
    keyServices: ['Fret industriel aéronautique', 'Express Europe-Afrique'],
    networkRoutes: ['Europe ↔ Afrique (Cargo Aérien)'],
    details: 'Hub cargo stratégique reliant l’Europe à toute l’Afrique de l’Ouest.',
  },

  // ===================== EUROPE =====================
  {
    id: 'eu-port-rotterdam',
    name: 'Port de Rotterdam',
    code: 'NLRTM',
    country: 'Pays-Bas',
    continent: 'europe',
    category: 'port',
    coordinates: [51.949, 4.142],
    capacityLabel: '14M+ EVP/an · 1er port d’Europe',
    keyServices: ['ULCV 24 000 EVP', 'Barge Rhin', 'Rail Fret Europe'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Europe ↔ Afrique de l’Ouest', 'Transatlantique Nord'],
    details: 'Plus grand complexe portuaire européen et porte d’entrée principale vers le cœur industriel de l’UE.',
  },
  {
    id: 'eu-board-maasvlakte',
    name: 'Maasvlakte II — Terminal d’Embarquement Automatisé',
    code: 'NLRTM-MV2',
    country: 'Pays-Bas',
    continent: 'europe',
    category: 'boarding',
    coordinates: [51.961, 4.012],
    capacityLabel: 'Embarquement automatisé zéro émission',
    keyServices: ['Chargement robotisé', 'Intermodal Rail/Barge', 'SOLAS VGM'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Transatlantique Nord'],
    details: 'Point d’embarquement conteneurs ultra-moderne sur terre-plein en mer du Nord.',
  },
  {
    id: 'eu-port-antwerp',
    name: 'Port d’Anvers-Bruges',
    code: 'BEANR',
    country: 'Belgique',
    continent: 'europe',
    category: 'port',
    coordinates: [51.285, 4.281],
    capacityLabel: '13M EVP/an · 1er hub chimique & Ro-Ro Europe',
    keyServices: ['Chimie ADR/IMDG', 'Ro-Ro Zeebrugge', 'Conteneurs'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Transatlantique Nord'],
    details: 'Deuxième port européen, leader pour le trafic vers l’Afrique de l’Ouest et le fret chimique.',
  },
  {
    id: 'eu-port-lehavre',
    name: 'HAROPA Port — Le Havre',
    code: 'FRLEH',
    country: 'France',
    continent: 'europe',
    category: 'port',
    coordinates: [49.476, 0.115],
    capacityLabel: 'Port 2000 · Porte maritime de Paris',
    keyServices: ['FCL Asie/Afrique', 'Fluvial Seine', 'Dédouanement OEA'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Asie ↔ Europe (Suez)', 'Transatlantique Nord'],
    details: 'Premier port français pour le commerce extérieur et les conteneurs.',
  },
  {
    id: 'eu-board-port2000',
    name: 'Terminal de France — Port 2000 (Le Havre)',
    code: 'FRLEH-P2000',
    country: 'France',
    continent: 'europe',
    category: 'boarding',
    coordinates: [49.468, 0.145],
    capacityLabel: 'Point d’embarquement conteneurs France',
    keyServices: ['12 postes à quai', 'Rail direct Île-de-France', 'Prises Reefer'],
    networkRoutes: ['Europe ↔ Afrique de l’Ouest', 'Transatlantique Nord'],
    details: 'Zone principale d’embarquement maritime pour les porte-conteneurs géants en France.',
  },
  {
    id: 'eu-port-hamburg',
    name: 'Port de Hambourg',
    code: 'DEHAM',
    country: 'Allemagne',
    continent: 'europe',
    category: 'port',
    coordinates: [53.532, 9.956],
    capacityLabel: '8M EVP/an · 1er port ferroviaire d’Europe',
    keyServices: ['Rail Europe Centrale/Est', 'Conteneurs', 'Vrac'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Transatlantique Nord'],
    details: 'Hub logistique majeur d’Europe du Nord connecté au réseau ferroviaire allemand.',
  },
  {
    id: 'eu-port-marseille',
    name: 'Port de Marseille-Fos (Terminal 2XL)',
    code: 'FRMRS',
    country: 'France',
    continent: 'europe',
    category: 'port',
    coordinates: [43.428, 4.892],
    capacityLabel: 'Façade Méditerranée · Corridor Rhône-Saône',
    keyServices: ['Conteneurs Fos 2XL', 'Maghreb / Afrique', 'Méditerranée'],
    networkRoutes: ['Asie ↔ Europe (Suez)'],
    details: 'Porte d’entrée sud de la France et de l’Europe vers la Méditerranée et Suez.',
  },
  {
    id: 'eu-port-algeciras',
    name: 'Port d’Algésiras',
    code: 'ESALG',
    country: 'Espagne',
    continent: 'europe',
    category: 'port',
    coordinates: [36.129, -5.437],
    capacityLabel: 'Hub Détroit de Gibraltar · 4,8M EVP/an',
    keyServices: ['Transbordement Atlantique/Méditerranée', 'Ro-Ro Détroit'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Europe ↔ Afrique de l’Ouest'],
    details: 'Terminal espagnol majeur face à Tanger Med sur le détroit de Gibraltar.',
  },
  {
    id: 'eu-port-piraeus',
    name: 'Port du Pirée',
    code: 'GRPIR',
    country: 'Grèce',
    continent: 'europe',
    category: 'port',
    coordinates: [37.943, 23.628],
    capacityLabel: '5M EVP/an · Hub Méditerranée Orientale',
    keyServices: ['Transbordement Suez', 'Rail Balkans'],
    networkRoutes: ['Asie ↔ Europe (Suez)'],
    details: 'Première grande escale européenne après la traversée du Canal de Suez.',
  },
  {
    id: 'eu-air-cdg',
    name: 'Aéroport Paris-Charles-de-Gaulle (Cargo City)',
    code: 'CDG',
    country: 'France',
    continent: 'europe',
    category: 'airport',
    coordinates: [49.009, 2.548],
    capacityLabel: '2M+ tonnes/an · Hub FedEx & Air France Cargo',
    keyServices: ['Pharma GDP', 'Express International', 'Liaisons Afrique/Amériques/Asie'],
    networkRoutes: ['Europe ↔ Afrique (Cargo Aérien)', 'Transatlantique (Cargo Aérien)', 'Europe ↔ Asie (Cargo Aérien)'],
    details: 'Plateforme aéroportuaire cargo de premier plan en Europe.',
  },
  {
    id: 'eu-air-fra',
    name: 'Aéroport de Francfort (CargoCity Süd)',
    code: 'FRA',
    country: 'Allemagne',
    continent: 'europe',
    category: 'airport',
    coordinates: [50.033, 8.571],
    capacityLabel: '2,1M tonnes/an · 1er Hub Cargo Européen',
    keyServices: ['Lufthansa Cargo', 'Batteries IATA DGR', 'Perishables Center'],
    networkRoutes: ['Europe ↔ Asie (Cargo Aérien)', 'Transatlantique (Cargo Aérien)'],
    details: 'Centre névralgique du fret aérien industriel et pharmaceutique en Europe.',
  },
  {
    id: 'eu-air-ams',
    name: 'Aéroport Amsterdam-Schiphol (Cargo)',
    code: 'AMS',
    country: 'Pays-Bas',
    continent: 'europe',
    category: 'airport',
    coordinates: [52.310, 4.768],
    capacityLabel: '1,4M tonnes/an · Hub Pharma & Périssables',
    keyServices: ['KLM Cargo', 'Fleurs/Agro', 'High-Tech'],
    networkRoutes: ['Europe ↔ Asie (Cargo Aérien)', 'Transatlantique (Cargo Aérien)'],
    details: 'Plateforme cargo connectée directement au corridor maritime Rotterdam/Anvers.',
  },

  // ===================== ASIE =====================
  {
    id: 'as-port-singapore',
    name: 'Port de Singapour (PSA & Tuas)',
    code: 'SGSIN',
    country: 'Singapour',
    continent: 'asia',
    category: 'port',
    coordinates: [1.264, 103.822],
    capacityLabel: '39M+ EVP/an · 1er hub mondial de transbordement',
    keyServices: ['Transbordement Détroit Malacca', '600+ ports reliés', 'Soutage LNG'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Asie ↔ Cap & Afrique', 'Asie ↔ Océanie'],
    details: 'Carrefour maritime incontournable entre l’Océan Indien, la Mer de Chine et le Pacifique.',
  },
  {
    id: 'as-board-tuas',
    name: 'Tuas Mega Port — Point d’Embarquement Singapour',
    code: 'SGSIN-TUAS',
    country: 'Singapour',
    continent: 'asia',
    category: 'boarding',
    coordinates: [1.245, 103.642],
    capacityLabel: 'Terminal automatisé 65M EVP à terme',
    keyServices: ['Embarquement ULCV', 'AGV autonomes', 'Hub Asie-Océanie-Europe'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Asie ↔ Océanie'],
    details: 'Plus grand terminal d’embarquement conteneurisé automatisé au monde.',
  },
  {
    id: 'as-port-busan',
    name: 'Port de Busan',
    code: 'KRPUS',
    country: 'Corée du Sud',
    continent: 'asia',
    category: 'port',
    coordinates: [35.098, 129.040],
    capacityLabel: '23M EVP/an · Hub Asie du Nord-Est',
    keyServices: ['Transbordement Transpacifique', 'High-Tech & Auto'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)', 'Asie ↔ Europe (Suez)'],
    details: 'Porte principale du fret maritime d’Asie du Nord-Est vers l’Amérique du Nord et l’Europe.',
  },
  {
    id: 'as-port-yokohama',
    name: 'Port de Tokyo / Yokohama',
    code: 'JPYOK',
    country: 'Japon',
    continent: 'asia',
    category: 'port',
    coordinates: [35.443, 139.658],
    capacityLabel: 'Hub Baie de Tokyo · Industrie & High-Tech',
    keyServices: ['Conteneurs Reefer', 'Ro-Ro Automobile', 'Transpacifique'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)', 'Asie ↔ Europe (Suez)'],
    details: 'Complexe portuaire majeur du Japon sur la façade pacifique.',
  },
  {
    id: 'as-port-portklang',
    name: 'Port Klang (Westports)',
    code: 'MYPKG',
    country: 'Malaisie',
    continent: 'asia',
    category: 'port',
    coordinates: [2.999, 101.364],
    capacityLabel: '14M EVP/an · Détroit de Malacca',
    keyServices: ['Transbordement Malacca', 'Zone Franche PKFZ'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Asie ↔ Océanie'],
    details: 'Point stratégique sur le détroit de Malacca reliant l’Asie du Sud-Est à l’Europe.',
  },
  {
    id: 'as-port-jebelali',
    name: 'Port de Jebel Ali (DP World Dubaï)',
    code: 'AEJEA',
    country: 'Émirats Arabes Unis',
    continent: 'asia',
    category: 'port',
    coordinates: [24.991, 55.061],
    capacityLabel: '15M+ EVP/an · 1er port du Moyen-Orient',
    keyServices: ['Zone Franche JAFZA', 'Sea-Air Dubaï', 'Feeders Afrique & Inde'],
    networkRoutes: ['Golfe Persique ↔ Afrique de l’Est', 'Asie ↔ Europe (Suez)'],
    details: 'Méga-hub maritime et multimodal Sea-Air reliant l’Asie, le Moyen-Orient et l’Afrique.',
  },
  {
    id: 'as-board-jebelali',
    name: 'Terminal Jebel Ali T3 — Plateforme Sea-Air',
    code: 'AEJEA-T3',
    country: 'Émirats Arabes Unis',
    continent: 'asia',
    category: 'boarding',
    coordinates: [25.008, 55.048],
    capacityLabel: 'Embarquement Mer-Air en 4 heures vers DWC',
    keyServices: ['Transfert rapide navire → avion cargo', 'Conteneurs réfrigérés'],
    networkRoutes: ['Golfe Persique ↔ Afrique de l’Est'],
    details: 'Point d’embarquement hybride combinant fret maritime et fret aérien express.',
  },
  {
    id: 'as-port-mumbai',
    name: 'Port de Nhava Sheva (JNPT Mumbai)',
    code: 'INNSA',
    country: 'Inde',
    continent: 'asia',
    category: 'port',
    coordinates: [18.951, 72.948],
    capacityLabel: '6,5M EVP/an · 1er port conteneurs d’Inde',
    keyServices: ['Pharma & Textile', 'Corridor Rail DFC', 'Liaisons Golfe & Europe'],
    networkRoutes: ['Golfe Persique ↔ Afrique de l’Est', 'Asie ↔ Europe (Suez)'],
    details: 'Principal hub conteneurisé d’Inde sur la Mer d’Arabie.',
  },
  {
    id: 'as-port-colombo',
    name: 'Port de Colombo',
    code: 'LKCMB',
    country: 'Sri Lanka',
    continent: 'asia',
    category: 'port',
    coordinates: [6.952, 79.845],
    capacityLabel: '7M EVP/an · Hub Océan Indien',
    keyServices: ['Transbordement Asie du Sud', 'Eau profonde CICT'],
    networkRoutes: ['Asie ↔ Europe (Suez)', 'Asie ↔ Cap & Afrique', 'Golfe Persique ↔ Afrique de l’Est'],
    details: 'Point d’escale pivot au sud de l’Inde sur la route principale Est-Ouest.',
  },
  {
    id: 'as-port-kaohsiung',
    name: 'Port de Kaohsiung',
    code: 'TWKHH',
    country: 'Taïwan',
    continent: 'asia',
    category: 'port',
    coordinates: [22.613, 120.281],
    capacityLabel: '9M EVP/an · Hub Semi-conducteurs & Asie Est',
    keyServices: ['Conteneurs High-Tech', 'Transbordement Pacifique'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)', 'Asie ↔ Europe (Suez)'],
    details: 'Plus grand port de Taïwan, essentiel pour les flux électroniques mondiaux.',
  },
  {
    id: 'as-port-jakarta',
    name: 'Port de Tanjung Priok (Jakarta)',
    code: 'IDJKT',
    country: 'Indonésie',
    continent: 'asia',
    category: 'port',
    coordinates: [-6.103, 106.885],
    capacityLabel: '7,5M EVP/an · Hub Archipel Indonésien',
    keyServices: ['Conteneurs', 'Liaisons Australie & Singapour'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Principal port commercial d’Indonésie reliant l’ASEAN à l’Océanie.',
  },
  {
    id: 'as-air-sin',
    name: 'Aéroport Singapour Changi (Airfreight Centre)',
    code: 'SIN',
    country: 'Singapour',
    continent: 'asia',
    category: 'airport',
    coordinates: [1.364, 103.991],
    capacityLabel: '2M tonnes/an · Zone Franche Aérienne',
    keyServices: ['CEIV Pharma', 'Semi-conducteurs', 'Transit Asie-Océanie-Europe'],
    networkRoutes: ['Europe ↔ Asie (Cargo Aérien)', 'Asie ↔ Océanie (Cargo Aérien)'],
    details: 'Plateforme aérienne majeure reliant l’Asie du Sud-Est, l’Europe et l’Océanie.',
  },
  {
    id: 'as-air-icn',
    name: 'Aéroport International d’Incheon (Séoul Cargo)',
    code: 'ICN',
    country: 'Corée du Sud',
    continent: 'asia',
    category: 'airport',
    coordinates: [37.460, 126.441],
    capacityLabel: '2,8M tonnes/an · Top 3 Cargo Mondial',
    keyServices: ['Semi-conducteurs', 'Transpacifique Express', 'Biotech'],
    networkRoutes: ['Transpacifique (Cargo Aérien)', 'Europe ↔ Asie (Cargo Aérien)'],
    details: 'L’un des plus grands hubs mondiaux de fret aérien international.',
  },
  {
    id: 'as-air-dwc',
    name: 'Dubaï World Central — Al Maktoum Cargo (DWC)',
    code: 'DWC',
    country: 'Émirats Arabes Unis',
    continent: 'asia',
    category: 'airport',
    coordinates: [24.896, 55.161],
    capacityLabel: 'Emirates SkyCargo · Corridors 3 continents',
    keyServices: ['Sea-Air Jebel Ali', 'Pharma Cold Chain', 'Flotte Cargo B777F'],
    networkRoutes: ['Europe ↔ Asie (Cargo Aérien)', 'Asie ↔ Afrique (Cargo Aérien)'],
    details: 'Hub intercontinental à 20 min du port de Jebel Ali.',
  },
  {
    id: 'as-air-tpe',
    name: 'Aéroport Taïwan Taoyuan (Cargo)',
    code: 'TPE',
    country: 'Taïwan',
    continent: 'asia',
    category: 'airport',
    coordinates: [25.077, 121.232],
    capacityLabel: '2,2M tonnes/an · Hub Composants & Batteries',
    keyServices: ['High-Tech', 'IATA DGR Classe 9', 'Liaisons Francfort/LAX'],
    networkRoutes: ['Europe ↔ Asie (Cargo Aérien)', 'Transpacifique (Cargo Aérien)'],
    details: 'Hub critique pour les expéditions aériennes de semi-conducteurs et composants.',
  },
  {
    id: 'as-air-nrt',
    name: 'Aéroport Tokyo Narita (Cargo)',
    code: 'NRT',
    country: 'Japon',
    continent: 'asia',
    category: 'airport',
    coordinates: [35.764, 140.386],
    capacityLabel: '2M tonnes/an · Passerelle Transpacifique',
    keyServices: ['Précision industrielle', 'Pharma', 'Liaisons Amérique du Nord'],
    networkRoutes: ['Transpacifique (Cargo Aérien)'],
    details: 'Principal hub international de fret aérien du Japon.',
  },

  // ===================== AMÉRIQUE =====================
  {
    id: 'am-port-la',
    name: 'Ports de Los Angeles / Long Beach',
    code: 'USLAX',
    country: 'États-Unis',
    continent: 'americas',
    category: 'port',
    coordinates: [33.740, -118.264],
    capacityLabel: '18M+ EVP/an · 1er complexe portuaire des Amériques',
    keyServices: ['Transpacifique', 'Rail Intermodal Alameda', 'ULCV'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)'],
    details: 'Porte d’entrée principale du commerce maritime Asie ↔ Amérique du Nord.',
  },
  {
    id: 'am-port-ny',
    name: 'Port de New York / New Jersey',
    code: 'USNYC',
    country: 'États-Unis',
    continent: 'americas',
    category: 'port',
    coordinates: [40.669, -74.151],
    capacityLabel: '8,5M EVP/an · 1er port Côte Est US',
    keyServices: ['Transatlantique', 'ExpressRail', 'Terminaux Maher/APM'],
    networkRoutes: ['Transatlantique Nord'],
    details: 'Principal hub maritime de la côte Atlantique nord-américaine.',
  },
  {
    id: 'am-port-savannah',
    name: 'Port de Savannah (Garden City Terminal)',
    code: 'USSAV',
    country: 'États-Unis',
    continent: 'americas',
    category: 'port',
    coordinates: [32.126, -81.148],
    capacityLabel: '5,5M EVP/an · Plus grand terminal mono-site US',
    keyServices: ['Conteneurs', 'Rail direct Sud-Est US'],
    networkRoutes: ['Transatlantique Nord'],
    details: 'Hub logistique en forte croissance sur la façade Atlantique américaine.',
  },
  {
    id: 'am-port-vancouver',
    name: 'Port de Vancouver',
    code: 'CAVAN',
    country: 'Canada',
    continent: 'americas',
    category: 'port',
    coordinates: [49.289, -123.076],
    capacityLabel: '1er port du Canada · Façade Pacifique',
    keyServices: ['Conteneurs Deltaport', 'Vrac', 'Rail Transcanadien'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)'],
    details: 'Principal débouché maritime canadien vers l’Asie et l’Océanie.',
  },
  {
    id: 'am-board-panama',
    name: 'Canal de Panama — Terminaux Balboa & Cristóbal',
    code: 'PAPTY-CANAL',
    country: 'Panama',
    continent: 'americas',
    category: 'boarding',
    coordinates: [8.953, -79.566],
    capacityLabel: 'Point de passage & embarquement Neopanamax',
    keyServices: ['Transit Océan Atlantique ↔ Pacifique', 'Transbordement Amériques'],
    networkRoutes: ['Transatlantique Nord', 'Transpacifique (Asie ↔ Amérique)', 'Océanie ↔ Amérique'],
    details: 'Point d’embarquement et de transit interocéanique majeur reliant toutes les Amériques.',
  },
  {
    id: 'am-port-manzanillo',
    name: 'Port de Manzanillo',
    code: 'MXZLO',
    country: 'Mexique',
    continent: 'americas',
    category: 'port',
    coordinates: [19.054, -104.316],
    capacityLabel: '3,7M EVP/an · 1er port conteneurs du Mexique',
    keyServices: ['Liaisons Asie-Mexique', 'Corridor industriel Guadalajara/Mexico'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)'],
    details: 'Principal port de la façade Pacifique mexicaine.',
  },
  {
    id: 'am-port-cartagena',
    name: 'Port de Carthagène (SPRC / Contecar)',
    code: 'COCTG',
    country: 'Colombie',
    continent: 'americas',
    category: 'port',
    coordinates: [10.405, -75.532],
    capacityLabel: '3,3M EVP/an · Hub Caraïbes',
    keyServices: ['Transbordement Caraïbes', 'Liaisons Europe & Panama'],
    networkRoutes: ['Transatlantique Nord', 'Transpacifique (Asie ↔ Amérique)'],
    details: 'Hub stratégique de la mer des Caraïbes connecté au Canal de Panama.',
  },
  {
    id: 'am-port-santos',
    name: 'Port de Santos',
    code: 'BRSSZ',
    country: 'Brésil',
    continent: 'americas',
    category: 'port',
    coordinates: [-23.956, -46.308],
    capacityLabel: '5M EVP/an · 1er port d’Amérique du Sud',
    keyServices: ['Conteneurs BTP/Santos Brasil', 'Agro-export', 'Atlantique Sud'],
    networkRoutes: ['Atlantique Sud'],
    details: 'Plus grand complexe portuaire d’Amérique latine desservant São Paulo et le Mercosur.',
  },
  {
    id: 'am-port-buenosaires',
    name: 'Port de Buenos Aires',
    code: 'ARBUE',
    country: 'Argentine',
    continent: 'americas',
    category: 'port',
    coordinates: [-34.585, -58.368],
    capacityLabel: 'Hub Rio de la Plata · Mercosur',
    keyServices: ['Conteneurs', 'Reefer agroalimentaire'],
    networkRoutes: ['Atlantique Sud'],
    details: 'Porte maritime internationale de l’Argentine sur l’Atlantique Sud.',
  },
  {
    id: 'am-port-callao',
    name: 'Port de Callao (Lima)',
    code: 'PECLL',
    country: 'Pérou',
    continent: 'americas',
    category: 'port',
    coordinates: [-12.054, -77.147],
    capacityLabel: '2,7M EVP/an · Hub Pacifique Andin',
    keyServices: ['Conteneurs DP World / APM', 'Minerais & Reefer'],
    networkRoutes: ['Océanie ↔ Amérique'],
    details: 'Principal port de la côte Pacifique sud-américaine.',
  },
  {
    id: 'am-board-pier400',
    name: 'APM Terminals Pier 400 — Embarquement Los Angeles',
    code: 'USLAX-P400',
    country: 'États-Unis',
    continent: 'americas',
    category: 'boarding',
    coordinates: [33.720, -118.248],
    capacityLabel: 'Point d’embarquement rail-sur-quai 196 ha',
    keyServices: ['Chargement ULCV', 'Train double-stack on-dock'],
    networkRoutes: ['Transpacifique (Asie ↔ Amérique)'],
    details: 'Plus grand terminal privé d’embarquement conteneurs en Amérique du Nord.',
  },
  {
    id: 'am-air-mem',
    name: 'Aéroport International de Memphis (SuperHub Cargo)',
    code: 'MEM',
    country: 'États-Unis',
    continent: 'americas',
    category: 'airport',
    coordinates: [35.042, -89.976],
    capacityLabel: '4M+ tonnes/an · Hub Express Mondial',
    keyServices: ['Tri express nocturne', 'Fret critique Amériques/Europe'],
    networkRoutes: ['Transatlantique (Cargo Aérien)'],
    details: 'Plateforme aérienne cargo centrale d’Amérique du Nord.',
  },
  {
    id: 'am-air-mia',
    name: 'Aéroport International de Miami (Cargo Gateway)',
    code: 'MIA',
    country: 'États-Unis',
    continent: 'americas',
    category: 'airport',
    coordinates: [25.795, -80.287],
    capacityLabel: '2,7M tonnes/an · Hub Amérique Latine & Pharma',
    keyServices: ['Chaîne du froid périssables', 'Transit Nord-Sud Amériques'],
    networkRoutes: ['Transatlantique (Cargo Aérien)', 'Amériques Nord-Sud (Cargo Aérien)'],
    details: 'Passerelle aérienne numéro 1 entre les États-Unis, les Caraïbes et l’Amérique du Sud.',
  },
  {
    id: 'am-air-lax',
    name: 'Aéroport International de Los Angeles (Cargo)',
    code: 'LAX',
    country: 'États-Unis',
    continent: 'americas',
    category: 'airport',
    coordinates: [33.942, -118.408],
    capacityLabel: '2,3M tonnes/an · Porte Transpacifique',
    keyServices: ['High-Tech Asie-US', 'Liaisons Océanie'],
    networkRoutes: ['Transpacifique (Cargo Aérien)', 'Océanie ↔ Amérique (Cargo Aérien)'],
    details: 'Principal hub cargo aérien de la côte Ouest américaine.',
  },
  {
    id: 'am-air-gru',
    name: 'Aéroport São Paulo Guarulhos (Cargo)',
    code: 'GRU',
    country: 'Brésil',
    continent: 'americas',
    category: 'airport',
    coordinates: [-23.435, -46.473],
    capacityLabel: '1er Hub Fret Aérien d’Amérique du Sud',
    keyServices: ['Pharma & Industrie', 'Liaisons Europe & Amérique du Nord'],
    networkRoutes: ['Amériques Nord-Sud (Cargo Aérien)'],
    details: 'Principal point d’entrée et d’embarquement aérien cargo du Brésil.',
  },

  // ===================== OCÉANIE =====================
  {
    id: 'oc-port-melbourne',
    name: 'Port de Melbourne',
    code: 'AUMEL',
    country: 'Australie',
    continent: 'oceania',
    category: 'port',
    coordinates: [-37.826, 144.912],
    capacityLabel: '3,2M EVP/an · 1er port conteneurs d’Australie',
    keyServices: ['Conteneurs', 'Ro-Ro Tasmanie', 'Biosécurité AQIS'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Principal port commercial australien traitant plus d’un tiers du fret conteneurisé national.',
  },
  {
    id: 'oc-board-swanson',
    name: 'Swanson Dock — Point d’Embarquement Melbourne',
    code: 'AUMEL-SWD',
    country: 'Australie',
    continent: 'oceania',
    category: 'boarding',
    coordinates: [-37.813, 144.918],
    capacityLabel: 'Terminal d’embarquement FCL & contrôle NIMP-15',
    keyServices: ['Chargement conteneurs', 'Inspection quarantaine DAFF'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Zone d’embarquement principale du port de Melbourne avec contrôle phytosanitaire strict.',
  },
  {
    id: 'oc-port-sydney',
    name: 'Port Botany (Sydney)',
    code: 'AUSYD',
    country: 'Australie',
    continent: 'oceania',
    category: 'port',
    coordinates: [-33.972, 151.217],
    capacityLabel: '2,8M EVP/an · Façade Pacifique Australie',
    keyServices: ['Conteneurs Patrick/DP World', 'Rail fret NSW'],
    networkRoutes: ['Asie ↔ Océanie', 'Océanie ↔ Amérique'],
    details: 'Hub maritime majeur de Nouvelle-Galles du Sud sur le Pacifique Sud.',
  },
  {
    id: 'oc-port-brisbane',
    name: 'Port de Brisbane',
    code: 'AUBNE',
    country: 'Australie',
    continent: 'oceania',
    category: 'port',
    coordinates: [-27.384, 153.172],
    capacityLabel: '1,6M EVP/an · Hub Queensland & Pacifique',
    keyServices: ['Conteneurs Fisherman Islands', 'Export agro/mines'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Porte maritime du nord-est australien vers l’Asie et les îles du Pacifique.',
  },
  {
    id: 'oc-port-fremantle',
    name: 'Port de Fremantle (Perth)',
    code: 'AUFRE',
    country: 'Australie',
    continent: 'oceania',
    category: 'port',
    coordinates: [-32.046, 115.747],
    capacityLabel: 'Façade Océan Indien · Australie Occidentale',
    keyServices: ['Conteneurs', 'Liaisons directes Singapour & Océan Indien'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Principal port de la côte ouest australienne faisant face à l’Océan Indien.',
  },
  {
    id: 'oc-port-auckland',
    name: 'Ports of Auckland',
    code: 'NZAKL',
    country: 'Nouvelle-Zélande',
    continent: 'oceania',
    category: 'port',
    coordinates: [-36.843, 174.782],
    capacityLabel: 'Hub Maritime Nouvelle-Zélande',
    keyServices: ['Conteneurs Fergusson', 'Reefer agroalimentaire', 'Transpacifique Sud'],
    networkRoutes: ['Asie ↔ Océanie', 'Océanie ↔ Amérique'],
    details: 'Hub d’import-export majeur de Nouvelle-Zélande connecté à l’Australie, l’Asie et l’Amérique.',
  },
  {
    id: 'oc-board-fergusson',
    name: 'Fergusson Container Terminal — Embarquement Auckland',
    code: 'NZAKL-FCT',
    country: 'Nouvelle-Zélande',
    continent: 'oceania',
    category: 'boarding',
    coordinates: [-36.842, 174.790],
    capacityLabel: 'Embarquement Reefer & Conteneurs Pacifique',
    keyServices: ['Prises Reefer haute capacité', 'Rail portuaire'],
    networkRoutes: ['Océanie ↔ Amérique'],
    details: 'Point d’embarquement conteneurs clé pour les liaisons Pacifique Sud.',
  },
  {
    id: 'oc-port-suva',
    name: 'Port de Suva',
    code: 'FJSUV',
    country: 'Fidji',
    continent: 'oceania',
    category: 'port',
    coordinates: [-18.133, 178.426],
    capacityLabel: 'Hub de Transbordement Îles du Pacifique',
    keyServices: ['Feeders Pacifique Sud', 'Conteneurs'],
    networkRoutes: ['Asie ↔ Océanie', 'Océanie ↔ Amérique'],
    details: 'Carrefour maritime régional pour les archipels du Pacifique Sud.',
  },
  {
    id: 'oc-port-noumea',
    name: 'Port Autonome de Nouméa',
    code: 'NCNOU',
    country: 'Nouvelle-Calédonie',
    continent: 'oceania',
    category: 'port',
    coordinates: [-22.273, 166.436],
    capacityLabel: 'Hub Francophone du Pacifique Sud',
    keyServices: ['Conteneurs', 'Export Nickel & Vrac'],
    networkRoutes: ['Asie ↔ Océanie'],
    details: 'Point maritime stratégique francophone en Océanie.',
  },
  {
    id: 'oc-air-syd',
    name: 'Aéroport Sydney Kingsford Smith (Cargo)',
    code: 'SYD',
    country: 'Australie',
    continent: 'oceania',
    category: 'airport',
    coordinates: [-33.946, 151.177],
    capacityLabel: '500k+ tonnes/an · 1er Hub Cargo d’Océanie',
    keyServices: ['Liaisons Singapour/LAX/Dubaï', 'Pharma & Périssables'],
    networkRoutes: ['Asie ↔ Océanie (Cargo Aérien)', 'Océanie ↔ Amérique (Cargo Aérien)'],
    details: 'Plateforme aérienne internationale principale d’Australie et d’Océanie.',
  },
  {
    id: 'oc-air-akl',
    name: 'Aéroport International d’Auckland (Cargo)',
    code: 'AKL',
    country: 'Nouvelle-Zélande',
    continent: 'oceania',
    category: 'airport',
    coordinates: [-37.008, 174.785],
    capacityLabel: 'Hub Aérien Pacifique Sud',
    keyServices: ['Produits frais Reefer', 'Liaisons Asie & Amérique'],
    networkRoutes: ['Asie ↔ Océanie (Cargo Aérien)', 'Océanie ↔ Amérique (Cargo Aérien)'],
    details: 'Principal point d’embarquement aérien de Nouvelle-Zélande.',
  },
  {
    id: 'oc-air-mel',
    name: 'Aéroport Melbourne Tullamarine (Cargo)',
    code: 'MEL',
    country: 'Australie',
    continent: 'oceania',
    category: 'airport',
    coordinates: [-37.669, 144.841],
    capacityLabel: 'Aéroport Cargo 24h/24 sans couvre-feu',
    keyServices: ['Vols cargos nocturnes', 'Industrie & Agro'],
    networkRoutes: ['Asie ↔ Océanie (Cargo Aérien)'],
    details: 'Hub aérien majeur opérant 24h/24 pour le fret express en Australie.',
  },
];

export const GLOBAL_NETWORK_ROUTES: NetworkRoute[] = [
  // ---- RÉSEAUX MARITIMES MONDIAUX ----
  {
    id: 'sea-eu-waf',
    name: 'Europe ↔ Afrique de l’Ouest & Australe',
    mode: 'maritime',
    color: '#06b6d4', // cyan-500
    continents: ['europe', 'africa'],
    transitDays: '14 – 24 jours',
    description: 'Corridor maritime nord-sud reliant Rotterdam, Anvers et Le Havre à Tanger Med, Dakar, Abidjan, Lomé, Cotonou, Lagos et Durban.',
    path: [
      [51.949, 4.142], // Rotterdam
      [49.476, 0.115], // Le Havre
      [35.891, -5.502], // Tanger Med
      [14.682, -17.428], // Dakar
      [5.286, -4.013], // Abidjan
      [6.137, 1.284], // Lomé
      [6.349, 2.429], // Cotonou
      [6.443, 3.368], // Lagos
      [-29.873, 31.028], // Durban
    ],
  },
  {
    id: 'sea-as-eu-suez',
    name: 'Asie ↔ Europe via Détroit de Malacca & Canal de Suez',
    mode: 'maritime',
    color: '#3b82f6', // blue-500
    continents: ['asia', 'africa', 'europe'],
    transitDays: '26 – 34 jours',
    description: 'Artère maritime principale Est-Ouest traversant Singapour, l’Océan Indien, Djibouti, le Canal de Suez, la Méditerranée et l’Europe du Nord.',
    path: [
      [35.443, 139.658], // Yokohama
      [35.098, 129.040], // Busan
      [22.613, 120.281], // Kaohsiung
      [1.264, 103.822], // Singapour
      [2.999, 101.364], // Port Klang
      [6.952, 79.845], // Colombo
      [11.599, 43.095], // Djibouti / Bab el-Mandeb
      [31.246, 32.339], // Port-Saïd / Suez
      [37.943, 23.628], // Le Pirée
      [43.428, 4.892], // Marseille-Fos
      [36.129, -5.437], // Algésiras
      [49.476, 0.115], // Le Havre
      [51.949, 4.142], // Rotterdam
      [53.532, 9.956], // Hambourg
    ],
  },
  {
    id: 'sea-as-af-cape',
    name: 'Asie ↔ Afrique de l’Est, Cap de Bonne-Espérance & Golfe de Guinée',
    mode: 'maritime',
    color: '#14b8a6', // teal-500
    continents: ['asia', 'africa'],
    transitDays: '22 – 32 jours',
    description: 'Liaison maritime reliant Singapour et Colombo à Mombasa, Durban, puis remontant vers Lagos, Cotonou et Abidjan.',
    path: [
      [1.264, 103.822], // Singapour
      [6.952, 79.845], // Colombo
      [-4.054, 39.654], // Mombasa
      [-29.873, 31.028], // Durban
      [-34.8, 18.4], // Cap de Bonne-Espérance
      [6.349, 2.429], // Cotonou
      [5.286, -4.013], // Abidjan
    ],
  },
  {
    id: 'sea-gulf-eastaf',
    name: 'Golfe Persique ↔ Inde & Afrique de l’Est',
    mode: 'maritime',
    color: '#0ea5e9', // sky-500
    continents: ['asia', 'africa'],
    transitDays: '8 – 15 jours',
    description: 'Réseau feeder et grand trafic reliant Dubaï Jebel Ali et Mumbai à Djibouti et Mombasa.',
    path: [
      [24.991, 55.061], // Jebel Ali
      [18.951, 72.948], // Mumbai
      [6.952, 79.845], // Colombo
      [11.599, 43.095], // Djibouti
      [-4.054, 39.654], // Mombasa
    ],
  },
  {
    id: 'sea-transatlantic-north',
    name: 'Transatlantique Nord (Europe ↔ Amérique du Nord & Panama)',
    mode: 'maritime',
    color: '#6366f1', // indigo-500
    continents: ['europe', 'americas'],
    transitDays: '10 – 18 jours',
    description: 'Axe historique Europe ↔ Côte Est Américaine, Caraïbes et Canal de Panama.',
    path: [
      [51.949, 4.142], // Rotterdam
      [51.285, 4.281], // Anvers
      [49.476, 0.115], // Le Havre
      [40.669, -74.151], // New York
      [32.126, -81.148], // Savannah
      [10.405, -75.532], // Carthagène
      [8.953, -79.566], // Canal de Panama
    ],
  },
  {
    id: 'sea-south-atlantic',
    name: 'Atlantique Sud (Europe / Afrique ↔ Amérique du Sud)',
    mode: 'maritime',
    color: '#22d3ee', // cyan-400
    continents: ['europe', 'africa', 'americas'],
    transitDays: '12 – 20 jours',
    description: 'Corridor maritime reliant Tanger Med et Dakar au Brésil (Santos) et à l’Argentine (Buenos Aires).',
    path: [
      [35.891, -5.502], // Tanger Med
      [14.682, -17.428], // Dakar
      [-23.956, -46.308], // Santos
      [-34.585, -58.368], // Buenos Aires
    ],
  },
  {
    id: 'sea-transpacific',
    name: 'Transpacifique (Asie ↔ Amérique du Nord & Canal de Panama)',
    mode: 'maritime',
    color: '#0284c7', // sky-600
    continents: ['asia', 'americas'],
    transitDays: '14 – 24 jours',
    description: 'Plus grand corridor conteneurisé mondial entre l’Asie de l’Est, Vancouver, Los Angeles, Manzanillo et Panama.',
    path: [
      [35.098, 129.040], // Busan
      [35.443, 139.658], // Yokohama
      [49.289, -123.076], // Vancouver
      [33.740, -118.264], // Los Angeles
      [19.054, -104.316], // Manzanillo
      [8.953, -79.566], // Canal de Panama
    ],
  },
  {
    id: 'sea-asia-oceania',
    name: 'Asie ↔ Océanie (Australie, Nouvelle-Zélande & Pacifique)',
    mode: 'maritime',
    color: '#10b981', // emerald-500
    continents: ['asia', 'oceania'],
    transitDays: '12 – 22 jours',
    description: 'Réseau maritime reliant Singapour et Jakarta à Fremantle, Melbourne, Sydney, Brisbane, Nouméa, Auckland et Suva.',
    path: [
      [1.264, 103.822], // Singapour
      [-6.103, 106.885], // Jakarta
      [-32.046, 115.747], // Fremantle
      [-37.826, 144.912], // Melbourne
      [-33.972, 151.217], // Sydney
      [-27.384, 153.172], // Brisbane
      [-22.273, 166.436], // Nouméa
      [-36.843, 174.782], // Auckland
      [-18.133, 178.426], // Suva
    ],
  },
  {
    id: 'sea-oceania-americas',
    name: 'Pacifique Sud (Océanie ↔ Amérique du Sud & Panama)',
    mode: 'maritime',
    color: '#34d399', // emerald-400
    continents: ['oceania', 'americas'],
    transitDays: '18 – 26 jours',
    description: 'Route maritime transpacifique sud reliant Sydney, Auckland et Suva à Callao (Pérou) et au Canal de Panama.',
    path: [
      [-33.972, 151.217], // Sydney
      [-36.843, 174.782], // Auckland
      [-18.133, 178.426], // Suva
      [-12.054, -77.147], // Callao
      [8.953, -79.566], // Canal de Panama
    ],
  },

  // ---- COULOIRS AÉRIENS CARGO PRINCIPAUX ----
  {
    id: 'air-eu-af',
    name: 'Couloir Aérien Europe ↔ Afrique (CDG · CMN · COO · ADD · JNB)',
    mode: 'air',
    color: '#a855f7', // purple-500
    continents: ['europe', 'africa'],
    transitDays: '6 – 14 heures',
    description: 'Liaisons fret aérien express entre Paris-CDG, Casablanca, Cotonou, Addis-Abeba et Johannesburg.',
    path: [
      [49.009, 2.548], // CDG
      [33.367, -7.589], // CMN
      [6.357, 2.384], // COO Cotonou
      [8.978, 38.799], // ADD
      [-26.139, 28.246], // JNB
    ],
  },
  {
    id: 'air-eu-as',
    name: 'Couloir Aérien Europe ↔ Asie (FRA · DWC · SIN · TPE · ICN)',
    mode: 'air',
    color: '#c084fc', // purple-400
    continents: ['europe', 'asia'],
    transitDays: '10 – 16 heures',
    description: 'Pont aérien industriel et pharmaceutique reliant Francfort et Dubaï à Singapour, Taipei et Séoul Incheon.',
    path: [
      [50.033, 8.571], // FRA
      [24.896, 55.161], // DWC
      [1.364, 103.991], // SIN
      [25.077, 121.232], // TPE
      [37.460, 126.441], // ICN
    ],
  },
  {
    id: 'air-eu-am',
    name: 'Couloir Aérien Transatlantique & Amériques (CDG · MEM · MIA · GRU)',
    mode: 'air',
    color: '#818cf8', // indigo-400
    continents: ['europe', 'americas'],
    transitDays: '8 – 15 heures',
    description: 'Axe fret express reliant l’Europe à Memphis, Miami et São Paulo Guarulhos.',
    path: [
      [49.009, 2.548], // CDG
      [35.042, -89.976], // MEM
      [25.795, -80.287], // MIA
      [-23.435, -46.473], // GRU
    ],
  },
  {
    id: 'air-as-oc-am',
    name: 'Couloir Aérien Asie ↔ Océanie ↔ Amérique (SIN · MEL · SYD · AKL · LAX)',
    mode: 'air',
    color: '#e879f9', // fuchsia-400
    continents: ['asia', 'oceania', 'americas'],
    transitDays: '12 – 20 heures',
    description: 'Corridor aérien cargo reliant Singapour à Melbourne, Sydney, Auckland et Los Angeles.',
    path: [
      [1.364, 103.991], // SIN
      [-37.669, 144.841], // MEL
      [-33.946, 151.177], // SYD
      [-37.008, 174.785], // AKL
      [33.942, -118.408], // LAX
    ],
  },
];
