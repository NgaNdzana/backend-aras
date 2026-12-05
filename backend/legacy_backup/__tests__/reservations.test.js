import request from 'supertest';
import app from '../server.js';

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

const uniqueEmail = () => `res_client_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`;

const registerVerifyClient = async () => {
  const email = uniqueEmail();
  const password = 'Password1234';
  const name = 'Reservation Client';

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

const seedProperty = async ({ bookingFlow }) => {
  const PropertyCategory = (await import('../models/PropertyCategory.js')).default;
  const Property = (await import('../models/Property.js')).default;
  const HostAccount = (await import('../models/HostAccount.js')).default;

  const host = await HostAccount.create({
    email: `seed_host_${bookingFlow}_${Date.now()}@example.com`,
    password: 'Password1234',
    isVerified: true,
    accountStatus: 'active',
    hostRole: 'proprietaire',
  });
  

  const categorySlug = bookingFlow === 'visit' ? 'bureau' : 'studio';
  const category = await PropertyCategory.create({ slug: categorySlug, title: categorySlug });

  const property = await Property.create({
    hostId: host._id,
    propertyType: bookingFlow === 'visit' ? 'commercial' : 'meubles',
    categoryId: category._id,
    title: `Seed ${bookingFlow} property`,
    description: 'Seeded for reservation tests',
    price: 10000,
    bookingFlow,
    visitFee: bookingFlow === 'visit' ? 1500 : 0,
    location: { type: 'Point', coordinates: [11.5, 3.86] },
    images: [],
    status: 'published',
  });

  return { property };
};

describe('Reservations (automatic)', () => {
  test('rent flow: quote -> create -> conflict -> my -> cancel', async () => {
    const { token } = await registerVerifyClient();
    const { property } = await seedProperty({ bookingFlow: 'rent' });

    const quoteRes = await request(app)
      .post('/api/reservations/quote')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-03-01', endDate: '2026-03-03' });

    logHttp('rent quote', quoteRes);
    expect(quoteRes.statusCode).toBe(200);
    expect(quoteRes.body.data).toHaveProperty('reservationType', 'rent');
    expect(quoteRes.body.data.pricingSnapshot).toHaveProperty('nights', 2);

    const createRes = await request(app)
      .post('/api/reservations')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-03-01', endDate: '2026-03-03' });

    logHttp('rent create', createRes);
    expect(createRes.statusCode).toBe(201);
    const reservationId = createRes.body?.data?._id;
    expect(reservationId).toBeTruthy();

    const conflictRes = await request(app)
      .post('/api/reservations')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-03-02', endDate: '2026-03-04' });

    logHttp('rent create conflict', conflictRes);
    expect(conflictRes.statusCode).toBe(409);

    const myRes = await request(app)
      .get('/api/reservations/my?page=1&limit=10')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('reservations my', myRes);
    expect(myRes.statusCode).toBe(200);
    const ids = (myRes.body.data?.items || []).map((r) => String(r._id));
    expect(ids).toContain(String(reservationId));

    const cancelRes = await request(app)
      .post(`/api/reservations/${reservationId}/cancel`)
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('reservation cancel', cancelRes);
    expect(cancelRes.statusCode).toBe(200);
  });

  test('visit flow: quote -> create -> conflict same day', async () => {
    const { token } = await registerVerifyClient();
    const { property } = await seedProperty({ bookingFlow: 'visit' });

    const quoteRes = await request(app)
      .post('/api/reservations/quote')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-04-10' });

    logHttp('visit quote', quoteRes);
    expect(quoteRes.statusCode).toBe(200);
    expect(quoteRes.body.data).toHaveProperty('reservationType', 'visit');
    expect(quoteRes.body.data.pricingSnapshot).toHaveProperty('total', 1500);

    const createRes = await request(app)
      .post('/api/reservations')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-04-10' });

    logHttp('visit create', createRes);
    expect(createRes.statusCode).toBe(201);

    const conflictRes = await request(app)
      .post('/api/reservations')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: String(property._id), startDate: '2026-04-10' });

    logHttp('visit create conflict same day', conflictRes);
    expect(conflictRes.statusCode).toBe(409);
  });
});
