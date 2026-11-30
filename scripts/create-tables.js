import { MongoClient } from 'mongodb';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to load .env if not already in process.env
function loadEnv() {
  if (process.env.MONGODB_URI) return;
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        process.env[key] = val;
      }
    }
  }
}

loadEnv();

const uri = process.env.MONGODB_URI || 'mongodb+srv://nirajth:Niraj%40123@cluster0.la5bw0i.mongodb.net/zewarbykhusboo';
const dbName = 'zewarbykhusboo';

async function createTablesAndCollections() {
  console.log('💎 Zewar by Khushboo — Database Table & Collection Initializer');
  console.log('📡 Connecting to MongoDB Atlas cluster...');
  
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
  });

  try {
    await client.connect();
    console.log('✅ Successfully connected to MongoDB Atlas!');

    const db = client.db(dbName);

    // List of tables/collections to create with schema specifications and indexes
    const tableSpecs = [
      {
        name: 'users',
        description: 'Patron and administrative accounts, profiles, saved addresses, and auth info',
        indexes: [
          { key: { email: 1 }, options: { unique: true, sparse: true } },
          { key: { id: 1 }, options: { unique: true, sparse: true } },
          { key: { role: 1 } },
        ],
      },
      {
        name: 'products',
        description: 'Jewellery catalog with pricing, stock, purity, variants, and imagery',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { slug: 1 }, options: { unique: true } },
          { key: { sku: 1 }, options: { sparse: true } },
          { key: { category: 1 } },
          { key: { isBestSeller: 1 } },
          { key: { pricePaise: 1 } },
        ],
      },
      {
        name: 'categories',
        description: 'Product taxonomy, parent-child hierarchy, and collection banners',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { slug: 1 }, options: { unique: true } },
        ],
      },
      {
        name: 'orders',
        description: 'Customer purchase orders, tracking details, and fulfillment lifecycle',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { 'customer.email': 1 } },
          { key: { date: -1 } },
          { key: { paymentStatus: 1 } },
          { key: { fulfillmentStatus: 1 } },
        ],
      },
      {
        name: 'customers',
        description: 'Customer relationship profiles, lifetime spending, and VIP patron tags',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { email: 1 }, options: { unique: true, sparse: true } },
        ],
      },
      {
        name: 'reviews',
        description: 'Verified buyer reviews, ratings, and feedback for jewellery pieces',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { productId: 1 } },
          { key: { status: 1 } },
          { key: { rating: -1 } },
        ],
      },
      {
        name: 'coupons',
        description: 'Promotional discount vouchers, minimum spend requirements, and usage limits',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { code: 1 }, options: { unique: true } },
          { key: { status: 1 } },
        ],
      },
      {
        name: 'returns',
        description: 'Returns and exchanges processing, parcel RMA tracking, and refunds',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { orderId: 1 } },
          { key: { status: 1 } },
        ],
      },
      {
        name: 'newsletters',
        description: 'Newsletter email subscription list for VIP drops and exclusive salon invites',
        indexes: [
          { key: { email: 1 }, options: { unique: true } },
          { key: { subscribedDate: -1 } },
        ],
      },
      {
        name: 'testimonials',
        description: 'Featured editorial and high-profile customer quotes for storefront display',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { featured: 1 } },
        ],
      },
      {
        name: 'store_settings',
        description: 'Global storefront metadata, Razorpay gateway settings, shipping, and SEO',
        indexes: [
          { key: { settingType: 1 }, options: { unique: true } },
        ],
      },
      {
        name: 'audit_logs',
        description: 'Administrative action tracking and historical audit trail',
        indexes: [
          { key: { id: 1 }, options: { unique: true } },
          { key: { timestamp: -1 } },
          { key: { entity: 1 } },
        ],
      },
    ];

    const existingCollections = await db.listCollections().toArray();
    const existingNames = new Set(existingCollections.map((c) => c.name));

    console.log(`\n📋 Current collections in '${dbName}':`, Array.from(existingNames));
    console.log('\n🔨 Creating tables/collections and configuring indexes...');

    for (const spec of tableSpecs) {
      if (!existingNames.has(spec.name)) {
        await db.createCollection(spec.name);
        console.log(`   ✨ Created table/collection: [${spec.name}] — ${spec.description}`);
      } else {
        console.log(`   ✓ Table/collection already exists: [${spec.name}]`);
      }

      // Configure indexes
      const col = db.collection(spec.name);
      for (const idx of spec.indexes) {
        try {
          await col.createIndex(idx.key, idx.options || {});
        } catch (err) {
          // If index already exists or has subtle variance, continue gracefully
        }
      }
    }

    // Now import initial catalogue and seed data if collections are empty
    console.log('\n🌱 Checking and populating initial seed data...');

    // Import initial data
    const {
      INITIAL_PRODUCTS,
      INITIAL_CATEGORIES,
      INITIAL_ORDERS,
      INITIAL_RETURNS,
      INITIAL_CUSTOMERS,
      INITIAL_REVIEWS,
      INITIAL_COUPONS,
      INITIAL_TESTIMONIALS,
      INITIAL_NEWSLETTERS,
      INITIAL_USERS,
      INITIAL_AUDIT_LOGS,
      INITIAL_STORE_SETTINGS,
      INITIAL_PAYMENT_SETTINGS,
      INITIAL_EMAIL_SETTINGS,
      INITIAL_SEO_SETTINGS,
    } = await import('../src/admin/lib/initialData.js');

    const seedConfigs = [
      { col: 'products', data: INITIAL_PRODUCTS, key: 'id' },
      { col: 'categories', data: INITIAL_CATEGORIES, key: 'id' },
      { col: 'orders', data: INITIAL_ORDERS, key: 'id' },
      { col: 'returns', data: INITIAL_RETURNS, key: 'id' },
      { col: 'customers', data: INITIAL_CUSTOMERS, key: 'id' },
      { col: 'reviews', data: INITIAL_REVIEWS, key: 'id' },
      { col: 'coupons', data: INITIAL_COUPONS, key: 'id' },
      { col: 'testimonials', data: INITIAL_TESTIMONIALS, key: 'id' },
      { col: 'newsletters', data: INITIAL_NEWSLETTERS, key: 'id' },
      { col: 'audit_logs', data: INITIAL_AUDIT_LOGS, key: 'id' },
      {
        col: 'users',
        data: INITIAL_USERS.map((u) => ({
          ...u,
          password: 'Password123',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
        key: 'email',
      },
      {
        col: 'store_settings',
        data: [
          { settingType: 'store', ...INITIAL_STORE_SETTINGS },
          { settingType: 'payment', ...INITIAL_PAYMENT_SETTINGS },
          { settingType: 'email', ...INITIAL_EMAIL_SETTINGS },
          { settingType: 'seo', ...INITIAL_SEO_SETTINGS },
        ],
        key: 'settingType',
      },
    ];

    for (const seed of seedConfigs) {
      const col = db.collection(seed.col);
      const count = await col.countDocuments();
      if (count === 0 && seed.data && seed.data.length > 0) {
        await col.insertMany(seed.data);
        console.log(`   📦 Seeded [${seed.col}]: Inserted ${seed.data.length} records.`);
      } else {
        // Upsert by primary key so we don't duplicate
        let insertedOrUpdated = 0;
        for (const item of seed.data) {
          const filter = { [seed.key]: item[seed.key] };
          const res = await col.updateOne(filter, { $setOnInsert: item }, { upsert: true });
          if (res.upsertedCount > 0) insertedOrUpdated++;
        }
        console.log(`   📦 [${seed.col}]: ${count} records present (${insertedOrUpdated} new records added).`);
      }
    }

    // Clean up empty accidental collection named 'zewarbykhusboo' if present and empty
    if (existingNames.has('zewarbykhusboo')) {
      const count = await db.collection('zewarbykhusboo').countDocuments();
      if (count === 0) {
        await db.collection('zewarbykhusboo').drop();
        console.log("   🧹 Cleaned up redundant empty collection 'zewarbykhusboo'.");
      }
    }

    const finalCollections = await db.listCollections().toArray();
    console.log('\n==========================================');
    console.log('🎉 DATABASE TABLES & COLLECTIONS READY!');
    console.log('==========================================');
    for (const c of finalCollections) {
      const cCount = await db.collection(c.name).countDocuments();
      console.log(`   • ${c.name.padEnd(16)} : ${cCount} records`);
    }
    console.log('==========================================\n');

  } catch (err) {
    console.error('❌ Database initialization error:', err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

createTablesAndCollections();

