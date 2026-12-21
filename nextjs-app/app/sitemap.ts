import type { MetadataRoute } from 'next';
import connectToDatabase from '@/lib/db/mongoose';
import Doctor from '@/lib/models/Doctor';
import Medicine from '@/lib/models/Medicine';
import Profile from '@/lib/models/Profile';
import Offer from '@/lib/models/Offer';
import Test from '@/lib/models/Test';
import { slugify } from '@/lib/slugify';
import { CITIES } from '@/lib/cityData';
import { HEALTH_CONCERNS } from '@/lib/constants/healthConcerns';
import { SPECIALTY_BY_SLUG } from '@/lib/constants/specialties';
import { getAllBlogPosts } from '@/lib/mdx';

// Retry incomplete sitemaps on the next hourly revalidation.
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

// The 9 priority profiles that should be crawled more frequently and with higher priority
const PRIORITY_PROFILE_NAMES = [
  'executive full body health checkup',
  'complete health checkup with vitamins',
  'aarogyam tax saver basic',
  'aarogyam tax saver advanced',
  'new aarogyam basic with ustsh',
  'aarogyam male',
  'aarogyam female',
  'senior citizen profile male',
  'senior citizen profile female',
];

function isPriorityProfile(name: string): boolean {
  const n = (name || '').toLowerCase();
  return PRIORITY_PROFILE_NAMES.some((p) => n.includes(p));
}

function entry(
  url: string,
  changeFrequency: Entry['changeFrequency'],
  priority: number,
  modified?: Date | string,
): Entry {
  const result: Entry = { url, changeFrequency, priority };
  // Omit lastmod when the source has no trustworthy timestamp.
  if (modified && Number.isFinite(new Date(modified).getTime())) {
    result.lastModified = modified;
  }
  return result;
}

type LabProduct = { name: string; type: string; code: string; updatedAt?: Date };
type PublicListing = { slug: string; updatedAt?: Date };

function labEntries(products: LabProduct[], fallbackType: string): Entry[] {
  return products.flatMap(({ name, type, code, updatedAt }) => {
    if (!code) return [];
    const slug = slugify(name || '') || (fallbackType === 'TEST' ? 'lab-test' : 'health-package');
    const path = `/profiles/${slug}/${encodeURIComponent(type || fallbackType)}/${encodeURIComponent(code)}`;
    const priority = fallbackType === 'PROFILE' && isPriorityProfile(name);
    return entry(path, priority ? 'daily' : 'weekly', priority ? 0.95 : 0.8, updatedAt);
  });
}

async function databaseEntries(): Promise<Entry[]> {
  try {
    await connectToDatabase();
  } catch (error) {
    console.error('Sitemap database unavailable:', error);
    return [];
  }

  // A single failed query must not remove unrelated catalogues.
  const fields = 'name type code updatedAt';
  const published = { isPublished: true, isDeleted: { $ne: true } };
  const sections = {
    profiles: async () => labEntries(await Profile.find({ isActive: true }).select(fields).lean<LabProduct[]>(), 'PROFILE'),
    offers: async () => labEntries(await Offer.find({ isActive: true }).select(fields).lean<LabProduct[]>(), 'OFFER'),
    tests: async () => labEntries(await Test.find({ isActive: true }).select(fields).lean<LabProduct[]>(), 'TEST'),
    medicines: async () => {
      const medicines = await Medicine.find(published).select('slug updatedAt').lean<PublicListing[]>();
      return medicines
        .filter(({ slug }) => slug && slug !== 'checkout')
        .map(({ slug, updatedAt }) => entry(`/medicines/${encodeURIComponent(slug)}`, 'weekly', 0.8, updatedAt));
    },
    doctors: async () => {
      const doctors = await Doctor.find({ ...published, isActive: true }).select('slug updatedAt').lean<PublicListing[]>();
      return doctors
        .filter(({ slug }) => slug)
        .map(({ slug, updatedAt }) => entry(`/consult/book/${encodeURIComponent(slug)}`, 'weekly', 0.8, updatedAt));
    },
  };

  const results = await Promise.all(Object.entries(sections).map(async ([name, load]) => {
    try {
      return await load();
    } catch (error) {
      console.error(`Sitemap failed to load ${name}:`, error);
      return [];
    }
  }));
  return results.flat();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_API_URL || 'https://ayropath.com').replace(/\/+$/, '');
  const entries: Entry[] = [
    entry('/', 'daily', 1),
    entry('/full-body-checkup', 'weekly', 0.95),
    entry('/profiles', 'weekly', 0.85),
    entry('/tests', 'weekly', 0.8),
    entry('/offers', 'weekly', 0.8),
    entry('/medicines', 'weekly', 0.85),
    entry('/prescription', 'monthly', 0.5),
    entry('/consult', 'weekly', 0.85),
    entry('/consult/all', 'weekly', 0.8),
    entry('/blog', 'weekly', 0.75),
    entry('/about', 'monthly', 0.5),
    entry('/lab-standards', 'monthly', 0.6),
    entry('/privacy-policy', 'monthly', 0.3),
    entry('/terms-of-service', 'monthly', 0.3),
    entry('/refund-policy', 'monthly', 0.3),
    ...CITIES.map(({ slug }) => entry(`/full-body-checkup/${slug}`, 'monthly', 0.9)),
    ...HEALTH_CONCERNS.map(({ id }) => entry(`/health-concern/${id}`, 'weekly', 0.8)),
    ...Array.from(SPECIALTY_BY_SLUG.keys(), slug => entry(`/consult/${slug}`, 'weekly', 0.8)),
  ];

  try {
    for (const { slug, lastModified } of getAllBlogPosts()) {
      entries.push(entry(`/blog/${encodeURIComponent(slug)}`, 'monthly', 0.7, lastModified));
    }
  } catch (error) {
    console.error('Sitemap failed to load blog posts:', error);
  }

  const catalog = await databaseEntries();
  return entries.concat(catalog).map(item => ({ ...item, url: baseUrl + item.url }));
}
