/**
 * Tests d'intégration - Authentification Client
 *
 * Couvre le flux complet CDC §4.1 (Sign Up) et §4.2 (Sign In) :
 *   1. Inscription avec les nouveaux champs obligatoires (firstName, lastName, username, phone)
 *   2. Vérification OTP (10 min)
 *   3. Connexion par USERNAME (principal selon CDC)
 *   4. Connexion par EMAIL (rétrocompatibilité)
 *   5. Consultation du profil /me (champs enrichis)
 */
import request from 'supertest';
import app from '../server.js';

// Génère des identifiants uniques pour isoler les tests (évite les conflits entre runs)
const ts = () => `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const uniqueEmail = () => `client_${ts()}@example.com`;
const uniqueUsername = () => `client${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(0, 20);
const uniquePhone = () => `+237${Math.floor(600000000 + Math.random() * 99999999)}`;

/** Helper de log pour le débogage des réponses HTTP */
const logHttp = (label, res) => {
  const method = res?.request?.method;
  const url = res?.request?.url;
  const status = res?.statusCode;
  const body = res?.body;
  console.log(`\n[TEST HTTP] ${label}`);
  if (method || url) console.log(`[TEST HTTP] ${method || ''} ${url || ''}`.trim());
  console.log(`[TEST HTTP] status=${status}`);
  console.log('[TEST HTTP] body=', JSON.stringify(body, null, 2));
};

describe('Auth Client — CDC §4.1 Sign Up & §4.2 Sign In', () => {

  // ─── Test principal : flux complet Sign Up → OTP → Sign In ────────────────
  test('Flux complet : register → verify-otp → login par username → login par email → /me', async () => {
    const email = uniqueEmail();
    const username = uniqueUsername();
    const phone = uniquePhone();
    const password = 'Password1234';

    console.log(`\n[TEST] Démarrage test client : email=${email}, username=${username}`);

    // ── ÉTAPE 1 : Sign Up avec les champs CDC ────────────────────────────────
    console.log('[TEST] ÉTAPE 1 : Inscription client...');
    const registerRes = await request(app)
      .post('/api/auth/client/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Jean',
        lastName: 'Dupont',
        username,
        email,
        phone,
        password,
      });

    logHttp('client register', registerRes);

    expect(registerRes.statusCode).toBe(201);
    expect(registerRes.body).toHaveProperty('success', true);
    // Le compte est créé mais inactif, en attente de l'OTP
    expect(registerRes.body.data).toHaveProperty('user');
    expect(registerRes.body.data.user).toHaveProperty('email', email);

    // ── ÉTAPE 2 : Récupérer l'OTP directement en BD (env de test) ────────────
    console.log('[TEST] ÉTAPE 2 : Récupération OTP en BD...');
    const ClientAccount = (await import('../models/ClientAccount.js')).default;
    const created = await ClientAccount.findOne({ email }).select('+verificationCode +verificationCodeExpires');
    expect(created).toBeTruthy();
    expect(created.verificationCode).toBeTruthy();
    // Vérifier que les nouveaux champs sont bien stockés
    expect(created.firstName).toBe('Jean');
    expect(created.lastName).toBe('Dupont');
    expect(created.username).toBe(username.toLowerCase());
    expect(created.phone).toBe(phone);
    console.log(`[TEST] OTP récupéré : ${created.verificationCode} (expire: ${created.verificationCodeExpires})`);

    // ── ÉTAPE 3 : Vérification OTP ───────────────────────────────────────────
    console.log('[TEST] ÉTAPE 3 : Vérification OTP...');
    const verifyRes = await request(app)
      .post('/api/auth/client/verify-otp')
      .set('Accept-Language', 'fr')
      .send({ email, otp: created.verificationCode });

    logHttp('client verify-otp', verifyRes);

    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body).toHaveProperty('success', true);
    expect(verifyRes.body.data).toHaveProperty('token');
    expect(verifyRes.body.data).toHaveProperty('refreshToken');
    // Le payload doit contenir les nouveaux champs CDC
    expect(verifyRes.body.data.user).toHaveProperty('username', username.toLowerCase());
    expect(verifyRes.body.data.user).toHaveProperty('firstName', 'Jean');
    expect(verifyRes.body.data.user).toHaveProperty('lastName', 'Dupont');

    // ── ÉTAPE 4 : Sign In par USERNAME (méthode principale CDC §4.2) ──────────
    console.log('[TEST] ÉTAPE 4 : Connexion par USERNAME...');
    const loginByUsernameRes = await request(app)
      .post('/api/auth/client/login')
      .set('Accept-Language', 'fr')
      .send({ identifier: username, password });

    logHttp('client login by username', loginByUsernameRes);

    expect(loginByUsernameRes.statusCode).toBe(200);
    expect(loginByUsernameRes.body).toHaveProperty('success', true);
    expect(loginByUsernameRes.body.data).toHaveProperty('token');
    expect(loginByUsernameRes.body.data.user).toHaveProperty('username', username.toLowerCase());

    // ── ÉTAPE 5 : Sign In par EMAIL (rétrocompatibilité) ─────────────────────
    console.log('[TEST] ÉTAPE 5 : Connexion par EMAIL...');
    const loginByEmailRes = await request(app)
      .post('/api/auth/client/login')
      .set('Accept-Language', 'fr')
      .send({ identifier: email, password });

    logHttp('client login by email', loginByEmailRes);

    expect(loginByEmailRes.statusCode).toBe(200);
    expect(loginByEmailRes.body).toHaveProperty('success', true);
    expect(loginByEmailRes.body.data).toHaveProperty('token');

    const token = loginByEmailRes.body.data.token;

    // ── ÉTAPE 6 : Consultation du profil /me ──────────────────────────────────
    console.log('[TEST] ÉTAPE 6 : Consultation du profil /me...');
    const meRes = await request(app)
      .get('/api/auth/client/me')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('client me', meRes);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body).toHaveProperty('success', true);
    expect(meRes.body.data).toHaveProperty('email', email);
    expect(meRes.body.data).toHaveProperty('username', username.toLowerCase());
    expect(meRes.body.data).toHaveProperty('firstName', 'Jean');
    expect(meRes.body.data).toHaveProperty('lastName', 'Dupont');
    expect(meRes.body.data).toHaveProperty('phone', phone);

    console.log('[TEST] ✅ Flux complet client réussi !');
  });

  // ─── Test : validation des champs requis Sign Up ──────────────────────────
  test('Sign Up : erreur si username manquant', async () => {
    console.log('\n[TEST] Validation : username manquant...');
    const res = await request(app)
      .post('/api/auth/client/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Jean',
        lastName: 'Dupont',
        // username manquant
        email: uniqueEmail(),
        phone: uniquePhone(),
        password: 'Password1234',
      });

    logHttp('client register missing username', res);
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : username invalide (non alphanumérique) ────────────────────────
  test('Sign Up : erreur si username non alphanumérique', async () => {
    console.log('\n[TEST] Validation : username avec espaces...');
    const res = await request(app)
      .post('/api/auth/client/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Jean',
        lastName: 'Dupont',
        username: 'jean dupont!', // invalide : espaces et !
        email: uniqueEmail(),
        phone: uniquePhone(),
        password: 'Password1234',
      });

    logHttp('client register invalid username', res);
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : username déjà pris ────────────────────────────────────────────
  test('Sign Up : erreur 409 si username déjà pris', async () => {
    console.log('\n[TEST] Conflit : username déjà utilisé...');
    const username = uniqueUsername();
    const email1 = uniqueEmail();
    const email2 = uniqueEmail();
    const phone1 = uniquePhone();
    const phone2 = uniquePhone();

    // Créer un premier compte avec ce username
    await request(app)
      .post('/api/auth/client/register')
      .set('Accept-Language', 'fr')
      .send({ firstName: 'A', lastName: 'B', username, email: email1, phone: phone1, password: 'Password1234' });

    // Tenter de créer un deuxième compte avec le même username
    const res = await request(app)
      .post('/api/auth/client/register')
      .set('Accept-Language', 'fr')
      .send({ firstName: 'C', lastName: 'D', username, email: email2, phone: phone2, password: 'Password1234' });

    logHttp('client register duplicate username', res);
    expect(res.statusCode).toBe(409);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : routes protégées sans token ──────────────────────────────────
  test('Accès à /me sans token retourne 401', async () => {
    console.log('\n[TEST] Protection route /me sans token...');
    const res = await request(app)
      .get('/api/auth/client/me')
      .set('Accept-Language', 'fr');

    logHttp('client me sans token', res);
    expect(res.statusCode).toBe(401);
    expect(res.body).toHaveProperty('success', false);
  });

  test('favorites=true sans token retourne 401', async () => {
    const res = await request(app)
      .get('/api/properties?favorites=true')
      .set('Accept-Language', 'fr');

    logHttp('properties favorites=true without token', res);
    expect(res.statusCode).toBe(401);
    expect(res.body).toHaveProperty('success', false);
  });
});
