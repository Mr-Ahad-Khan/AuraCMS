const express = require('express');
const router = express.Router();
const {
  createPost,
  getPosts,
  getPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { protect, optionalProtect, checkRole } = require('../middleware/auth');

// Public / Semi-public listing and details endpoints
router.get('/', optionalProtect, getPosts);
router.get('/:idOrSlug', optionalProtect, getPost);

// Content management endpoints restricted to Editors and Admins
router.post('/', protect, checkRole('Admin', 'Editor'), createPost);
router.put('/:id', protect, checkRole('Admin', 'Editor'), updatePost);
router.delete('/:id', protect, checkRole('Admin', 'Editor'), deletePost);

module.exports = router;
