/**
 * Session management utilities for travel API
 * Stores session_id in localStorage to maintain conversation context
 */

const SESSION_ID_KEY = 'travel_session_id';

/**
 * Get the current session ID from localStorage
 * @returns The session ID or null if not set
 */
export function getSessionId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return localStorage.getItem(SESSION_ID_KEY);
  } catch (error) {
    console.error('Error getting session ID:', error);
    return null;
  }
}

/**
 * Update session ID from API response
 * @param response - Response object that may contain session_id
 */
export function updateSessionFromResponse(response: any): void {
  if (typeof window === 'undefined') {
    return;
  }
  
  if (response && response.session_id) {
    try {
      localStorage.setItem(SESSION_ID_KEY, response.session_id);
    } catch (error) {
      console.error('Error saving session ID:', error);
    }
  }
}

/**
 * Clear the current session ID
 * Used when starting a new conversation
 */
export function clearSessionId(): void {
  if (typeof window === 'undefined') {
    return;
  }
  
  try {
    localStorage.removeItem(SESSION_ID_KEY);
  } catch (error) {
    console.error('Error clearing session ID:', error);
  }
}

