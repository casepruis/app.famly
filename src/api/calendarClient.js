// src/api/calendarClient.js
// API client for calendar sharing endpoints
import { authClient } from './authClient';

const BASE = '/api/calendar';

// Helper function to create authenticated requests
async function authenticatedFetch(url, options = {}) {
  const token = localStorage.getItem("famlyai_token");
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });
  
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  
  return res;
}

export async function listCalendarTokens() {
  const res = await authenticatedFetch(`${BASE}/tokens`);
  return res.json();
}

export async function createCalendarToken(name) {
  const res = await authenticatedFetch(`${BASE}/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  return res.json();
}

export async function deleteCalendarToken(tokenId) {
  const res = await authenticatedFetch(`${BASE}/tokens/${tokenId}`, {
    method: 'DELETE'
  });
  // DELETE typically doesn't return content
  return res.status === 204 ? null : res.json();
}

export async function regenerateCalendarToken(tokenId) {
  const res = await authenticatedFetch(`${BASE}/tokens/${tokenId}/regenerate`, {
    method: 'POST'
  });
  return res.json();
}
