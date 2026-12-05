import request from 'supertest';
import app from '../server.js';

const uniqueEmail = () => `kyc_host_${Date.now()}_${Math.floor(Math.random() * 10000)}@example.com`;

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

const registerAndVerifyHost = async () => {
  const email = uniqueEmail();
  const password = 'Password1234';
  const confirmPassword = password;
  const username = 'KYC Host';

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
  const loginRes = await request(app)
    .post('/api/auth/host/login')
    .set('Accept-Language', 'fr')
    .send({ email, password });

  expect(loginRes.statusCode).toBe(200);
  const token = loginRes.body?.data?.token;
  expect(token).toBeTruthy();

  return { token, email };
};

describe('KYC Host (automatic)', () => {
  test('submit without files -> 400 missing_documents', async () => {
    const { token } = await registerAndVerifyHost();

    // Adding small delay to avoid DB connection race conditions
    await new Promise((r) => setTimeout(r, 1000));

    const res = await request(app)
      .post('/api/kyc/submit')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('kyc submit (no files)', res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body.data).toHaveProperty('documentStatus');
    expect(res.body.data.documentStatus.missing).toContain('idCardFront');
  }, 30000);

  test.skip('submit with required docs -> 200 + status pending', async () => { });

  test.skip('submit twice -> 409 already_pending', async () => { });
});
