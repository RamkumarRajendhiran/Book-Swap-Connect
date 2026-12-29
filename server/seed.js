require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const Book = require('./models/Book');
const Swap = require('./models/Swap');

const SAMPLE_USERS = [
  {
    name: 'Elena Rostova',
    email: 'elena@bookswap.demo',
    password: 'password123',
    location: 'Brooklyn, NY',
    bio: 'Collector of literary classics, software architecture books, and sci-fi hardcovers.'
  },
  {
    name: 'Marcus Vance',
    email: 'marcus@bookswap.demo',
    password: 'password123',
    location: 'Austin, TX',
    bio: 'Sci-fi and speculative fiction enthusiast always looking for classic paperbacks & hardcovers.'
  },
  {
    name: 'Sophia Chen',
    email: 'sophia@bookswap.demo',
    password: 'password123',
    location: 'San Francisco, CA',
    bio: 'Design, productivity, and modern non-fiction reader.'
  }
];

async function seedDatabase() {
  const force = process.argv.includes('--force');

  try {
    await connectDB();

    const existingBooks = await Book.countDocuments();
    const existingUsers = await User.countDocuments();

    if (!force && (existingBooks > 0 || existingUsers > 0)) {
      console.log(`ℹ️ Database already contains ${existingUsers} users and ${existingBooks} books.`);
      console.log('   Run "npm run seed -- --force" to reset and re-seed sample data.');
      return;
    }

    if (force) {
      await Promise.all([Swap.deleteMany({}), Book.deleteMany({}), User.deleteMany({})]);
      console.log('🧹 Cleared existing users, books, and swaps.');
    }

    const createdUsers = [];
    for (const u of SAMPLE_USERS) {
      const user = new User(u);
      await user.save();
      createdUsers.push(user);
    }

    const [elena, marcus, sophia] = createdUsers;

    const sampleBooks = [
      {
        owner: elena._id,
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        genre: 'classic',
        condition: 'Like New',
        description: 'Clothbound hardcover edition with crisp pages and minimal shelf wear.',
        available: true
      },
      {
        owner: marcus._id,
        title: 'Dune',
        author: 'Frank Herbert',
        genre: 'scifi',
        condition: 'Good',
        description: 'Deluxe hardcover edition of the desert planet epic.',
        available: true
      },
      {
        owner: sophia._id,
        title: 'Atomic Habits',
        author: 'James Clear',
        genre: 'non-fiction',
        condition: 'New',
        description: 'Unread gift copy ready to exchange for another non-fiction or fiction read.',
        available: true
      },
      {
        owner: elena._id,
        title: 'Clean Code',
        author: 'Robert C. Martin',
        genre: 'technology',
        condition: 'Good',
        description: 'A handbook of agile software craftsmanship — light pencil notes in margins.',
        available: true
      },
      {
        owner: marcus._id,
        title: 'The Silent Patient',
        author: 'Alex Michaelides',
        genre: 'mystery',
        condition: 'Like New',
        description: 'Gripping psychological thriller read once carefully.',
        available: true
      },
      {
        owner: sophia._id,
        title: 'The Name of the Wind',
        author: 'Patrick Rothfuss',
        genre: 'fantasy',
        condition: 'Good',
        description: '10th anniversary illustrated hardcover.',
        available: true
      }
    ];

    const createdBooks = await Book.insertMany(sampleBooks);

    console.log(`✅ Seeded ${createdUsers.length} demo users and ${createdBooks.length} books to MongoDB Online!`);
    console.log('   Demo login credentials (password: password123):');
    createdUsers.forEach((u) => console.log(`   - ${u.email} (${u.location})`));
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
