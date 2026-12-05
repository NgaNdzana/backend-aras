// backend/scripts/seedMassProperties.js
// ─────────────────────────────────────────────────────────────────
// Script de seed : crée 50 propriétés publiées (meublées & non meublées)
// avec des données réalistes et des images cohérentes (Unsplash / Pexels).
//
// Usage :
//   node backend/scripts/seedMassProperties.js
//
// Le script :
//   1. Vérifie / crée les catégories nécessaires
//   2. Vérifie / crée un compte hôte de test
//   3. Génère 50 propriétés publiées (25 meublées, 25 non meublées)
//   4. Affiche un résumé complet en console
// ─────────────────────────────────────────────────────────────────
import mongoose from 'mongoose';
import config from '../config/index.js';
import Property from '../models/Property.js';
import PropertyCategory from '../models/PropertyCategory.js';
import HostAccount from '../models/HostAccount.js';
import {
    PROPERTY_TYPES,
    PROPERTY_STATUS,
    HOST_ROLES,
    ACCOUNT_STATUS,
    BILLING_UNIT,
    BOOKING_FLOW,
} from '../utils/enums.js';

// ─── Librairie d'images réelles (Unsplash / Pexels) ──────────────
// Images de logements meublés (intérieur chaleureux, bien décoré)
const IMAGES_MEUBLES = [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80',
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80',
    'https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=800&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80',
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80',
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&q=80',
    'https://images.unsplash.com/photo-1615529328331-f8917597711f?w=800&q=80',
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
    'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&q=80',
    'https://images.unsplash.com/photo-1574643156929-51fa098b0394?w=800&q=80',
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80',
];

// Images de logements non meublés (espaces vides, lumineux)
const IMAGES_NON_MEUBLES = [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
    'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=800&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80',
    'https://images.unsplash.com/photo-1544984243-ec57ea16fe25?w=800&q=80',
    'https://images.unsplash.com/photo-1560185127-6a24ed29f857?w=800&q=80',
    'https://images.unsplash.com/photo-1526308422422-6a57b9536a5d?w=800&q=80',
    'https://images.unsplash.com/photo-1565183997392-2f6f122e5912?w=800&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80',
    'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&q=80',
    'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=800&q=80',
    'https://images.unsplash.com/photo-1556912173-3bb406ef7e8f?w=800&q=80',
    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&q=80',
    'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?w=800&q=80',
    'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&q=80',
];

// ─── Helper : choisit N images distinctes depuis une liste ────────
const pick = (list, n = 2) => {
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(n, list.length));
};

// ─── Données de localisation (Yaoundé + Douala) ──────────────────
const LOCATIONS = [
    // Yaoundé centre
    { city: 'Yaoundé', zone: 'Centre-Ville', lng: 11.5174, lat: 3.8667 },
    { city: 'Yaoundé', zone: 'Bastos', lng: 11.5274, lat: 3.8807 },
    { city: 'Yaoundé', zone: 'Nlongkak', lng: 11.5124, lat: 3.8787 },
    { city: 'Yaoundé', zone: 'Mvog-Ada', lng: 11.5054, lat: 3.8597 },
    { city: 'Yaoundé', zone: 'Étoa-Meki', lng: 11.5004, lat: 3.8707 },
    { city: 'Yaoundé', zone: 'Mvan', lng: 11.5374, lat: 3.8517 },
    { city: 'Yaoundé', zone: 'Mimboman', lng: 11.5524, lat: 3.8587 },
    { city: 'Yaoundé', zone: 'Essos', lng: 11.5724, lat: 3.8767 },
    { city: 'Yaoundé', zone: 'Biyem-Assi', lng: 11.5874, lat: 3.8267 },
    { city: 'Yaoundé', zone: 'Omnisport', lng: 11.5524, lat: 3.8907 },
    { city: 'Yaoundé', zone: 'Mendong', lng: 11.4974, lat: 3.8367 },
    { city: 'Yaoundé', zone: 'Ngousso', lng: 11.5774, lat: 3.8417 },
    { city: 'Yaoundé', zone: 'Obili', lng: 11.5024, lat: 3.8827 },
    { city: 'Yaoundé', zone: 'Hippo-Drome', lng: 11.5204, lat: 3.8637 },
    { city: 'Yaoundé', zone: 'Quartier du Lac', lng: 11.5254, lat: 3.8557 },
    // Douala
    { city: 'Douala', zone: 'Bonapriso', lng: 9.6954, lat: 4.0567 },
    { city: 'Douala', zone: 'Bonanjo', lng: 9.6994, lat: 4.0457 },
    { city: 'Douala', zone: 'Bali', lng: 9.7054, lat: 4.0617 },
    { city: 'Douala', zone: 'Akwa', lng: 9.7104, lat: 4.0517 },
    { city: 'Douala', zone: 'Makepe', lng: 9.7354, lat: 4.0667 },
    { city: 'Douala', zone: 'Bastos-Douala', lng: 9.7204, lat: 4.0407 },
    { city: 'Douala', zone: 'Deido', lng: 9.7154, lat: 4.0707 },
    { city: 'Douala', zone: 'Ndokotti', lng: 9.7004, lat: 4.0387 },
    { city: 'Douala', zone: 'Logbessou', lng: 9.7654, lat: 4.0787 },
    { city: 'Douala', zone: 'Kotto', lng: 9.7454, lat: 4.0267 },
];

