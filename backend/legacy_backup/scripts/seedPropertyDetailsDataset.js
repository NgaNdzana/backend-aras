import mongoose from 'mongoose';
import config from '../config/index.js';
import Property from '../models/Property.js';
import PropertyCategory from '../models/PropertyCategory.js';
import HostAccount from '../models/HostAccount.js';
import ClientAccount from '../models/ClientAccount.js';
import ClientPropertyState from '../models/ClientPropertyState.js';
import {
  PROPERTY_TYPES,
  PROPERTY_STATUS,
  HOST_ROLES,
  ACCOUNT_STATUS,
  BILLING_UNIT,
  BOOKING_FLOW,
} from '../utils/enums.js';

const buildReviewDetails = ({
  averageOverall,
  averageLocation,
  averageCommunication,
  starDistribution,
  comments,
}) => ({
  reviewSummary: {
    averageOverall,
    locationAverage: averageLocation,
    communicationAverage: averageCommunication,
    totalComments: comments.length,
    commentsCount: comments.length,
    starDistribution,
  },
  averageOverallRating: averageOverall,
  locationRatingAvg: averageLocation,
  communicationRatingAvg: averageCommunication,
  reviewComments: comments,
  commentsCount: comments.length,
});

const categoriesData = [
  {
    slug: 'appartements-meubles-premium',
    title: 'Appartements Meublés Premium',
    imagePath: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.MEUBLES],
  },
  {
    slug: 'appartements-non-meubles-famille',
    title: 'Appartements Non Meublés Famille',
    imagePath: 'https://images.unsplash.com/photo-1560185127-6a24ed29f857?w=600&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.NON_MEUBLES],
  },
  {
    slug: 'espaces-commerciaux-plus',
    title: 'Espaces Commerciaux Plus',
    imagePath: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=600&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.COMMERCIAL],
  },
];

const hostsData = [
  {
    email: 'host.details.one@djulah.com',
    password: 'Test1234!',
    name: 'Mireille Ndzié',
    profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80',
    locale: 'fr',
    hostRole: HOST_ROLES.PROPRIETAIRE,
  },
  {
    email: 'host.details.two@djulah.com',
    password: 'Test1234!',
    name: 'Arnaud Tchoumi',
    profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
    locale: 'fr',
    hostRole: HOST_ROLES.AGENT_IMMOBILIER,
  },
  {
    email: 'host.details.three@djulah.com',
    password: 'Test1234!',
    name: 'Hôtel Résidence Djulah',
    profileImage: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=400&q=80',
    locale: 'en',
    hostRole: HOST_ROLES.HOTEL,
  },
];

const clientsData = [
  {
    email: 'client.details.one@djulah.com',
    password: 'Test1234!',
    name: 'Client Diagnostics',
    locale: 'fr',
  },
  {
    email: 'client.details.two@djulah.com',
    password: 'Test1234!',
    name: 'Client Favorites',
    locale: 'en',
  },
];

