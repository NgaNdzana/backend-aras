/**
 * Tests d'intégration - Authentification Host (App Pro)
 *
 * Couvre le flux complet CDC §4.1 (Sign Up Host) et §4.2 (Sign In) :
 *   1. Inscription avec tous les champs requis (firstName, lastName, username, phone, hostRole)
 *   2. Vérification OTP (10 min)
 *   3. Connexion par USERNAME (principal selon CDC)
 *   4. Connexion par EMAIL (rétrocompatibilité)
 *   5. Consultation du profil /me (statut KYC inclus)
 *   6. Mise à jour du profil
 */
import request from 'supertest';
import app from '../server.js';

// Génère des identifiants uniques pour éviter les conflits entre runs
const ts = () => `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const uniqueEmail = () => `host_${ts()}@example.com`;
const uniqueUsername = () => `host${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(0, 20);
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

describe('Auth Host — CDC §4.1 Sign Up & §4.2 Sign In (App Pro)', () => {

  // ─── Test principal : flux complet Sign Up → OTP → Sign In ────────────────
  test('Flux complet : register → verify-otp → login par username → login par email → /me → update profile', async () => {
    const email = uniqueEmail();
    const username = uniqueUsername();
    const phone = uniquePhone();
    const password = 'Password1234';

    console.log(`\n[TEST] Démarrage test host : email=${email}, username=${username}`);

    // ── ÉTAPE 1 : Sign Up Host avec les champs CDC ───────────────────────────
    console.log('[TEST] ÉTAPE 1 : Inscription host (Bailleur)...');
    const registerRes = await request(app)
      .post('/api/auth/host/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Marie',
        lastName: 'Talla',
        username,
        email,
        phone,
        password,
        confirmPassword: password,
        hostRole: 'proprietaire', // CDC §3.2 : Bailleur
      });

    logHttp('host register', registerRes);

    expect(registerRes.statusCode).toBe(201);
    expect(registerRes.body).toHaveProperty('success', true);
    expect(registerRes.body.data).toHaveProperty('user');
    expect(registerRes.body.data.user).toHaveProperty('email', email);

    // ── ÉTAPE 2 : Récupérer l'OTP directement en BD (env de test) ────────────
    console.log('[TEST] ÉTAPE 2 : Récupération OTP en BD...');
    const HostAccount = (await import('../models/HostAccount.js')).default;
    const created = await HostAccount.findOne({ email }).select('+verificationCode +verificationCodeExpires');
    expect(created).toBeTruthy();
    expect(created.verificationCode).toBeTruthy();
    // Vérifier les nouveaux champs CDC
    expect(created.firstName).toBe('Marie');
    expect(created.lastName).toBe('Talla');
    expect(created.username).toBe(username.toLowerCase());
    expect(created.phone).toBe(phone);
    expect(created.hostRole).toBe('proprietaire');
    console.log(`[TEST] OTP récupéré : ${created.verificationCode}`);

    // ── ÉTAPE 3 : Vérification OTP ───────────────────────────────────────────
    console.log('[TEST] ÉTAPE 3 : Vérification OTP...');
    const verifyRes = await request(app)
      .post('/api/auth/host/verify-otp')
      .set('Accept-Language', 'fr')
      .send({ email, otp: created.verificationCode });

    logHttp('host verify-otp', verifyRes);

    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body).toHaveProperty('success', true);
    expect(verifyRes.body.data).toHaveProperty('token');
    expect(verifyRes.body.data).toHaveProperty('refreshToken');
    // Host vérifié → statut PENDING (en attente KYC, CDC §5.2)
    expect(verifyRes.body.data.user).toHaveProperty('kycStatus');
    expect(verifyRes.body.data.user).toHaveProperty('username', username.toLowerCase());
    expect(verifyRes.body.data.user).toHaveProperty('firstName', 'Marie');
    expect(verifyRes.body.data.user).toHaveProperty('lastName', 'Talla');

    // ── ÉTAPE 4 : Sign In par USERNAME (méthode principale CDC §4.2) ──────────
    console.log('[TEST] ÉTAPE 4 : Connexion par USERNAME...');
    const loginByUsernameRes = await request(app)
      .post('/api/auth/host/login')
      .set('Accept-Language', 'fr')
      .send({ identifier: username, password });

    logHttp('host login by username', loginByUsernameRes);

    expect(loginByUsernameRes.statusCode).toBe(200);
    expect(loginByUsernameRes.body).toHaveProperty('success', true);
    expect(loginByUsernameRes.body.data).toHaveProperty('token');
    expect(loginByUsernameRes.body.data.user).toHaveProperty('username', username.toLowerCase());

    // ── ÉTAPE 5 : Sign In par EMAIL (rétrocompatibilité) ─────────────────────
    console.log('[TEST] ÉTAPE 5 : Connexion par EMAIL...');
    const loginByEmailRes = await request(app)
      .post('/api/auth/host/login')
      .set('Accept-Language', 'fr')
      .send({ identifier: email, password });

    logHttp('host login by email', loginByEmailRes);

    expect(loginByEmailRes.statusCode).toBe(200);
    expect(loginByEmailRes.body).toHaveProperty('success', true);
    expect(loginByEmailRes.body.data).toHaveProperty('token');

    const token = loginByEmailRes.body.data.token;

    // ── ÉTAPE 6 : Consultation du profil /me ──────────────────────────────────
    console.log('[TEST] ÉTAPE 6 : Consultation du profil /me...');
    const meRes = await request(app)
      .get('/api/auth/host/me')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    logHttp('host me', meRes);

    // /me est protégé avec hostKycReadOnly → GET autorisé même sans KYC
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body).toHaveProperty('success', true);
    expect(meRes.body.data).toHaveProperty('email', email);
    expect(meRes.body.data).toHaveProperty('username', username.toLowerCase());
    expect(meRes.body.data).toHaveProperty('firstName', 'Marie');
    expect(meRes.body.data).toHaveProperty('lastName', 'Talla');
    expect(meRes.body.data).toHaveProperty('phone', phone);
    expect(meRes.body.data).toHaveProperty('kycStatus'); // Champ spécifique host

    // ── ÉTAPE 7 : Mise à jour du profil ──────────────────────────────────────
    console.log('[TEST] ÉTAPE 7 : Mise à jour du profil (name)...');
    const newName = 'Marie Talla Updated';
    const updateRes = await request(app)
      .put('/api/auth/host/me')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: newName });

    logHttp('host update profile', updateRes);

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body).toHaveProperty('success', true);
    expect(updateRes.body.data).toHaveProperty('name', newName);

    // Vérifier la persistance de la mise à jour
    const verifyUpdateRes = await request(app)
      .get('/api/auth/host/me')
      .set('Accept-Language', 'fr')
      .set('Authorization', `Bearer ${token}`);

    expect(verifyUpdateRes.body.data).toHaveProperty('name', newName);
    console.log('[TEST] ✅ Flux complet host réussi !');
  });

  // ─── Test : hostRole obligatoire ──────────────────────────────────────────
  test('Sign Up : erreur 422 si hostRole manquant', async () => {
    console.log('\n[TEST] Validation : hostRole manquant...');
    const res = await request(app)
      .post('/api/auth/host/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Test',
        lastName: 'Host',
        username: uniqueUsername(),
        email: uniqueEmail(),
        phone: uniquePhone(),
        password: 'Password1234',
        confirmPassword: 'Password1234',
        // hostRole manquant
      });

    logHttp('host register missing hostRole', res);
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : hostRole invalide ─────────────────────────────────────────────
  test('Sign Up : erreur 422 si hostRole invalide', async () => {
    console.log('\n[TEST] Validation : hostRole invalide...');
    const res = await request(app)
      .post('/api/auth/host/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Test',
        lastName: 'Host',
        username: uniqueUsername(),
        email: uniqueEmail(),
        phone: uniquePhone(),
        password: 'Password1234',
        confirmPassword: 'Password1234',
        hostRole: 'invalid_role', // CDC §3.2 : doit être proprietaire | agent_immobilier | hotel
      });

    logHttp('host register invalid hostRole', res);
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : confirmPassword obligatoire ───────────────────────────────────
  test('Sign Up : erreur si confirmPassword ne correspond pas', async () => {
    console.log('\n[TEST] Validation : confirmPassword mismatch...');
    const res = await request(app)
      .post('/api/auth/host/register')
      .set('Accept-Language', 'fr')
      .send({
        firstName: 'Test',
        lastName: 'Host',
        username: uniqueUsername(),
        email: uniqueEmail(),
        phone: uniquePhone(),
        password: 'Password1234',
        confirmPassword: 'DifferentPassword',
        hostRole: 'proprietaire',
      });

    logHttp('host register password mismatch', res);
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('success', false);
  });

  // ─── Test : accès /me sans token ─────────────────────────────────────────
  test('Accès à /me sans token retourne 401', async () => {
    console.log('\n[TEST] Protection route /me sans token...');
    const res = await request(app)
      .get('/api/auth/host/me')
      .set('Accept-Language', 'fr');

    logHttp('host me sans token', res);
    expect(res.statusCode).toBe(401);
    expect(res.body).toHaveProperty('success', false);
  });
});
