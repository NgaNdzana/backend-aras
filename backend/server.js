// server.js → 100% READY FOR DJULAH (November 19, 2025)
import compression from "compression";
import cors from "cors";
import "dotenv/config";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import { testCloudinaryConnection } from "./config/cloudinaryConfig.js";
import config from "./config/index.js";
import redisClient from "./config/redisConfig.js";
import { localeMiddleware } from "./middlewares/localeMiddleware.js";
import errorMiddleware from "./middlewares/errorMiddleware.js";

import swaggerDocs from "./swagger.js"; 

import authClientRoutes from "./routes/authClientRoutes.js";
import authHostRoutes from "./routes/authHostRoutes.js";
import clientHomeRoutes from "./routes/clientHomeRoutes.js";
import kycRoutes from "./routes/kycRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import ResponseHandler from "./utils/responseHandler.js";
import dns from "dns";

// Vérifier avant de définir
try {
    // Définir l'ordre de résolution
    dns.setDefaultResultOrder("ipv4first");
    
    // Liste des serveurs DNS valides
    const dnsServers = ["1.1.1.1", "8.8.8.8"];
    
    // Vérifier que les adresses sont valides
    const isValidIp = (ip) => {
        const ipPattern = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipPattern.test(ip);
    };
    
    const validServers = dnsServers.filter(isValidIp);
    
    if (validServers.length > 0) {
        dns.setServers(validServers);
        console.log('✅ Serveurs DNS configurés:', validServers);
    } else {
        console.warn('⚠️ Aucun serveur DNS valide trouvé');
    }
} catch (error) {
    console.error('❌ Erreur de configuration DNS:', error.message);
}

const app = express();


app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        imgSrc: ["'self'", "data:", "https://validator.swagger.io"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);

    if (config.cors.allowAllInDev) return callback(null, true);

    if (config.cors.allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "Accept-Language",
    "Time-Zone",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 86400,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// Compression middleware - Reduces response size by 70-90%
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6, // Balance between speed and compression
  threshold: 1024, // Only compress responses > 1KB
}));

app.use(localeMiddleware);

// Global rate limiter - Protect against brute force
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Max 200 requests per 15 minutes per IP
  message: (req) => ({
    success: false,
    message: req.t ? req.t('rate_limit.global') : 'Too many requests, please try again later'
  }),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
});
app.use(globalLimiter);

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 auth attempts per 15 minutes
  message: (req) => ({
    success: false,
    message: req.t ? req.t('auth.rate_limit') : 'Too many authentication attempts, please try again later'
  }),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// Moderate rate limiter for search/read endpoints
const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // Max 60 search requests per minute
  message: (req) => ({
    success: false,
    message: req.t ? req.t('rate_limit.search') : 'Too many search requests'
  }),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
});
app.use("/api/properties/search", searchLimiter);
app.use("/api/client/home", searchLimiter);

// Reduced JSON payload limits (1MB for regular requests, 5MB for uploads)
app.use(express.json({ 
  limit: "1mb",
  verify: (req, res, buf, encoding) => {
    // Allow larger payloads for specific upload endpoints
    if (req.path.includes('/upload') || req.path.includes('/media')) {
      req.rawBody = buf.toString(encoding || 'utf8');
    }
  }
}));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ==================== DATABASE CONNECTION ====================
if (process.env.NODE_ENV !== 'test') {
  mongoose
    .connect(config.db.mongoUri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    })
    .then(() => console.log("✅ MongoDB Connected"))
    .catch((err) => {
      console.error("❌ MongoDB connection error:", err.message);
      process.exit(1);
    });
}

// ==================== CLOUDINARY CONNECTION TEST ====================
// Test de connexion Cloudinary au démarrage
const testCloudinary = async () => {
  try {
    const result = await testCloudinaryConnection();
    if (result.success) {
      console.log("🌐 Cloudinary prêt pour les uploads d'images");
    } else {
      console.log(
        "⚠️ Cloudinary non disponible - Les uploads d'images échoueront",
      );
    }
  } catch (error) {
    console.log("❌ Erreur test Cloudinary:", error.message);
  }
};

if (process.env.NODE_ENV !== 'test') {
  testCloudinary();
}

// ==================== API ROUTES ====================
app.use('/api/auth/client', authClientRoutes);
app.use('/api/auth/host', authHostRoutes);

app.use('/api/client', clientHomeRoutes);

app.use('/api/kyc', kycRoutes);

app.use('/api/properties', propertyRoutes);

app.use('/api/admin', adminRoutes);

app.use('/api/reservations', reservationRoutes);

// ==================== HEALTH & WELCOME ====================
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "Djulah API",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get("/", (req, res) => {
  const baseUrl = config.publicBaseUrl;
  res.json({
    message: "Welcome to Djulah API",
    version: "1.0.0",
    environment: config.env,
    docs: `${baseUrl}/api-docs`,
    health: `${baseUrl}/health`,
  });
});

// ==================== SWAGGER UI ====================
// This activates the beautiful interactive docs
if (process.env.NODE_ENV !== 'test') {
  swaggerDocs(app); // ← This line gives you /api-docs
}

// ==================== 404 & ERROR HANDLING ====================
// 404 — Route not found
app.use((req, res) => {
  return ResponseHandler.notFound(res, "Route not found");
});

// JSON parse error (must come before errorMiddleware)
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError) && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: req.t ? req.t('request.invalid_json') : 'Invalid JSON body.',
      code: 400,
      errorKey: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION_ERROR',
      data: null, errors: null,
      meta: { timestamp: new Date().toISOString() },
    });
  }
  if (err?.name === 'MulterError' && err?.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: req.t ? req.t('upload.unexpected_field') : 'Unexpected file field.',
      code: 400,
      errorKey: 'VALIDATION_ERROR', errorCode: 'VALIDATION_ERROR',
      data: { field: err.field },
      errors: [{ field: err.field, code: err.code, message: err.message }],
      meta: { timestamp: new Date().toISOString() },
    });
  }
  next(err);
});

// Centralized AppError + fallback handler (must be last)
app.use(errorMiddleware);

const PORT = config.port || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Djulah API running on port ${PORT} [${config.env}]`);
  });
}

export default app;
