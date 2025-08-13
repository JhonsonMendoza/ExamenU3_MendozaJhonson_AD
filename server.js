require('dotenv').config();
const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 4000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const COOKIE_NAME = process.env.COOKIE_NAME || 'token';

// --- Simple in-memory store for users ---
// userId -> { id, name, email, picture, status: 'Disponible'|'Ocupado', lastSeen }
const users = new Map();

// helpers
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
function getUserFromReq(req) {
  try {
    const token = req.cookies[COOKIE_NAME];
    if (!token) return null;
    const payload = verifyToken(token);
    return payload;
  } catch (e) {
    return null;
  }
}

// Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// --- OAuth routes (Google) ---

app.get('/auth/google', (req, res) => {
  const redirect_uri = `${BASE_URL}/auth/google/callback`;
  const scope = [
    'openid',
    'profile',
    'email'
  ].join(' ');

  const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
    + `?client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}`
    + `&redirect_uri=${encodeURIComponent(redirect_uri)}`
    + `&response_type=code`
    + `&scope=${encodeURIComponent(scope)}`
    + `&access_type=offline`
    + `&prompt=select_account`;

  res.redirect(authUrl);
});

app.get('/auth/google/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) {
    return res.status(400).send('No code provided');
  }
  try {
    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', null, {
      params: {
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${BASE_URL}/auth/google/callback`,
        grant_type: 'authorization_code'
      },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const access_token = tokenRes.data.access_token;

    // fetch userinfo
    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });

    const profile = userRes.data; // { id, email, name, picture, ... }

    // Create or update user in memory
    const user = {
      id: profile.id,
      name: profile.name || profile.email,
      email: profile.email,
      picture: profile.picture,
      status: 'Disponible',
      lastSeen: Date.now()
    };
    users.set(user.id, user);

    // Sign JWT
    const token = signToken({ id: user.id, name: user.name, email: user.email });

    // Set cookie
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true if using https in production
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // redirect to root (frontend)
    res.redirect('/');
  } catch (err) {
    console.error('OAuth callback error', err.response ? err.response.data : err.message);
    res.status(500).send('Authentication failed');
  }
});

// --- Protected middleware ---
function requireAuth(req, res, next) {
  try {
    const token = req.cookies[COOKIE_NAME];
    if (!token) return res.status(401).json({ error: 'No token' });
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Protected route: get profile
app.get('/api/profile', requireAuth, (req, res) => {
  const { id } = req.user;
  const user = users.get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// Toggle status
app.post('/api/toggle-status', requireAuth, (req, res) => {
  const { id } = req.user;
  const user = users.get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.status = user.status === 'Disponible' ? 'Ocupado' : 'Disponible';
  user.lastSeen = Date.now();
  users.set(id, user);

  // Emit update to all via socket.io
  io.emit('users:update', Array.from(users.values()));

  res.json({ user });
});

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

// Public endpoint to get current users (so UI can fetch without socket)
app.get('/api/users', (req, res) => {
  res.json({ users: Array.from(users.values()) });
});

// --- socket.io auth on connection using cookie JWT ---
io.use((socket, next) => {
  try {
    const cookieHeader = socket.request.headers.cookie || '';
    // crude parse
    const cookies = Object.fromEntries(cookieHeader.split(';').map(c => {
      const [k, ...v] = c.trim().split('=');
      return [k, decodeURIComponent(v.join('='))];
    }));
    const token = cookies[COOKIE_NAME];
    if (!token) return next(new Error('Auth error: no token'));
    const payload = verifyToken(token);
    socket.user = payload;
    return next();
  } catch (err) {
    return next(new Error('Auth error'));
  }
});

io.on('connection', (socket) => {
  const uid = socket.user.id;
  // ensure user exists in map (might be first socket connection)
  if (!users.has(uid)) {
    users.set(uid, {
      id: uid,
      name: socket.user.name || socket.user.email,
      email: socket.user.email,
      picture: null,
      status: 'Disponible',
      lastSeen: Date.now()
    });
  } else {
    const u = users.get(uid);
    u.lastSeen = Date.now();
    users.set(uid, u);
  }

  // send current users to the connected socket
  socket.emit('users:update', Array.from(users.values()));
  // broadcast updated users to all
  io.emit('users:update', Array.from(users.values()));

  socket.on('disconnect', () => {
    // optional: mark lastSeen
    const u = users.get(uid);
    if (u) {
      u.lastSeen = Date.now();
      users.set(uid, u);
      io.emit('users:update', Array.from(users.values()));
    }
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`Server listening on ${BASE_URL}`);
});