// ─── Templates de propriétés MEUBLÉES ────────────────────────────
const MEUBLES_TEMPLATES = [
    {
        titleFn: (z) => `Studio Meublé Moderne à ${z}`,
        price: 35000, billingUnit: BILLING_UNIT.NIGHT, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 1, bathrooms: 1, surface: 32, furnished: true, hasAC: true }),
        descFn: (z) => `Charmant studio entièrement meublé dans le quartier animé de ${z}. Idéal pour courts séjours. Climatisation, WiFi inclus.`,
        images: 2,
    },
    {
        titleFn: (z) => `Appartement 2 Pièces Cosy à ${z}`,
        price: 65000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 2, bathrooms: 1, surface: 55, furnished: true, hasParking: true }),
        descFn: (z) => `Bel appartement 2 pièces meublé avec goût, situé à ${z}. Parking privatif disponible. Toutes commodités à proximité.`,
        images: 3,
    },
    {
        titleFn: (z) => `Appartement 3 Pièces Familial à ${z}`,
        price: 110000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 3, bathrooms: 2, surface: 85, furnished: true, hasAC: true, hasParking: true }),
        descFn: (z) => `Spacieux appartement 3 pièces meublé pour familles, dans le quartier résidentiel de ${z}. Sécurisé 24h/24.`,
        images: 4,
    },
    {
        titleFn: (z) => `Villa Meublée de Standing à ${z}`,
        price: 350000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 10000,
        detailsFn: () => ({ rooms: 5, bathrooms: 3, surface: 250, furnished: true, hasPool: true, hasGarden: true }),
        descFn: (z) => `Magnifique villa entièrement meublée dans un cadre verdoyant à ${z}. Piscine privée, jardin paysager, gardien.`,
        images: 4,
    },
    {
        titleFn: (z) => `Chambre Meublée Sécurisée à ${z}`,
        price: 18000, billingUnit: BILLING_UNIT.NIGHT, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 1, bathrooms: 1, surface: 22, furnished: true }),
        descFn: (z) => `Chambre propre et bien équipée avec salle de bain privée dans ${z}. Accès sécurisé, linge fourni. Parfait pour voyageurs.`,
        images: 1,
    },
    {
        titleFn: (z) => `Penthouse Meublé Vue Panoramique à ${z}`,
        price: 200000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 4, bathrooms: 2, surface: 160, furnished: true, hasAC: true, hasTerrace: true }),
        descFn: (z) => `Penthouse de luxe au dernier étage avec terrasse panoramique sur ${z}. Entièrement meublé haut de gamme, cuisine équipée américaine.`,
        images: 4,
    },
    {
        titleFn: (z) => `Suite Meublée Résidence Sécurisée à ${z}`,
        price: 90000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 2, bathrooms: 2, surface: 70, furnished: true, hasAC: true }),
        descFn: (z) => `Suite meublée dans une résidence gardée 24h/24 à ${z}. Générateur électrique, eau chaude en permanence, internet fibre.`,
        images: 3,
    },
    {
        titleFn: (z) => `Studio Duplex Meublé à ${z}`,
        price: 50000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.RENT,
        detailsFn: () => ({ rooms: 1, bathrooms: 1, surface: 45, furnished: true, hasTerrace: true }),
        descFn: (z) => `Unique studio duplex sur deux niveaux, entièrement meublé et équipé, avec terrasse, idéalement situé à ${z}.`,
        images: 2,
    },
    {
        titleFn: (z) => `Appartement Haut Standing Meublé à ${z}`,
        price: 145000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 5000,
        detailsFn: () => ({ rooms: 3, bathrooms: 2, surface: 110, furnished: true, hasPool: false, hasParking: true }),
        descFn: (z) => `Appartement haut standing 3 pièces en résidence fermée à ${z}. Électroménager haut de gamme, meublé avec soin.`,
        images: 3,
    },
];

