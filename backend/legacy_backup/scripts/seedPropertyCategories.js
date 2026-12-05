import 'dotenv/config';
import mongoose from 'mongoose';

import config from '../config/index.js';
import PropertyCategory from '../models/PropertyCategory.js';
import { PROPERTY_TYPES } from '../utils/enums.js';

const categories = [
  {
    slug: 'appartements-meubles',
    title: 'Appartements Meublés',
    imagePath: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.MEUBLES],
  },
  {
    slug: 'studios-meubles',
    title: 'Studios Meublés',
    imagePath: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.MEUBLES],
  },
  {
    slug: 'villas-meublees',
    title: 'Villas Meublées',
    imagePath: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.MEUBLES],
  },
  {
    slug: 'appartements-non-meubles',
    title: 'Appartements Non Meublés',
    imagePath: 'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.NON_MEUBLES],
  },
  {
    slug: 'studios-non-meubles',
    title: 'Studios Non Meublés',
    imagePath: 'https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.NON_MEUBLES],
  },
  {
    slug: 'maisons-non-meublees',
    title: 'Maisons Non Meublées',
    imagePath: 'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.NON_MEUBLES],
  },
  {
    slug: 'bureaux-commerciaux',
    title: 'Bureaux & Commerces',
    imagePath: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.COMMERCIAL],
  },
  {
    slug: 'boutiques-commerciales',
    title: 'Boutiques Commerciales',
    imagePath: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.COMMERCIAL],
  },
  {
    slug: 'entrepots-commerciaux',
    title: 'Entrepôts Commerciaux',
    imagePath: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1200&q=80',
    isStatic: true,
    allowedPropertyTypes: [PROPERTY_TYPES.COMMERCIAL],
  },
];

const seedPropertyCategories = async () => {
  try {
    console.log('🔗 Connexion à MongoDB...');
    await mongoose.connect(config.db.mongoUri);
    console.log('✅ MongoDB connecté.');

    const results = [];

    for (const category of categories) {
      const doc = await PropertyCategory.findOneAndUpdate(
        { slug: category.slug },
        { $set: category },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      results.push({
        id: String(doc._id),
        slug: doc.slug,
        title: doc.title,
        allowedPropertyTypes: doc.allowedPropertyTypes,
      });
    }

    console.log(`✅ ${results.length} catégories créées ou mises à jour.`);
    console.table(results);
  } catch (error) {
    console.error('❌ Erreur pendant le seed des catégories :', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Connexion MongoDB fermée.');
  }
};

seedPropertyCategories();
