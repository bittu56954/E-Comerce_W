import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import dns from 'dns';

dotenv.config();

// Configure reliable DNS servers for MongoDB Atlas SRV resolution
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Ignore DNS config error on restricted platforms
}

const DEFAULT_MONGO_URI = 'mongodb+srv://krbittu803111_db_user:hPI4uZ32guHtYIYf@cluster0.u1souja.mongodb.net/zomato_ecommerce?retryWrites=true&w=majority';
const mongoURI = process.env.MONGODB_URI || DEFAULT_MONGO_URI;

let isMongoConnected = false;
let dbConnectionPromise = null;

export const connectToDatabase = async () => {
  if (mongoose.connection && mongoose.connection.readyState === 1) {
    isMongoConnected = true;
    return true;
  }
  if (dbConnectionPromise) {
    try {
      await dbConnectionPromise;
      return mongoose.connection.readyState === 1;
    } catch (e) {
      dbConnectionPromise = null;
    }
  }

  try {
    console.log('Connecting to MongoDB Atlas...');
    dbConnectionPromise = mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    await dbConnectionPromise;
    isMongoConnected = true;
    console.log('====================================================');
    console.log('🔌 DATABASE: Successfully connected to MongoDB Atlas! (Active)');
    console.log('====================================================');
    await syncLocalDataToMongo();
    return true;
  } catch (err) {
    isMongoConnected = false;
    dbConnectionPromise = null;
    console.error('====================================================');
    console.error('⚠️ DATABASE CONNECTION NOTICE:', err.message);
    console.error('📂 PERSISTENCE FALLBACK: Active local JSON filesystem storage');
    console.error('====================================================');
    return false;
  }
};

// Initiate immediate connection attempt
connectToDatabase();

export const ensureDbConnection = async () => {
  if (mongoose.connection && mongoose.connection.readyState === 1) {
    return true;
  }
  return await connectToDatabase();
};

// MONGODB SCHEMAS
const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, default: "" },
  currentLocation: { type: String, default: "" },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  gender: { type: String, default: "" },
  parentName: { type: String, default: "" },
  college: { type: String, default: "" },
  course: { type: String, default: "" },
  regNo: { type: String, default: "" },
  year: { type: String, default: "" },
  paymentPreference: { type: String, default: "COD" },
  bankAccountHolder: { type: String, default: "" },
  bankName: { type: String, default: "" },
  bankAccountNumber: { type: String, default: "" },
  bankIfscCode: { type: String, default: "" },

  // Security properties
  isVerified: { type: Boolean, default: false },
  otpEmailCode: { type: String, default: null },
  otpPhoneCode: { type: String, default: null },
  otpExpires: { type: Date, default: null },
  failedLoginAttempts: { type: Number, default: 0 },
  lockoutUntil: { type: Date, default: null },
  refreshTokens: [{ type: String }]
});

const ProductSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  rating: { type: Number, default: 5.0 },
  image: { type: String, required: true }
});

const OrderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  items: [{
    id: String,
    name: String,
    price: Number,
    quantity: Number,
    image: String
  }],
  totalAmount: { type: Number, required: true },
  couponApplied: { type: String, default: null },
  customerDetails: {
    name: String,
    phone: String,
    address: String,
    notes: String
  },
  status: { type: String, default: 'Pending' },
  paymentMethod: { type: String, default: 'COD' },
  paymentStatus: { type: String, default: 'Pending' },
  paymentDetails: {
    transactionId: { type: String, default: null },
    methodType: { type: String, default: null },
    upiId: { type: String, default: null },
    cardLast4: { type: String, default: null }
  },
  cancellationReason: { type: String, default: null },
  refundStatus: { type: String, default: 'None' },
  refundDetails: {
    refundAmount: { type: Number, default: 0 },
    processedAt: { type: Date, default: null }
  },
  createdAt: { type: Date, default: Date.now }
});

const CategorySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  icon: { type: String, default: '🍽️' }
});

const SpotSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  type: { type: String, required: true }, // 'dining' or 'nightlife'
  name: { type: String, required: true },
  cuisine: { type: String, required: true },
  location: { type: String, required: true },
  rating: { type: String, default: "4.0" },
  image: { type: String, required: true },
  price: { type: String, required: true }
});

