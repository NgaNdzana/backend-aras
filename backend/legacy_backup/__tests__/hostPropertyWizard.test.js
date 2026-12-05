import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../server.js';

jest.setTimeout(30000);

const logHttp = (label, res) => {
  const method = res?.request?.method;
  const url = res?.request?.url;
  const status = res?.statusCode;
  const body = res?.body;
  console.log(`\n[TEST HTTP] ${label}`);
  if (method || url) console.log(`[TEST HTTP] ${method || ''} ${url || ''}`.trim());
  console.log(`[TEST HTTP] status=${status}`);
  console.log('[TEST HTTP] body=', body);
};

const uniqueEmail = () => `host_prop_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`;

const registerAndLoginHost = async ({ approvedKyc = true } = {}) => {
  const email = uniqueEmail();
  const password = 'Password1234';
  const confirmPassword = password;
  const username = 'Host Property Tester';

  const registerRes = await request(app)
    .post('/api/auth/host/register')
    .set('Accept-Language', 'fr')
    .send({ email, password, confirmPassword, username, hostRole: 'proprietaire' });

  expect(registerRes.statusCode).toBe(201);

  const HostAccount = (await import('../models/HostAccount.js')).default;
  const created = await HostAccount.findOne({ email }).select('+verificationCode');
  expect(created?.verificationCode).toBeTruthy();

  const verifyRes = await request(app)
    .post('/api/auth/host/verify-otp')
    .set('Accept-Language', 'fr')
    .send({ email, otp: created.verificationCode });

  expect(verifyRes.statusCode).toBe(200);

  await HostAccount.updateOne(
    { email },
    {
      $set: {
        isVerified: true,
        accountStatus: 'active',
        kycStatus: approvedKyc ? 'approved' : 'pending',
      },
    }
  );

  const loginRes = await request(app)
    .post('/api/auth/host/login')
    .set('Accept-Language', 'fr')
    .send({ email, password });

  expect(loginRes.statusCode).toBe(200);
  const token = loginRes.body?.data?.token;
  expect(token).toBeTruthy();

  const host = await HostAccount.findOne({ email });
  return { token, host };
};

const createCategory = async ({ slug = `studio-${Date.now()}`, title = 'Studio Test' } = {}) => {
  const PropertyCategory = (await import('../models/PropertyCategory.js')).default;
  return PropertyCategory.create({
    slug,
    title,
    imagePath: 'https://example.com/category.jpg',
  });
};

const createDraft = async ({ token, categoryId, propertyType = 'meubles', language = 'fr' }) => {
  const res = await request(app)
    .post('/api/properties/host')
    .set('Accept-Language', language)
    .set('Authorization', `Bearer ${token}`)
    .send({ propertyType, categoryId: String(categoryId) });

  logHttp(`create draft ${propertyType}`, res);
  return res;
};

const completeFurnishedUntilStep3 = async ({ token, categoryId }) => {
  const draftRes = await createDraft({ token, categoryId, propertyType: 'meubles' });
  expect(draftRes.statusCode).toBe(201);
  const propertyId = draftRes.body?.data?._id;

  const step1Res = await request(app)
    .patch(`/api/properties/host/${propertyId}/step-1`)
    .set('Accept-Language', 'fr')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Appartement meublé Test',
      propertyType: 'meubles',
      categoryId: String(categoryId),
      shortDescription: 'Appartement confortable',
      longDescription: 'Appartement meublé de test pour validations.',
    });
  expect(step1Res.statusCode).toBe(200);

  const step2Res = await request(app)
    .patch(`/api/properties/host/${propertyId}/step-2`)
    .set('Accept-Language', 'fr')
    .set('Authorization', `Bearer ${token}`)
    .send({
      pricePerNight: 25000,
      fees: 3000,
      availability: 'Disponible',
      cancellationPolicy: 'Flexible',
    });
  expect(step2Res.statusCode).toBe(200);

  const step3Res = await request(app)
    .patch(`/api/properties/host/${propertyId}/step-3`)
    .set('Accept-Language', 'fr')
    .set('Authorization', `Bearer ${token}`)
    .send({
      city: 'Yaoundé',
      zone: 'Bastos',
      locationDescription: 'Près du centre',
      accessInstructions: 'Entrée principale',
    });
  expect(step3Res.statusCode).toBe(200);

  return propertyId;
};

