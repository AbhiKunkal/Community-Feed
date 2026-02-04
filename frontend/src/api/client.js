/**
 * API Client for Community Feed Backend
 * 
 * All API calls go through this module for consistency.
 * In dev, Vite proxies /api to Django. In prod, use VITE_API_URL.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Get CSRF token from cookies.
 */
function getCsrfToken() {
  const name = 'csrftoken';
  const cookies = document.cookie.split(';');
  for (let cookie of cookies) {
    const [cookieName, cookieValue] = cookie.trim().split('=');
    if (cookieName === name) {
      return cookieValue;
    }
  }
  return null;
}

/**
 * Make an API request with proper error handling.
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  // Add CSRF token for state-changing requests
  const csrfToken = getCsrfToken();
  if (csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method)) {
    defaultHeaders['X-CSRFToken'] = csrfToken;
  }

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Include cookies for session auth
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || `HTTP ${response.status}`);
    }
    
    // Handle 204 No Content
    if (response.status === 204) {
      return null;
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API Error: ${endpoint}`, error);
    throw error;
  }
}

// ============ Posts API ============

export async function getPosts() {
  return request('/posts/');
}

export async function getPost(id) {
  return request(`/posts/${id}/`);
}

export async function createPost(content) {
  return request('/posts/', {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

// ============ Comments API ============

export async function createComment(postId, content, parentId = null) {
  const body = { post: postId, content };
  if (parentId) {
    body.parent = parentId;
  }
  return request('/comments/', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function deleteComment(id) {
  return request(`/comments/${id}/`, {
    method: 'DELETE',
  });
}

// ============ Likes API ============

export async function togglePostLike(postId) {
  return request(`/likes/posts/${postId}/toggle/`, {
    method: 'POST',
  });
}

export async function toggleCommentLike(commentId) {
  return request(`/likes/comments/${commentId}/toggle/`, {
    method: 'POST',
  });
}

// ============ Leaderboard API ============

export async function getLeaderboard() {
  return request('/leaderboard/');
}

export async function getUserKarma(userId) {
  return request(`/leaderboard/users/${userId}/`);
}

// ============ Auth API ============

export async function getCurrentUser() {
  return request('/users/me/');
}

export async function login(username, password) {
  return request('/users/login/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function logout() {
  return request('/users/logout/', {
    method: 'POST',
  });
}

export async function register(username, password) {
  return request('/users/register/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}
