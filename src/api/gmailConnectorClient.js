// Gmail connector API client

// API base URL (same pattern as other clients)
const API_BASE =
  (typeof window !== "undefined" && window.__API_BASE)
  || (import.meta?.env?.VITE_API_BASE)
  || "/api";

const getHeaders = () => {
  const token = localStorage.getItem('famlyai_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

export const GmailConnector = {
  /**
   * Get Gmail connector status for a family member
   */
  async getStatus(familyMemberId) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/status/${familyMemberId}`,
      {
        method: 'GET',
        headers: getHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to get connector status: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Initiate Gmail OAuth flow
   * Returns authorization URL for user to visit
   */
  async connect(familyMemberId) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/connect`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ family_member_id: familyMemberId }),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to initiate connection: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Complete OAuth flow (called from callback)
   */
  async completeCallback(code, state, familyMemberId) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/callback`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ 
          code, 
          state, 
          family_member_id: familyMemberId 
        }),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to complete connection: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Scan Gmail inbox for actionable items
   */
  async scan(familyMemberId, daysBack = 7) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/scan`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ 
          family_member_id: familyMemberId,
          days_back: daysBack
        }),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to scan emails: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Disconnect Gmail connector
   */
  async disconnect(familyMemberId) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/disconnect/${familyMemberId}`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to disconnect: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Get email items for a family member
   */
  async getItems(familyMemberId, status = 'pending') {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/items/${familyMemberId}?status=${status}`,
      {
        method: 'GET',
        headers: getHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to get items: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Dismiss an email item
   */
  async dismissItem(itemId) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/items/${itemId}/dismiss`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to dismiss item: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Mark item as added
   */
  async markAdded(itemId, addedAsEventId = null, addedAsTaskId = null) {
    const response = await fetch(
      `${API_BASE}/connectors/gmail/items/${itemId}/add`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          added_as_event_id: addedAsEventId,
          added_as_task_id: addedAsTaskId
        }),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to mark as added: ${response.statusText}`);
    }
    
    return response.json();
  },
};
