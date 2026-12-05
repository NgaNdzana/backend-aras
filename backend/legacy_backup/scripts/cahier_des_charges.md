Cahier de Charges Fonctionnel et Technique
Projet : Djulah

 
Table des matières
PARTIE 1 : PRÉSENTATION ET FONCTIONNALITÉS
1. Présentation du projet
2. Plateformes du projet
3. Types d'utilisateurs
4. Authentification
5. KYC Host (Know Your Customer)
6. Gestion des propriétés
7. Types de propriétés
8. Statuts des propriétés
9. Paiements
10. Chat
11. Annulation et remboursements
12. QR Code
13. Recherche
14. Profil public Host
15. Système de notation et avis
16. Retrait des revenus
17. Notifications
18. Architecture
19. Sécurité
20. Gestion des litiges et signalements
21. Évolutions futures
 
PARTIE 2 : SPÉCIFICATIONS TECHNIQUES
22. Spécifications techniques détaillées
●	22.1 Stack technique
●	22.2 API REST Endpoints
●	22.3 Modèle de données MongoDB
●	22.4 Performance et scalabilité
●	22.5 Tests
●	22.6 Monitoring et logs
●	22.7 Déploiement
 
23. Fonctionnalités détaillées
●	23.1 Gestion de la disponibilité des propriétés
●	23.2 Visites vs Séjours
●	23.3 Processus de réservation pour visite
●	23.4 Processus de réservation pour séjour
 
PARTIE 3 : DIAGRAMMES UML
24. Diagramme de cas d'utilisation
25. Diagramme de classes
26. Diagrammes de séquence
27. Diagramme d'états
28. Diagramme d'activité
29. Diagramme d'architecture système
 

 
1. Présentation du projet
Djulah est une plateforme immobilière visant à digitaliser la recherche
et la réservation de propriétés au Cameroun.
 
1.1 Objectifs du projet
Objectif	Description
Réduire les arnaques immobilières	Vérification KYC des hosts et modération des annonces
Faciliter la recherche de logement	Plateforme centralisée avec filtres avancés
Digitaliser les annonces immobilières	Publication en ligne avec photos, localisation GPS
Permettre la réservation et les visites en ligne	Système de réservation et paiement intégré

2. Plateformes du projet
Le projet comporte 4 applications :
 
  Plateforme    		Technologie   		Utilisateurs

  App Client    		Flutter       			Clients
  App Host      		Flutter       			Hosts
  App Web       		Vue.js        			Clients
  Admin Panel   		Vue.js        			Administrateurs
 
3. Types d'utilisateurs
3.1 Client

Fonctionnalité	Description
Rechercher propriétés	Accès à la recherche avec filtres multiples
Réserver propriétés meublées	Réservation de séjours avec paiement
Réserver des visites	Réservation de visites pour propriétés non meublées/commerciales
Effectuer des paiements	Paiement via Orange Money, MTN MoMo, Carte bancaire
Chatter avec les hosts	Communication après paiement uniquement
Noter les propriétés	Évaluation du host et de la propriété après réservation

3.2 Host
Types de hosts :
 
Type	Description
Bailleur	Propriétaire de biens immobiliers
Agent immobilier	Professionnel de l'immobilier
Hôtel	Établissement hôtelier

Fonctionnalités disponibles :
 
Fonctionnalité	Description
Créer des propriétés	Publier des annonces immobilières
Gérer les réservations	Accepter ou refuser les demandes de réservation
Gérer les visites	Planifier et confirmer les visites
Retirer ses revenus	Retrait vers Orange Money, MTN MoMo ou compte bancaire
Répondre aux commentaires	Interaction avec les avis clients

3.3 Admin
Rôles administrateurs :
 
Rôle	Description
Super Admin	Accès complet à toutes les fonctionnalités
Service Client	Gestion des plaintes et support utilisateurs

Fonctions administratives :
 
Fonction	Description
Approuver KYC	Validation des documents d'identité des hosts
Valider annonces	Modération des propriétés avant publication
Bannir utilisateurs	Suspension de comptes en cas de violation
Consulter transactions	Accès à l'historique des paiements
Gérer plaintes	Traitement des signalements utilisateurs


4. Authentification
4.1 Inscription
Champ requis	Type	Description
Nom	String	Nom de famille de l'utilisateur
Prénom	String	Prénom de l'utilisateur
Username	String	Identifiant unique (alphanumérique)
Email	String	Adresse email (unique)
Téléphone	String	Numéro de téléphone (unique)
Mot de passe	String	Mot de passe sécurisé (min 8 caractères)


Processus d'inscription :
 
