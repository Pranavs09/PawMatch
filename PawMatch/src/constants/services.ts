import type { ServiceType } from '@/types/domain';

export const SERVICE_LABELS: Record<ServiceType, string> = {
  dog_walking: 'Dog walking',
  pet_sitting: 'Pet sitting',
  boarding: 'Boarding',
  grooming: 'Grooming',
  daycare: 'Daycare',
  drop_in: 'Drop-in visit',
  training: 'Training',
};

export const SERVICE_TYPES: ServiceType[] = [
  'dog_walking',
  'pet_sitting',
  'boarding',
  'grooming',
  'daycare',
  'drop_in',
  'training',
];
