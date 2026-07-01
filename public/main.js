const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');
const postForm = document.getElementById('post-form');
const postsContainer = document.getElementById('posts-container');
const userSection = document.getElementById('user-section');
const postSection = document.getElementById('post-section');
const userNameEl = document.getElementById('user-name');
const userEmailEl = document.getElementById('user-email');
const logoutButton = document.getElementById('logout-button');
const toastEl = document.getElementById('toast');

const API_BASE = '';

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  setTimeout(() => toastEl.classList.add('hidden'), 3200);
}

function setUser(user, apiKey) {
  if (user && apiKey) {
    localStorage.setItem('app_user', JSON.stringify(user));
    localStorage.setItem('app_apiKey', apiKey);
  } else {
    localStorage.removeItem('app_user');
    localStorage.removeItem('app_apiKey');
  }
  updateUi();
}

function getUser() {
  const userData = localStorage.getItem('app_user');
  return userData ? JSON.parse(userData) : null;
}

function getApiKey() {
  return localStorage.getItem('app_apiKey');
}

function updateUi() {
  const user = getUser();
  if (user) {
    userSection.classList.remove('hidden');
    postSection.classList.remove('hidden');
    userNameEl.textContent = user.userName;
    userEmailEl.textContent = user.email;
  } else {
    userSection.classList.add('hidden');
    postSection.classList.add('hidden');
  }
}

async function fetchPosts() {
  try {
    const response = await fetch(`${API_BASE}/posts`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không thể tải bài viết');
    renderPosts(data.posts || []);
  } catch (error) {
    showToast(error.message);
  }
}

function renderPosts(posts) {
  const user = getUser();
  postsContainer.innerHTML = '';
  if (!posts.length) {
    postsContainer.innerHTML = '<p>Chưa có bài viết nào.</p>';
    return;
  }

  posts
    .slice()
    .reverse()
    .forEach((post) => {
      const card = document.createElement('div');
      card.className = 'post-card';

      const owner = document.createElement('h3');
      owner.textContent = `Người đăng: ${post.userId}`;

      const content = document.createElement('p');
      content.textContent = post.content;

      const meta = document.createElement('div');
      meta.className = 'post-meta';
      meta.textContent = `Tạo: ${new Date(post.createdAt).toLocaleString()} • Cập nhật: ${new Date(post.updatedAt).toLocaleString()}`;

      card.appendChild(owner);
      card.appendChild(meta);
      card.appendChild(content);

      if (user && user._id === post.userId) {
        const actions = document.createElement('div');
        actions.className = 'post-actions';

        const editButton = document.createElement('button');
        editButton.textContent = 'Sửa bài';
        editButton.addEventListener('click', () => openEditDialog(post, content));

        actions.appendChild(editButton);
        card.appendChild(actions);
      }

      postsContainer.appendChild(card);
    });
}

function openEditDialog(post, contentEl) {
  const newContent = prompt('Nhập nội dung mới cho bài viết:', post.content);
  if (newContent === null) return;
  if (!newContent.trim()) {
    showToast('Nội dung không được để trống.');
    return;
  }
  updatePost(post._id, newContent.trim());
}

async function updatePost(postId, content) {
  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      showToast('Bạn cần đăng nhập để cập nhật bài viết.');
      return;
    }

    const response = await fetch(`${API_BASE}/posts/${postId}?apiKey=${encodeURIComponent(apiKey)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Cập nhật thất bại');
    showToast('Cập nhật bài viết thành công.');
    fetchPosts();
  } catch (error) {
    showToast(error.message);
  }
}

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(registerForm);
  const payload = {
    userName: formData.get('userName').trim(),
    email: formData.get('email').trim(),
    password: formData.get('password')
  };

  try {
    const response = await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Đăng ký thất bại');
    showToast('Đăng ký thành công. Mời đăng nhập.');
    registerForm.reset();
  } catch (error) {
    showToast(error.message);
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  const payload = {
    email: formData.get('email').trim(),
    password: formData.get('password')
  };

  try {
    const response = await fetch(`${API_BASE}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Đăng nhập thất bại');
    setUser(data.user, data.apiKey);
    showToast('Đăng nhập thành công.');
    loginForm.reset();
    fetchPosts();
  } catch (error) {
    showToast(error.message);
  }
});

postForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(postForm);
  const content = formData.get('content').trim();
  const user = getUser();
  const apiKey = getApiKey();

  if (!user || !apiKey) {
    showToast('Bạn cần đăng nhập để tạo bài viết.');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/posts?apiKey=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user._id, content })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Tạo bài viết thất bại');
    showToast('Tạo bài viết thành công.');
    postForm.reset();
    fetchPosts();
  } catch (error) {
    showToast(error.message);
  }
});

logoutButton.addEventListener('click', () => {
  setUser(null, null);
  showToast('Đã đăng xuất.');
});

updateUi();
fetchPosts();