1. L'utilisateur remplit le formulaire d'inscription
2. Le système envoie un code OTP par email
3. L'utilisateur saisit le code OTP pour vérifier son compte
4. Le compte est activé après validation
 
4.2 Connexion

Méthode	Description
Connexion classique	Username + Mot de passe
Connexion Google	Authentification OAuth 2.0 via Google


5. KYC Host (Know Your Customer)

5.1 Documents requis selon le type de host

Type de host	Documents obligatoires
Bailleur	- CNI (Carte Nationale d'Identité)
- Preuve de propriété
Agent immobilier	- CNI (Carte Nationale d'Identité)
- Carte professionnelle
Hôtel	- Registre de commerce
- Licence d'exploitation hôtelière


5.2 Statuts du KYC

Statut	Description
pending	Documents soumis, en attente de validation par l'admin
approved	Documents validés, le host peut publier des propriétés
rejected	Documents non conformes, raison fournie pour correction

6. Gestion des propriétés
6.1 Informations d'une propriété

Champ	Type	Description	Obligatoire
Titre	String	Titre de l'annonce	Oui
Description	Text	Description détaillée de la propriété	Oui
Type	Enum	Meublé / Non meublé / Commercial	Oui
Prix visite	Number	Prix en FCFA pour une visite (non meublé/commercial)	Conditionnel
Prix nuit	Number	Prix en FCFA par nuit (meublé)	Conditionnel
Nombre de pièces	Number	Nombre de chambres/pièces	Oui
Nombre de salles de bain	Number	Nombre de salles de bain	Oui
Équipements	Array	Liste des équipements disponibles	Oui
Médias	Array	Photos et vidéos (maximum 4)	Oui
Localisation	Object	Coordonnées GPS et adresse	Oui
Disponibilité	Boolean	Visible/Invisible dans la recherche	Oui




6.2 Contraintes
Contrainte	Valeur
Nombre maximum de médias	4 (total photos + vidéos)
Taille maximale image	5 MB
Taille maximale vidéo	50 MB
Service de cartographie	OpenStreetMap

7. Types de propriétés

  Type         			Visite   		Réservation

  Meublé       		Non      		Oui
  Non meublé 		Oui     		Non
  Commercial   		Oui     		Non
 
8. Statuts des propriétés
Statut	Description	isVisible
en_attente	Propriété créée, en attente de validation admin	false
publiee	Propriété validée par l'admin, prête à être activée	false
disponible	Propriété visible et accessible dans la recherche	true
indisponible	Propriété désactivée par le host, non visible	false
rejetee	Propriété rejetée par l'admin, raison fournie	false
suspendue	Propriété suspendue par l'admin (signalement)	false

9. Paiements
9.1 Méthodes de paiement acceptées
Méthode	Description	Délai de traitement
Orange Money	Paiement mobile money Orange	Instantané
MTN Mobile Money	Paiement mobile money MTN	Instantané
Carte bancaire	Paiement par carte via Stripe	Instantané


9.2 Commission Djulah
Type de réservation	Commission Djulah	Revenu Host
Visite	50% du montant	50% du montant
Réservation séjour meublé	10% du montant	90% du montant
Note : Les revenus sont stockés dans un compte interne Djulah du host.
 
9.3 Flux de paiement
Étape	Acteur	Action
1	Client	Effectue le paiement à 100% à l'avance
2	Djulah	Prélève sa commission
3	Système	Crédite le revenu net dans le portefeuille du host
4	Host	Peut retirer ses revenus après validation (scan QR code)

9.4 Calcul des revenus
Pour une visite :
 
Élément	Exemple
Prix visite	5000 FCFA
Commission Djulah (50%)	2500 FCFA
Revenu host (50%)	2500 FCFA
Pour un séjour meublé :
 
Élément	Calcul / Exemple
Calcul prix total	Prix/nuit × nombre de nuits
Commission Djulah	10% du total
Revenu host	90% du total
Exemple concret	
Prix par nuit	10000 FCFA
Nombre de nuits	3 nuits
Total	30000 FCFA
Commission Djulah (10%)	3000 FCFA
Revenu host (90%)	27000 FCFA


10. Chat
Chat interne à l'application. Le numéro du host n'est jamais visible.
 
Le chat est activé uniquement après paiement (pour les visites ET les séjours).
 
Le chat est automatiquement désactivé après la fin de la réservation (scan du QR code).
 
11. Annulation et remboursements
Politique d'annulation

Le client peut annuler une réservation uniquement avant le délai limite.
 
Délai limite d'annulation : t/2 (la moitié du temps avant la date de réservation/visite)
 
Exemple de calcul du délai :
Étape	Date / Calcul
Réservation faite le	1er janvier
Visite prévue le	15 janvier
Temps total (t)	14 jours
Délai limite d'annulation (t/2)	7 jours avant la date
Date limite d'annulation	8 janvier
Avant le 8 janvier	Annulation possible avec remboursement total
Après le 8 janvier	Annulation impossible


Conditions de remboursement
Situation	Remboursement
Annulation client dans les délais (avant t/2)	100% remboursé
Annulation client hors délais (après t/2)	Impossible
Refus du host	100% remboursé automatiquement
Paiement échoué	Aucune transaction créée



Délai de remboursement
Méthode de paiement	Délai de remboursement
Orange Money / MTN MoMo	2-5 jours ouvrables
Carte bancaire	5-10 jours ouvrables


Conséquences de l'annulation
Conséquence	Description
Statut réservation	Réservation marquée comme "cancelled"
Chat	Chat désactivé automatiquement
Notifications	Le client et le host reçoivent une notification

11. QR Code
Le QR code permet de confirmer la fin de la réservation.
 
11.1 Processus de validation par QR Code
Étape	Acteur	Action
1	Client	Affiche le QR code unique de sa réservation
2	Host	Scanne le QR code avec l'application Host
3	Système	Vérifie la validité du QR code
4	Système	Marque la réservation comme terminée
5	Système	Crédite les revenus dans le portefeuille du host
6	Système	Désactive le chat de la réservation
7	Système	Envoie notifications au client et au host

12. Recherche
Filtres :
•	type 
•	localisation 
•	prix 
•	tranche de prix 
•	 nombre de chambres 
•	équipements 
•	nom utilisateur host
 
Algorithme de ranking
Les résultats de recherche sont triés selon un système de points qui combine :
 
1. Points de popularité (70% du score)
•	+5 points par réservation complétée
•	+10 points si note >= 4 étoiles
•	+5 points si note = 3 étoiles
•	-5 points si note < 3 étoiles
 
2. Note moyenne (30% du score)
•	Note de 1 à 5 étoiles basée sur les avis clients
 


Formule de ranking :
         
    Score = (points × 0.7) + (rating × 100 × 0.3)    
         
 
Les propriétés avec le score le plus élevé apparaissent en premier dans les résultats.
 
Filtres disponibles
Filtre	Type	Description
Type propriété	Enum	Meublé, Non meublé, Commercial
Localisation	Géolocalisation	Ville, quartier, rayon en km
Prix minimum	Number	Prix minimal en FCFA
Prix maximum	Number	Prix maximal en FCFA
Nombre de chambres	Number	1, 2, 3, 4+
Équipements	Array	WiFi, Piscine, Parking, Climatisation, etc.
Username host	String	Recherche par nom d'utilisateur du host
Exclusions de recherche
Les propriétés suivantes n'apparaissent PAS dans les résultats :
 
Critère d'exclusion	Raison
status != "disponible"	Propriété non disponible actuellement
isVisible = false	Propriété désactivée par le host
Propriétés suspendues ou rejetées	Modération administrative
Propriétés de host banni	Utilisateur banni de la plateforme

13. Profil public Host
Contient : - photo - description - propriétés - note moyenne - nombre de
propriétés
 
Informations du profil public
Catégorie	Information	Visibilité
Photo	Photo de profil	Visible
Identité	Nom et prénom du host	Visible
Identifiant	Username	Visible
Type	Type de host (Bailleur, Agent immobilier, Hôtel)	Visible
Biographie	Description / Bio	Visible
Réputation	Note moyenne (1-5 étoiles)	Visible
Statistiques	Nombre total d'avis	Visible
Statistiques	Nombre total de réservations complétées	Visible
Propriétés	Liste des propriétés publiées	Visible
Inscription	Date d'inscription	Visible
Contact	Numéro de téléphone	Caché (jamais visible)
Contact	Email	Caché (jamais visible)
Personnel	Adresse personnelle	Caché
Administratif	Documents KYC	Caché
Financier	Revenus et transactions	Caché

Note : Le contact se fait uniquement via le chat interne après paiement.
 
14. Système de notation et avis
Qui peut noter ?
Seul le client peut noter le host ET la propriété après une réservation terminée (QR code scanné).
 
Le host ne peut pas noter le client.
 
Critères de notation (1-5 étoiles)
1. Note du host (1 à 5 étoiles)
 
Critère	Description
Hospitalité	Accueil, disponibilité, amabilité du host
Discipline	Ponctualité, respect des engagements

2. Note de la propriété (1 à 5 étoiles)
 
Critère	Description
Conformité	La propriété correspond-elle aux photos et à la description ?
Processus de notation
Étape	Description
1	Réservation terminée (QR code scanné)
2	Client reçoit notification "Notez votre expérience"
3	Client remplit le formulaire de notation
4	Avis publié instantanément
5	Host reçoit notification de nouvel avis
6	Host peut répondre à l'avis


Impact sur les points
Note donnée	Impact sur points
5 étoiles	+10 points
4 étoiles	+10 points
3 étoiles	+5 points
2 étoiles	-5 points
1 étoile	-5 points

Les points affectent à la fois le profil du host ET la propriété concernée.
 
Modération des avis
Règle	Description
Publication	Avis publiés instantanément (pas de modération préalable)
Suppression admin	Admin peut supprimer les avis inappropriés (insultes, fausses accusations)
Impact statistiques	Les avis supprimés ne sont pas comptabilisés dans la moyenne



15. Retrait des revenus
Conditions de retrait
Condition	Valeur
Disponibilité	Immédiatement après scan du QR code
Montant minimum	À définir (ex: 10 000 FCFA)
Montant maximum	Pas de limite
Frais de retrait	À confirmer (probablement gratuit)

Méthodes de retrait disponibles
Méthode	Délai de traitement
Orange Money	Instantané
MTN Mobile Money	Instantané
Compte bancaire	2-5 jours ouvrables


Portefeuille host
Chaque host dispose d'un portefeuille interne avec :
 
Champ	Description
Solde disponible	Revenus pouvant être retirés immédiatement
Solde en attente	Retraits en cours de traitement
Total retraits	Somme de tous les retraits effectués
Dernier retrait	Date du dernier retrait

Processus de retrait
Étape	Acteur	Action
1	Host	Accède à "Mon portefeuille"
2	Host	Consulte solde disponible
3	Host	Clique "Retirer"
4	Host	Saisit montant désiré
5	Host	Choisit méthode (Orange/MTN/Banque)
6	Host	Saisit coordonnées (numéro ou IBAN)
7	Host	Confirme le retrait
8	Système	Transaction traitée
9	Système	Notification de confirmation envoyée





Délais de traitement
Méthode	Délai
Orange Money / MTN MoMo	Instantané (< 5 minutes)
Compte bancaire	2-5 jours ouvrables


Sécurité des retraits
Mesure	Description
Vérification OTP	OTP envoyé par email pour confirmer chaque retrait
Historique	Historique complet des retraits consultable
Notifications	Notifications push pour chaque retrait


16. Notifications
Types de notifications
Type	Destinataire	Déclencheur
Validation annonce	Host	Propriété approuvée ou rejetée par admin
Validation KYC	Host	KYC approuvé ou rejeté par admin
Réservation	Host	Nouvelle demande de réservation reçue
Confirmation réservation	Client	Host accepte ou refuse la réservation
Paiement	Client & Host	Paiement effectué avec succès
Messages	Client & Host	Nouveau message dans le chat
Rappel jour J	Client & Host	Jour de la réservation/visite
Retrait	Host	Retrait effectué ou échoué
Notation	Host	Nouveau avis reçu


Canaux de notification
Canal	Description
Push notification	Notification mobile (iOS/Android) via OneSignal
Email	Notification par email pour événements importants
In-app	Badge et liste dans l'application

17. Architecture
17.1 Applications
Application	Technologie	Plateforme	Utilisateurs
App Client	Flutter	iOS/Android	Clients
App Host	Flutter	iOS/Android	Hosts
Web App	Vue.js 3.x	Navigateurs web	Clients
Admin Panel	Vue.js 3.x	Navigateurs web	Administrateurs

17.2 Backend
Composant	Technologie	Version
Serveur	Node.js	v20+ LTS
Framework	Express.js	4.x+
ORM	Mongoose	Latest


17.3 Base de données
Type	Service	Localisation
Base principale	MongoDB Atlas	Cloud (Europe)
Cache	Redis Cloud	Cloud


17.4 Services externes
Service	Utilisation
Cloudinary	Stockage et optimisation médias
OpenStreetMap	Cartographie et géolocalisation
Gmail SMTP	Envoi d'emails (OTP, notifications)
OneSignal	Notifications push mobile
Stripe	Paiements par carte bancaire
Orange Money API	Paiements mobile money Orange
MTN Mobile Money API	Paiements mobile money MTN


18. Sécurité
18.1 Mesures de sécurité générales
Mesure	Description
KYC obligatoire	Validation d'identité pour tous les hosts avant publication
Modération admin	Validation obligatoire des propriétés avant publication
Signalement	Système de signalement d'utilisateurs et de propriétés
Contacts cachés	Numéro de téléphone du host jamais visible
Chat sécurisé	Chat interne uniquement après paiement
QR code unique	Code unique par réservation pour validation


18.2 Mesures de sécurité techniques
Authentification et sessions :
 
Mesure	Implémentation
Hashage mots de passe	Bcrypt avec salt rounds: 10
Tokens de session	JWT avec expiration 24h
Vérification email	OTP envoyé par email
OAuth social	Google OAuth 2.0
Rate limiting auth	Limitation sur endpoints d'authentification

Protection des données :
 
Mesure	Implémentation
Communication	HTTPS uniquement (TLS 1.3)
Chiffrement sensible	Documents KYC chiffrés en base
Conformité légale	RGPD (à implémenter)
Backup	Quotidien automatique
Logs d'audit	Traçabilité actions sensibles

Protection contre les attaques :
 
Type d'attaque	Protection
Injection SQL/NoSQL	Validation et sanitization des entrées
CSRF	Tokens CSRF
XSS	Sanitization du contenu utilisateur
Brute force	Rate limiting (100 req/min par IP)
Bot	Captcha optionnel sur formulaires sensibles


Sécurité des paiements :
 
Mesure	Description
Données bancaires	Aucune donnée de carte stockée localement
Intégrations	APIs sécurisées (Stripe, Orange, MTN)
Webhooks	Sécurisés avec signature HMAC
Retraits	Double vérification avec OTP


19. Gestion des litiges et signalements
Politique de Djulah
Important : Djulah ne gère PAS les litiges entre clients et hosts.
 
Djulah sert uniquement de plateforme de mise en relation. Les utilisateurs sont responsables de leurs interactions et transactions physiques.
 
Recommandations de sécurité
Djulah conseille à chaque utilisateur :
 
Recommandation	Description
Vérifier l'identité	Confirmer l'identité de l'autre partie avant toute rencontre
Lieux publics	Privilégier les rencontres dans des lieux publics si possible
Paiements sécurisés	Ne jamais effectuer de paiements en dehors de la plateforme
Signalement	Signaler immédiatement tout comportement suspect
Vérification physique	Vérifier la conformité de la propriété lors de la visite


Système de signalement
Types de signalements possibles :
 
Type	Description
Utilisateur	Comportement inapproprié, arnaque, fraude
Propriété	Fausse annonce, non-conformité, contenu inapproprié
Avis	Avis frauduleux, insultes, fausses accusations


Processus de signalement :
 
Étape	Description
1	Utilisateur clique "Signaler"
2	Choix de la raison du signalement
3	Rédaction d'une description détaillée
4	Signalement envoyé aux administrateurs
5	Admin examine le signalement
6	Admin prend action si nécessaire


Actions administratives possibles :
 
Action	Conséquence
Avertissement	Message de prévention envoyé à l'utilisateur
Suspension temporaire	Compte désactivé temporairement
Bannissement définitif	Compte désactivé, propriétés supprimées
Suppression propriété	Propriété supprimée définitivement
Suppression avis	Avis supprimé si inapproprié


Responsabilité légale
Les Conditions Générales d'Utilisation (CGU) doivent clairement stipuler :
 
Clause	Description
Rôle de Djulah	Djulah est uniquement une plateforme de mise en relation
Responsabilité transactions	Djulah n'est pas responsable des transactions physiques
Risques	Les utilisateurs interagissent à leurs propres risques
Véracité annonces	Djulah ne garantit pas la véracité des annonces malgré la modération
Responsabilité individuelle	Chaque utilisateur est responsable de ses actes

20. Évolutions futures
Fonctionnalité	Description
Achat immobilier	Plateforme d'achat/vente de biens immobiliers
Signature contrat	Signature électronique de contrats de location
Caution digitale	Gestion numérique des cautions et garanties
Assurance logement	Souscription d'assurances habitation en ligne


21. Spécifications techniques détaillées
21.1 Stack technique
Frontend :
 
Composant	Technologie	Version
Framework mobile	Flutter SDK	3.x+
Framework web	Vue.js	3.x+
State management (Flutter)	Provider/Riverpod	Latest
State management (Vue)	Pinia	Latest
HTTP client (Flutter)	Dio	Latest
HTTP client (Vue)	Axios	Latest


Backend :
 
Composant	Technologie	Version
Runtime	Node.js	v20+ LTS
Framework	Express.js	4.x+
ORM	Mongoose	Latest
Authentification	JWT	Latest
Chat temps réel	Socket.io	Latest

Base de données :
 
Type	Service	Localisation
Base principale	MongoDB Atlas	Cloud
Cache/Sessions	Redis Cloud	Cloud

Services externes :
 
Service	Utilisation
Cloudinary	Stockage médias (images/vidéos)
OpenStreetMap	Cartographie et géolocalisation
Gmail SMTP	Envoi emails (OTP, notifications)
OneSignal	Notifications push mobile
Stripe	Paiements par carte bancaire
Orange Money API	Paiements mobile money Orange
MTN Mobile Money API	Paiements mobile money MTN

21.2 API REST Endpoints (Exemples principaux)
Authentification
 
Méthode	Endpoint	Description
POST	/api/auth/register	Inscription nouvel utilisateur
POST	/api/auth/verify-otp	Vérification code OTP
POST	/api/auth/login	Connexion classique
POST	/api/auth/google	Connexion Google OAuth
POST	/api/auth/refresh-token	Rafraîchir token JWT
POST	/api/auth/forgot-password	Mot de passe oublié
POST	/api/auth/reset-password	Réinitialiser mot de passe


KYC Host
 
Méthode	Endpoint	Description	Accès
POST	/api/host/kyc/submit	Soumettre documents KYC	Host
GET	/api/host/kyc/status	Consulter statut KYC	Host
PUT	/api/admin/kyc/:id/approve	Approuver KYC	Admin
PUT	/api/admin/kyc/:id/reject	Rejeter KYC	Admin
GET	/api/admin/kyc/pending	Liste KYC en attente	Admin


Propriétés
 
Méthode	Endpoint	Description	Accès
POST	/api/host/properties	Créer propriété	Host
GET	/api/properties/search	Rechercher propriétés	Public
GET	/api/properties/:id	Détails propriété	Public
PUT	/api/host/properties/:id	Modifier propriété	Host
DELETE	/api/host/properties/:id	Supprimer propriété	Host
PUT	/api/host/properties/:id/toggle	Activer/désactiver visibilité	Host
GET	/api/host/properties	Mes propriétés	Host
PUT	/api/admin/properties/:id/approve	Approuver propriété	Admin
PUT	/api/admin/properties/:id/reject	Rejeter propriété	Admin
PUT	/api/admin/properties/:id/suspend	Suspendre propriété	Admin


Réservations
 
Méthode	Endpoint	Description	Accès
POST	/api/reservations/visite	Réserver visite	Client
POST	/api/reservations/sejour	Réserver séjour	Client
GET	/api/reservations/my-reservations	Mes réservations	Client
GET	/api/host/reservations	Réservations reçues	Host
GET	/api/reservations/:id	Détails réservation	Client/Host
PUT	/api/reservations/:id/accept	Accepter réservation	Host
PUT	/api/reservations/:id/refuse	Refuser réservation	Host
PUT	/api/reservations/:id/cancel	Annuler réservation	Client
POST	/api/reservations/scan-qr	Scanner QR code	Host
GET	/api/reservations/:id/qrcode	Obtenir QR code	Client


Paiements
 
Méthode	Endpoint	Description	Accès
POST	/api/payments/initiate	Initier paiement	Client
POST	/api/payments/webhook	Webhook providers	System
GET	/api/payments/transaction/:id	Détails transaction	Client/Host
GET	/api/host/wallet	Portefeuille host	Host
POST	/api/host/withdrawals	Retirer revenus	Host
GET	/api/host/withdrawals/history	Historique retraits	Host


Chat
 
Méthode	Endpoint	Description	Accès
GET	/api/chats/:reservationId	Récupérer chat	Client/Host
POST	/api/chats/:chatId/messages	Envoyer message	Client/Host
GET	/api/chats/:chatId/messages	Liste messages	Client/Host
PUT	/api/chats/:chatId/read	Marquer comme lu	Client/Host
WS	/socket.io	Chat temps réel	Client/Host


Notations
 
Méthode	Endpoint	Description	Accès
POST	/api/ratings	Créer avis	Client
GET	/api/ratings/property/:id	Avis d'une propriété	Public
GET	/api/ratings/host/:id	Avis d'un host	Public
PUT	/api/ratings/:id/respond	Répondre à un avis	Host
DELETE	/api/admin/ratings/:id	Supprimer avis	Admin



Profils
 
Méthode	Endpoint	Description	Accès
GET	/api/users/me	Mon profil	Authéntifié
PUT	/api/users/me	Modifier mon profil	Authéntifié
GET	/api/host/profile/:username	Profil public host	Public
GET	/api/host/dashboard	Dashboard host	Host
GET	/api/client/dashboard	Dashboard client	Client




Admin
 
Méthode	Endpoint	Description	Accès
GET	/api/admin/users	Liste utilisateurs	Admin
PUT	/api/admin/users/:id/ban	Bannir utilisateur	Admin
PUT	/api/admin/users/:id/unban	Débannir utilisateur	Admin
GET	/api/admin/reports	Liste signalements	Admin
PUT	/api/admin/reports/:id/resolve	Résoudre signalement	Admin
GET	/api/admin/stats	Statistiques plateforme	Admin
GET	/api/admin/transactions	Toutes les transactions	Admin


Notifications
 
Méthode	Endpoint	Description	Accès
GET	/api/notifications	Mes notifications	Authéntifié
PUT	/api/notifications/:id/read	Marquer comme lue	Authéntifié
PUT	/api/notifications/read-all	Marquer tout comme lu	Authéntifié


21.3 Modèle de données MongoDB (Collections)
Collection	Description	Champs principaux
users	Utilisateurs (clients, hosts, admins)	nom, prenom, username, email, password, role, isEmailVerified, isBanned
clientProfiles	Profils clients	userId, photo, preferences, favoriteProperties
hostProfiles	Profils hosts	userId, typeHost, bio, rating, points, canPublish, kycStatus
kycDocuments	Documents de vérification KYC	hostId, typeHost, documents, status, rejectionReason, validatedBy
properties	Propriétés immobilières	hostId, titre, description, type, prix, localisation, medias, status, rating, points
reservations	Réservations (visites et séjours)	clientId, hostId, propertyId, type, dates, status, montant, qrCode
transactions	Transactions financières	userId, reservationId, type, montant, paymentMethod, status
hostWallets	Portefeuilles des hosts	hostId, soldeDisponible, soldeEnAttente, totalRetraits
chats	Conversations	reservationId, clientId, hostId, isActive
messages	Messages du chat	chatId, senderId, content, isRead, sentAt
ratings	Avis et notations	clientId, hostId, propertyId, reservationId, ratings, comments, pointsImpact
notifications	Notifications utilisateurs	userId, type, title, message, isRead
reports	Signalements	reporterId, targetUserId, propertyId, reason, status








Variables d'environnement
         
    # Server    
    NODE_ENV=production    
    PORT=3000    
    API_URL=https://api.djulah.com    
         
    # Database    
    MONGODB_URI=mongodb+srv://...    
    REDIS_URL=redis://...    
         
    # JWT    
    JWT_SECRET=your-secret-key    
    JWT_EXPIRES_IN=24h    
         
    # Google OAuth    
    GOOGLE_CLIENT_ID=...    
    GOOGLE_CLIENT_SECRET=...    
    GOOGLE_REDIRECT_URI=...    
         
    # Cloudinary    
    CLOUDINARY_CLOUD_NAME=...    
    CLOUDINARY_API_KEY=...    
    CLOUDINARY_API_SECRET=...    
         
    # Email (Gmail SMTP)    
    SMTP_HOST=smtp.gmail.com    
    SMTP_PORT=587    
    SMTP_USER=...    
    SMTP_PASS=...    
         
    # OneSignal    
    ONESIGNAL_APP_ID=...    
    ONESIGNAL_API_KEY=...    
         
    # Payment    
    STRIPE_SECRET_KEY=...    
    STRIPE_WEBHOOK_SECRET=...    
    ORANGE_MONEY_API_KEY=...    
    MTN_MOMO_API_KEY=...    
         
    # OpenStreetMap    
    OSM_API_URL=https://nominatim.openstreetmap.org    
         
 

21.4 Performance et scalabilité
Objectifs de performance :
 
Métrique	Cible
Temps de réponse API	< 200ms (95e percentile)
Temps de chargement app	< 2s
Upload image	< 5s
Disponibilité (uptime)	99.9%


Stratégies de scaling :
 
Stratégie	Description
Cache Redis	Requêtes fréquentes (propriétés populaires)
CDN	Cloudinary pour distribution médias
Indexation MongoDB	username, email, localisation, status
Pagination	20 résultats par page
Lazy loading	Chargement progressif des images
Compression	Gzip pour réponses API


Limites système :
 
Ressource	Limite
Médias par propriété	4 maximum
Taille max image	5 MB
Taille max vidéo	50 MB
Rate limit API	100 req/min/IP
Durée session JWT	24 heures
Durée validité OTP	10 minutes

21.5 Tests
Types de tests :
 
Type de test	Outil	Cible
Tests unitaires	Jest	Modèles, utilitaires, fonctions
Tests d'intégration	Jest + Supertest	Endpoints API
Tests E2E	Cypress	Parcours utilisateurs critiques
Tests de charge	Artillery	1000 utilisateurs simultanés

Parcours critiques à tester :
 
Parcours	Description
1. Authentification	Inscription, OTP, Connexion
2. KYC et publication	KYC, Création propriété, Validation admin
3. Réservation complète	Recherche, Réservation, Paiement, QR code
4. Retrait host	Scan QR, Crédit portefeuille, Retrait revenus
5. Notation	Notation après réservation, Impact sur points


21.6 Monitoring et logs
Outils de monitoring :
 
Outil	Utilisation
Sentry	Tracking erreurs backend/frontend
LogRocket	Logs et session replay
UptimeRobot	Monitoring uptime et disponibilité
Google Analytics	Analytics web
Firebase Analytics	Analytics mobile


Logs à capturer :
 
Type de log	Priorité	Description
Erreurs 500	Critique	Erreurs serveur
Erreurs 400	Élevée	Erreurs de validation
Tentatives connexion échouées	Élevée	Sécurité
Paiements échoués	Élevée	Transactions
Retraits échoués	Élevée	Transactions
Temps de réponse lents	Moyenne	Performance (> 1s)


21.7 Déploiement
Infrastructure :
 
Composant	Service	Spécifications
Backend	VPS	Docker container, Node.js v20+
Database	VPS	Cluster M10, Région Europe
Cache	Redis Cloud	Cache et sessions
CDN	Cloudinary	Distribution médias
Apps mobiles	Play Store + App Store	Distribution apps Flutter
Web	Vercel ou Netlify	Hébergement Vue.js

CI/CD :
 
Étape	Outil	Description
Versionning	GitHub	Dépôt Git principal
Tests automatiques	GitHub Actions	Lancés à chaque PR
Build	GitHub Actions	Build Docker image
Déploiement	GitHub Actions	Déploiement auto sur main branch

Environnements :
 
Environnement	URL	Usage
Development	localhost:3000	Développement local
Staging	staging.djulah.com	Tests pré-production
Production	api.djulah.com	Environnement production


Backup :
 
Ressource	Fréquence	Rétention
MongoDB	Quotidien automatique (Atlas)	7 jours
Point-in-time recovery	Continu	Disponible


22. Fonctionnalités détaillées
22.1 Gestion de la disponibilité des propriétés
Actions disponibles pour le host :
 
Action	Effet	Visibilité dans recherche
Mettre "disponible"	Propriété publiée visible	Oui (isVisible = true)
Mettre "indisponible"	Propriété masquée temporairement	Non (isVisible = false)

Note importante : Djulah ne gère PAS de calendrier de disponibilité automatique.
 
Gestion manuelle par le host :
 
Responsabilité	Description
Acceptation/Refus	Le host doit manuellement accepter ou refuser chaque demande
Conflits de dates	Le host gère lui-même les conflits de réservation
Disponibilité temporaire	Le host désactive manuellement la propriété si nécessaire

Impact de l'indisponibilité :
 
Élément	Effet
Nouvelles réservations	Aucune nouvelle demande possible
Réservations en cours	Non affectées
Recherche	Propriété non visible


Visites vs Séjours
Caractéristique	Visite (Non meublé/Commercial)	Séjour (Meublé)
Objet	Visite physique de la propriété	Location pour nuitées
Durée	Quelques heures	Plusieurs nuits
Prix	Prix fixe par visite	Prix par nuit × nb nuits
Commission	50%	10%
Dates	Date+heure unique	Date début + date fin
QR Code	Oui (fin de visite)	Oui (fin de séjour)
Chat	Oui (après paiement)	Oui (après paiement)




22.3 Processus de réservation pour visite
Étape	Acteur	Action
1	Client	Consulte propriété non meublée/commerciale
2	Client	Clique "Réserver une visite"
3	Client	Propose date et heure
4	Client	Paie le prix de la visite (100%)
5	Système	Active le chat
6	Host	Reçoit notification
7	Host	Accepte ou refuse la visite
8a	Si accepté	Visite confirmée
8b	Si refusé	Remboursement automatique
9	Host	Scanne QR code à la fin de la visite
10	Système	Revenus disponibles pour retrait

22.4 Processus de réservation pour séjour
Étape	Acteur	Action
1	Client	Consulte propriété meublée
2	Client	Clique "Réserver"
3	Client	Choisit dates (début + fin)
4	Système	Calcule automatiquement : prix/nuit × nb nuits
5	Client	Paie le montant total (100%)
6	Système	Active le chat
7	Host	Reçoit notification
8	Host	Accepte ou refuse
9a	Si accepté	Séjour confirmé
9b	Si refusé	Remboursement automatique
10	Host	Scanne QR code à la fin du séjour
11	Système	Revenus disponibles pour retrait