// ─── Templates de propriétés NON MEUBLÉES ────────────────────────
const NON_MEUBLES_TEMPLATES = [
    {
        titleFn: (z) => `Chambre Disponible À Louer à ${z}`,
        price: 15000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 1000,
        detailsFn: () => ({ rooms: 1, bathrooms: 1, surface: 18, furnished: false }),
        descFn: (z) => `Chambre spacieuse non meublée à louer dans ${z}. Idéale pour étudiant ou célibataire. Accès eau et électricité.`,
        images: 1,
    },
    {
        titleFn: (z) => `Appartement Vide 2 Pièces à ${z}`,
        price: 55000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 2000,
        detailsFn: () => ({ rooms: 2, bathrooms: 1, surface: 60, furnished: false }),
        descFn: (z) => `Bel appartement vide de 2 pièces bien ventilé, au cœur de ${z}. Cour commune, eau courante, gardiennage.`,
        images: 2,
    },
    {
        titleFn: (z) => `Appartement Vide 3 Pièces à ${z}`,
        price: 80000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 3000,
        detailsFn: () => ({ rooms: 3, bathrooms: 1, surface: 90, furnished: false }),
        descFn: (z) => `Grand appartement non meublé de 3 pièces dans le quartier animé de ${z}. Lumineux, rangements intégrés, quartier calme.`,
        images: 2,
    },
    {
        titleFn: (z) => `Maison Non Meublée 4 Pièces à ${z}`,
        price: 120000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 5000,
        detailsFn: () => ({ rooms: 4, bathrooms: 2, surface: 140, furnished: false, hasYard: true }),
        descFn: (z) => `Maison traditionnelle 4 pièces non meublée avec cour à ${z}. Idéale pour grande famille. Puits et électricité disponibles.`,
        images: 3,
    },
    {
        titleFn: (z) => `Villa Non Meublée 6 Pièces à ${z}`,
        price: 250000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 10000,
        detailsFn: () => ({ rooms: 6, bathrooms: 3, surface: 300, furnished: false, hasYard: true, hasGarage: true }),
        descFn: (z) => `Grande villa non meublée de 6 pièces dans un quartier prisé de ${z}. Garage double, grande cour, générateur dédié.`,
        images: 4,
    },
    {
        titleFn: (z) => `Studio Vide à Louer à ${z}`,
        price: 25000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 1500,
        detailsFn: () => ({ rooms: 1, bathrooms: 1, surface: 28, furnished: false }),
        descFn: (z) => `Studio vide propre et lumineux dans le quartier de ${z}. Kitchenette intégrée, douche moderne, à deux pas des transports.`,
        images: 1,
    },
    {
        titleFn: (z) => `Appartement 4 Pièces Vide à ${z}`,
        price: 140000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 5000,
        detailsFn: () => ({ rooms: 4, bathrooms: 2, surface: 120, furnished: false, hasParking: true }),
        descFn: (z) => `Appartement non meublé très spacieux de 4 pièces avec parking privé à ${z}. Parfait pour famille ou colocation.`,
        images: 3,
    },
    {
        titleFn: (z) => `Appartement Neuf Non Meublé à ${z}`,
        price: 100000, billingUnit: BILLING_UNIT.MONTH, bookingFlow: BOOKING_FLOW.VISIT,
        visitFee: 3000,
        detailsFn: () => ({ rooms: 3, bathrooms: 2, surface: 95, furnished: false }),
        descFn: (z) => `Appartement neuf non meublé de 3 pièces en immeuble sécurisé à ${z}. Livré brut, idéal pour décoration personnalisée.`,
        images: 2,
    },
];

