import pg from 'pg'
import bcrypt from 'bcryptjs'

const { Pool } = pg
export const pool = new Pool({ connectionString: process.env.DATABASE_URL })
export const query = (text, values) => pool.query(text, values)

export async function initDb() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL, phone TEXT, role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
      profile_role TEXT NOT NULL DEFAULT 'buyer' CHECK (profile_role IN ('buyer','seller','agent')),
      bio TEXT, agency TEXT, location TEXT, is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_role TEXT NOT NULL DEFAULT 'buyer';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS agency TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='users_profile_role_valid' AND conrelid='users'::regclass) THEN
        ALTER TABLE users ADD CONSTRAINT users_profile_role_valid CHECK (profile_role IN ('buyer','seller','agent'));
      END IF;
    END $$;
    CREATE TABLE IF NOT EXISTS properties (
      id BIGSERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('Buy','Rent')),
      type TEXT NOT NULL CHECK (type IN ('Apartment','Villa','House','Land','Farm','Commercial','Plot')),
      city TEXT NOT NULL, locality TEXT NOT NULL, price NUMERIC NOT NULL CHECK (price > 0),
      beds INTEGER NOT NULL DEFAULT 0, baths INTEGER NOT NULL DEFAULT 0,
      area NUMERIC NOT NULL CHECK (area > 0), images TEXT[] NOT NULL DEFAULT '{}',
      amenities TEXT[] NOT NULL DEFAULT '{}', latitude DOUBLE PRECISION, longitude DOUBLE PRECISION,
      videos TEXT[] NOT NULL DEFAULT '{}', nearby_facilities TEXT[] NOT NULL DEFAULT '{}',
      availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available','sold','rented')),
      featured BOOLEAN NOT NULL DEFAULT false,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
      owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      views INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS availability TEXT NOT NULL DEFAULT 'available';
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS videos TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS nearby_facilities TEXT[] NOT NULL DEFAULT '{}';
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'properties_map_point_valid' AND conrelid = 'properties'::regclass) THEN
        ALTER TABLE properties ADD CONSTRAINT properties_map_point_valid CHECK (
          (latitude IS NULL AND longitude IS NULL) OR
          (latitude IS NOT NULL AND longitude IS NOT NULL AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
        );
      END IF;
    END $$;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'properties_availability_valid') THEN
        ALTER TABLE properties ADD CONSTRAINT properties_availability_valid CHECK (availability IN ('available','sold','rented'));
      END IF;
    END $$;
    CREATE TABLE IF NOT EXISTS saved_properties (
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(user_id, property_id)
    );
    CREATE TABLE IF NOT EXISTS viewings (
      id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL, phone TEXT NOT NULL, date DATE NOT NULL, time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS enquiries (
      id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      buyer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL, message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','replied','closed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS messages (
      id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL, read_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS property_reports (
      id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      reporter_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL, details TEXT,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','dismissed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS contact_events (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      contact_type TEXT NOT NULL CHECK (contact_type IN ('phone','email')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','closed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS saved_searches (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL, criteria JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS saved_searches_user_idx ON saved_searches(user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS recommendation_searches (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      criteria JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS recommendation_searches_user_idx ON recommendation_searches(user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS property_view_events (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      duration_seconds INTEGER NOT NULL CHECK (duration_seconds BETWEEN 5 AND 3600),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS property_view_events_user_idx ON property_view_events(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS property_view_events_property_idx ON property_view_events(property_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS notifications (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      saved_search_id BIGINT NOT NULL REFERENCES saved_searches(id) ON DELETE CASCADE,
      property_id BIGINT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      title TEXT NOT NULL, body TEXT NOT NULL, read_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(user_id, saved_search_id, property_id)
    );
    CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(user_id, read_at, created_at DESC);
    CREATE INDEX IF NOT EXISTS properties_discovery_idx ON properties(status, purpose, type, city, price);
    CREATE INDEX IF NOT EXISTS properties_city_idx ON properties(status, lower(city));
    CREATE INDEX IF NOT EXISTS properties_locality_idx ON properties(status, lower(locality));
    CREATE INDEX IF NOT EXISTS properties_price_idx ON properties(status, price);
    CREATE INDEX IF NOT EXISTS properties_area_idx ON properties(status, area);
    CREATE INDEX IF NOT EXISTS properties_bed_bath_idx ON properties(status, beds, baths);
    CREATE INDEX IF NOT EXISTS properties_text_search_idx ON properties USING GIN (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(city, '') || ' ' || coalesce(locality, '')));
    CREATE INDEX IF NOT EXISTS properties_locality_search_idx ON properties USING GIN (to_tsvector('simple', coalesce(locality, '')));
    CREATE INDEX IF NOT EXISTS properties_created_idx ON properties(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS properties_popularity_idx ON properties(status, views DESC);
    CREATE INDEX IF NOT EXISTS properties_beds_baths_area_idx ON properties(beds, baths, area);
    CREATE INDEX IF NOT EXISTS saved_user_idx ON saved_properties(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS viewings_user_idx ON viewings(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS enquiries_buyer_idx ON enquiries(buyer_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS enquiries_owner_idx ON enquiries(owner_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages(property_id, sender_id, recipient_id, created_at);
    CREATE INDEX IF NOT EXISTS reports_status_idx ON property_reports(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS contacts_user_idx ON contact_events(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS contact_messages_status_idx ON contact_messages(status, created_at DESC);
  `)
}

export async function seedDemoAccount() {
  if (process.env.DEMO_MODE !== 'true') return
  const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const accounts = [
    { name: 'Demo Seller', email: process.env.DEMO_EMAIL || 'demo@estately.com', password: process.env.DEMO_PASSWORD || '123456', role: 'user', profileRole: 'seller' },
    { name: 'Demo Admin', email: process.env.DEMO_ADMIN_EMAIL || 'admin@estately.com', password: process.env.DEMO_ADMIN_PASSWORD || '123456', role: 'admin', profileRole: 'agent' },
  ].filter((account) => account.email.trim().toLowerCase() !== configuredAdminEmail)
  for (const account of accounts) {
    const hash = await bcrypt.hash(account.password, 10)
    await query(`INSERT INTO users(name,email,password,phone,role,profile_role)
      VALUES($1,$2,$3,'',$4,$5)
      ON CONFLICT(email) DO UPDATE SET password=EXCLUDED.password,role=EXCLUDED.role,profile_role=EXCLUDED.profile_role,is_active=true`,
    [account.name,account.email.toLowerCase(),hash,account.role,account.profileRole])
  }
}

export async function seedConfiguredAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || ''
  if (!email && !password) return
  if (!email || !password) throw new Error('Set both ADMIN_EMAIL and ADMIN_PASSWORD to bootstrap the admin account')
  if (password.length < 6) throw new Error('ADMIN_PASSWORD must contain at least 6 characters')

  const hash = await bcrypt.hash(password, 10)
  await query(`INSERT INTO users(name,email,password,role,profile_role,is_active)
    VALUES('Estately Admin',$1,$2,'admin','agent',true)
    ON CONFLICT(email) DO UPDATE SET password=EXCLUDED.password,role='admin',is_active=true`, [email, hash])
}
