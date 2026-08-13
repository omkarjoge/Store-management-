require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'challenge-secret';

app.use(cors());
app.use(express.json());

const roles = ['admin', 'user', 'store_owner'];

const users = [
  {
    id: 1,
    name: 'System Administrator',
    email: 'admin@storehub.com',
    address: 'Head Office, 1 Admin Lane',
    password: bcrypt.hashSync('Admin@123', 10),
    role: 'admin',
  },
  {
    id: 2,
    name: 'Alice Johnson',
    email: 'alice@example.com',
    address: '12 Forest Avenue, New York',
    password: bcrypt.hashSync('Alice@123', 10),
    role: 'user',
  },
  {
    id: 3,
    name: 'Market Place Store',
    email: 'owner@example.com',
    address: '250 Market Street, Boston',
    password: bcrypt.hashSync('Owner@123', 10),
    role: 'store_owner',
    storeId: 1,
  },
];

const stores = [
  {
    id: 1,
    name: 'Green Basket',
    email: 'green@basket.com',
    address: '1 Market Street, Boston',
    ownerId: 3,
  },
  {
    id: 2,
    name: 'City Fresh',
    email: 'city@fresh.com',
    address: '12 Elm Street, Washington',
    ownerId: null,
  },
  {
    id: 3,
    name: 'Sunrise Mart',
    email: 'sunrise@mart.com',
    address: '29 Pine Road, Austin',
    ownerId: null,
  },
];

const ratings = [
  { id: 1, userId: 2, storeId: 1, score: 5 },
  { id: 2, userId: 1, storeId: 2, score: 4 },
  { id: 3, userId: 2, storeId: 3, score: 3 },
];

const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
};

const generateToken = (user) => jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
  expiresIn: '24h',
});

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validateName = (name) => {
  const trimmed = String(name || '').trim();
  return trimmed.length >= 20 && trimmed.length <= 60;
};
const validateAddress = (address) => String(address || '').trim().length <= 400;
const validatePassword = (password) => /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/.test(String(password || ''));

const getStoreAverage = (storeId) => {
  const storeRatings = ratings.filter((rating) => rating.storeId === Number(storeId));
  if (!storeRatings.length) return 0;
  const total = storeRatings.reduce((sum, rating) => sum + rating.score, 0);
  return Number((total / storeRatings.length).toFixed(2));
};

const getUserRatingForStore = (userId, storeId) => {
  const entry = ratings.find((rating) => Number(rating.userId) === Number(userId) && Number(rating.storeId) === Number(storeId));
  return entry ? entry.score : null;
};

const getStoreWithMeta = (store, currentUserId = null) => {
  const owner = users.find((user) => user.id === store.ownerId);
  const average = getStoreAverage(store.id);
  return {
    id: store.id,
    name: store.name,
    email: store.email,
    address: store.address,
    rating: average,
    ownerName: owner ? owner.name : null,
    ownerId: store.ownerId,
    userRating: currentUserId ? getUserRatingForStore(currentUserId, store.id) : null,
  };
};

const sortRows = (rows, sortBy, order) => {
  const direction = order === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const left = a[sortBy] ?? '';
    const right = b[sortBy] ?? '';
    if (typeof left === 'number' && typeof right === 'number') {
      return (left - right) * direction;
    }
    return String(left).localeCompare(String(right)) * direction;
  });
};

const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = users.find((user) => user.id === decoded.id);

    if (!req.user) {
      return res.status(401).json({ message: 'Invalid session user.' });
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }
  next();
};

