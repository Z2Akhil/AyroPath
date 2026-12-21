import { slugify } from '@/lib/slugify';

export const SPECIALIZATIONS = [
  'General Physician',
  'Dermatologist',
  'Pediatrician',
  'Gynecologist / Obstetrician',
  'Cardiologist',
  'Psychiatrist / Psychologist',
  'Orthopedic Surgeon',
  'ENT Specialist',
  'Neurologist',
  'Gastroenterologist',
  'Endocrinologist',
  'Urologist',
  'Ophthalmologist',
  'Dentist',
  'Radiologist',
  'Oncologist',
  'Pulmonologist',
  'Nephrologist',
  'Rheumatologist',
  'Physiotherapist',
  'Nutritionist / Dietitian',
  'Ayurvedic Doctor',
  'Homeopathic Doctor',
  'Other',
] as const;

// The admin form's catch-all option isn't a public specialty.
export const SPECIALTY_BY_SLUG = new Map(
  SPECIALIZATIONS.filter((name) => name !== 'Other').map((name) => [slugify(name), name])
);
