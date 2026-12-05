/**
 * Dictionnaire anglais — toutes les clés de traduction de l'application.
 */
const en = {
  // Registration
  'auth.register.missing_fields': 'All fields are required.',
  'auth.register.invalid_email': 'Invalid email address.',
  'auth.register.first_name_required': 'First name is required.',
  'auth.register.last_name_required': 'Last name is required.',
  'auth.register.username_required': 'Username is required.',
  'auth.register.phone_required': 'Phone number is required.',
  'auth.register.phone_invalid': 'Invalid phone number. Expected format: +237XXXXXXXXX.',
  'auth.register.confirm_password_required': 'Password confirmation is required.',
  'auth.register.username_taken': 'This username is already taken.',
  'auth.register.name_required': 'Name is required.',
  'auth.register.password_required': 'Password and confirm password are required.',
  'auth.register.host_role_required': 'Host role is required.',
  'auth.register.host_role_invalid': 'Invalid host role. Accepted values: proprietaire, agent_immobilier, hotel.',
  'auth.register.success_check_email': 'Registration successful. Check your email for the verification code.',
  'auth.register.email_failed': 'Registration successful, but email sending failed. Please use resend code.',
  'auth.register.already_registered_login': 'Account already registered. Please login.',
  'auth.register.verification_pending': 'Verification pending. Check your email.',
  'auth.register.failed': 'Registration failed. Please try again later.',
  'auth.register.invalid_username': 'Invalid username. 3 to 30 characters, letters, digits and _ only.',
  'auth.register.client_step3_success': 'Registration complete. Welcome to Djulah!',

  // Username availability check
  'auth.username_check.missing_username': 'Username is required.',
  'auth.username_check.available': 'This username is available.',
  'auth.username_check.unavailable': 'This username is already taken.',
  'auth.username_check.failed': 'Failed to check availability. Please try again later.',

  // Rate limiting
  'auth.rate_limit': 'Too many requests. Try again later.',

  // Email verification
  'auth.verify.missing_fields': 'Email and verification code are required.',
  'auth.verify.code_required': 'Verification code is required.',
  'auth.verify.invalid_or_expired': 'Invalid or expired verification code.',
  'auth.verify.incorrect': 'Incorrect code. Please try again.',
  'auth.verify.expired': 'This code has expired. Please request a new one.',
  'auth.verify.success': 'Email verified successfully.',
  'auth.verify.host_success_pending_kyc': 'Email verified. Your account is pending KYC approval.',
  'auth.verify.user_not_found_register': 'Account not found. Please register first.',
  'auth.verify.failed': 'Email verification failed. Please try again later.',
  'auth.verify.client_step3_required': 'Email verified. Complete your profile to finish registration.',

  // Verification email template
  'email.verify.subject': 'Djulah - Verification Code',
  'email.verify.title': 'Welcome to Djulah!',
  'email.verify.greeting': 'Hello {name}!',
  'email.verify.context_client': 'You are creating or accessing your Djulah client account.',
  'email.verify.context_host': 'You are creating or accessing a Djulah host account.',
  'email.verify.code_label': 'Your verification code is:',
  'email.verify.expiry': 'Expires in {minutes} minutes',

  // Resend code
  'auth.resend.email_required': 'Email is required.',
  'auth.resend.user_not_found': 'No account found with this email.',
  'auth.resend.already_verified': 'Email already verified. Please login.',
  'auth.resend.too_many_requests': 'Too many requests. Please wait 1 minute before requesting another code.',
  'auth.resend.temporarily_blocked': 'Too many attempts. Please wait 1 minute and try again.',
  'auth.resend.success': 'New code sent. Please check your email.',
  'auth.resend.failed': 'Failed to resend verification code. Please try again later.',

  // Login
  'auth.login.missing_fields': 'Email and password are required.',
  'auth.login.invalid_credentials': 'Invalid email or password.',
  'auth.login.email_not_verified': 'Email not verified. Please verify your email first.',
  'auth.login.success': 'Login successful.',
  'auth.login.host_pending_kyc': 'Login successful. Your host account is pending validation (KYC).',
  'auth.login.failed': 'Login failed. Please try again later.',

  // Token refresh
  'auth.refresh.missing_token': 'Refresh token is required.',
  'auth.refresh.success': 'Token refreshed successfully.',

  // Forgot password
  'auth.forgot.email_required': 'Email is required.',
  'auth.forgot.account_not_found': 'No account found with this email address.',
  'auth.forgot.email_not_verified': 'Email not verified. Please verify your email first.',
  'auth.forgot.success': 'Password reset code sent to your email.',
  'auth.forgot.failed': 'Failed to process password reset request. Please try again later.',

  // Password reset
  'auth.reset.missing_fields': 'Reset token (or email + code) and new password are required.',
  'auth.reset.password_too_short': 'Password must be at least 8 characters long.',
  'auth.reset.password_no_space': 'Password must not contain spaces.',
  'auth.reset.passwords_not_match': 'New password and confirm password do not match.',
  'auth.reset.invalid_or_expired': 'Invalid or expired reset code.',
  'auth.reset.success': 'Password reset successful. You can now login with your new password.',
  'auth.reset.failed': 'Password reset failed. Please try again later.',

  // Profile
  'auth.profile.user_not_found': 'User not found.',
  'auth.profile.success': 'Profile retrieved successfully.',
  'auth.profile.failed': 'Failed to retrieve profile. Please try again later.',
  'auth.profile.update.missing_fields': 'Nothing to update.',
  'auth.profile.update.success': 'Profile updated successfully.',
  'auth.profile.update.failed': 'Failed to update profile. Please try again later.',
  'auth.profile.update.invalid_profile_image': 'Invalid profile image.',

  // Change password
  'auth.change_password.missing_fields': 'Current password, new password, and confirm password are required.',
  'auth.change_password.too_short': 'New password must be at least 8 characters long.',
  'auth.change_password.not_match': 'New password and confirm password do not match.',
  'auth.change_password.current_incorrect': 'Current password is incorrect.',
  'auth.change_password.same_as_old': 'New password must be different from your current password.',
  'auth.change_password.success': 'Password changed successfully. Please login with your new password.',
  'auth.change_password.failed': 'Failed to change password. Please try again later.',

  // Google Auth
  'auth.google.token_required': 'Google token is required.',
  'auth.google.invalid_token': 'Invalid Google token.',
  'auth.google.email_not_verified': 'Email not verified by Google.',
  'auth.google.success': 'Google authentication successful.',
  'auth.google.complete_profile_required': 'Email verified. You have 5 minutes to complete your profile.',
  'auth.google.token_expired': 'Verification link expired (5 min). Please restart the Google sign-in.',
  'auth.google.failed': 'Google authentication failed. Please try again later.',

  // Deprecated / misc
  'auth.route.deprecated': 'Deprecated route. Use /api/auth/client/* or /api/auth/host/*.',
  'request.invalid_json': 'Invalid JSON body. Please check your request format.',
  'request.validation_error': 'Validation error.',

  // Auth middleware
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

  // Properties — list / detail
  'property.not_found': 'Property not found.',
  'property.list.failed': 'Failed to fetch properties. Please try again later.',
  'property.get.failed': 'Failed to fetch property. Please try again later.',
  'property.geo.invalid_radius': 'Invalid location parameters.',
  'property.geo.invalid_bounds': 'Invalid map parameters.',
  'property.filters.invalid_flags': 'Invalid filters.',

  // Favorites
  'property.favorite.added': " '{title}' has been added to your favorites.",
  'property.favorite.removed': " '{title}' has been removed from your favorites.",
  'property.favorite.failed': "Oops! Failed to update your favorites. Please try again later.",
  'property.favorite.list.empty': "Your favorites list is empty. Explore properties and save the ones you love! ❤️",
  'property.favorite.list.success_one': "You have 1 property in your favorites.",
  'property.favorite.list.success_many': "You have {count} properties in your favorites.",
  'property.favorite.list.failed': "Failed to fetch your favorites. Please try again later.",
  'property.favorite.forbidden': "Access denied: Login to view your favorites.",

  // Short details
  'property.short_details.success': 'Property short details retrieved successfully.',
  'property.short_details.images_unavailable': 'Property short details retrieved. No property photos are currently available.',
  'property.short_details.host_unavailable': 'Property short details retrieved. Host information is currently unavailable.',
  'property.short_details.host_photo_unavailable': 'Property short details retrieved. The host photo is currently unavailable.',
  'property.short_details.location_incomplete': 'Property short details retrieved. Some location information is incomplete.',
  'property.short_details.entry_terms_incomplete': 'Property short details retrieved. Entry terms are incomplete.',
  'property.short_details.images_host_unavailable': 'Property short details retrieved. Property photos and host information are currently unavailable.',

  // Reviews
  'property.reviews.success': 'Property ratings and comments retrieved successfully.',
  'property.reviews.empty': 'No comments are available yet for this property.',
  'property.reviews.failed': 'Failed to fetch property ratings and comments. Please try again later.',
  'property.reviews.invalid_sort': 'Invalid comments sort. Use recent or top_rated.',

  // Create property
  'property.create.missing_fields': 'Missing required fields.',
  'property.create.missing_fields_with_names': 'Missing required fields: {missing}.',
  'property.create.invalid_property_type': 'Invalid property type.',
  'property.create.invalid_category': 'Invalid category.',
  'property.category.image_required': 'Category must have an image.',
  'property.create.images_required': 'Please add at least one photo.',
  'property.create.images_max_4': 'Maximum 4 photos allowed.',
  'property.create.pending_success': 'Property created. It is pending validation.',
  'property.create.failed': 'Failed to create property. Please try again later.',

  // Admin properties
  'property.admin.approved': 'Property approved.',
  'property.admin.rejected': 'Property rejected.',
  'property.admin.approve_failed': 'Failed to approve property. Please try again later.',
  'property.admin.reject_failed': 'Failed to reject property. Please try again later.',
  'property.admin.list_failed': 'Failed to list properties. Please try again later.',

  // Host wizard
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

  // Images
  'property.images.none_uploaded': 'No images uploaded.',
  'property.images.uploaded': 'Images uploaded.',
  'property.images.upload_failed': 'Failed to upload images. Please try again later.',
  'property.publish.admin_only': 'Publishing is admin-only.',
  'property.publish.failed': 'Failed to publish property. Please try again later.',

  // Dashboard client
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
  'dashboard.client.recently_viewed.empty': "You haven't viewed any properties recently.",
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
  'reservation.payment.invalid_amount': 'Invalid amount for payment.',
};

export default en;
