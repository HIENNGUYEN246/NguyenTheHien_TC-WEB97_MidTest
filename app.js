const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const DATA_FILE = path.join(__dirname, 'database.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function loadDatabase() {
  if (!fs.existsSync(DATA_FILE)) {
    return { users: [], posts: [] };
  }

  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return raw ? JSON.parse(raw) : { users: [], posts: [] };
}

function saveDatabase(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function generateApiKey(user) {
  const randomString = crypto.randomBytes(10).toString('hex');
  return `mern-$${user._id}$-$${user.email}$-$${randomString}$`;
}

function findUserByApiKey(apiKey, db) {
  if (!apiKey) return null;
  return db.users.find((user) => user.apiKey === apiKey) || null;
}

app.post('/users/register', (req, res) => {
  const { userName, email, password } = req.body;
  if (!userName || !email || !password) {
    return res.status(400).json({ error: 'userName, email, password are required.' });
  }

  const db = loadDatabase();
  const existingUser = db.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(409).json({ error: 'Email already exists.' });
  }

  const newUser = {
    _id: generateId(),
    userName,
    email,
    password,
    apiKey: null
  };

  db.users.push(newUser);
  saveDatabase(db);

  return res.status(201).json({ message: 'User registered successfully.', user: { _id: newUser._id, userName, email } });
});

app.post('/users/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required.' });
  }

  const db = loadDatabase();
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  user.apiKey = generateApiKey(user);
  saveDatabase(db);

  return res.json({
    apiKey: user.apiKey,
    user: {
      _id: user._id,
      userName: user.userName,
      email: user.email
    }
  });
});

app.post('/posts', (req, res) => {
  const apiKey = req.query.apiKey;
  const { userId, content } = req.body;

  if (!apiKey) {
    return res.status(401).json({ error: 'apiKey query parameter is required.' });
  }
  if (!userId || !content) {
    return res.status(400).json({ error: 'userId and content are required.' });
  }

  const db = loadDatabase();
  const user = findUserByApiKey(apiKey, db);
  if (!user) {
    return res.status(401).json({ error: 'Invalid apiKey.' });
  }
  if (user._id !== userId) {
    return res.status(403).json({ error: 'userId does not match authenticated user.' });
  }

  const newPost = {
    _id: generateId(),
    userId,
    content,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.posts.push(newPost);
  saveDatabase(db);

  return res.status(201).json({ message: 'Post created successfully.', post: newPost });
});

app.put('/posts/:id', (req, res) => {
  const apiKey = req.query.apiKey;
  const { id } = req.params;
  const { content } = req.body;

  if (!apiKey) {
    return res.status(401).json({ error: 'apiKey query parameter is required.' });
  }
  if (!content) {
    return res.status(400).json({ error: 'content is required.' });
  }

  const db = loadDatabase();
  const user = findUserByApiKey(apiKey, db);
  if (!user) {
    return res.status(401).json({ error: 'Invalid apiKey.' });
  }

  const post = db.posts.find((p) => p._id === id);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }
  if (post.userId !== user._id) {
    return res.status(403).json({ error: 'You can only update your own post.' });
  }

  post.content = content;
  post.updatedAt = new Date().toISOString();
  saveDatabase(db);

  return res.json({ message: 'Post updated successfully.', post });
});

app.get('/posts', (req, res) => {
  const db = loadDatabase();
  return res.json({ posts: db.posts });
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