// ─── Génération des 50 propriétés ─────────────────────────────────
const buildPropertiesData = (catMeublesId, catNonMeublesId) => {
    const properties = [];

    // 25 meublées
    for (let i = 0; i < 25; i++) {
        const template = MEUBLES_TEMPLATES[i % MEUBLES_TEMPLATES.length];
        const loc = LOCATIONS[i % LOCATIONS.length];
        // Légère variation des coordonnées pour éviter les doublons exacts
        const lngVariation = (Math.random() - 0.5) * 0.01;
        const latVariation = (Math.random() - 0.5) * 0.01;
        properties.push({
            propertyType: PROPERTY_TYPES.MEUBLES,
            categoryId: catMeublesId,
            title: template.titleFn(loc.zone),
            description: template.descFn(loc.zone),
            price: template.price + Math.floor(Math.random() * 5000),
            billingUnit: template.billingUnit,
            bookingFlow: template.bookingFlow,
            visitFee: template.visitFee || 0,
            city: loc.city,
            zone: loc.zone,
            addressText: `Quartier ${loc.zone}, ${loc.city}`,
            location: {
                type: 'Point',
                coordinates: [
                    parseFloat((loc.lng + lngVariation).toFixed(6)),
                    parseFloat((loc.lat + latVariation).toFixed(6)),
                ],
            },
            images: pick(IMAGES_MEUBLES, template.images),
            details: template.detailsFn(),
            ratingAvg: parseFloat((3.0 + Math.random() * 2.0).toFixed(1)),
            ratingCount: Math.floor(Math.random() * 80),
        });
    }

    // 25 non meublées
    for (let i = 0; i < 25; i++) {
        const template = NON_MEUBLES_TEMPLATES[i % NON_MEUBLES_TEMPLATES.length];
        // Décalage de 5 dans la liste LOCATIONS pour diversifier
        const loc = LOCATIONS[(i + 5) % LOCATIONS.length];
        const lngVariation = (Math.random() - 0.5) * 0.01;
        const latVariation = (Math.random() - 0.5) * 0.01;
        properties.push({
            propertyType: PROPERTY_TYPES.NON_MEUBLES,
            categoryId: catNonMeublesId,
            title: template.titleFn(loc.zone),
            description: template.descFn(loc.zone),
            price: template.price + Math.floor(Math.random() * 5000),
            billingUnit: template.billingUnit,
            bookingFlow: template.bookingFlow,
            visitFee: template.visitFee || 0,
            city: loc.city,
            zone: loc.zone,
            addressText: `Quartier ${loc.zone}, ${loc.city}`,
            location: {
                type: 'Point',
                coordinates: [
                    parseFloat((loc.lng + lngVariation).toFixed(6)),
                    parseFloat((loc.lat + latVariation).toFixed(6)),
                ],
            },
            images: pick(IMAGES_NON_MEUBLES, template.images),
            details: template.detailsFn(),
            ratingAvg: parseFloat((2.5 + Math.random() * 2.5).toFixed(1)),
            ratingCount: Math.floor(Math.random() * 60),
        });
    }

    return properties;
};

