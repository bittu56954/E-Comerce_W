import dns from 'dns';
try { dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']); } catch(e) {}
import { MongoUser, MongoPendingUser, connectToDatabase } from '../Models/db.js';

async function clearAtlasUsers() {
  console.log('Connecting to MongoDB Atlas...');
  await connectToDatabase();

  console.log('Clearing old users from Atlas...');
  const deleteResult = await MongoUser.deleteMany({ email: { $ne: 'admin@gmail.com' } });
  console.log('Deleted non-admin users from Atlas count:', deleteResult.deletedCount);

  if (MongoPendingUser) {
    await MongoPendingUser.deleteMany({});
    console.log('Cleared pending users from Atlas.');
  }

  const remainingUsers = await MongoUser.find({});
  console.log('Remaining users in Atlas:', remainingUsers.map(u => ({ email: u.email, isAdmin: u.isAdmin })));

  process.exit(0);
}
clearAtlasUsers();
