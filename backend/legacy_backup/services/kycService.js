import HostAccount from '../models/HostAccount.js';
import { KYC_STATUS, USER_TYPES, HOST_ROLES } from '../utils/enums.js';
import { NotFoundError, ForbiddenError, ConflictError, ValidationError } from '../utils/AppError.js';

class KycService {
  async submitHostKyc({ userId, files, body = {} }) {
    const host = await HostAccount.findById(userId);
    if (!host) throw new NotFoundError('auth.middleware.user_not_found');

    // Log pour debug
    console.log('[KYC][DEBUG] Host info:', {
      userId: host._id,
      hostRole: host.hostRole,
      kycStatus: host.kycStatus,
    });
    console.log('[KYC][DEBUG] Files received:', files ? Object.keys(files) : 'none');
    console.log('[KYC][DEBUG] Body received:', body);

    // HostAccount model represents host users; protect middleware already ensures the token
    // is of type HOST and loads HostAccount. Do not rely on a non-existent host.userType field.
    if (host.userType !== undefined && host.userType !== USER_TYPES.HOST) {
      throw new ForbiddenError('kyc.submit.host_only');
    }

    if (host.kycStatus === KYC_STATUS.PENDING || host.kycStatus === KYC_STATUS.UNDER_REVIEW) {
      throw new ConflictError('kyc.submit.already_pending');
    }

    const getFileUrl = (key) => {
      const f = files?.[key]?.[0];
      if (!f) return undefined;
      return f.path || f.secure_url || f.url;
    };

    const idCardFront = getFileUrl('idCardFront');
    const idCardBack = getFileUrl('idCardBack');
    const selfiePhoto = getFileUrl('selfiePhoto');
    const proCardFront = getFileUrl('proCardFront');
    const proCardBack = getFileUrl('proCardBack');
    const additionalDocs = (files?.additionalDocs || [])
      .map((f) => f.path || f.secure_url || f.url)
      .filter(Boolean);

    console.log('[KYC][DEBUG] Extracted files:', {
      idCardFront: idCardFront ? 'present' : 'missing',
      idCardBack: idCardBack ? 'present' : 'missing',
      selfiePhoto: selfiePhoto ? 'present' : 'missing',
      proCardFront: proCardFront ? 'present' : 'missing',
      proCardBack: proCardBack ? 'present' : 'missing',
    });

    const requiredKeys = ['idCardFront', 'idCardBack', 'selfiePhoto'];
    // Seuls les agents immobiliers ont besoin d'une carte professionnelle
    if (host.hostRole === HOST_ROLES.AGENT_IMMOBILIER) {
      requiredKeys.push('proCardFront');
      console.log('[KYC][DEBUG] Host is agent immobilier, proCardFront is required');
    } else {
      console.log('[KYC][DEBUG] Host role is', host.hostRole, '- proCardFront is optional');
    }

    const missing = [];
    if (!idCardFront) missing.push('idCardFront');
    if (!idCardBack) missing.push('idCardBack');
    if (!selfiePhoto) missing.push('selfiePhoto');
    if (requiredKeys.includes('proCardFront') && !proCardFront) missing.push('proCardFront');

    if (missing.length > 0) {
      console.log('[KYC][ERROR] Missing documents:', missing);
      throw new ValidationError('kyc.submit.missing_documents', missing.map((f) => ({ field: f, code: 'REQUIRED', message: f })));
    }

    // Extract hotel info from body if provided
    const hotelInfo = host.hostRole === 'hotel' ? {
      hotelName: body.hotelName || undefined,
      hotelAddress: body.hotelAddress || undefined,
      hotelPhone: body.hotelPhone || undefined,
      exploitationDeclaration: body.exploitationDeclaration || undefined,
    } : undefined;

    host.kycSubmission = {
      submittedAt: new Date(),
      reviewedAt: undefined,
      rejectionReason: undefined,
      documents: {
        idCardFront,
        idCardBack,
        selfiePhoto,
        proCardFront,
        proCardBack,
        additionalDocs,
      },
      hotelInfo,
    };

    host.kycStatus = KYC_STATUS.PENDING;
    await host.save();

    const user = {
      id: host._id,
      email: host.email,
      name: host.name,
      profileImage: host.profileImage || null,
      userType: USER_TYPES.HOST,
      kycStatus: host.kycStatus,
      isVerified: host.isVerified,
      accountStatus: host.accountStatus,
      createdAt: host.createdAt,
    };

    return {
      user,
      kycStatus: host.kycStatus,
      kycSubmission: host.kycSubmission,
    };
  }
}

export default new KycService();