const propertyBlueprints = [
  {
    key: 'meuble-bastos',
    categorySlug: 'appartements-meubles-premium',
    hostEmail: 'host.details.one@djulah.com',
    propertyType: PROPERTY_TYPES.MEUBLES,
    title: 'Appartement meublé premium Bastos',
    description: 'Appartement meublé de standing avec prestations complètes, idéal pour longs et courts séjours à Bastos.',
    price: 95000,
    billingUnit: BILLING_UNIT.MONTH,
    bookingFlow: BOOKING_FLOW.RENT,
    visitFee: 3000,
    addressText: 'Rue 1.824, Bastos, Yaoundé',
    city: 'Yaoundé',
    zone: 'Bastos',
    location: { type: 'Point', coordinates: [11.52391, 3.89142] },
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&q=80',
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=80',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=900&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80',
    ],
    ratingAvg: 4.8,
    ratingCount: 36,
    reservedByCount: 2,
    details: {
      shortDescription: 'Appartement 3 pièces premium avec services inclus, balcon, parking et sécurité 24/7.',
      locationDescription: 'À 5 minutes des ambassades, restaurants et supermarchés de Bastos.',
      rooms: 3,
      roomCount: 3,
      bedrooms: 2,
      bedroomCount: 2,
      beds: 3,
      bedCount: 3,
      bathrooms: 2,
      bathroomCount: 2,
      surface: 118,
      surfaceM2: 118,
      furnished: true,
      hasAC: true,
      hasParking: true,
      hasWifi: true,
      fees: 15000,
      deposit: 190000,
      minAdvancePeriods: 2,
      advancePeriodUnit: BILLING_UNIT.MONTH,
      paymentPeriodUnit: BILLING_UNIT.MONTH,
      advanceCount: 2,
      commentsCount: 36,
      accessInstructions: 'Présentez-vous au concierge avec votre pièce d’identité.',
      houseRules: 'Pas de fêtes, animaux sur demande, respect du voisinage après 22h.',
      additionalNotes: 'Groupe électrogène et citerne de secours disponibles.',
      ...buildReviewDetails({
        averageOverall: 4.8,
        averageLocation: 4.9,
        averageCommunication: 4.7,
        starDistribution: { 1: 0, 2: 1, 3: 2, 4: 8, 5: 25 },
        comments: [
          {
            id: 'bastos-review-1',
            author: {
              name: 'Nadine M.',
              profilePhoto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&q=80',
              city: 'Yaoundé',
            },
            stars: 5,
            publishedAt: '2026-02-19T09:30:00.000Z',
            stayDurationValue: 3,
            stayDurationUnit: 'mois',
            stayDurationLabel: '3 mois',
            content: 'Appartement impeccable, très bien situé et communication fluide avec l’hôte pendant tout le séjour.',
          },
          {
            id: 'bastos-review-2',
            author: {
              name: 'Jean-Robert T.',
              profilePhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&q=80',
              city: 'Douala',
            },
            stars: 4,
            publishedAt: '2026-01-11T16:10:00.000Z',
            stayDurationValue: 6,
            stayDurationUnit: 'semaines',
            stayDurationLabel: '6 semaines',
            content: 'Très bon standing et quartier agréable. Quelques lenteurs à l’arrivée mais ensuite tout était parfait.',
          },
          {
            id: 'bastos-review-3',
            author: {
              name: 'Clara S.',
              profilePhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&q=80',
              city: 'Bafoussam',
            },
            stars: 5,
            publishedAt: '2025-12-03T12:45:00.000Z',
            stayDurationValue: 10,
            stayDurationUnit: 'jours',
            stayDurationLabel: '10 jours',
            content: 'Le logement correspond parfaitement aux photos, emplacement premium et très bon accueil.',
          },
          {
            id: 'bastos-review-4',
            author: {
              name: 'Marcel N.',
              profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80',
              city: 'Kribi',
            },
            stars: 5,
            publishedAt: '2025-11-15T08:20:00.000Z',
            stayDurationValue: 2,
            stayDurationUnit: 'mois',
            stayDurationLabel: '2 mois',
            content: 'Sécurité, confort et propreté irréprochables. Je recommande vivement pour un séjour professionnel.',
          },
          {
            id: 'bastos-review-5',
            author: {
              name: 'Fatou A.',
              profilePhoto: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=300&q=80',
              city: 'Douala',
            },
            stars: 4,
            publishedAt: '2025-10-28T18:05:00.000Z',
            stayDurationValue: 1,
            stayDurationUnit: 'mois',
            stayDurationLabel: '1 mois',
            content: 'Très bonne expérience globale. Le balcon et le parking ont fait la différence.',
          },
          {
            id: 'bastos-review-6',
            author: {
              name: 'Sonia P.',
              profilePhoto: 'https://images.unsplash.com/photo-1542204625-de293a2f8ff2?w=300&q=80',
              city: 'Yaoundé',
            },
            stars: 5,
            publishedAt: '2025-09-10T14:25:00.000Z',
            stayDurationValue: 14,
            stayDurationUnit: 'jours',
            stayDurationLabel: '14 jours',
            content: 'Service très professionnel, quartier calme et logement bien entretenu.',
          },
        ],
      }),
    },
  },
  {
    key: 'non-meuble-odza',
    categorySlug: 'appartements-non-meubles-famille',
    hostEmail: 'host.details.two@djulah.com',
    propertyType: PROPERTY_TYPES.NON_MEUBLES,
    title: 'Appartement familial non meublé Odza',
    description: 'Grand appartement vide, lumineux et prêt à aménager pour une famille à Odza.',
    price: 120000,
    billingUnit: BILLING_UNIT.MONTH,
    bookingFlow: BOOKING_FLOW.VISIT,
    visitFee: 5000,
    addressText: 'Carrefour Maetur, Odza, Yaoundé',
    city: 'Yaoundé',
    zone: 'Odza',
    location: { type: 'Point', coordinates: [11.56522, 3.80974] },
    images: [
      'https://images.unsplash.com/photo-1560185127-6a24ed29f857?w=900&q=80',
      'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=900&q=80',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=900&q=80',
    ],
    ratingAvg: 4.2,
    ratingCount: 19,
    reservedByCount: 1,
    details: {
      shortDescription: '4 pièces non meublé avec grande cour, parking et balcon.',
      locationDescription: 'Zone résidentielle calme proche de l’axe aéroport et des écoles.',
      rooms: 4,
      roomCount: 4,
      bedrooms: 3,
      bedroomCount: 3,
      beds: 0,
      bathrooms: 3,
      bathroomCount: 3,
      surface: 165,
      surfaceM2: 165,
      furnished: false,
      hasParking: true,
      hasYard: true,
      hasBalcony: true,
      fees: 25000,
      deposit: 240000,
      minMonths: 3,
      advancePeriodUnit: BILLING_UNIT.MONTH,
      paymentPeriodUnit: BILLING_UNIT.MONTH,
      advanceCount: 3,
      commentsCount: 19,
      accessInstructions: 'La visite se fait uniquement sur rendez-vous confirmé.',
      houseRules: 'Usage résidentiel uniquement. Pas de transformation structurelle.',
      additionalNotes: 'Compteurs eau et électricité individuels.',
      ...buildReviewDetails({
        averageOverall: 4.2,
        averageLocation: 4.1,
        averageCommunication: 4.4,
        starDistribution: { 1: 1, 2: 1, 3: 3, 4: 8, 5: 6 },
        comments: [
          {
            id: 'odza-review-1',
            author: {
              name: 'Brice K.',
              profilePhoto: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?w=300&q=80',
              city: 'Yaoundé',
            },
            stars: 4,
            publishedAt: '2026-02-08T11:00:00.000Z',
            stayDurationValue: 4,
            stayDurationUnit: 'mois',
            stayDurationLabel: '4 mois',
            content: 'Grand espace et quartier calme. La communication avec l’agent a été claire et rapide.',
          },
          {
            id: 'odza-review-2',
            author: {
              name: 'Cynthia L.',
              profilePhoto: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&q=80',
              city: 'Mbalmayo',
            },
            stars: 5,
            publishedAt: '2025-12-19T15:40:00.000Z',
            stayDurationValue: 2,
            stayDurationUnit: 'mois',
            stayDurationLabel: '2 mois',
            content: 'Maison agréable à vivre avec une belle luminosité. Les modalités d’entrée étaient bien expliquées.',
          },
          {
            id: 'odza-review-3',
            author: {
              name: 'Alain D.',
              profilePhoto: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=300&q=80',
              city: 'Douala',
            },
            stars: 3,
            publishedAt: '2025-10-04T07:50:00.000Z',
            stayDurationValue: 3,
            stayDurationUnit: 'semaines',
            stayDurationLabel: '3 semaines',
            content: 'Le logement est spacieux, mais l’accès demande un peu d’adaptation selon l’heure de circulation.',
          },
        ],
      }),
    },
  },
  {
    key: 'commercial-akwa',
    categorySlug: 'espaces-commerciaux-plus',
    hostEmail: 'host.details.three@djulah.com',
    propertyType: PROPERTY_TYPES.COMMERCIAL,
    title: 'Open space commercial Akwa',
    description: 'Plateau commercial moderne avec salles de réunion, fibre et accueil professionnel au cœur d’Akwa.',
    price: 280000,
    billingUnit: BILLING_UNIT.MONTH,
    bookingFlow: BOOKING_FLOW.VISIT,
    visitFee: 10000,
    addressText: 'Boulevard de la Liberté, Akwa, Douala',
    city: 'Douala',
    zone: 'Akwa',
    location: { type: 'Point', coordinates: [9.70731, 4.05212] },
    images: [
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&q=80',
      'https://images.unsplash.com/photo-1497366412874-3415097a27e7?w=900&q=80',
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=900&q=80',
    ],
    ratingAvg: 4.6,
    ratingCount: 27,
    reservedByCount: 2,
    details: {
      shortDescription: 'Plateau commercial premium avec 18 postes, salle de réunion et accueil mutualisé.',
      locationDescription: 'Situé dans le centre d’affaires d’Akwa à proximité des banques et administrations.',
      rooms: 6,
      roomCount: 6,
      bedrooms: 0,
      beds: 0,
      bathrooms: 2,
      bathroomCount: 2,
      surface: 210,
      surfaceM2: 210,
      seats: 18,
      wifi: true,
      coffeeIncluded: true,
      heightM: 3.2,
      fees: 40000,
      deposit: 560000,
      minAdvancePeriods: 2,
      advancePeriodUnit: BILLING_UNIT.MONTH,
      paymentPeriodUnit: BILLING_UNIT.MONTH,
      advanceCount: 2,
      commentsCount: 27,
      accessInstructions: 'Accès badge sécurisé du lundi au samedi de 7h à 22h.',
      houseRules: 'Activités calmes et compatibles avec un immeuble de bureaux.',
      additionalNotes: 'Service de maintenance et ménage des parties communes inclus.',
      ...buildReviewDetails({
        averageOverall: 4.6,
        averageLocation: 4.8,
        averageCommunication: 4.5,
        starDistribution: { 1: 0, 2: 1, 3: 2, 4: 10, 5: 14 },
        comments: [
          {
            id: 'akwa-review-1',
            author: {
              name: 'Sarah Office',
              profilePhoto: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&q=80',
              city: 'Douala',
            },
            stars: 5,
            publishedAt: '2026-02-25T09:00:00.000Z',
            stayDurationValue: 5,
            stayDurationUnit: 'mois',
            stayDurationLabel: '5 mois',
            content: 'Excellent emplacement pour une activité professionnelle, très bonne réactivité de l’équipe sur site.',
          },
          {
            id: 'akwa-review-2',
            author: {
              name: 'Ibrahim C.',
              profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80',
              city: 'Garoua',
            },
            stars: 4,
            publishedAt: '2025-11-22T13:15:00.000Z',
            stayDurationValue: 1,
            stayDurationUnit: 'mois',
            stayDurationLabel: '1 mois',
            content: 'Très bon espace de travail avec une localisation stratégique à Akwa.',
          },
        ],
      }),
    },
  },
  {
    key: 'meuble-bonapriso',
    categorySlug: 'appartements-meubles-premium',
    hostEmail: 'host.details.one@djulah.com',
    propertyType: PROPERTY_TYPES.MEUBLES,
    title: 'Studio meublé exécutif Bonapriso',
    description: 'Studio exécutif tout équipé à Bonapriso avec services hôteliers légers.',
    price: 55000,
    billingUnit: BILLING_UNIT.DAY,
    bookingFlow: BOOKING_FLOW.RENT,
    visitFee: 0,
    addressText: 'Rue des Palmiers, Bonapriso, Douala',
    city: 'Douala',
    zone: 'Bonapriso',
    location: { type: 'Point', coordinates: [9.69481, 4.05386] },
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=80',
      'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=900&q=80',
    ],
    ratingAvg: 4.4,
    ratingCount: 14,
    reservedByCount: 1,
    details: {
      shortDescription: 'Studio design avec lit queen size, kitchenette et nettoyage périodique.',
      locationDescription: 'À proximité immédiate des restaurants, salle de sport et centre-ville.',
      rooms: 1,
      roomCount: 1,
      bedrooms: 1,
      bedroomCount: 1,
      beds: 1,
      bedCount: 1,
      bathrooms: 1,
      bathroomCount: 1,
      surface: 42,
      surfaceM2: 42,
      furnished: true,
      hasAC: true,
      hasWifi: true,
      fees: 5000,
      deposit: 55000,
      minAdvancePeriods: 5,
      advancePeriodUnit: BILLING_UNIT.DAY,
      paymentPeriodUnit: BILLING_UNIT.DAY,
      advanceCount: 5,
      commentsCount: 14,
      accessInstructions: 'Réception ouverte 24h/24 avec remise des clés à l’arrivée.',
      houseRules: 'Pièce d’identité obligatoire à l’arrivée. Non-fumeur.',
      additionalNotes: 'Petit-déjeuner disponible en option.',
      ...buildReviewDetails({
        averageOverall: 4.4,
        averageLocation: 4.5,
        averageCommunication: 4.6,
        starDistribution: { 1: 0, 2: 1, 3: 2, 4: 5, 5: 6 },
        comments: [
          {
            id: 'bonapriso-review-1',
            author: {
              name: 'Kevin R.',
              profilePhoto: 'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=300&q=80',
              city: 'Douala',
            },
            stars: 5,
            publishedAt: '2026-01-18T19:10:00.000Z',
            stayDurationValue: 5,
            stayDurationUnit: 'jours',
            stayDurationLabel: '5 jours',
            content: 'Studio très pratique pour un déplacement d’affaires, check-in rapide et très bonne communication.',
          },
        ],
      }),
    },
  },
  {
    key: 'non-meuble-biyem-assi',
    categorySlug: 'appartements-non-meubles-famille',
    hostEmail: 'host.details.two@djulah.com',
    propertyType: PROPERTY_TYPES.NON_MEUBLES,
    title: 'Maison non meublée Biyem-Assi',
    description: 'Maison spacieuse avec dépendance, idéale pour grande famille ou colocation.',
    price: 175000,
    billingUnit: BILLING_UNIT.MONTH,
    bookingFlow: BOOKING_FLOW.VISIT,
    visitFee: 7500,
    addressText: 'Montée Jouvence, Biyem-Assi, Yaoundé',
    city: 'Yaoundé',
    zone: 'Biyem-Assi',
    location: { type: 'Point', coordinates: [11.58641, 3.83027] },
    images: [
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=900&q=80',
      'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?w=900&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80',
    ],
    ratingAvg: 4.1,
    ratingCount: 11,
    reservedByCount: 0,
    details: {
      shortDescription: 'Maison 5 pièces avec garage, dépendance et vaste cour clôturée.',
      locationDescription: 'À moins de 10 minutes des grands axes et commerces du secteur.',
      rooms: 5,
      roomCount: 5,
      bedrooms: 4,
      bedroomCount: 4,
      beds: 0,
      bathrooms: 3,
      bathroomCount: 3,
      surface: 240,
      surfaceM2: 240,
      furnished: false,
      hasGarage: true,
      hasYard: true,
      hasParking: true,
      fees: 30000,
      deposit: 350000,
      minMonths: 4,
      advancePeriodUnit: BILLING_UNIT.MONTH,
      paymentPeriodUnit: BILLING_UNIT.MONTH,
      advanceCount: 4,
      commentsCount: 11,
      accessInstructions: 'Agent immobilier présent sur place pour les visites programmées.',
      houseRules: 'Sous-location interdite sans accord préalable.',
      additionalNotes: 'Travaux récents de peinture et plomberie.',
      ...buildReviewDetails({
        averageOverall: 4.1,
        averageLocation: 4.0,
        averageCommunication: 4.3,
        starDistribution: { 1: 0, 2: 1, 3: 3, 4: 4, 5: 3 },
        comments: [
          {
            id: 'biyem-review-1',
            author: {
              name: 'Raissa T.',
              profilePhoto: 'https://images.unsplash.com/photo-1546961329-78bef0414d7c?w=300&q=80',
              city: 'Yaoundé',
            },
            stars: 4,
            publishedAt: '2025-12-28T10:30:00.000Z',
            stayDurationValue: 6,
            stayDurationUnit: 'mois',
            stayDurationLabel: '6 mois',
            content: 'La maison est vaste et bien aérée. L’accès est bon et la communication avec l’agent a été rassurante.',
          },
        ],
      }),
    },
  },
  {
    key: 'commercial-bastos',
    categorySlug: 'espaces-commerciaux-plus',
    hostEmail: 'host.details.three@djulah.com',
    propertyType: PROPERTY_TYPES.COMMERCIAL,
    title: 'Bureau privé haut standing Bastos',
    description: 'Bureau privé haut standing avec salle d’attente, parking visiteurs et sécurité continue.',
    price: 190000,
    billingUnit: BILLING_UNIT.MONTH,
    bookingFlow: BOOKING_FLOW.VISIT,
    visitFee: 8000,
    addressText: 'Avenue Rosa Parks, Bastos, Yaoundé',
    city: 'Yaoundé',
    zone: 'Bastos',
    location: { type: 'Point', coordinates: [11.52891, 3.88351] },
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&q=80',
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&q=80',
      'https://images.unsplash.com/photo-1497366412874-3415097a27e7?w=900&q=80',
    ],
    ratingAvg: 4.7,
    ratingCount: 22,
    reservedByCount: 1,
    details: {
      shortDescription: 'Espace de bureaux modulable avec salle de réunion, climatisation centrale et fibre dédiée.',
      locationDescription: 'Au cœur de Bastos, près des institutions et services premium.',
      rooms: 4,
      roomCount: 4,
      bedrooms: 0,
      beds: 0,
      bathrooms: 2,
      bathroomCount: 2,
      surface: 145,
      surfaceM2: 145,
      seats: 10,
      wifi: true,
      coffeeIncluded: false,
      fees: 20000,
      deposit: 380000,
      minAdvancePeriods: 2,
      advancePeriodUnit: BILLING_UNIT.MONTH,
      paymentPeriodUnit: BILLING_UNIT.MONTH,
      advanceCount: 2,
      commentsCount: 22,
      accessInstructions: 'Visites en semaine entre 9h et 17h après confirmation.',
      houseRules: 'Usage administratif ou cabinet professionnel uniquement.',
      additionalNotes: 'Ascenseur, sécurité et groupe électrogène inclus.',
      ...buildReviewDetails({
        averageOverall: 4.7,
        averageLocation: 4.8,
        averageCommunication: 4.6,
        starDistribution: { 1: 0, 2: 0, 3: 2, 4: 8, 5: 12 },
        comments: [
          {
            id: 'commercial-bastos-review-1',
            author: {
              name: 'Gisèle N.',
              profilePhoto: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&q=80',
              city: 'Yaoundé',
            },
            stars: 5,
            publishedAt: '2026-02-14T08:10:00.000Z',
            stayDurationValue: 8,
            stayDurationUnit: 'mois',
            stayDurationLabel: '8 mois',
            content: 'Le bureau est très bien placé, l’immeuble est sérieux et la communication avec l’hôte est excellente.',
          },
          {
            id: 'commercial-bastos-review-2',
            author: {
              name: 'Patrick Z.',
              profilePhoto: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?w=300&q=80',
              city: 'Bertoua',
            },
            stars: 4,
            publishedAt: '2025-11-07T17:25:00.000Z',
            stayDurationValue: 2,
            stayDurationUnit: 'mois',
            stayDurationLabel: '2 mois',
            content: 'Cadre professionnel appréciable et parking visiteurs très utile.',
          },
        ],
      }),
    },
  },
];