const authorizationForUser = (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'user' || req.user.role === 'store_owner') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied.' });
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Store rating API is running.' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = users.find((entry) => entry.email.toLowerCase() === String(email).toLowerCase());

  if (!user || !bcrypt.compareSync(String(password), user.password)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = generateToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, address, password } = req.body;

  if (!validateName(name)) {
    return res.status(400).json({ message: 'Name must be between 20 and 60 characters.' });
  }

  if (!validateAddress(address)) {
    return res.status(400).json({ message: 'Address must not exceed 400 characters.' });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({ message: 'Password must be 8-16 characters and contain one uppercase letter and one special character.' });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address.' });
  }

  const duplicateUser = users.find((user) => user.email.toLowerCase() === String(email).toLowerCase());
  if (duplicateUser) {
    return res.status(409).json({ message: 'A user with this email already exists.' });
  }

  const newUser = {
    id: users.length ? Math.max(...users.map((user) => user.id)) + 1 : 1,
    name: String(name).trim(),
    email: String(email).trim(),
    address: String(address).trim(),
    password: bcrypt.hashSync(String(password), 10),
    role: 'user',
  };

  users.push(newUser);

  res.status(201).json({ user: sanitizeUser(newUser), token: generateToken(newUser) });
});

app.get('/api/me', requireAuth, authorizationForUser, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.put('/api/users/:id/password', requireAuth, (req, res) => {
  const { id } = req.params;
  const { currentPassword, newPassword } = req.body;

  if (Number(req.user.id) !== Number(id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only update your own password.' });
  }

  const user = users.find((entry) => entry.id === Number(id));
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  if (req.user.role !== 'admin' && !bcrypt.compareSync(String(currentPassword), user.password)) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }

  if (!validatePassword(newPassword)) {
    return res.status(400).json({ message: 'Password must be 8-16 characters and include uppercase and special characters.' });
  }

  user.password = bcrypt.hashSync(String(newPassword), 10);
  res.json({ message: 'Password updated successfully.' });
});

app.get('/api/users', requireAuth, adminOnly, (req, res) => {
  const { name, email, address, role, sortBy = 'name', order = 'asc' } = req.query;

  let filteredUsers = users.map((user) => {
    const store = stores.find((entry) => entry.ownerId === user.id);
    const storeRating = store ? getStoreAverage(store.id) : null;
    return {
      ...sanitizeUser(user),
      storeRating,
    };
  });

  if (name) {
    filteredUsers = filteredUsers.filter((user) => user.name.toLowerCase().includes(String(name).toLowerCase()));
  }
  if (email) {
    filteredUsers = filteredUsers.filter((user) => user.email.toLowerCase().includes(String(email).toLowerCase()));
  }
  if (address) {
    filteredUsers = filteredUsers.filter((user) => user.address.toLowerCase().includes(String(address).toLowerCase()));
  }
  if (role) {
    filteredUsers = filteredUsers.filter((user) => user.role === String(role));
  }

  filteredUsers = sortRows(filteredUsers, sortBy, order);

  res.json({ users: filteredUsers });
});

app.post('/api/users', requireAuth, adminOnly, (req, res) => {
  const { name, email, address, password, role } = req.body;
  const finalRole = roles.includes(role) ? role : 'user';

  if (!validateName(name)) {
    return res.status(400).json({ message: 'Name must be between 20 and 60 characters.' });
  }

  if (!validateAddress(address)) {
    return res.status(400).json({ message: 'Address must not exceed 400 characters.' });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({ message: 'Password must be 8-16 characters and include uppercase and special characters.' });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address.' });
  }

  const exists = users.some((user) => user.email.toLowerCase() === String(email).toLowerCase());
  if (exists) {
    return res.status(409).json({ message: 'User already exists.' });
  }

  const created = {
    id: users.length ? Math.max(...users.map((user) => user.id)) + 1 : 1,
    name: String(name).trim(),
    email: String(email).trim(),
    address: String(address).trim(),
    password: bcrypt.hashSync(String(password), 10),
    role: finalRole,
  };

  users.push(created);
  res.status(201).json({ user: sanitizeUser(created) });
});

app.get('/api/stores', requireAuth, (req, res) => {
  const { name, address, sortBy = 'name', order = 'asc' } = req.query;

  let filteredStores = stores.map((store) => getStoreWithMeta(store, req.user.id));

  if (name) {
    filteredStores = filteredStores.filter((store) => store.name.toLowerCase().includes(String(name).toLowerCase()));
  }

  if (address) {
    filteredStores = filteredStores.filter((store) => store.address.toLowerCase().includes(String(address).toLowerCase()));
  }

  filteredStores = sortRows(filteredStores, sortBy, order);

  res.json({ stores: filteredStores });
});

app.post('/api/stores', requireAuth, adminOnly, (req, res) => {
  const { name, email, address } = req.body;

  if (!validateName(name)) {
    return res.status(400).json({ message: 'Store name must be between 20 and 60 characters.' });
  }

  if (!validateAddress(address)) {
    return res.status(400).json({ message: 'Address must not exceed 400 characters.' });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address.' });
  }

  const exists = stores.some((store) => store.email.toLowerCase() === String(email).toLowerCase());
  if (exists) {
    return res.status(409).json({ message: 'Store with this email already exists.' });
  }

  const store = {
    id: stores.length ? Math.max(...stores.map((entry) => entry.id)) + 1 : 1,
    name: String(name).trim(),
    email: String(email).trim(),
    address: String(address).trim(),
    ownerId: null,
  };

  stores.push(store);
  res.status(201).json({ store: getStoreWithMeta(store, req.user.id) });
});

app.post('/api/ratings', requireAuth, (req, res) => {
  const { storeId, score } = req.body;

  if (!Number.isInteger(Number(storeId))) {
    return res.status(400).json({ message: 'A valid store is required.' });
  }

  const normalizedScore = Number(score);
  if (!Number.isInteger(normalizedScore) || normalizedScore < 1 || normalizedScore > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
  }

  const store = stores.find((entry) => entry.id === Number(storeId));
  if (!store) {
    return res.status(404).json({ message: 'Store not found.' });
  }

  const existing = ratings.find((entry) => entry.userId === req.user.id && entry.storeId === Number(storeId));
  if (existing) {
    existing.score = normalizedScore;
    return res.json({ message: 'Rating updated successfully.', rating: existing, average: getStoreAverage(store.id) });
  }

  const newRating = {
    id: ratings.length ? Math.max(...ratings.map((entry) => entry.id)) + 1 : 1,
    userId: req.user.id,
    storeId: Number(storeId),
    score: normalizedScore,
  };

  ratings.push(newRating);

  res.status(201).json({ message: 'Rating submitted successfully.', rating: newRating, average: getStoreAverage(store.id) });
});

app.get('/api/dashboard/admin', requireAuth, adminOnly, (req, res) => {
  const stats = {
    totalUsers: users.length,
    totalStores: stores.length,
    totalRatings: ratings.length,
  };

  res.json({ stats, users: users.map(sanitizeUser), stores: stores.map((store) => getStoreWithMeta(store, req.user.id)) });
});

app.get('/api/dashboard/store-owner', requireAuth, (req, res) => {
  if (req.user.role !== 'store_owner') {
    return res.status(403).json({ message: 'Store owner access required.' });
  }

  const ownerStore = stores.find((store) => store.ownerId === req.user.id);

  if (!ownerStore) {
    return res.status(404).json({ message: 'No store assigned to this account.' });
  }

  const submittedRatings = ratings
    .filter((rating) => rating.storeId === ownerStore.id)
    .map((rating) => ({
      id: rating.id,
      user: users.find((user) => user.id === rating.userId)?.name || 'Unknown user',
      email: users.find((user) => user.id === rating.userId)?.email || 'Unknown email',
      score: rating.score,
    }));

  res.json({
    store: getStoreWithMeta(ownerStore, req.user.id),
    averageRating: getStoreAverage(ownerStore.id),
    ratings: submittedRatings,
  });
});

app.listen(PORT, () => {
  console.log(`Store rating API running on http://localhost:${PORT}`);
});
