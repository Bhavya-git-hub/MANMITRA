/**
 * Database seeder — `npm run seed` (from the repo root or the server workspace).
 *
 * Two jobs:
 *   1. Load the psychoeducational resource library. This is real content, not
 *      filler: it is what students read in the Resource Hub AND the corpus
 *      Mitra's RAG retriever grounds answers in, so a fresh database without it
 *      leaves the chatbot ungrounded and the hub empty.
 *   2. Optionally create demo accounts + counsellor availability so the whole
 *      app is clickable end-to-end on a new machine.
 *
 * Design rules:
 *   - **Idempotent.** Re-running never duplicates. Resources upsert on
 *     (title, language); users upsert on email; slots rely on the existing
 *     unique (counsellor, startsAt) index.
 *   - **Never invents accounts in production.** Demo users have known
 *     passwords, so seeding them into a production database would hand anyone
 *     who read this repo an admin login. In production they are skipped unless
 *     you explicitly pass --demo-users AND supply SEED_PASSWORD yourself.
 *
 * Flags:
 *   --fresh        delete existing seeded resources (and demo bookings) first
 *   --demo-users   create/refresh the demo accounts (default on outside production)
 *   --no-users     skip accounts entirely, load content only
 */
import mongoose from 'mongoose';
import { env, isProd } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import { Resource } from '../models/Resource.js';
import { User } from '../models/User.js';
import { Booking } from '../models/Booking.js';
import { SEED_RESOURCES } from './resources.data.js';

const args = new Set(process.argv.slice(2));
const FRESH = args.has('--fresh');
const NO_USERS = args.has('--no-users');
const WANT_USERS = !NO_USERS && (args.has('--demo-users') || !isProd);

// Demo passwords are only ever defaults outside production; see the guard below.
const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'MannMitra!2025';

const DEMO_USERS = [
  {
    email: 'admin@mannmitra.app',
    role: 'admin',
    displayName: 'Campus Admin',
    language: 'en',
  },
  {
    email: 'counsellor.priya@mannmitra.app',
    role: 'counsellor',
    displayName: 'Dr. Priya Nair',
    language: 'en',
    counsellor: {
      specialties: ['anxiety', 'exam stress', 'depression'],
      languages: ['en', 'hi', 'ml'],
      bio: 'Clinical psychologist with 9 years in university counselling. Works with anxiety, low mood, and academic pressure.',
    },
  },
  {
    email: 'counsellor.arjun@mannmitra.app',
    role: 'counsellor',
    displayName: 'Arjun Mehta, M.Phil.',
    language: 'en',
    counsellor: {
      specialties: ['relationships', 'substance use', 'sleep'],
      languages: ['en', 'hi', 'pa'],
      bio: 'Counselling psychologist. Interested in loneliness, hostel life, and building sustainable routines.',
    },
  },
  {
    email: 'student.demo@mannmitra.app',
    role: 'student',
    displayName: 'Demo Student',
    language: 'en',
  },
];

/** Upsert the resource library. Keyed on (title, language) so re-runs update in place. */
async function seedResources() {
  if (FRESH) {
    const { deletedCount } = await Resource.deleteMany({
      $or: SEED_RESOURCES.map((r) => ({ title: r.title, language: r.language })),
    });
    logger.info(`  removed ${deletedCount} existing seeded resources (--fresh)`);
  }

  let created = 0;
  let updated = 0;
  for (const doc of SEED_RESOURCES) {
    const res = await Resource.updateOne(
      { title: doc.title, language: doc.language },
      { $set: { ...doc, published: true } },
      { upsert: true },
    );
    if (res.upsertedCount) created += 1;
    else updated += 1;
  }
  return { created, updated, total: SEED_RESOURCES.length };
}

/**
 * Upsert the demo accounts. Existing accounts keep their _id and anonId (so any
 * data already attached to them survives); only the password is reset.
 */
