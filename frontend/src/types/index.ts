export interface Organization {
  id: number;
  name: string;
  slug: string;
  email: string;
  phone: string;
  logo_url: string | null;
  description: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
}

export type EventStatus = 'draft' | 'published' | 'closed' | 'cancelled' | 'taken_down';
export type EventMode = 'online' | 'offline';
export type TemplateId = 'modern' | 'editorial' | 'minimal';

export interface EventRecord {
  id: number;
  organization_id: number;
  title: string;
  slug: string;
  description: string;
  category: string;
  event_mode: EventMode;
  event_date: string;
  start_time: string;
  end_time: string;
  venue_name: string | null;
  venue_address: string | null;
  online_link: string | null;
  organizer_name: string;
  contact_email: string;
  contact_phone: string;
  banner_url: string | null;
  logo_url: string | null;
  gallery_images: string[];
  promo_video_url: string | null;
  max_capacity: number;
  registration_start: string | null;
  registration_end: string | null;
  status: EventStatus;
  takedown_reason?: string | null;
  total_registrations?: number;
  remaining_capacity?: number;
  seats_remaining?: number;
  created_at?: string;
}

export type LandingSectionType =
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface LandingSection {
  id: string;
  type: LandingSectionType;
  title: string;
  enabled: boolean;
  data: Record<string, any>;
}

export interface ThemeConfig {
  primaryColor: string;
  accentColor: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
  buttonStyle: 'rounded' | 'pill' | 'sharp';
  heroBannerUrl?: string | null;
}

export interface LandingPageConfig {
  template_id: TemplateId;
  headline: string;
  subheadline: string;
  highlights: string[];
  theme_config: ThemeConfig;
  sections: LandingSection[];
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file';

export interface FormFieldConfig {
  id?: number;
  field_key: string;
  label: string;
  field_type: FormFieldType;
  placeholder?: string;
  is_required: boolean;
  options?: string[];
  validation_rules?: {
    minLength?: number | null;
    maxLength?: number | null;
    min?: number | null;
    max?: number | null;
  };
}

export interface TicketCategory {
  id?: number;
  name: string;
  description: string;
  quantity: number;
  sold_count?: number;
  remaining?: number;
}

export interface EventDetailResponse {
  event: EventRecord;
  landingPage: LandingPageConfig;
  formFields: FormFieldConfig[];
  tickets: TicketCategory[];
}

export interface RegistrationRecord {
  id: number;
  registration_code: string;
  event_id: number;
  ticket_category_id: number;
  ticket_name: string;
  participant_name: string;
  participant_email: string;
  participant_phone: string | null;
  form_responses: Record<string, any>;
  created_at: string;
}

export interface EventAnalytics {
  totalRegistrations: number;
  maxCapacity: number;
  seatsRemaining: number;
  ticketBreakdown: {
    id: number;
    name: string;
    quantity: number;
    soldCount: number;
    remaining: number;
  }[];
  registrationsOverTime: {
    date: string;
    count: number;
  }[];
}
