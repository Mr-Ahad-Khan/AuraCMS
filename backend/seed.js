const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Post = require('./models/Post');

const seedData = async () => {
  try {
    console.log('[Seed Script] Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Seed Script] Database connected.');

    // 1. Clear existing database documents to prevent duplication
    console.log('[Seed Script] Clearing existing collections...');
    await User.deleteMany({});
    await Post.deleteMany({});
    console.log('[Seed Script] Collections cleared.');

    // 2. Create mock users with unique non-common names
    console.log('[Seed Script] Creating mock users...');
    const admin = await User.create({
      username: 'kaelen.vane',
      email: 'kaelen.vane@auracms.com',
      password: 'password123', // Will be hashed by userSchema pre-save hook
      role: 'Admin',
    });

    const editor = await User.create({
      username: 'aeliana.sterling',
      email: 'aeliana.sterling@auracms.io',
      password: 'password123',
      role: 'Editor',
    });

    const viewer = await User.create({
      username: 'cyrus.thorne',
      email: 'cyrus.thorne@auracms.net',
      password: 'password123',
      role: 'Viewer',
    });

    console.log('[Seed Script] Users created:');
    console.log(` - Admin: kaelen.vane (${admin._id})`);
    console.log(` - Editor: aeliana.sterling (${editor._id})`);
    console.log(` - Viewer: cyrus.thorne (${viewer._id})`);

    // 3. Create mock posts with the created user IDs as authors
    console.log('[Seed Script] Creating mock posts...');
    const posts = [
      {
        title: 'Sustainable Architectural Innovations in Modern Scandinavia',
        body: `<p>Scandinavian design has long been synonymous with minimalism, functionalism, and elegant simplicity. However, in the modern era, the focus has shifted dramatically towards deep structural sustainability.</p>
        <h2>The Core Principles</h2>
        <p>Today, architects across Oslo, Stockholm, and Copenhagen are pioneering structural engineering styles that utilize cross-laminated timber (CLT), passive heating designs, and active green rooftops that recycle rainwater and promote biodiversity.</p>
        <p>By leveraging solar thermal systems integrated directly into building facades, modern Scandinavian builds generate up to 120% of their annual operating power, feeding the excess back into municipal grids.</p>`,
        status: 'Published',
        tags: ['design', 'sustainability', 'architecture'],
        author: editor._id,
      },
      {
        title: 'Enigmatic Quantum Structures discovered in Deep Space',
        body: `<p>Deep-space astrophysics has hit an unprecedented milestone. Observers utilizing next-generation infrared arrays have mapped repeating thermal abnormalities that align with theoretical quantum string vibrations.</p>
        <h2>The Observation Details</h2>
        <p>The anomalies, located in the Cygnus-X region, present distinct fluctuations that defy standard cosmic thermal models. Principal investigators suggest that these structures could be remnants of early inflationary phases of the universe.</p>`,
        status: 'Published',
        tags: ['science', 'quantum', 'astronomy'],
        author: admin._id,
      },
      {
        title: 'Adoption of Decoupled Headless CMS Architectures',
        body: `<p>Headless content management systems have revolutionized the frontend delivery lifecycle. By disconnecting the content database from visual templates, engineering teams can build modular, multi-tenant digital experiences simultaneously.</p>`,
        status: 'Draft',
        tags: ['tech', 'development', 'cms'],
        author: editor._id,
      },
    ];

    await Post.create(posts);
    console.log('[Seed Script] Mock posts successfully seeded.');

    console.log('[Seed Script] Database seeding complete! Exiting...');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Script Error] Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
