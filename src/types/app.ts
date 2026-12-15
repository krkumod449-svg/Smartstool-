export interface CategoryItem {
  slug: string;
  name: string;
  hindi_name: string;
  description: string;
  icon_name: string;
  color_accent: string;
  sort_order: number;
  is_enabled: number;
}

export interface ToolItem {
  slug: string;
  name: string;
  category_slug: string;
  short_desc: string;
  instructions: string;
  icon_name: string;
  is_premium: number;
  status: 'active' | 'inactive' | 'external_redirect' | 'service_not_connected' | 'maintenance';
  external_url: string;
  external_label: string;
  api_provider: string;
  daily_limit: number;
  max_file_mb: number;
  is_popular: number;
  is_trending: number;
  is_recent: number;
  seo_title: string;
  seo_description: string;
  usage_count: number;
  language_tags: string;
}

export interface SubscriptionPlan {
  id: number;
  slug: string;
  name: string;
  description: string;
  price_inr: number;
  duration_days: number;
  billing_cycle: string;
  is_active: number;
  ai_daily_limit: number;
  pdf_daily_limit: number;
  image_daily_limit: number;
  max_file_size_mb: number;
  premium_tools_access: number;
  ad_free: number;
  features_json: string;
}

export interface OfficialItem {
  id: number;
  item_type: 'scheme' | 'job' | 'scholarship' | 'notification';
  category: string;
  title: string;
  department: string;
  state_region: string;
  overview: string;
  eligibility: string;
  benefits: string;
  documents_required: string;
  application_process: string;
  age_limit: string;
  qualification: string;
  application_fee: string;
  selection_process: string;
  publication_date: string;
  last_date: string;
  official_url: string;
  apply_url: string;
  status_check_url: string;
  notification_url: string;
  admit_card_url: string;
  result_url: string;
  source_name: string;
  last_verified_date: string;
  status: 'published' | 'pending_verification' | 'rejected' | 'expired';
  is_pinned: number;
  faqs_json: string;
  created_at: string;
}

export interface ExternalLinkItem {
  id: number;
  title: string;
  category: string;
  department: string;
  url: string;
  button_label: string;
  link_type: 'official_govt' | 'authorized_third_party';
  last_verified_date: string;
  status: string;
  broken_reports_count: number;
}

export interface BlogPostItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  author_name: string;
  status: string;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

export interface PageContent {
  slug: string;
  title: string;
  content: string;
  seo_title: string;
  seo_description: string;
  updated_at: string;
}

export interface BackendUser {
  uid: string;
  full_name: string;
  email: string;
  photo_url: string;
  account_status: string;
  subscription_plan_id: number | null;
  subscription_plan_name: string;
  subscription_status: string;
  subscription_expires_at: string | null;
  ai_requests_today: number;
  ai_requests_date: string;
  files_processed_today: number;
  saved_tools_json: string;
  recent_tools_json: string;
  downloads_json: string;
  admin_notes: string;
  created_at: string;
  last_login_at: string;
}

export interface PaymentRequestItem {
  id: number;
  user_uid: string;
  user_name: string;
  user_email: string;
  plan_id: number;
  plan_name: string;
  amount_inr: number;
  upi_app_used: string;
  utr_number: string;
  screenshot_data_url: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
}

export interface UserSessionItem {
  id: string;
  user_uid: string;
  full_name: string;
  email: string;
  login_date: string;
  login_time: string;
  day_of_week: string;
  session_start_iso: string;
  last_activity_iso: string;
  logout_date: string;
  logout_time: string;
  session_end_iso: string;
  duration_seconds: number;
  login_method: string;
  status: 'active' | 'logged_out' | 'interrupted' | 'expired';
  subscription_plan: string;
  account_status: string;
}

export interface UserNotificationItem {
  id: number;
  user_uid: string;
  title: string;
  message: string;
  type: string;
  is_read: number;
  created_at: string;
}

export interface SavedResumeRecord {
  id: string;
  ownerId: string;
  title: string;
  template: 'ats' | 'fresher' | 'experienced' | 'student' | 'professional';
  fullName: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string;
  experienceText: string;
  educationText: string;
  projectsText: string;
  certificatesText: string;
}