describe('Host Property Wizard', () => {
  test('create draft rejects invalid category id format', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });

    const res = await request(app)
      .post('/api/properties/host')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyType: 'meubles', categoryId: 'invalid-category-id' });

    logHttp('create draft invalid category format', res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Catégorie invalide.');
  });

  test('create draft rejects unsupported listing type for host', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-commercial-${Date.now()}` });

    const res = await request(app)
      .post('/api/properties/host')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyType: 'commercial', categoryId: String(category._id) });

    logHttp('create draft unsupported listing type', res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('"meubles"');
    expect(res.body.message).toContain('"non_meubles"');
  });

  test('step 1 rejects invalid propertyType in English', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-step1-en-${Date.now()}` });
    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'meubles', language: 'en' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    const res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-1`)
      .set('Accept-Language', 'en')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated title',
        propertyType: 'villa',
        categoryId: String(category._id),
        shortDescription: 'Short desc',
        longDescription: 'Long desc',
      });

    logHttp('step1 invalid propertyType en', res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid property type.');
  });

  test('host without approved KYC cannot create a property and gets coherent message', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: false });
    const category = await createCategory({ slug: `cat-kyc-${Date.now()}` });

    const res = await request(app)
      .post('/api/properties/host')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyType: 'meubles', categoryId: String(category._id) });

    logHttp('create property without approved kyc', res);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("KYC non approuvé : seules les opérations de lecture (GET) sont autorisées.");
  });

  test('furnished flow blocks step 2 when step 1 is incomplete with precise French fields', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-meubles-${Date.now()}` });

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'meubles' });
    expect(draftRes.statusCode).toBe(201);

    const propertyId = draftRes.body?.data?._id;
    const step2Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-2`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ pricePerNight: 25000, fees: 3000, availability: 'Disponible immédiatement', cancellationPolicy: 'Flexible' });

    logHttp('furnished step2 blocked because step1 incomplete', step2Res);

    expect(step2Res.statusCode).toBe(400);
    expect(step2Res.body.success).toBe(false);
    expect(step2Res.body.message).toContain("Impossible de passer à l'étape 2");
    expect(step2Res.body.message).toContain('Description courte');
    expect(step2Res.body.message).toContain('Description longue');
    expect(step2Res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['shortDescription', 'longDescription']));
  });

  test('step 3 is blocked for non furnished property when step 2 is incomplete', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-block-step3-${Date.now()}` });

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'non_meubles' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    const step1Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-1`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Appartement test',
        propertyType: 'non_meubles',
        categoryId: String(category._id),
        shortDescription: 'Court résumé',
        longDescription: 'Description longue complète',
      });
    expect(step1Res.statusCode).toBe(200);

    const step3Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-3`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        city: 'Yaoundé',
        zone: 'Melen',
        locationDescription: 'Près du campus',
        amenities: ['Wifi'],
      });

    logHttp('step3 blocked because step2 incomplete', step3Res);

    expect(step3Res.statusCode).toBe(400);
    expect(step3Res.body.message).toContain("Impossible de passer à l'étape 3");
    expect(step3Res.body.message).toContain('Caution');
    expect(step3Res.body.message).toContain('Mois minimum');
  });

  test('furnished flow succeeds step by step and returns coherent success messages', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-furnished-${Date.now()}` });
    const Property = (await import('../models/Property.js')).default;

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'meubles' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    const step1Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-1`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Appartement meublé Bastos',
        propertyType: 'meubles',
        categoryId: String(category._id),
        shortDescription: 'Appartement calme et lumineux',
        longDescription: 'Bel appartement meublé avec séjour spacieux et cuisine équipée.',
      });

    logHttp('furnished step1 success', step1Res);
    expect(step1Res.statusCode).toBe(200);
    expect(step1Res.body.message).toBe('Étape 1 mise à jour.');

    const step2Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-2`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pricePerNight: 35000,
        fees: 5000,
        availability: 'Disponible cette semaine',
        cancellationPolicy: 'Annulation gratuite sous 48h',
      });

    logHttp('furnished step2 success', step2Res);
    expect(step2Res.statusCode).toBe(200);
    expect(step2Res.body.message).toBe('Étape 2 mise à jour.');

    const step3Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-3`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        city: 'Yaoundé',
        zone: 'Bastos',
        locationDescription: 'À 5 minutes de l’avenue principale',
        accessInstructions: 'Prendre la rue derrière la pharmacie',
        lng: 11.5174,
        lat: 3.888,
      });

    logHttp('furnished step3 success', step3Res);
    expect(step3Res.statusCode).toBe(200);
    expect(step3Res.body.message).toBe('Étape 3 mise à jour.');

    await Property.updateOne(
      { _id: propertyId },
      { $set: { images: ['https://example.com/property-1.jpg'] } }
    );

    const step4Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-4`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        houseRules: 'Pas de fêtes ni de bruit après 22h',
        additionalNotes: 'Le gardien peut aider à l’arrivée',
      });

    logHttp('furnished step4 success', step4Res);
    expect(step4Res.statusCode).toBe(200);
    expect(step4Res.body.message).toBe('Étape 4 mise à jour.');

    const property = await Property.findById(propertyId).lean();
    expect(property.billingUnit).toBe('night');
    expect(property.details.creationStep).toBe(4);
    expect(property.details.shortDescription).toBe('Appartement calme et lumineux');
    expect(property.details.houseRules).toBe('Pas de fêtes ni de bruit après 22h');
    expect(property.images).toHaveLength(1);
  });

  test('non furnished flow returns coherent English validation when required fields are missing', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-unfurnished-${Date.now()}` });

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'non_meubles', language: 'en' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    await request(app)
      .patch(`/api/properties/host/${propertyId}/step-1`)
      .set('Accept-Language', 'en')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Long stay apartment',
        propertyType: 'non_meubles',
        categoryId: String(category._id),
        shortDescription: 'Quiet long-stay apartment',
        longDescription: 'A practical unfurnished apartment for medium and long stays.',
      });

    const step2Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-2`)
      .set('Accept-Language', 'en')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pricePerNight: 180000,
      });

    logHttp('non furnished step2 validation error', step2Res);

    expect(step2Res.statusCode).toBe(400);
    expect(step2Res.body.success).toBe(false);
    expect(step2Res.body.message).toContain('Step 2 is incomplete');
    expect(step2Res.body.message).toContain('Deposit');
    expect(step2Res.body.message).toContain('Minimum months');
    expect(step2Res.body.message).toContain('Special conditions');
    expect(step2Res.body.message).toContain('House rules');
  });

  test('step 4 rejects completion when no photos are present yet', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-step4-nophotos-${Date.now()}` });
    const propertyId = await completeFurnishedUntilStep3({ token, categoryId: category._id });

    const res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-4`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        houseRules: 'Respecter le voisinage',
        additionalNotes: 'Appeler avant arrivée',
      });

    logHttp('step4 without photos', res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Étape 4 incomplète');
    expect(res.body.message).toContain('Photos');
    expect(res.body.errors.map((e) => e.field)).toContain('images');
  });

  test('get my property by id does not allow another host to access it', async () => {
    const { token: ownerToken } = await registerAndLoginHost({ approvedKyc: true });
    const { token: otherToken } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-owner-${Date.now()}` });

    const draftRes = await createDraft({ token: ownerToken, categoryId: category._id, propertyType: 'meubles' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    const res = await request(app)
      .get(`/api/properties/host/${propertyId}`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${otherToken}`);

    logHttp('get property by id forbidden to another host', res);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Propriété introuvable.');
  });

  test('image upload endpoint rejects when no image is sent', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-images-max-${Date.now()}` });

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'meubles' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    const res = await request(app)
      .post(`/api/properties/host/${propertyId}/images`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('upload images none sent', res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Aucune image envoyée.');
  });

  test('non furnished flow succeeds with amenities and monthly billing', async () => {
    const { token } = await registerAndLoginHost({ approvedKyc: true });
    const category = await createCategory({ slug: `cat-nonmeubles-${Date.now()}` });
    const Property = (await import('../models/Property.js')).default;

    const draftRes = await createDraft({ token, categoryId: category._id, propertyType: 'non_meubles' });
    expect(draftRes.statusCode).toBe(201);
    const propertyId = draftRes.body?.data?._id;

    await request(app)
      .patch(`/api/properties/host/${propertyId}/step-1`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Appartement non meublé Odza',
        propertyType: 'non_meubles',
        categoryId: String(category._id),
        shortDescription: 'Idéal pour long séjour',
        longDescription: 'Appartement spacieux et adapté à une location longue durée.',
      });

    const step2Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-2`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pricePerNight: 200000,
        deposit: 100000,
        minMonths: 6,
        specialConditions: 'Paiement trimestriel accepté',
        houseRules: 'Pas de sous-location',
      });

    logHttp('non furnished step2 success', step2Res);
    expect(step2Res.statusCode).toBe(200);

    const step3Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-3`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        city: 'Yaoundé',
        zone: 'Odza',
        locationDescription: 'Proche de l’axe principal et des commerces',
        amenities: ['Cuisine', 'Wifi', 'Parking gratuit'],
        accessInstructions: 'Entrée à côté du supermarché',
      });

    logHttp('non furnished step3 success', step3Res);
    expect(step3Res.statusCode).toBe(200);

    await Property.updateOne(
      { _id: propertyId },
      { $set: { images: ['https://example.com/property-2.jpg'] } }
    );

    const step4Res = await request(app)
      .patch(`/api/properties/host/${propertyId}/step-4`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({
        additionalNotes: 'Compteur individuel déjà installé',
      });

    logHttp('non furnished step4 success', step4Res);
    expect(step4Res.statusCode).toBe(200);
    expect(step4Res.body.message).toBe('Étape 4 mise à jour.');

    const property = await Property.findById(propertyId).lean();
    expect(property.billingUnit).toBe('month');
    expect(property.details.creationStep).toBe(4);
    expect(property.details.amenities).toEqual(['Cuisine', 'Wifi', 'Parking gratuit']);
    expect(property.details.specialConditions).toBe('Paiement trimestriel accepté');
  });
});
