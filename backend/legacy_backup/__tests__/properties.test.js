import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../server.js';

jest.setTimeout(20000);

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

const uniqueEmail = () => `prop_client_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`;

const registerVerifyClient = async () => {
  const email = uniqueEmail();
  const password = 'Password1234';
  const name = 'Property Client';

  const registerRes = await request(app)
    .post('/api/auth/client/register')
    .set('Accept-Language', 'fr')
    .send({ email, password, name });

  expect(registerRes.statusCode).toBe(201);

  const ClientAccount = (await import('../models/ClientAccount.js')).default;
  const created = await ClientAccount.findOne({ email }).select('+verificationCode');
  expect(created?.verificationCode).toBeTruthy();

  const verifyRes = await request(app)
    .post('/api/auth/client/verify-otp')
    .set('Accept-Language', 'fr')
    .send({ email, otp: created.verificationCode });

  expect(verifyRes.statusCode).toBe(200);
  const token = verifyRes.body?.data?.token;
  expect(token).toBeTruthy();

  return { token, email };
};

const seedConstantDataset = async () => {
  const PropertyCategory = (await import('../models/PropertyCategory.js')).default;
  const Property = (await import('../models/Property.js')).default;
  const HostAccount = (await import('../models/HostAccount.js')).default;

  const host = await HostAccount.create({
    email: `seed_host_${Date.now()}@example.com`,
    password: 'Password1234',
    isVerified: true,
    accountStatus: 'active',
    hostRole: 'proprietaire',
  });

  const catStudio = await PropertyCategory.create({
    slug: 'studio',
    title: 'Studio',
    imagePath: 'https://example.com/studio.jpg',
  });
  const catBureau = await PropertyCategory.create({
    slug: 'bureau',
    title: 'Bureau',
    imagePath: 'https://example.com/bureau.jpg',
  });

  // Near Yaounde (approx)
  const p1 = await Property.create({
    hostId: host._id,
    propertyType: 'meubles',
    categoryId: catStudio._id,
    title: 'Furnished Studio Near',
    description: 'Seeded for tests',
    price: 10000,
    bookingFlow: 'rent',
    visitFee: 0,
    location: { type: 'Point', coordinates: [11.5174, 3.888] },
    images: [],
    status: 'published',
  });

  // Far away
  const p2 = await Property.create({
    hostId: host._id,
    propertyType: 'meubles',
    categoryId: catStudio._id,
    title: 'Furnished Studio Far',
    description: 'Seeded for tests',
    price: 12000,
    bookingFlow: 'rent',
    visitFee: 0,
    location: { type: 'Point', coordinates: [9.7679, 4.0511] },
    images: [],
    status: 'published',
  });

  const p3 = await Property.create({
    hostId: host._id,
    propertyType: 'commercial',
    categoryId: catBureau._id,
    title: 'Commercial Bureau Near',
    description: 'Seeded for tests',
    price: 50000,
    bookingFlow: 'visit',
    visitFee: 1500,
    location: { type: 'Point', coordinates: [11.517, 3.887] },
    images: [],
    status: 'published',
  });

  return {
    host,
    categories: { studio: catStudio, bureau: catBureau },
    properties: { p1, p2, p3 },
  };
};

const pickRandomItems = (items, count) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
};