async function seedUsers() {
  const results = [];
  for (const spec of DEMO_USERS) {
    let user = await User.findOne({ email: spec.email });
    const isNew = !user;
    if (!user) user = new User({ email: spec.email });

    user.role = spec.role;
    user.displayName = spec.displayName;
    user.language = spec.language;
    user.consentAcceptedAt = user.consentAcceptedAt || new Date();
    if (spec.counsellor) user.counsellor = spec.counsellor;
    await user.setPassword(DEMO_PASSWORD);
    await user.save();

    results.push({ email: user.email, role: user.role, anonId: user.anonId, isNew });
  }
  return results;
}

/**
 * Publish open slots for each demo counsellor: weekday mornings + afternoons for
 * the next two weeks. Availability is modelled as `student == null` + status
 * 'pending' (Day 5), and the unique (counsellor, startsAt) index makes this
 * naturally idempotent — a duplicate key just means the slot already exists.
 */
async function seedSlots(counsellors) {
  if (FRESH) {
    // Only ever clear UNBOOKED slots — deleting a booked one would silently
    // cancel a real student's session.
    const { deletedCount } = await Booking.deleteMany({
      counsellor: { $in: counsellors.map((c) => c._id) },
      student: null,
    });
    logger.info(`  removed ${deletedCount} existing open slots (--fresh)`);
  }

  const HOURS = [10, 11, 14, 16]; // local-time slot starts
  const MODES = ['in_person', 'video', 'phone'];
  let created = 0;
  let existed = 0;

  for (const [ci, counsellor] of counsellors.entries()) {
    for (let dayOffset = 1; dayOffset <= 14; dayOffset += 1) {
      const day = new Date();
      day.setDate(day.getDate() + dayOffset);
      if (day.getDay() === 0 || day.getDay() === 6) continue; // weekdays only

      for (const [hi, hour] of HOURS.entries()) {
        // Stagger the two counsellors so the directory isn't a mirror image.
        if ((hi + ci) % 2 === 0 && dayOffset % 3 === 0) continue;

        const startsAt = new Date(day);
        startsAt.setHours(hour, 0, 0, 0);
        if (startsAt.getTime() <= Date.now()) continue;
        const endsAt = new Date(startsAt.getTime() + 45 * 60 * 1000);

        try {
          await Booking.create({
            counsellor: counsellor._id,
            startsAt,
            endsAt,
            status: 'pending',
            mode: MODES[(hi + ci) % MODES.length],
          });
          created += 1;
        } catch (err) {
          if (err.code === 11000) existed += 1; // same slot already published
          else throw err;
        }
      }
    }
  }
  return { created, existed };
}

async function main() {
  logger.info(`Seeding ${env.NODE_ENV} database…`);
  await connectDB();

  logger.info('→ Resource library');
  const resources = await seedResources();
  logger.info(`  ${resources.created} created, ${resources.updated} updated (${resources.total} total)`);

  let users = [];
  let slots = null;

  if (!WANT_USERS) {
    logger.info(
      NO_USERS
        ? '→ Demo accounts skipped (--no-users)'
        : '→ Demo accounts skipped in production. Pass --demo-users with SEED_PASSWORD set to override.',
    );
  } else if (isProd && !process.env.SEED_PASSWORD) {
    // Refuse rather than plant a publicly-known admin password in production.
    logger.error(
      '→ Refusing to seed demo accounts in production without SEED_PASSWORD. ' +
        'These accounts have known emails; a default password would be an open door.',
    );
  } else {
    logger.info('→ Demo accounts');
    users = await seedUsers();
    for (const u of users) {
      logger.info(`  ${u.isNew ? 'created' : 'updated'} ${u.role.padEnd(10)} ${u.email} (${u.anonId})`);
    }

    const counsellors = await User.find({
      email: { $in: DEMO_USERS.filter((u) => u.role === 'counsellor').map((u) => u.email) },
    }).select('_id');

    logger.info('→ Counsellor availability');
    slots = await seedSlots(counsellors);
    logger.info(`  ${slots.created} slots published, ${slots.existed} already existed`);
  }

  logger.info('✅ Seed complete');
  if (users.length) {
    logger.info(`   Demo login password: ${DEMO_PASSWORD}${process.env.SEED_PASSWORD ? '' : '  (default — set SEED_PASSWORD to change)'}`);
  }

  await disconnectDB();
}

main().catch(async (err) => {
  logger.error({ err }, '❌ Seed failed');
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
