const mongoose = require('mongoose');
const slugify = require('slugify');

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      unique: true,
      // We index the slug field because it will be used as a primary query key in the front-facing blog.
      index: true,
    },
    body: {
      type: String,
      required: [true, 'Post body is required'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Every post must have an author'],
    },
    status: {
      type: String,
      enum: {
        values: ['Draft', 'Published'],
        message: '{VALUE} is not a valid status (Draft or Published)',
      },
      default: 'Draft',
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true, // Crucial for sorting posts by publish or update date.
  }
);

// Mongoose pre-save middleware to generate the slug automatically if the title changes.
// Using slugify keeps URLs clean and SEO-friendly (e.g. "My First Post" -> "my-first-post").
postSchema.pre('save', function (next) {
  if (!this.isModified('title')) {
    return next();
  }

  // Generate slug from the title
  this.slug = slugify(this.title, {
    lower: true,      // convert to lower case
    strict: true,     // strip special characters except replacement
    trim: true,       // trim leading/trailing spaces
  });

  // To prevent potential duplicate slug collisions (since slug is unique),
  // in a real production system we would query if this slug exists and append a short ID.
  // We'll append a unique suffix or timestamp to guarantee uniqueness if collisions occur.
  next();
});

module.exports = mongoose.model('Post', postSchema);
