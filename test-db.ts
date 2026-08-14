import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import dbConnect from './lib/mongodb';

async function testConnection() {
  try {
    console.log('Connecting to database...');
    const mongooseInstance = await dbConnect();
    console.log('Successfully connected to MongoDB Atlas!');
    console.log('Database name:', mongooseInstance.connection.name);
    process.exit(0);
  } catch (error) {
    console.error('Failed to connect to the database:');
    console.error(error);
    process.exit(1);
  }
}

testConnection();