describe('Properties (automatic)', () => {
  test('public listing returns pagination', async () => {
    await seedConstantDataset();

    const res = await request(app)
      .get('/api/properties?page=1&limit=10')
      .set('Accept-Language', 'fr');

    logHttp('properties list public', res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body.data).toHaveProperty('items');
    expect(res.body.data).toHaveProperty('pagination');
  });

  test('filters: category + type returns expected items', async () => {
    const seeded = await seedConstantDataset();

    const resCat = await request(app)
      .get('/api/properties?propertyType=meubles&page=1&limit=50')
      .set('Accept-Language', 'fr');

    logHttp('properties filter propertyType=meubles', resCat);
    expect(resCat.statusCode).toBe(200);
    const idsCat = (resCat.body.data?.items || []).map((p) => String(p._id));
    expect(idsCat).toEqual(expect.arrayContaining([String(seeded.properties.p1._id), String(seeded.properties.p2._id)]));
    expect(idsCat).not.toContain(String(seeded.properties.p3._id));

    const resType = await request(app)
      .get('/api/properties?category=bureau&page=1&limit=50')
      .set('Accept-Language', 'fr');

    logHttp('properties filter category=bureau', resType);
    expect(resType.statusCode).toBe(200);
    const idsType = (resType.body.data?.items || []).map((p) => String(p._id));
    expect(idsType).toContain(String(seeded.properties.p3._id));
    expect(idsType).not.toContain(String(seeded.properties.p1._id));
  });

  test('filters: geo radius returns only nearby items', async () => {
    const seeded = await seedConstantDataset();

    // center near Yaounde, small radius should include p1 and p3 but not p2 (Douala)
    const res = await request(app)
      .get('/api/properties?lat=3.888&lng=11.5174&radiusKm=5&page=1&limit=50')
      .set('Accept-Language', 'fr');

    logHttp('properties filter geo radiusKm=5', res);
    expect(res.statusCode).toBe(200);
    const ids = (res.body.data?.items || []).map((p) => String(p._id));
    expect(ids).toEqual(expect.arrayContaining([String(seeded.properties.p1._id), String(seeded.properties.p3._id)]));
    expect(ids).not.toContain(String(seeded.properties.p2._id));
  });

  test('favorites=true without token returns 401', async () => {
    const res = await request(app)
      .get('/api/properties?favorites=true')
      .set('Accept-Language', 'fr');

    logHttp('properties favorites without token', res);

    expect(res.statusCode).toBe(401);
  });

  test('favorite toggle then details include isFavorite=true and favorites list contains property', async () => {
    const { properties } = await seedConstantDataset();
    const property = properties.p1;
    const { token } = await registerVerifyClient();

    const favRes = await request(app)
      .post(`/api/properties/${property._id}/favorite`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ isFavorite: true });

    logHttp('favorite set true', favRes);

    expect(favRes.statusCode).toBe(200);

    const detailsRes = await request(app)
      .get(`/api/properties/${property._id}`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('property details with token', detailsRes);

    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.data).toHaveProperty('isFavorite', true);

    const listFavRes = await request(app)
      .get('/api/properties?favorites=true&page=1&limit=10')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('properties list favorites with token', listFavRes);

    expect(listFavRes.statusCode).toBe(200);
    const ids = (listFavRes.body.data?.items || []).map((p) => String(p._id));
    expect(ids).toContain(String(property._id));
  });

  test('recent=true list contains property after viewing details', async () => {
    const { properties } = await seedConstantDataset();
    const property = properties.p1;
    const { token } = await registerVerifyClient();

    const detailsRes = await request(app)
      .get(`/api/properties/${property._id}`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('property details to mark recent', detailsRes);

    expect(detailsRes.statusCode).toBe(200);

    const recentRes = await request(app)
      .get('/api/properties?recent=true&page=1&limit=10')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('properties list recent with token', recentRes);

    expect(recentRes.statusCode).toBe(200);
    const ids = (recentRes.body.data?.items || []).map((p) => String(p._id));
    expect(ids).toContain(String(property._id));
  });

  test('short details returns localized French message and availability diagnostics when resources are missing', async () => {
    const { properties } = await seedConstantDataset();

    const res = await request(app)
      .get(`/api/properties/${properties.p1._id}/short-details`)
      .set('Accept-Language', 'fr');

    logHttp('property short details fr', res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Résumé du logement récupéré. Aucune photo n'est disponible pour le moment.");
    expect(res.body.data).toHaveProperty('resourceAvailability');
    expect(res.body.data).toHaveProperty('warnings');
    expect(res.body.data.resourceAvailability).toMatchObject({
      hasImages: false,
      hasHost: true,
      hasHostPhoto: false,
      hasCoordinates: true,
      hasEntryTerms: true,
    });
    expect(res.body.data.warnings).toEqual(expect.arrayContaining(['images_unavailable', 'host_photo_unavailable']));
  });

  test('short details returns localized English message', async () => {
    const { properties } = await seedConstantDataset();

    const res = await request(app)
      .get(`/api/properties/${properties.p1._id}/short-details`)
      .set('Accept-Language', 'en');

    logHttp('property short details en', res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Property short details retrieved. No property photos are currently available.');
  });

  test('short details includes isFavorite for authenticated client', async () => {
    const { properties } = await seedConstantDataset();
    const { token } = await registerVerifyClient();

    await request(app)
      .post(`/api/properties/${properties.p1._id}/favorite`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ isFavorite: true });

    const res = await request(app)
      .get(`/api/properties/${properties.p1._id}/short-details`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('property short details with auth', res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('isFavorite', true);
  });

  test('randomized short-details sampling highlights problematic data without failing on optional gaps', async () => {
    const seeded = await seedConstantDataset();
    const allProperties = Object.values(seeded.properties);
    const sampled = pickRandomItems(allProperties, 2);
    const diagnostics = [];

    for (const property of sampled) {
      const res = await request(app)
        .get(`/api/properties/${property._id}/short-details`)
        .set('Accept-Language', 'fr');

      logHttp(`property short details random ${property._id}`, res);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id', String(property._id));
      expect(Array.isArray(res.body.data.warnings)).toBe(true);
      expect(res.body.data).toHaveProperty('resourceAvailability');

      diagnostics.push({
        id: res.body.data.id,
        title: res.body.data.title,
        warnings: res.body.data.warnings,
        availability: res.body.data.resourceAvailability,
      });
    }

    console.log('\n[SHORT DETAILS DIAGNOSTICS]', JSON.stringify(diagnostics, null, 2));

    const invalidPayload = diagnostics.find((item) => typeof item.title !== 'string' || !item.availability);
    expect(invalidPayload).toBeUndefined();
  });
});
