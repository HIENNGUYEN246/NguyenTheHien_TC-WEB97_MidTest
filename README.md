# MidTest Social Sharing API

A simple Node.js + Express REST API for user registration, login, post creation, and post updates.

## API Endpoints

1. Register
   - URL: `POST /users/register`
   - Body: `{ "userName": "your name", "email": "your@email.com", "password": "secret" }`

2. Login
   - URL: `POST /users/login`
   - Body: `{ "email": "your@email.com", "password": "secret" }`
   - Response: `{ "apiKey": "mern-..." }`

3. Create post
   - URL: `POST /posts?apiKey=YOUR_API_KEY`
   - Body: `{ "userId": "USER_ID", "content": "Post content" }`

4. Update post
   - URL: `PUT /posts/:id?apiKey=YOUR_API_KEY`
   - Body: `{ "content": "Updated content" }`

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open `http://localhost:3000` in your browser.
