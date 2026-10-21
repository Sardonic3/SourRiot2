// =====================================================================
//  SOUR RIOT · site settings
//  Fill these in after you create your Supabase project
//  (Supabase → Project Settings → API). Both values are safe to publish:
//  the anon key only allows what the database security rules allow.
//  Leave them empty to run the site in demo mode with sample data.
// =====================================================================
window.SOURRIOT_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',

  // Shown on the grievance page. India's IT Rules require a named officer.
  grievanceOfficer: {
    name: '[YOUR NAME]',
    email: '[grievance@sourriot.com]',
    address: '[YOUR ADDRESS IN INDIA]',
  },
};