const buildReservedBy = (clients, count) => clients.slice(0, count).map((client) => client._id);

const seed = async () => {
  try {
    await mongoose.connect(config.db.mongoUri);

    await Promise.all([
      Property.deleteMany({}),
      PropertyCategory.deleteMany({}),
      ClientPropertyState.deleteMany({}),
      HostAccount.deleteMany({ email: /details\.(one|two|three)@djulah\.com$/ }),
      ClientAccount.deleteMany({ email: /client\.details\.(one|two)@djulah\.com$/ }),
    ]);

    const categories = await PropertyCategory.insertMany(categoriesData);
    const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));

    const hosts = [];
    for (const hostData of hostsData) {
      const host = await HostAccount.create({
        ...hostData,
        isVerified: true,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
      });
      hosts.push(host);
    }
    const hostByEmail = new Map(hosts.map((host) => [host.email, host]));

    const clients = [];
    for (const clientData of clientsData) {
      const client = await ClientAccount.create({
        ...clientData,
        isVerified: true,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
      });
      clients.push(client);
    }

    const insertedProperties = [];
    for (const blueprint of propertyBlueprints) {
      const property = await Property.create({
        hostId: hostByEmail.get(blueprint.hostEmail)._id,
        propertyType: blueprint.propertyType,
        categoryId: categoryBySlug.get(blueprint.categorySlug)._id,
        title: blueprint.title,
        description: blueprint.description,
        price: blueprint.price,
        billingUnit: blueprint.billingUnit,
        bookingFlow: blueprint.bookingFlow,
        visitFee: blueprint.visitFee,
        addressText: blueprint.addressText,
        city: blueprint.city,
        zone: blueprint.zone,
        location: blueprint.location,
        images: blueprint.images,
        status: PROPERTY_STATUS.PUBLISHED,
        ratingAvg: blueprint.ratingAvg,
        ratingCount: blueprint.ratingCount,
        details: blueprint.details,
        reservedBy: buildReservedBy(clients, blueprint.reservedByCount),
      });
      insertedProperties.push({ key: blueprint.key, property });
    }

    await ClientPropertyState.insertMany([
      {
        clientId: clients[0]._id,
        propertyId: insertedProperties[0].property._id,
        isFavorite: true,
        lastViewedAt: new Date(),
      },
      {
        clientId: clients[0]._id,
        propertyId: insertedProperties[2].property._id,
        isFavorite: false,
        lastViewedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        clientId: clients[1]._id,
        propertyId: insertedProperties[3].property._id,
        isFavorite: true,
        lastViewedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
    ]);

    await ClientAccount.updateOne(
      { _id: clients[0]._id },
      {
        $set: {
          propertyViewHistory: [
            { propertyId: insertedProperties[0].property._id, viewedAt: new Date() },
            { propertyId: insertedProperties[2].property._id, viewedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) },
          ],
        },
      }
    );

    await ClientAccount.updateOne(
      { _id: clients[1]._id },
      {
        $set: {
          propertyViewHistory: [
            { propertyId: insertedProperties[3].property._id, viewedAt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          ],
        },
      }
    );

    console.log('\nDataset complet pour les détails de propriétés créé avec succès.\n');
    console.log('Catégories:');
    categories.forEach((category) => {
      console.log(`- ${category.title} | slug=${category.slug} | id=${category._id}`);
    });

    console.log('\nHôtes de test:');
    hosts.forEach((host) => {
      console.log(`- ${host.name} | ${host.email} | password=Test1234! | id=${host._id}`);
    });

    console.log('\nClients de test:');
    clients.forEach((client) => {
      console.log(`- ${client.name} | ${client.email} | password=Test1234! | id=${client._id}`);
    });

    console.log('\nPropriétés créées:');
    insertedProperties.forEach(({ key, property }) => {
      console.log(`- ${key} | ${property.title} | id=${property._id}`);
      console.log(`  GET /api/properties/${property._id}`);
      console.log(`  GET /api/properties/${property._id}/short-details`);
    });

    console.log('\nExemple favoris/auth:');
    console.log(`- Client favori FR: ${clients[0].email}`);
    console.log(`- Tester short details authentifié sur: /api/properties/${insertedProperties[0].property._id}/short-details`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Erreur lors du seeding property details dataset:', error);
    try {
      await mongoose.disconnect();
    } catch {}
    process.exit(1);
  }
};

seed();
