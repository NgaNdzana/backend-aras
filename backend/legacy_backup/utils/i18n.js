const dictionaries = {
  fr: {
    // Registration
    'auth.register.missing_fields': "Champs requis manquants. Vérifie que tu as bien rempli tous les champs obligatoires.",
    'auth.register.invalid_email': "Adresse email invalide. Vérifie le format de ton email.",
    'auth.register.name_required': "Le nom complet est requis.",
    'auth.register.password_required': "Mot de passe et confirmation requis.",
    'auth.register.password_too_short': "Le mot de passe doit contenir au moins 8 caractères.",
    'auth.register.password_no_space': "Le mot de passe ne doit pas contenir d'espaces.",
    'auth.register.host_role_required': "Le type de compte hôte est requis.",
    'auth.register.host_role_invalid': "Type de compte hôte invalide.",
    'auth.register.success_check_email': "Inscription réussie. Vérifie ton email pour le code de vérification.",
    'auth.register.email_failed': "Inscription réussie, mais l'envoi de l'email a échoué. Utilise 'Renvoyer le code'.",
    'auth.register.already_registered_login': "Compte déjà enregistré. Connecte-toi.",
    'auth.register.verification_pending': "Vérification en attente. Consulte ton email.",
    'auth.register.failed': "Impossible de finaliser l'inscription. Réessaie plus tard.",
    'auth.register.invalid_username': "Le nom d'utilisateur doit être alphanumérique (lettres, chiffres, tiret bas) entre 3 et 30 caractères.",
    'auth.register.invalid_phone': "Numéro de téléphone invalide. Format attendu : +237XXXXXXXXX.",
    'auth.register.username_taken': "Ce nom d'utilisateur est déjà pris.",
    'auth.register.phone_taken': "Ce numéro de téléphone est déjà utilisé.",
    'auth.register.firstname_required': "Le prénom ne peut pas être vide.",
    'auth.register.lastname_required': "Le nom de famille ne peut pas être vide.",
    'auth.register.client_step1_missing_fields': "Pour créer ton compte, renseigne ton email, ton mot de passe et confirme-le.",
    'auth.register.client_step1_success_check_email': "Étape 1 validée. Vérifie ton email pour saisir le code OTP.",
    'auth.register.client_step3_missing_fields': "Pour finaliser ton inscription, complète ton prénom, nom, nom d'utilisateur et numéro de téléphone.",
    'auth.register.client_step3_success': "Inscription client finalisée avec succès.",
    'auth.register.client_step3_email_not_verified': "Ton email n'est pas encore vérifié. Consulte ta boîte mail et saisis le code OTP reçu avant de continuer.",
    'auth.username_check.missing_username': "Le nom d'utilisateur est requis.",
    'auth.username_check.available': "Parfait ! Ce nom d'utilisateur est disponible.",
    'auth.username_check.unavailable': "Ce nom d'utilisateur est déjà pris. Essaie-en un autre.",
    'auth.username_check.failed': "Impossible de vérifier la disponibilité du nom d'utilisateur. Réessaie plus tard.",

    // Rate limiting
    'auth.rate_limit': "Trop de requêtes. Réessaie plus tard.",

    'auth.verify.missing_fields': "Pour vérifier ton email, renseigne ton adresse email et le code OTP reçu.",
    'auth.verify.code_required': "Le code de vérification est requis.",
    'auth.verify.invalid_or_expired': "Code invalide ou expiré.",
    'auth.verify.incorrect': "Code incorrect. Réessaie.",
    'auth.verify.expired': "Ce code a expiré. Demande un nouveau code.",
    'auth.verify.success': "Email vérifié avec succès.",
    'auth.verify.client_step3_required': "Email vérifié avec succès ! Dernière étape : complète ton profil (prénom, nom, nom d'utilisateur et téléphone).",
    'auth.verify.host_success_pending_kyc': "Email vérifié. Ton compte est en attente de validation KYC.",
    'auth.verify.user_not_found_register': "Compte introuvable. Inscris-toi d'abord.",
    'auth.verify.failed': "La vérification de l'email a échoué. Réessaie plus tard.",

    // Email - Vérification
    'email.verify.subject': 'Djulah - Code de vérification',
    'email.verify.title': 'Bienvenue sur Djulah !',
    'email.verify.greeting': 'Bonjour {name} !',
    'email.verify.context_client': "Vous êtes en train de créer ou d'accéder à votre compte client Djulah.",
    'email.verify.context_host': "Vous êtes en train de créer ou d'accéder à un compte hôte Djulah.",
    'email.verify.code_label': 'Votre code de vérification est :',
    'email.verify.expiry': 'Expire dans {minutes} minutes',

    'auth.resend.email_required': "Renseigne ton adresse email pour recevoir un nouveau code.",
    'auth.resend.user_not_found': "Aucun compte trouvé avec cet email.",
    'auth.resend.already_verified': "Email déjà vérifié. Connecte-toi.",
    'auth.resend.too_many_requests': "Trop de demandes. Patiente 1 minute avant de renvoyer un code.",
    'auth.resend.temporarily_blocked': "Trop de tentatives. Patiente 1 minute avant de réessayer.",
    'auth.resend.success': "Nouveau code envoyé. Vérifie ton email.",
    'auth.resend.failed': "Impossible de renvoyer le code. Réessaie plus tard.",

    'auth.login.missing_fields': "Pour te connecter, renseigne ton email et ton mot de passe.",
    'auth.login.invalid_credentials': "Email ou mot de passe incorrect.",
    'auth.login.email_not_verified': "Email non vérifié. Vérifie d'abord ton email.",
    'auth.login.registration_incomplete': "Ton inscription n'est pas terminée. Complète ton profil (prénom, nom, nom d'utilisateur et téléphone) pour accéder à ton compte.",
    'auth.login.success': "Connexion réussie.",
    'auth.login.host_pending_kyc': "Connexion réussie. Ton compte hôte est en attente de validation (KYC).",
    'auth.login.failed': "La connexion a échoué. Réessaie plus tard.",

    'auth.forgot.email_required': "Renseigne ton adresse email pour réinitialiser ton mot de passe.",
    'auth.forgot.account_not_found': "Aucun compte trouvé avec cet email.",
    'auth.forgot.email_not_verified': "Email non vérifié. Vérifie d'abord ton email.",
    'auth.forgot.success': "Un code de réinitialisation a été envoyé à ton email.",
    'auth.forgot.failed': "Impossible de traiter la demande. Réessaie plus tard.",

    'auth.reset.missing_fields': "Pour réinitialiser ton mot de passe, renseigne le code reçu par email et ton nouveau mot de passe.",
    'auth.reset.password_too_short': "Le mot de passe doit contenir au moins 8 caractères.",
    'auth.reset.password_no_space': "Le mot de passe ne doit pas contenir d'espaces.",
    'auth.reset.passwords_not_match': "Les mots de passe ne correspondent pas.",
    'auth.reset.invalid_or_expired': "Code de réinitialisation invalide ou expiré.",
    'auth.reset.success': "Mot de passe modifié avec succès. Tu peux te connecter.",
    'auth.reset.failed': "La réinitialisation du mot de passe a échoué. Réessaie plus tard.",

    'auth.profile.user_not_found': "Utilisateur introuvable.",
    'auth.profile.success': "Profil récupéré.",
    'auth.profile.failed': "Impossible de récupérer le profil. Réessaie plus tard.",

    // Mise à jour du profil — messages généraux
    'auth.profile.update.nothing_to_update': "Aucun champ à mettre à jour n'a été fourni.",
    'auth.profile.update.missing_fields': "Aucune information à mettre à jour.",
    'auth.profile.update.invalid_profile_image': "Image de profil invalide.",
    'auth.profile.update.failed': "Impossible de mettre à jour le profil. Réessaie plus tard.",

    // Mise à jour du profil — messages par champ(s) modifié(s)
    'auth.profile.update.success_firstname': "Prénom mis à jour.",
    'auth.profile.update.success_lastname': "Nom de famille mis à jour.",
    'auth.profile.update.success_fullname': "Prénom et nom de famille mis à jour.",
    'auth.profile.update.success_username': "Nom d'utilisateur mis à jour.",
    'auth.profile.update.success_phone': "Numéro de téléphone mis à jour.",
    'auth.profile.update.success_bio': "Biographie mise à jour.",
    'auth.profile.update.success_image': "Photo de profil mise à jour.",
    'auth.profile.update.success': "Profil mis à jour.",

    // Mise à jour du profil — erreurs par champ
    'auth.profile.update.firstname_empty': "Le prénom ne peut pas être vide.",
    'auth.profile.update.lastname_empty': "Le nom de famille ne peut pas être vide.",
    'auth.profile.update.username_invalid': "Le nom d'utilisateur doit être alphanumérique (lettres, chiffres, tiret bas), entre 3 et 30 caractères.",
    'auth.profile.update.username_taken': "Ce nom d'utilisateur est déjà pris par un autre compte.",
    'auth.profile.update.phone_invalid': "Numéro de téléphone invalide. Format attendu : +237XXXXXXXXX.",
    'auth.profile.update.phone_taken': "Ce numéro de téléphone est déjà utilisé par un autre compte.",
    'auth.profile.update.bio_too_long': "La biographie ne peut pas dépasser 500 caractères.",

    'auth.change_password.missing_fields': "Pour changer ton mot de passe, renseigne ton mot de passe actuel, ton nouveau mot de passe et confirme-le.",
    'auth.change_password.too_short': "Le nouveau mot de passe doit contenir au moins 8 caractères.",
    'auth.change_password.not_match': "Le nouveau mot de passe et la confirmation ne correspondent pas.",
    'auth.change_password.current_incorrect': "Le mot de passe actuel est incorrect.",
    'auth.change_password.same_as_old': "Le nouveau mot de passe doit être différent de l'ancien.",
    'auth.change_password.success': "Mot de passe modifié avec succès.",
    'auth.change_password.failed': "Impossible de modifier le mot de passe. Réessaie plus tard.",

    // Google Auth
    'auth.google.token_required': "Token Google requis pour l'authentification.",
    'auth.google.invalid_token': "Token Google invalide : {error}",
    'auth.google.email_not_verified': "Email non vérifié chez Google.",
    'auth.google.success': "Connexion Google réussie.",
    'auth.google.new_user_password_sent': "Bienvenue ! Ton compte a été créé avec Google. Consulte ton email pour récupérer ton mot de passe temporaire, puis complète ton profil.",
    'auth.google.complete_profile_required': "Connexion Google réussie. Finalise ton inscription en complétant ton profil (prénom, nom, nom d'utilisateur et téléphone).",
    'auth.google.must_update_password': "Pour ta sécurité, change ton mot de passe temporaire depuis ton tableau de bord.",
    'auth.google.failed': "La connexion Google a échoué. Réessaie plus tard.",

    // Apple Sign-In
    // Note sur auth.apple.new_user_password_sent : Apple ne fournit pas de photo de profil
    // et le prénom/nom n'est disponible qu'à la 1ère connexion — d'où le message d'urgence
    'auth.apple.token_required': "Le token Apple (identityToken) est requis pour l'authentification.",
    'auth.apple.invalid_token': "Token Apple invalide : {error}",
    'auth.apple.email_not_verified': "Email non vérifié chez Apple.",
    'auth.apple.success': "Connexion Apple réussie.",
    'auth.apple.new_user_password_sent': "Bienvenue ! Ton compte a été créé avec Apple. Consulte ton email pour récupérer ton mot de passe temporaire, puis complète ton profil.",
    'auth.apple.complete_profile_required': "Connexion Apple réussie. Finalise ton inscription en complétant ton profil (prénom, nom, nom d'utilisateur et téléphone).",
    'auth.apple.must_update_password': "Pour ta sécurité, change ton mot de passe temporaire depuis ton tableau de bord.",
    'auth.apple.failed': "La connexion Apple a échoué. Réessaie plus tard.",

    // Logout
    'auth.logout.missing_token': "Token de rafraîchissement requis.",
    'auth.logout.success': "Déconnecté avec succès.",
    'auth.logout.failed': "Impossible de se déconnecter. Réessaie plus tard.",

    // Changement d'email
    'auth.change_email.missing_fields': "Nouvel email requis.",
    'auth.change_email.invalid_email': "Adresse email invalide.",
    'auth.change_email.same_email': "Ce nouvel email est identique à ton email actuel.",
    'auth.change_email.email_taken': "Cet email est déjà utilisé par un autre compte.",
    'auth.change_email.otp_sent': "Un code de vérification a été envoyé à {email}. Saisis-le pour confirmer le changement.",
    'auth.change_email.failed': "Impossible d'initier le changement d'email. Réessaie plus tard.",
    'auth.change_email.missing_code': "Code de vérification requis.",
    'auth.change_email.no_pending': "Aucun changement d'email en attente. Lance d'abord la procédure de changement.",
    'auth.change_email.expired': "Ce code a expiré. Lance à nouveau la procédure de changement d'email.",
    'auth.change_email.incorrect': "Code incorrect. Réessaie.",
    'auth.change_email.success': "Email changé avec succès. Ton nouvel email est maintenant {email}.",
    'auth.change_email.verify_failed': "Impossible de vérifier le changement d'email. Réessaie plus tard.",

    // Suppression de compte
    'auth.delete_account.password_required': "Ton mot de passe est requis pour confirmer la suppression.",
    'auth.delete_account.invalid_password': "Mot de passe incorrect.",
    'auth.delete_account.google_no_password': "Ce compte utilise la connexion Google. La suppression n'est pas disponible pour l'instant.",
    'auth.delete_account.success': "Ton compte a été supprimé avec succès. Nous espérons te revoir bientôt.",
    'auth.delete_account.failed': "Impossible de supprimer le compte. Réessaie plus tard.",

    // Deprecated route
    'auth.route.deprecated': "Route obsolète. Utilise /api/auth/client/* ou /api/auth/host/*.",

    'request.invalid_json': "Corps JSON invalide. Vérifie le format de la requête.",
    'request.validation_error': "Erreur de validation.",

    // Middleware (Auth / KYC)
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

    // Properties
    'property.not_found': "Propriété introuvable.",
    'property.list.failed': "Impossible de récupérer les propriétés. Réessaie plus tard.",
    'property.get.failed': "Impossible de récupérer la propriété. Réessaie plus tard.",
    'property.geo.invalid_radius': "Paramètres de localisation invalides.",
    'property.geo.invalid_bounds': "Paramètres de carte invalides.",
    'property.filters.invalid_flags': "Filtres invalides.",
    'property.favorite.added': " '{title}' a été ajouté à tes favoris.",
    'property.favorite.removed': " '{title}' a été retiré de tes favoris.",
    'property.favorite.failed': "Oops ! Impossible de mettre à jour tes favoris. Réessaie plus tard.",
    'property.favorite.list.empty': "Ta liste de favoris est vide. Explore les propriétés et ajoute celles qui te plaisent ! ❤️",
    'property.favorite.list.success_one': "Tu as 1 propriété dans tes favoris.",
    'property.favorite.list.success_many': "Tu as {count} propriétés dans tes favoris.",
    'property.favorite.list.failed': "Impossible de récupérer tes favoris. Réessaie plus tard.",
    'property.favorite.forbidden': "Accès refusé : Connectez-vous pour accéder à vos favoris.",
    'property.short_details.success': "Résumé du logement récupéré avec succès.",
    'property.short_details.images_unavailable': "Résumé du logement récupéré. Aucune photo n'est disponible pour le moment.",
    'property.short_details.host_unavailable': "Résumé du logement récupéré. Les informations de l'hôte ne sont pas disponibles pour le moment.",
    'property.short_details.host_photo_unavailable': "Résumé du logement récupéré. La photo de l'hôte n'est pas disponible pour le moment.",
    'property.short_details.location_incomplete': "Résumé du logement récupéré. Certaines informations de localisation sont incomplètes.",
    'property.short_details.entry_terms_incomplete': "Résumé du logement récupéré. Les modalités d'entrée sont incomplètes.",
    'property.short_details.images_host_unavailable': "Résumé du logement récupéré. Les photos et les informations de l'hôte ne sont pas disponibles pour le moment.",
    'property.reviews.success': "Notes et commentaires récupérés avec succès.",
    'property.reviews.empty': "Aucun commentaire n'est encore disponible pour cette propriété.",
    'property.reviews.failed': "Impossible de récupérer les notes et commentaires de la propriété. Réessaie plus tard.",
    'property.reviews.invalid_sort': "Tri invalide pour les commentaires. Utilise recent ou top_rated.",

    'property.create.missing_fields': "Champs obligatoires manquants.",
    'property.create.missing_fields_with_names': "Champs obligatoires manquants : {missing}.",
    'property.create.invalid_property_type': "Type de propriété invalide.",
    'property.create.invalid_category': "Catégorie invalide.",
    'property.category.image_required': "La catégorie doit avoir une image.",
    'property.create.images_required': "Ajoute au moins une photo.",
    'property.create.images_max_4': "Maximum 4 photos autorisées.",
    'property.create.pending_success': "Propriété créée. Elle est en attente de validation.",
    'property.create.failed': "Impossible de créer la propriété. Réessaie plus tard.",

    'property.admin.approved': "Propriété validée.",
    'property.admin.rejected': "Propriété rejetée.",
    'property.admin.approve_failed': "Impossible de valider la propriété. Réessaie plus tard.",
    'property.admin.reject_failed': "Impossible de rejeter la propriété. Réessaie plus tard.",
    'property.admin.list_failed': "Impossible de récupérer les propriétés. Réessaie plus tard.",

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

    'property.images.none_uploaded': "Aucune image envoyée.",
    'property.images.uploaded': "Images envoyées.",
    'property.images.upload_failed': "Impossible d'envoyer les images. Réessaie plus tard.",
    'property.publish.admin_only': "La publication est réservée à l'administrateur.",
    'property.publish.failed': "Impossible de publier la propriété. Réessaie plus tard.",

    // Dashboard Client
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

    // Reservations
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
    'reservation.payment.invalid_amount': "Montant de paiement invalide."
  },
  en: {
    // Registration
    'auth.register.missing_fields': 'Required fields are missing. Please make sure you have filled in all required fields.',
    'auth.register.invalid_email': 'Invalid email address. Please check your email format.',
    'auth.register.name_required': 'Full name is required.',
    'auth.register.password_required': 'Password and confirmation are required.',
    'auth.register.password_too_short': 'Password must be at least 8 characters long.',
    'auth.register.password_no_space': 'Password must not contain spaces.',
    'auth.register.host_role_required': 'Host role is required.',
    'auth.register.host_role_invalid': 'Invalid host role.',
    'auth.register.success_check_email': 'Registration successful. Check your email for the verification code.',
    'auth.register.invalid_username': 'Username must be alphanumeric (letters, numbers, underscores) between 3 and 30 characters.',
    'auth.register.invalid_phone': 'Invalid phone number. Expected format: +237XXXXXXXXX.',
    'auth.register.username_taken': 'This username is already taken.',
    'auth.register.phone_taken': 'This phone number is already in use.',
    'auth.register.firstname_required': 'First name cannot be empty.',
    'auth.register.lastname_required': 'Last name cannot be empty.',
    'auth.register.client_step1_missing_fields': 'To create your account, please provide your email, password and confirm it.',
    'auth.register.client_step1_success_check_email': 'Step 1 completed. Check your email for the OTP code.',
    'auth.register.client_step3_missing_fields': 'To complete your registration, please fill in your first name, last name, username and phone number.',
    'auth.register.client_step3_success': 'Client registration completed successfully.',
    'auth.register.client_step3_email_not_verified': 'Your email is not yet verified. Check your inbox and enter the OTP code received before continuing.',
    'auth.username_check.missing_username': 'Username is required.',
    'auth.username_check.available': 'Perfect! This username is available.',
    'auth.username_check.unavailable': 'This username is already taken. Try another one.',
    'auth.username_check.failed': 'Unable to check username availability. Please try again later.',

    // Rate limiting
    'auth.rate_limit': 'Too many requests. Try again later.',
    'auth.register.email_failed': 'Registration successful, but email sending failed. Please use resend code.',
    'auth.register.already_registered_login': 'Account already registered. Please login.',
    'auth.register.verification_pending': 'Verification pending. Check your email.',
    'auth.register.failed': 'Registration failed. Please try again later.',

    'auth.verify.missing_fields': 'To verify your email, please provide your email address and the OTP code received.',
    'auth.verify.code_required': 'Verification code is required.',
    'auth.verify.invalid_or_expired': 'Invalid or expired verification code.',
    'auth.verify.incorrect': 'Incorrect code. Please try again.',
    'auth.verify.expired': 'This code has expired. Please request a new one.',
    'auth.verify.success': 'Email verified successfully.',
    'auth.verify.client_step3_required': 'Email verified successfully! Final step: complete your profile (first name, last name, username and phone).',
    'auth.verify.host_success_pending_kyc': 'Email verified. Your account is pending KYC approval.',
    'auth.verify.user_not_found_register': 'Account not found. Please register first.',
    'auth.verify.failed': 'Email verification failed. Please try again later.',

    // Email - Verification
    'email.verify.subject': 'Djulah - Verification Code',
    'email.verify.title': 'Welcome to Djulah!',
    'email.verify.greeting': 'Hello {name}!',
    'email.verify.context_client': 'You are creating or accessing your Djulah client account.',
    'email.verify.context_host': 'You are creating or accessing a Djulah host account.',
    'email.verify.code_label': 'Your verification code is:',
    'email.verify.expiry': 'Expires in {minutes} minutes',

    'auth.resend.email_required': 'Please provide your email address to receive a new code.',
    'auth.resend.user_not_found': 'No account found with this email.',
    'auth.resend.already_verified': 'Email already verified. Please login.',
    'auth.resend.too_many_requests': 'Too many requests. Please wait 1 minute before requesting another code.',
    'auth.resend.temporarily_blocked': 'Too many attempts. Please wait 1 minute and try again.',
    'auth.resend.success': 'New code sent. Please check your email.',
    'auth.resend.failed': 'Failed to resend verification code. Please try again later.',

    'auth.login.missing_fields': 'To login, please provide your email and password.',
    'auth.login.invalid_credentials': 'Invalid email or password.',
    'auth.login.email_not_verified': 'Email not verified. Please verify your email first.',
    'auth.login.registration_incomplete': 'Your registration is not complete. Please complete your profile (first name, last name, username and phone) to access your account.',
    'auth.login.success': 'Login successful.',
    'auth.login.host_pending_kyc': 'Login successful. Your host account is pending validation (KYC).',
    'auth.login.failed': 'Login failed. Please try again later.',

    'auth.forgot.email_required': 'Please provide your email address to reset your password.',
    'auth.forgot.account_not_found': 'No account found with this email address.',
    'auth.forgot.email_not_verified': 'Email not verified. Please verify your email first.',
    'auth.forgot.success': 'Password reset code sent to your email.',
    'auth.forgot.failed': 'Failed to process password reset request. Please try again later.',

    'auth.reset.missing_fields': 'To reset your password, please provide the code received by email and your new password.',
    'auth.reset.password_too_short': 'Password must be at least 8 characters long.',
    'auth.reset.password_no_space': 'Password must not contain spaces.',
    'auth.reset.passwords_not_match': 'New password and confirm password do not match.',
    'auth.reset.invalid_or_expired': 'Invalid or expired reset code.',
    'auth.reset.success': 'Password reset successful. You can now login with your new password.',
    'auth.reset.failed': 'Password reset failed. Please try again later.',

    'auth.profile.user_not_found': 'User not found.',
    'auth.profile.success': 'Profile retrieved successfully.',
    'auth.profile.failed': 'Failed to retrieve profile. Please try again later.',

    // Profile update — general messages
    'auth.profile.update.nothing_to_update': 'No fields to update were provided.',
    'auth.profile.update.missing_fields': 'Nothing to update.',
    'auth.profile.update.invalid_profile_image': 'Invalid profile image.',
    'auth.profile.update.failed': 'Failed to update profile. Please try again later.',

    // Profile update — per-field success messages
    'auth.profile.update.success_firstname': 'First name updated.',
    'auth.profile.update.success_lastname': 'Last name updated.',
    'auth.profile.update.success_fullname': 'First name and last name updated.',
    'auth.profile.update.success_username': 'Username updated.',
    'auth.profile.update.success_phone': 'Phone number updated.',
    'auth.profile.update.success_bio': 'Bio updated.',
    'auth.profile.update.success_image': 'Profile picture updated.',
    'auth.profile.update.success': 'Profile updated.',

    // Profile update — per-field error messages
    'auth.profile.update.firstname_empty': 'First name cannot be empty.',
    'auth.profile.update.lastname_empty': 'Last name cannot be empty.',
    'auth.profile.update.username_invalid': 'Username must be alphanumeric (letters, numbers, underscores) between 3 and 30 characters.',
    'auth.profile.update.username_taken': 'This username is already taken by another account.',
    'auth.profile.update.phone_invalid': 'Invalid phone number. Expected format: +237XXXXXXXXX.',
    'auth.profile.update.phone_taken': 'This phone number is already used by another account.',
    'auth.profile.update.bio_too_long': 'Bio cannot exceed 500 characters.',

    'auth.change_password.missing_fields': 'To change your password, please provide your current password, new password and confirm it.',
    'auth.change_password.too_short': 'New password must be at least 8 characters long.',
    'auth.change_password.not_match': 'New password and confirm password do not match.',
    'auth.change_password.current_incorrect': 'Current password is incorrect.',
    'auth.change_password.same_as_old': 'New password must be different from your current password.',
    'auth.change_password.success': 'Password changed successfully.',
    'auth.change_password.failed': 'Failed to change password. Please try again later.',

    // Google Auth
    'auth.google.token_required': 'Google token is required for authentication.',
    'auth.google.invalid_token': 'Invalid Google token: {error}',
    'auth.google.email_not_verified': 'Email not verified by Google.',
    'auth.google.success': 'Google authentication successful.',
    'auth.google.new_user_password_sent': 'Welcome! Your account has been created with Google. Check your email to retrieve your temporary password, then complete your profile.',
    'auth.google.complete_profile_required': 'Google sign-in successful. Complete your registration by filling in your profile (first name, last name, username and phone).',
    'auth.google.must_update_password': 'For your security, please change your temporary password from your dashboard.',
    'auth.google.failed': 'Google authentication failed. Please try again later.',

    // Apple Sign-In
    'auth.apple.token_required': 'Apple identity token is required for authentication.',
    'auth.apple.invalid_token': 'Invalid Apple token: {error}',
    'auth.apple.email_not_verified': 'Email not verified by Apple.',
    'auth.apple.success': 'Apple authentication successful.',
    'auth.apple.new_user_password_sent': 'Welcome! Your account has been created with Apple. Check your email to retrieve your temporary password, then complete your profile.',
    'auth.apple.complete_profile_required': 'Apple sign-in successful. Complete your registration by filling in your profile (first name, last name, username and phone).',
    'auth.apple.must_update_password': 'For your security, please change your temporary password from your dashboard.',
    'auth.apple.failed': 'Apple authentication failed. Please try again later.',

    // Logout
    'auth.logout.missing_token': 'Refresh token is required.',
    'auth.logout.success': 'Logged out successfully.',
    'auth.logout.failed': 'Failed to logout. Please try again later.',

    // Email change
    'auth.change_email.missing_fields': 'New email is required.',
    'auth.change_email.invalid_email': 'Invalid email address.',
    'auth.change_email.same_email': 'The new email is the same as your current email.',
    'auth.change_email.email_taken': 'This email is already used by another account.',
    'auth.change_email.otp_sent': 'A verification code has been sent to {email}. Enter it to confirm the change.',
    'auth.change_email.failed': 'Failed to initiate email change. Please try again later.',
    'auth.change_email.missing_code': 'Verification code is required.',
    'auth.change_email.no_pending': 'No pending email change. Please initiate the email change process first.',
    'auth.change_email.expired': 'This code has expired. Please restart the email change process.',
    'auth.change_email.incorrect': 'Incorrect code. Please try again.',
    'auth.change_email.success': 'Email changed successfully. Your new email is {email}.',
    'auth.change_email.verify_failed': 'Failed to verify email change. Please try again later.',

    // Account deletion
    'auth.delete_account.password_required': 'Your password is required to confirm account deletion.',
    'auth.delete_account.invalid_password': 'Incorrect password.',
    'auth.delete_account.google_no_password': 'This account uses Google login. Account deletion is not available at this time.',
    'auth.delete_account.success': 'Your account has been successfully deleted. We hope to see you again.',
    'auth.delete_account.failed': 'Failed to delete account. Please try again later.',

    // Deprecated route
    'auth.route.deprecated': 'Deprecated route. Use /api/auth/client/* or /api/auth/host/*.',

    'request.invalid_json': 'Invalid JSON body. Please check your request format.',
    'request.validation_error': 'Validation error.',

    // Middleware (Auth / KYC)
    'auth.middleware.missing_token': 'Not authorized. Please login.',
    'auth.middleware.user_not_found': 'User not found. Please login again.',
    'auth.middleware.email_not_verified': 'Please verify your email before accessing this resource.',
    'auth.middleware.invalid_token': 'Invalid token. Please login again.',
    'auth.middleware.expired_token': 'Token expired. Please login again.',
    'auth.middleware.failed': 'Authentication failed.',

    'auth.account.suspended_admin': 'Your account has been suspended. Please contact the administrator.',

    'auth.kyc.read_only': 'KYC not approved: only read (GET) operations are allowed.',

    // KYC
    'kyc.submit.success': 'Your KYC submission has been sent. It is under review.',
    'kyc.submit.missing_documents': 'Please provide all required documents.',
    'kyc.submit.already_pending': 'Your KYC submission is already under review.',
    'kyc.submit.host_only': 'This action is restricted to host accounts.',

    // Properties
    'property.not_found': 'Property not found.',
    'property.list.failed': 'Failed to fetch properties. Please try again later.',
    'property.get.failed': 'Failed to fetch property. Please try again later.',
    'property.geo.invalid_radius': 'Invalid location parameters.',
    'property.geo.invalid_bounds': 'Invalid map parameters.',
    'property.filters.invalid_flags': 'Invalid filters.',
    'property.favorite.added': " '{title}' has been added to your favorites.",
    'property.favorite.removed': " '{title}' has been removed from your favorites.",
    'property.favorite.failed': "Oops! Failed to update your favorites. Please try again later.",
    'property.favorite.list.empty': "Your favorites list is empty. Explore properties and save the ones you love! ❤️",
    'property.favorite.list.success_one': "You have 1 property in your favorites.",
    'property.favorite.list.success_many': "You have {count} properties in your favorites.",
    'property.favorite.list.failed': "Failed to fetch your favorites. Please try again later.",
    'property.favorite.forbidden': "Access denied: Login to view your favorites.",
    'property.short_details.success': 'Property short details retrieved successfully.',
    'property.short_details.images_unavailable': 'Property short details retrieved. No property photos are currently available.',
    'property.short_details.host_unavailable': 'Property short details retrieved. Host information is currently unavailable.',
    'property.short_details.host_photo_unavailable': 'Property short details retrieved. The host photo is currently unavailable.',
    'property.short_details.location_incomplete': 'Property short details retrieved. Some location information is incomplete.',
    'property.short_details.entry_terms_incomplete': 'Property short details retrieved. Entry terms are incomplete.',
    'property.short_details.images_host_unavailable': 'Property short details retrieved. Property photos and host information are currently unavailable.',
    'property.reviews.success': 'Property ratings and comments retrieved successfully.',
    'property.reviews.empty': 'No comments are available yet for this property.',
    'property.reviews.failed': 'Failed to fetch property ratings and comments. Please try again later.',
    'property.reviews.invalid_sort': 'Invalid comments sort. Use recent or top_rated.',

    'property.create.missing_fields': 'Missing required fields.',
    'property.create.missing_fields_with_names': 'Missing required fields: {missing}.',
    'property.create.invalid_property_type': 'Invalid property type.',
    'property.create.invalid_category': 'Invalid category.',
    'property.category.image_required': 'Category must have an image.',
    'property.create.images_required': 'Please add at least one photo.',
    'property.create.images_max_4': 'Maximum 4 photos allowed.',
    'property.create.pending_success': 'Property created. It is pending validation.',
    'property.create.failed': 'Failed to create property. Please try again later.',

    'property.admin.approved': 'Property approved.',
    'property.admin.rejected': 'Property rejected.',
    'property.admin.approve_failed': 'Failed to approve property. Please try again later.',
    'property.admin.reject_failed': 'Failed to reject property. Please try again later.',
    'property.admin.list_failed': 'Failed to list properties. Please try again later.',

    'property.host.step1.updated': 'Step 1 updated.',
    'property.host.step1.failed': 'Failed to update step 1. Please try again later.',
    'property.host.step2.updated': 'Step 2 updated.',
    'property.host.step2.failed': 'Failed to update step 2. Please try again later.',
    'property.host.step3.updated': 'Step 3 updated.',
    'property.host.step3.failed': 'Failed to update step 3. Please try again later.',
    'property.host.step4.updated': 'Step 4 updated.',
    'property.host.step4.failed': 'Failed to update step 4. Please try again later.',
    'property.host.kyc_required': 'Approved KYC is required to create or edit a property.',
    'property.host.invalid_listing_type': 'Only "meubles" and "non_meubles" listing types are supported for hosts.',
    'property.host.default_title': 'New listing',
    'property.host.step.incomplete': 'Step {step} is incomplete. Missing fields: {missing}.',
    'property.host.step.previous_incomplete': 'Cannot move to step {step}. Complete step {previous} first: {missing}.',
    'property.host.field.title': 'Listing title',
    'property.host.field.propertyType': 'Property type',
    'property.host.field.categoryId': 'Property category',
    'property.host.field.shortDescription': 'Short description',
    'property.host.field.longDescription': 'Long description',
    'property.host.field.pricePerNight': 'Price',
    'property.host.field.fees': 'Fees',
    'property.host.field.availability': 'Availability',
    'property.host.field.cancellationPolicy': 'Cancellation policy',
    'property.host.field.deposit': 'Deposit',
    'property.host.field.minMonths': 'Minimum months',
    'property.host.field.specialConditions': 'Special conditions',
    'property.host.field.houseRules': 'House rules',
    'property.host.field.city': 'City',
    'property.host.field.zone': 'Neighborhood',
    'property.host.field.locationDescription': 'Location description',
    'property.host.field.amenities': 'Amenities and specific info',
    'property.host.field.additionalNotes': 'Additional notes',
    'property.host.field.images': 'Photos',

    'property.images.none_uploaded': 'No images uploaded.',
    'property.images.uploaded': 'Images uploaded.',
    'property.images.upload_failed': 'Failed to upload images. Please try again later.',
    'property.publish.admin_only': 'Publishing is admin-only.',
    'property.publish.failed': 'Failed to publish property. Please try again later.',

    // Dashboard Client
    'dashboard.client.invalid_property_type': 'Invalid property type. Please choose between "furnished" or "unfurnished".',
    'dashboard.client.invalid_category': 'Invalid category. Please check the ID you provided.',
    'dashboard.client.failed': 'Failed to load the dashboard. Please try again later.',
    'dashboard.client.success': 'Dashboard loaded successfully.',
    'dashboard.client.near_you.empty': 'No properties available near you right now.',
    'dashboard.client.near_you.found_one': '1 property available near you.',
    'dashboard.client.near_you.found_many': '{count} properties available near you.',
    'dashboard.client.near_you.no_location': 'Enable your location to see properties near you.',
    'dashboard.client.most_reserved.empty': 'No properties booked in this category yet.',
    'dashboard.client.most_reserved.found_one': '1 property among the most requested.',
    'dashboard.client.most_reserved.found_many': '{count} properties among the most requested.',
    'dashboard.client.recently_viewed.empty': 'You haven\'t viewed any properties recently.',
    'dashboard.client.recently_viewed.found_one': 'You viewed 1 property this week.',
    'dashboard.client.recently_viewed.found_many': 'You viewed {count} properties this week.',
    'dashboard.client.recently_viewed.no_auth': 'Log in to see the properties you recently viewed.',

    // Reservations
    'reservation.property_id_invalid': 'Invalid property.',
    'reservation.start_date_invalid': 'Invalid start date.',
    'reservation.end_date_invalid': 'Invalid end date.',
    'reservation.end_date_after_start': 'End date must be after start date.',
    'reservation.not_found': 'Reservation not found.',
    'reservation.dates_not_available': 'Dates not available.',
    'reservation.quote.failed': 'Failed to quote reservation. Please try again later.',
    'reservation.create.failed': 'Failed to create reservation. Please try again later.',
    'reservation.created': 'Reservation created.',
    'reservation.cancelled': 'Reservation cancelled.',
    'reservation.already_closed': 'Reservation already closed.',
    'reservation.get.failed': 'Failed to fetch reservation. Please try again later.',
    'reservation.list.failed': 'Failed to fetch reservations. Please try again later.',
    'reservation.cancel.failed': 'Failed to cancel reservation. Please try again later.',
    'reservation.payment_confirmed': 'Payment confirmed.',
    'reservation.payment_already_confirmed': 'Payment already confirmed.',
    'reservation.payment.invalid_amount': 'Invalid amount for payment.'
  }
};

const normalizeLocale = (acceptLanguage) => {
  if (!acceptLanguage || typeof acceptLanguage !== 'string') return 'fr';
  const lower = acceptLanguage.toLowerCase();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('fr')) return 'fr';
  return 'fr';
};

const interpolate = (template, params) => {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => {
    const v = params[k];
    return v === undefined || v === null ? '' : String(v);
  });
};

export const createTranslator = (acceptLanguage) => {
  const locale = normalizeLocale(acceptLanguage);

  return {
    locale,
    t: (key, params = undefined, fallback = undefined) => {
      const dict = dictionaries[locale] || dictionaries.fr;
      const template = dict[key] || fallback || key;
      return interpolate(template, params);
    }
  };
};
