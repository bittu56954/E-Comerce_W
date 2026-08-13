import dns from 'dns';
try { dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']); } catch(e) {}
import bcrypt from 'bcryptjs';
import { MongoUser, connectToDatabase } from '../Models/db.js';

async function seedAdmin() {
  await connectToDatabase();
  const existing = await MongoUser.findOne({ email: 'admin@gmail.com' });
  if (!existing) {
    const hashed = await bcrypt.hash('admin123', 10);
    await MongoUser.create({
      id: "1781845221392",
      name: "Bittu Administrator",
      email: "admin@gmail.com",
      phone: "9905401908",
      currentLocation: "Bhilai, Chhattisgarh, Kurud Road, 490001",
      password: hashed,
      isAdmin: true,
      isVerified: true
    });
    console.log('Admin seeded successfully in MongoDB Atlas.');
  } else {
    console.log('Admin already exists in MongoDB Atlas.');
  }
  const allUsers = await MongoUser.find({});
  console.log('All Users in Atlas:', allUsers.map(u => ({ email: u.email, isAdmin: u.isAdmin })));
  process.exit(0);
}
seedAdmin();
