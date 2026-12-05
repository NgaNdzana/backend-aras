/**
 * Dictionnaire français — toutes les clés de traduction de l'application.
 */
const fr = {
  // Inscription
  'auth.register.missing_fields': "Tous les champs sont requis.",
  'auth.register.invalid_email': "Adresse email invalide.",
  'auth.register.first_name_required': "Le prénom est requis.",
  'auth.register.last_name_required': "Le nom de famille est requis.",
  'auth.register.username_required': "Le nom d'utilisateur est requis.",
  'auth.register.phone_required': "Le numéro de téléphone est requis.",
  'auth.register.phone_invalid': "Numéro de téléphone invalide. Format attendu : +237XXXXXXXXX.",
  'auth.register.confirm_password_required': "La confirmation du mot de passe est requise.",
  'auth.register.username_taken': "Ce nom d'utilisateur est déjà pris.",
  'auth.register.name_required': "Le nom est requis.",
  'auth.register.password_required': "Mot de passe et confirmation requis.",
  'auth.register.host_role_required': "Le rôle hôte est requis.",
  'auth.register.host_role_invalid': "Rôle hôte invalide. Valeurs acceptées : proprietaire, agent_immobilier, hotel.",
  'auth.register.success_check_email': "Inscription réussie. Vérifie ton email pour le code de vérification.",
  'auth.register.email_failed': "Inscription réussie, mais l'envoi de l'email a échoué. Utilise 'Renvoyer le code'.",
  'auth.register.already_registered_login': "Compte déjà enregistré. Connecte-toi.",
  'auth.register.verification_pending': "Vérification en attente. Consulte ton email.",
  'auth.register.failed': "Impossible de finaliser l'inscription. Réessaie plus tard.",
  'auth.register.invalid_username': "Nom d'utilisateur invalide. 3 à 30 caractères, lettres, chiffres et _ uniquement.",
  'auth.register.client_step3_success': "Inscription finalisée. Bienvenue sur Djulah !",

  // Vérification disponibilité username
  'auth.username_check.missing_username': "Nom d'utilisateur requis.",
  'auth.username_check.available': "Ce nom d'utilisateur est disponible.",
  'auth.username_check.unavailable': "Ce nom d'utilisateur est déjà pris.",
  'auth.username_check.failed': "Impossible de vérifier la disponibilité. Réessaie plus tard.",

  // Rate limiting
  'auth.rate_limit': "Trop de requêtes. Réessaie plus tard.",

  // Vérification email
  'auth.verify.missing_fields': "Email et code de vérification requis.",
  'auth.verify.code_required': "Le code de vérification est requis.",
  'auth.verify.invalid_or_expired': "Code invalide ou expiré.",
  'auth.verify.incorrect': "Code incorrect. Réessaie.",
  'auth.verify.expired': "Ce code a expiré. Demande un nouveau code.",
  'auth.verify.success': "Email vérifié avec succès.",
  'auth.verify.host_success_pending_kyc': "Email vérifié. Ton compte est en attente de validation KYC.",
  'auth.verify.user_not_found_register': "Compte introuvable. Inscris-toi d'abord.",
  'auth.verify.failed': "La vérification de l'email a échoué. Réessaie plus tard.",
  'auth.verify.client_step3_required': "Email vérifié. Complète ton profil pour finaliser ton inscription.",

  // Email de vérification (template)
  'email.verify.subject': 'Djulah - Code de vérification',
  'email.verify.title': 'Bienvenue sur Djulah !',
  'email.verify.greeting': 'Bonjour {name} !',
  'email.verify.context_client': "Vous êtes en train de créer ou d'accéder à votre compte client Djulah.",
  'email.verify.context_host': "Vous êtes en train de créer ou d'accéder à un compte hôte Djulah.",
  'email.verify.code_label': 'Votre code de vérification est :',
  'email.verify.expiry': 'Expire dans {minutes} minutes',

  // Renvoi du code
  'auth.resend.email_required': "Email requis.",
  'auth.resend.user_not_found': "Aucun compte trouvé avec cet email.",
  'auth.resend.already_verified': "Email déjà vérifié. Connecte-toi.",
  'auth.resend.too_many_requests': "Trop de demandes. Patiente 1 minute avant de renvoyer un code.",
  'auth.resend.temporarily_blocked': "Trop de tentatives. Patiente 1 minute avant de réessayer.",
  'auth.resend.success': "Nouveau code envoyé. Vérifie ton email.",
  'auth.resend.failed': "Impossible de renvoyer le code. Réessaie plus tard.",

  // Connexion
  'auth.login.missing_fields': "Email et mot de passe requis.",
  'auth.login.invalid_credentials': "Email ou mot de passe incorrect.",
  'auth.login.email_not_verified': "Email non vérifié. Vérifie d'abord ton email.",
  'auth.login.success': "Connexion réussie.",
  'auth.login.host_pending_kyc': "Connexion réussie. Ton compte hôte est en attente de validation (KYC).",
  'auth.login.failed': "La connexion a échoué. Réessaie plus tard.",

  // Rafraîchissement du token
  'auth.refresh.missing_token': "Token de rafraîchissement manquant.",
  'auth.refresh.success': "Token rafraîchi avec succès.",

  // Mot de passe oublié
  'auth.forgot.email_required': "Email requis.",
  'auth.forgot.account_not_found': "Aucun compte trouvé avec cet email.",
  'auth.forgot.email_not_verified': "Email non vérifié. Vérifie d'abord ton email.",
  'auth.forgot.success': "Un code de réinitialisation a été envoyé à ton email.",
  'auth.forgot.failed': "Impossible de traiter la demande. Réessaie plus tard.",

  // Réinitialisation du mot de passe
  'auth.reset.missing_fields': "Token de réinitialisation (ou email + code) et nouveau mot de passe requis.",
  'auth.reset.password_too_short': "Le mot de passe doit contenir au moins 8 caractères.",
  'auth.reset.password_no_space': "Le mot de passe ne doit pas contenir d'espaces.",
  'auth.reset.passwords_not_match': "Les mots de passe ne correspondent pas.",
  'auth.reset.invalid_or_expired': "Code de réinitialisation invalide ou expiré.",
  'auth.reset.success': "Mot de passe modifié avec succès. Tu peux te connecter.",
  'auth.reset.failed': "La réinitialisation du mot de passe a échoué. Réessaie plus tard.",

  // Profil
  'auth.profile.user_not_found': "Utilisateur introuvable.",
  'auth.profile.success': "Profil récupéré.",
  'auth.profile.failed': "Impossible de récupérer le profil. Réessaie plus tard.",
  'auth.profile.update.missing_fields': "Aucune information à mettre à jour.",
  'auth.profile.update.success': "Profil mis à jour.",
  'auth.profile.update.failed': "Impossible de mettre à jour le profil. Réessaie plus tard.",
  'auth.profile.update.invalid_profile_image': "Image de profil invalide.",

  // Changement mot de passe
  'auth.change_password.missing_fields': "Mot de passe actuel, nouveau mot de passe et confirmation requis.",
  'auth.change_password.too_short': "Le nouveau mot de passe doit contenir au moins 8 caractères.",
  'auth.change_password.not_match': "Le nouveau mot de passe et la confirmation ne correspondent pas.",
  'auth.change_password.current_incorrect': "Le mot de passe actuel est incorrect.",
  'auth.change_password.same_as_old': "Le nouveau mot de passe doit être différent de l'ancien.",
  'auth.change_password.success': "Mot de passe modifié. Reconnecte-toi avec ton nouveau mot de passe.",
  'auth.change_password.failed': "Impossible de modifier le mot de passe. Réessaie plus tard.",

  // Google Auth
  'auth.google.token_required': "Token Google requis.",
  'auth.google.invalid_token': "Token Google invalide.",
  'auth.google.email_not_verified': "Email non vérifié chez Google.",
  'auth.google.success': "Connexion Google réussie.",
  'auth.google.complete_profile_required': "Email vérifié. Tu as 5 minutes pour compléter ton profil.",
  'auth.google.token_expired': "Le lien de vérification a expiré (5 min). Recommence avec Google.",
  'auth.google.failed': "La connexion Google a échoué. Réessaie plus tard.",

  // Routes dépréciées / divers
  'auth.route.deprecated': "Route obsolète. Utilise /api/auth/client/* ou /api/auth/host/*.",
  'request.invalid_json': "Corps JSON invalide. Vérifie le format de la requête.",
  'request.validation_error': "Erreur de validation.",

  // Middleware Auth
  'auth.middleware.missing_token': "Non autorisé. Veuillez vous connecter.",
  'auth.middleware.user_not_found': "Utilisateur introuvable. Veuillez vous reconnecter.",
  'auth.middleware.email_not_verified': "Veuillez vérifier votre email avant d'accéder à cette ressource.",
  'auth.middleware.invalid_token': "Token invalide. Veuillez vous reconnecter.",
  'auth.middleware.expired_token': "Session expirée. Veuillez vous reconnecter.",
  'auth.middleware.failed': "Échec de l'authentification.",
  'auth.account.suspended_admin': "Votre compte a été suspendu. Veuillez contacter l'administrateur.",
  'auth.kyc.read_only': "KYC non approuvé : seules les opérations de lecture (GET) sont autorisées.",

  // KYC
  'kyc.submit.success': "Votre dossier KYC a été envoyé. Il est en cours de vérification.",
  'kyc.submit.missing_documents': "Veuillez fournir tous les documents requis.",
  'kyc.submit.already_pending': "Votre dossier KYC est déjà en cours de vérification.",
  'kyc.submit.host_only': "Cette action est réservée aux comptes hôtes.",
  'kyc.submit.forbidden_client': "Vous n'avez pas les autorisations nécessaires pour soumettre un dossier KYC.",

  // Propriétés — liste / détail
  'property.not_found': "Propriété introuvable.",
  'property.list.failed': "Impossible de récupérer les propriétés. Réessaie plus tard.",
  'property.get.failed': "Impossible de récupérer la propriété. Réessaie plus tard.",
  'property.geo.invalid_radius': "Paramètres de localisation invalides.",
  'property.geo.invalid_bounds': "Paramètres de carte invalides.",
  'property.filters.invalid_flags': "Filtres invalides.",

  // Favoris
  'property.favorite.added': " '{title}' a été ajouté à tes favoris.",
  'property.favorite.removed': " '{title}' a été retiré de tes favoris.",
  'property.favorite.failed': "Oops ! Impossible de mettre à jour tes favoris. Réessaie plus tard.",
  'property.favorite.list.empty': "Ta liste de favoris est vide. Explore les propriétés et ajoute celles qui te plaisent ! ❤️",
  'property.favorite.list.success_one': "Tu as 1 propriété dans tes favoris.",
  'property.favorite.list.success_many': "Tu as {count} propriétés dans tes favoris.",
  'property.favorite.list.failed': "Impossible de récupérer tes favoris. Réessaie plus tard.",
  'property.favorite.forbidden': "Accès refusé : Connectez-vous pour accéder à vos favoris.",

  // Short details
  'property.short_details.success': "Résumé du logement récupéré avec succès.",
  'property.short_details.images_unavailable': "Résumé du logement récupéré. Aucune photo n'est disponible pour le moment.",
  'property.short_details.host_unavailable': "Résumé du logement récupéré. Les informations de l'hôte ne sont pas disponibles pour le moment.",
  'property.short_details.host_photo_unavailable': "Résumé du logement récupéré. La photo de l'hôte n'est pas disponible pour le moment.",
  'property.short_details.location_incomplete': "Résumé du logement récupéré. Certaines informations de localisation sont incomplètes.",
  'property.short_details.entry_terms_incomplete': "Résumé du logement récupéré. Les modalités d'entrée sont incomplètes.",
  'property.short_details.images_host_unavailable': "Résumé du logement récupéré. Les photos et les informations de l'hôte ne sont pas disponibles pour le moment.",

  // Avis / commentaires
  'property.reviews.success': "Notes et commentaires récupérés avec succès.",
  'property.reviews.empty': "Aucun commentaire n'est encore disponible pour cette propriété.",
  'property.reviews.failed': "Impossible de récupérer les notes et commentaires de la propriété. Réessaie plus tard.",
  'property.reviews.invalid_sort': "Tri invalide pour les commentaires. Utilise recent ou top_rated.",

  // Création propriété
  'property.create.missing_fields': "Champs obligatoires manquants.",
  'property.create.missing_fields_with_names': "Champs obligatoires manquants : {missing}.",
  'property.create.invalid_property_type': "Type de propriété invalide.",
  'property.create.invalid_category': "Catégorie invalide.",
  'property.category.image_required': "La catégorie doit avoir une image.",
  'property.create.images_required': "Ajoute au moins une photo.",
  'property.create.images_max_4': "Maximum 4 photos autorisées.",
  'property.create.pending_success': "Propriété créée. Elle est en attente de validation.",
  'property.create.failed': "Impossible de créer la propriété. Réessaie plus tard.",

  // Admin propriétés
  'property.admin.approved': "Propriété validée.",
  'property.admin.rejected': "Propriété rejetée.",
  'property.admin.approve_failed': "Impossible de valider la propriété. Réessaie plus tard.",
  'property.admin.reject_failed': "Impossible de rejeter la propriété. Réessaie plus tard.",
  'property.admin.list_failed': "Impossible de récupérer les propriétés. Réessaie plus tard.",

  // Wizard hôte
  'property.host.step1.updated': "Étape 1 mise à jour.",
  'property.host.step1.failed': "Impossible de mettre à jour l'étape 1. Réessaie plus tard.",
  'property.host.step2.updated': "Étape 2 mise à jour.",
  'property.host.step2.failed': "Impossible de mettre à jour l'étape 2. Réessaie plus tard.",
  'property.host.step3.updated': "Étape 3 mise à jour.",
  'property.host.step3.failed': "Impossible de mettre à jour l'étape 3. Réessaie plus tard.",
  'property.host.step4.updated': "Étape 4 mise à jour.",
  'property.host.step4.failed': "Impossible de mettre à jour l'étape 4. Réessaie plus tard.",
  'property.host.kyc_required': "KYC validé requis pour créer ou modifier une propriété.",
  'property.host.invalid_listing_type': "Seuls les types d'annonce \"meubles\" et \"non_meubles\" sont autorisés pour les hôtes.",
  'property.host.default_title': "Nouvelle annonce",
  'property.host.step.incomplete': "Étape {step} incomplète. Champs manquants : {missing}.",
  'property.host.step.previous_incomplete': "Impossible de passer à l'étape {step}. Complète d'abord l'étape {previous} : {missing}.",
  'property.host.field.title': "Titre de l'annonce",
  'property.host.field.propertyType': "Type de logement",
  'property.host.field.categoryId': "Catégorie de logement",
  'property.host.field.shortDescription': "Description courte",
  'property.host.field.longDescription': "Description longue",
  'property.host.field.pricePerNight': "Prix",
  'property.host.field.fees': "Frais",
  'property.host.field.availability': "Disponibilité",
  'property.host.field.cancellationPolicy': "Politique d'annulation",
  'property.host.field.deposit': "Caution",
  'property.host.field.minMonths': "Mois minimum",
  'property.host.field.specialConditions': "Conditions particulières",
  'property.host.field.houseRules': "Règles de la maison",
  'property.host.field.city': "Ville",
  'property.host.field.zone': "Quartier",
  'property.host.field.locationDescription': "Description de localisation",
  'property.host.field.amenities': "Équipements et informations spécifiques",
  'property.host.field.additionalNotes': "Notes particulières",
  'property.host.field.images': "Photos",

  // Images
  'property.images.none_uploaded': "Aucune image envoyée.",
  'property.images.uploaded': "Images envoyées.",
  'property.images.upload_failed': "Impossible d'envoyer les images. Réessaie plus tard.",
  'property.publish.admin_only': "La publication est réservée à l'administrateur.",
  'property.publish.failed': "Impossible de publier la propriété. Réessaie plus tard.",

  // Dashboard client
  'dashboard.client.invalid_property_type': "Type de propriété invalide. Choisis entre \"meublé\" ou \"non meublé\".",
  'dashboard.client.invalid_category': "Catégorie invalide. Vérifie l'identifiant envoyé.",
  'dashboard.client.failed': "Impossible de charger le tableau de bord. Réessaie plus tard.",
  'dashboard.client.success': "Tableau de bord chargé avec succès.",
  'dashboard.client.near_you.empty': "Aucune propriété disponible près de toi pour le moment.",
  'dashboard.client.near_you.found_one': "1 propriété disponible près de toi.",
  'dashboard.client.near_you.found_many': "{count} propriétés disponibles près de toi.",
  'dashboard.client.near_you.no_location': "Active ta localisation pour voir les propriétés proches de toi.",
  'dashboard.client.most_reserved.empty': "Aucune propriété réservée dans cette catégorie pour l'instant.",
  'dashboard.client.most_reserved.found_one': "1 propriété parmi les plus demandées.",
  'dashboard.client.most_reserved.found_many': "{count} propriétés parmi les plus demandées.",
  'dashboard.client.recently_viewed.empty': "Tu n'as pas encore consulté de propriétés récemment.",
  'dashboard.client.recently_viewed.found_one': "Tu as consulté 1 propriété cette semaine.",
  'dashboard.client.recently_viewed.found_many': "Tu as consulté {count} propriétés cette semaine.",
  'dashboard.client.recently_viewed.no_auth': "Connecte-toi pour retrouver les propriétés que tu as récemment consultées.",

  // Réservations
  'reservation.property_id_invalid': "Propriété invalide.",
  'reservation.start_date_invalid': "Date de début invalide.",
  'reservation.end_date_invalid': "Date de fin invalide.",
  'reservation.end_date_after_start': "La date de fin doit être après la date de début.",
  'reservation.not_found': "Réservation introuvable.",
  'reservation.dates_not_available': "Dates indisponibles.",
  'reservation.quote.failed': "Impossible de calculer le prix. Réessaie plus tard.",
  'reservation.create.failed': "Impossible de créer la réservation. Réessaie plus tard.",
  'reservation.created': "Réservation créée.",
  'reservation.cancelled': "Réservation annulée.",
  'reservation.already_closed': "Réservation déjà clôturée.",
  'reservation.get.failed': "Impossible de récupérer la réservation. Réessaie plus tard.",
  'reservation.list.failed': "Impossible de récupérer tes réservations. Réessaie plus tard.",
  'reservation.cancel.failed': "Impossible d'annuler la réservation. Réessaie plus tard.",
  'reservation.payment_confirmed': "Paiement confirmé.",
  'reservation.payment_already_confirmed': "Paiement déjà confirmé.",
  'reservation.payment.invalid_amount': "Montant de paiement invalide.",
};

export default fr;