// ─── Script principal ─────────────────────────────────────────────
const seed = async () => {
    try {
        console.log('\n🔗 Connexion à MongoDB...');
        await mongoose.connect(config.db.mongoUri);
        console.log('✅ Connecté.\n');

        // ── 1. Récupère ou crée les catégories ───────────────────────
        console.log('📂 Vérification des catégories...');
        let catMeubles = await PropertyCategory.findOne({ slug: 'appartements-meubles' });
        if (!catMeubles) {
            catMeubles = await PropertyCategory.create({
                slug: 'appartements-meubles',
                title: 'Appartements Meublés',
                imagePath: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&q=80',
                isStatic: true,
                allowedPropertyTypes: [PROPERTY_TYPES.MEUBLES],
            });
            console.log('  → Catégorie "Appartements Meublés" créée.');
        } else {
            console.log('  → Catégorie "Appartements Meublés" déjà existante.');
        }

        let catNonMeubles = await PropertyCategory.findOne({ slug: 'appartements-non-meubles' });
        if (!catNonMeubles) {
            catNonMeubles = await PropertyCategory.create({
                slug: 'appartements-non-meubles',
                title: 'Appartements Non Meublés',
                imagePath: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
                isStatic: true,
                allowedPropertyTypes: [PROPERTY_TYPES.NON_MEUBLES],
            });
            console.log('  → Catégorie "Appartements Non Meublés" créée.');
        } else {
            console.log('  → Catégorie "Appartements Non Meublés" déjà existante.');
        }
        console.log('✅ Catégories prêtes.\n');

        // ── 2. Récupère ou crée le compte hôte de test ───────────────
        const HOST_EMAIL = 'host.mass-seed@djulah.com';
        console.log(`🏢 Vérification du compte hôte (${HOST_EMAIL})...`);
        let host = await HostAccount.findOne({ email: HOST_EMAIL });
        if (!host) {
            host = await HostAccount.create({
                email: HOST_EMAIL,
                password: 'Test1234!',
                name: 'Hôte Mass Seed',
                isVerified: true,
                accountStatus: ACCOUNT_STATUS.ACTIVE,
                hostRole: HOST_ROLES.PROPRIETAIRE,
            });
            console.log('  → Compte hôte créé.');
        } else {
            console.log('  → Compte hôte déjà existant.');
        }
        console.log(`✅ Hôte prêt (ID: ${host._id}).\n`);

        // ── 3. Génère et insère les 50 propriétés ────────────────────
        console.log('🏠 Génération de 50 propriétés...');
        const propertiesData = buildPropertiesData(catMeubles._id, catNonMeubles._id);

        const toInsert = propertiesData.map((p) => ({
            ...p,
            hostId: host._id,
            status: PROPERTY_STATUS.PUBLISHED,  // ← Directement publiées pour les clients
        }));

        const inserted = await Property.insertMany(toInsert, { ordered: false });
        console.log(`✅ ${inserted.length} propriétés publiées créées.\n`);

        // ── 4. Résumé ────────────────────────────────────────────────
        const meubleCount = inserted.filter((p) => p.propertyType === PROPERTY_TYPES.MEUBLES).length;
        const nonMeubleCount = inserted.filter((p) => p.propertyType === PROPERTY_TYPES.NON_MEUBLES).length;

        console.log('═══════════════════════════════════════════════════');
        console.log('📋  RÉSUMÉ DES DONNÉES CRÉÉES');
        console.log('═══════════════════════════════════════════════════\n');
        console.log(`🏠  Total propriétés : ${inserted.length}`);
        console.log(`    ✔ Meublées       : ${meubleCount}`);
        console.log(`    ✔ Non Meublées   : ${nonMeubleCount}\n`);
        console.log(`📂  Catégories :`);
        console.log(`    Meublées     → ID: ${catMeubles._id}`);
        console.log(`    Non Meublées → ID: ${catNonMeubles._id}\n`);
        console.log(`🔑  Hôte de test :`);
        console.log(`    Email    : ${HOST_EMAIL}`);
        console.log(`    Password : Test1234!`);
        console.log(`    ID       : ${host._id}\n`);
        console.log(`📌  Coordonnées test (centre Yaoundé) : lat=3.8667, lng=11.5174`);
        console.log(`📌  Coordonnées test (centre Douala)  : lat=4.0567, lng=9.6954\n`);
        console.log('📌  EXEMPLES POSTMAN :');
        console.log(`    GET /api/properties/${inserted[0]._id}`);
        console.log(`    GET /api/client/dashboard?propertyType=meubles&categoryId=${catMeubles._id}&lat=3.8667&lng=11.5174&radiusKm=10&page=1`);
        console.log('\n═══════════════════════════════════════════════════\n');

        // Liste détaillée des propriétés
        console.log('🗒️  LISTE DES PROPRIÉTÉS CRÉÉES :');
        inserted.forEach((p, i) => {
            const type = p.propertyType === PROPERTY_TYPES.MEUBLES ? '🛋️  Meublé   ' : '🪑  Non Meublé';
            console.log(`  [${String(i + 1).padStart(2, '0')}] ${type}  |  ${p.city} / ${p.zone}  |  ${p.price.toLocaleString()} FCFA  |  ${p.title}`);
        });
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('❌ Erreur de seeding :', error);
        process.exit(1);
    }
};

seed();
