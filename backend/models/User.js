const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters long'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      // We set select: false so passwords aren't accidentally leaked in API queries.
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['Admin', 'Editor', 'Viewer'],
        message: '{VALUE} is not a valid role (Admin, Editor, or Viewer)',
      },
      default: 'Viewer',
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields for auditing.
  }
);

// Encrypt the password before saving, but only if it has been modified.
// This prevents double-hashing when updating other user profile details.
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to compare password during user login flows.
userSchema.methods.comparePassword = async function (enteredPassword) {
  // Since 'password' is set to select: false, we ensure the caller has loaded it before comparing.
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
