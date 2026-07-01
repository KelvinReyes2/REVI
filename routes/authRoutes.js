const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const User = require('../models/User');

// GET /login -> show the login page
router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// POST /login -> verify credentials
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.render('login', { error: 'Please fill in all fields.' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { username: identifier }],
    });

    if (!user) {
      return res.render('login', { error: 'Invalid email/username or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.render('login', { error: 'Invalid email/username or password.' });
    }

    req.session && (req.session.userId = user._id);

    return res.redirect('/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    return res.render('login', { error: 'Something went wrong. Please try again.' });
  }
});

// GET /logout
router.get('/logout', (req, res) => {
  if (req.session) {
    req.session.destroy(() => res.redirect('/login'));
  } else {
    res.redirect('/login');
  }
});

// GET /signup -> show the signup page
router.get('/signup', (req, res) => {
  res.render('signup', { error: null, oldInput: null });
});

// POST /signup -> create a new user
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password, confirmPassword, agreeTerms } = req.body;
    const oldInput = { username, email };

    if (!username || !email || !password || !confirmPassword) {
      return res.render('signup', { error: 'Please fill in all fields.', oldInput });
    }

    if (password.length < 6) {
      return res.render('signup', { error: 'Password must be at least 6 characters.', oldInput });
    }

    if (password !== confirmPassword) {
      return res.render('signup', { error: 'Passwords do not match.', oldInput });
    }

    if (!agreeTerms) {
      return res.render('signup', { error: 'You must agree to the Terms & Privacy Policy.', oldInput });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: username.trim() }],
    });

    if (existingUser) {
      return res.render('signup', {
        error: 'An account with that email or username already exists.',
        oldInput,
      });
    }

    const SALT_ROUNDS = 10;
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = await User.create({
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    req.session && (req.session.userId = newUser._id);

    return res.redirect('/dashboard');
  } catch (err) {
    console.error('Signup error:', err);
    return res.render('signup', {
      error: 'Something went wrong. Please try again.',
      oldInput: req.body,
    });
  }
});

module.exports = router;