const SettingsSchema = new mongoose.Schema({
  storeName: { type: String, default: 'Like Your Food' },
  currencySymbol: { type: String, default: '₹' },
  gstPercentage: { type: Number, default: 5 },
  storeStatus: { type: String, default: 'Open' },
  heroTitle: { type: String, default: 'Gourmet Platters, At Your Doorstep.' },
  heroSubtitle: { type: String, default: '' },
  backgrounds: {
    home: String,
    about: String,
    contact: String,
    register: String,
    login: String,
    dashboard: String,
    admin: String
  },
  smtpHost: { type: String, default: "" },
  smtpPort: { type: Number, default: 587 },
  smtpUser: { type: String, default: "" },
  smtpPass: { type: String, default: "" },
  smtpFromName: { type: String, default: "Like Your Food Support" },
  twilioAccountSid: { type: String, default: "" },
  twilioAuthToken: { type: String, default: "" },
  twilioFromNumber: { type: String, default: "" }
});

const ContactSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, default: "" },
  currentLocation: { type: String, default: "" },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// EXPORT MONGOOSE MODELS
const MongoUser = mongoose.models.User || mongoose.model('User', UserSchema);
const MongoProduct = mongoose.models.Product || mongoose.model('Product', ProductSchema);
const MongoOrder = mongoose.models.Order || mongoose.model('Order', OrderSchema);
const MongoCategory = mongoose.models.Category || mongoose.model('Category', CategorySchema);
const MongoSettings = mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);
const MongoContact = mongoose.models.Contact || mongoose.model('Contact', ContactSchema);
const MongoSpot = mongoose.models.Spot || mongoose.model('Spot', SpotSchema);

const PendingUserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  currentLocation: { type: String, required: true },
  password: { type: String, required: true },
  otpEmailCode: { type: String, required: true },
  otpExpires: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});
PendingUserSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });

const MongoPendingUser = mongoose.models.PendingUser || mongoose.model('PendingUser', PendingUserSchema);

export const getMongoConnectionStatus = () => {
  return mongoose.connection.readyState === 1; // 1 means connected
};

async function syncLocalDataToMongo() {
  try {
    const DATA_DIR = path.resolve('data');
    if (!fs.existsSync(DATA_DIR)) return;

    const syncCollection = async (model, filename, modelName) => {
      const filePath = path.join(DATA_DIR, filename);
      if (fs.existsSync(filePath)) {
        try {
          const count = await model.countDocuments({});
          if (count === 0) {
            const fileData = fs.readFileSync(filePath, 'utf-8');
            const items = JSON.parse(fileData);
            if (Array.isArray(items) && items.length > 0) {
              console.log(`🔌 DB SYNC: Seeding ${items.length} records into MongoDB collection for ${modelName}...`);
              await model.insertMany(items);
            } else if (items && typeof items === 'object' && !Array.isArray(items)) {
              console.log(`🔌 DB SYNC: Seeding configuration settings into MongoDB...`);
              await model.create(items);
            }
          }
        } catch (err) {
          console.error(`❌ DB SYNC ERROR for ${modelName}:`, err.message);
        }
      }
    };

    await syncCollection(MongoUser, 'users.json', 'User');
    await syncCollection(MongoProduct, 'products.json', 'Product');
    await syncCollection(MongoCategory, 'categories.json', 'Category');
    await syncCollection(MongoSettings, 'settings.json', 'Settings');
    await syncCollection(MongoOrder, 'orders.json', 'Order');
    await syncCollection(MongoContact, 'contacts.json', 'Contact');
    await syncCollection(MongoSpot, 'spots.json', 'Spot');

    // Dynamically check if AuditLog model is registered
    const MongoAuditLog = mongoose.models.AuditLog;
    if (MongoAuditLog) {
      await syncCollection(MongoAuditLog, 'audit_logs.json', 'AuditLog');
    }
  } catch (err) {
    console.error('❌ DB SYNC ERROR: General sync error:', err.message);
  }
}

export {
  MongoUser,
  MongoProduct,
  MongoOrder,
  MongoCategory,
  MongoSettings,
  MongoContact,
  MongoSpot,
  MongoPendingUser
};
