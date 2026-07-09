const Post = require('../models/Post');

/**
 * @desc    Create a new post
 * @route   POST /api/posts
 * @access  Private (Admin, Editor)
 */
exports.createPost = async (req, res, next) => {
  try {
    const { title, body, status, tags } = req.body;

    // Attach the authenticated user's ID as the author of the post.
    // This maintains database relational integrity.
    const post = await Post.create({
      title,
      body,
      status,
      tags,
      author: req.user._id,
    });

    console.log(`[Posts API] Post created: "${post.title}" by ${req.user.username}`);

    res.status(201).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all posts with filtering, pagination, and text search
 * @route   GET /api/posts
 * @access  Public / Private (depending on status)
 */
exports.getPosts = async (req, res, next) => {
  try {
    // 1. Build Query Filters
    const queryObj = {};

    // Standard readers should only see published posts.
    // However, Editors and Admins should be able to view drafts to manage them.
    // We adjust filter criteria dynamically based on role.
    if (!req.user || req.user.role === 'Viewer') {
      queryObj.status = 'Published';
    } else {
      // If client requests a specific status (Draft vs Published)
      if (req.query.status) {
        queryObj.status = req.query.status;
      }
      
      // Editors might want to view only their own posts
      if (req.query.onlyMine === 'true') {
        queryObj.author = req.user._id;
      }
    }

    // 2. Text Search implementation
    // If 'search' is provided, we match it case-insensitively against titles or tags
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      queryObj.$or = [
        { title: searchRegex },
        { tags: { $in: [searchRegex] } }
      ];
    }

    // If a specific tag filter is requested (e.g. GET /api/posts?tag=technology)
    if (req.query.tag) {
      queryObj.tags = req.query.tag;
    }

    // 3. Pagination Configuration
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Run parallel count and query searches to speed up response times.
    const [totalPosts, posts] = await Promise.all([
      Post.countDocuments(queryObj),
      Post.find(queryObj)
        .populate('author', 'username email role') // Populate author details to avoid client-side joins
        .sort({ createdAt: -1 }) // Show latest posts first
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      count: posts.length,
      pagination: {
        total: totalPosts,
        page,
        limit,
        pages: Math.ceil(totalPosts / limit),
      },
      data: posts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single post by ID or slug
 * @route   GET /api/posts/:idOrSlug
 * @access  Public
 */
exports.getPost = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    
    // Check if the query is a Mongoose ObjectId or a string slug.
    const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: idOrSlug }
      : { slug: idOrSlug };

    const post = await Post.findOne(query).populate('author', 'username email role');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    // Privacy safeguard: If post is Draft, restrict viewing to author or Admins.
    if (post.status === 'Draft') {
      if (!req.user || (req.user.role !== 'Admin' && post.author._id.toString() !== req.user.id)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. This draft post is not publicly accessible.',
        });
      }
    }

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing post
 * @route   PUT /api/posts/:id
 * @access  Private (Admin, Editor)
 */
exports.updatePost = async (req, res, next) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    // Role-based authorization:
    // Only the author of the post or an Admin can edit.
    // An Editor cannot modify another Editor's post.
    if (post.author.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized. You can only edit your own posts.',
      });
    }

    // Use findByIdAndUpdate to trigger validation and update safely.
    // We pass runValidators: true to enforce Mongoose schema updates align with validators.
    // Note: postSchema pre-save hook handles slugification if title is modified.
    // However, findByIdAndUpdate does NOT trigger 'save' hooks by default unless configured,
    // or we edit the document and call save(). To ensure the slug is regenerated when title changes,
    // we fetch, update properties, and save.
    const { title, body, status, tags } = req.body;
    
    if (title !== undefined) post.title = title;
    if (body !== undefined) post.body = body;
    if (status !== undefined) post.status = status;
    if (tags !== undefined) post.tags = tags;

    await post.save();

    console.log(`[Posts API] Post updated: "${post.title}" (ID: ${post._id})`);

    // Reload populating the author details.
    await post.populate('author', 'username email role');

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a post
 * @route   DELETE /api/posts/:id
 * @access  Private (Admin, Editor)
 */
exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    // Ownership check: Only the post author or an Admin can delete.
    if (post.author.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized. You can only delete your own posts.',
      });
    }

    // Perform the deletion
    await Post.deleteOne({ _id: req.params.id });

    console.log(`[Posts API] Post deleted: "${post.title}" by user ${req.user.username}`);

    res.status(200).json({
      success: true,
      message: 'Post deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
