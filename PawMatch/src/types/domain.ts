export type UserRole = 'owner' | 'caregiver' | 'admin';

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ServiceType =
  | 'dog_walking'
  | 'pet_sitting'
  | 'boarding'
  | 'grooming'
  | 'daycare'
  | 'drop_in'
  | 'training';

export type PaymentStatus =
  | 'requires_payment'
  | 'authorized'
  | 'captured'
  | 'released'
  | 'refunded'
  | 'failed';

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface CaregiverProfile {
  user_id: string;
  headline: string | null;
  bio: string | null;
  experience_years: number;
  rating_avg: number;
  rating_count: number;
  is_featured: boolean;
}

export interface CaregiverService {
  id: string;
  caregiver_id: string;
  service_type: ServiceType;
  title: string;
  description: string | null;
  base_price_cents: number;
  duration_minutes: number | null;
  active: boolean;
}

export interface CaregiverListItem {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  city: string | null;
  headline: string | null;
  rating_avg: number;
  rating_count: number;
  latitude: number | null;
  longitude: number | null;
  services: Pick<CaregiverService, 'id' | 'service_type' | 'base_price_cents' | 'title'>[];
}

export interface Booking {
  id: string;
  owner_id: string;
  caregiver_id: string;
  pet_id: string;
  service_id: string;
  status: BookingStatus;
  starts_at: string;
  ends_at: string;
  notes: string | null;
  price_subtotal_cents: number;
  platform_fee_cents: number;
  total_cents: number;
  currency: string;
  created_at: string;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string | null;
  image_url: string | null;
  read_at: string | null;
  created_at: string;
}
