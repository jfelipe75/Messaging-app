/**
 * localStorage utility for managing dismissed notifications
 * Stores dismissed notification IDs to prevent showing them again on the current device
 */

const DISMISSED_NOTIFICATIONS_KEY = 'dismissedNotifications';

/**
 * Creates a unique identifier for a notification
 * If notification has an id, use it. Otherwise, create a composite key from important attributes.
 * 
 * @param {Object} notification - The notification object
 * @param {string|number} [notification.id] - Optional unique ID from database
 * @param {string} [notification.type] - Notification type (e.g., 'message', 'friend_request')
 * @param {string|number} [notification.userId] - Related user ID
 * @param {string} [notification.createdAt] - Timestamp or date
 * @returns {string} A unique identifier for the notification
 */
export const getNotificationId = (notification) => {
  // If notification has a unique ID, use it
  if (notification.id) {
    return String(notification.id);
  }

  // Otherwise, create a composite key from important attributes
  // Adjust these fields based on your notification structure
  const parts = [
    notification.type || '',
    notification.userId || '',
    notification.createdAt || '',
    notification.content || '',
  ].filter(Boolean); // Remove empty values

  return parts.join('|');
};

/**
 * Retrieves the set of dismissed notification IDs from localStorage
 * @returns {Set<string>} Set of dismissed notification IDs
 */
export const getDismissedNotifications = () => {
  try {
    const stored = localStorage.getItem(DISMISSED_NOTIFICATIONS_KEY);
    if (!stored) return new Set();
    
    const parsed = JSON.parse(stored);
    // ensure parsed is already in the correct format(array), if it is use it otherwise use an empty array
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (error) {
    console.error('Error reading dismissed notifications from localStorage:', error);
    return new Set();
  }
};

/**
 * Marks a notification as dismissed
 * @param {Object|string} notification - Notification object or ID string
 * @returns {boolean} Success status
 */
export const dismissNotification = (notification) => {
  try {
    const dismissedSet = getDismissedNotifications();
    const notificationId = typeof notification === 'string' 
      ? notification 
      : getNotificationId(notification);
    
    dismissedSet.add(notificationId);
    
    localStorage.setItem(
      DISMISSED_NOTIFICATIONS_KEY,
      JSON.stringify([...dismissedSet])
    );
    return true;
  } catch (error) {
    console.error('Error dismissing notification:', error);
    return false;
  }
};

/**
 * Checks if a notification has been dismissed
 * @param {Object|string} notification - Notification object or ID string
 * @returns {boolean} True if dismissed, false otherwise
 */
export const isNotificationDismissed = (notification) => {
  const dismissedSet = getDismissedNotifications();
  const notificationId = typeof notification === 'string' 
    ? notification 
    : getNotificationId(notification);
  
  return dismissedSet.has(notificationId);
};

/**
 * Filters out dismissed notifications from an array
 * @param {Array<Object>} notifications - Array of notification objects
 * @returns {Array<Object>} Filtered array without dismissed notifications
 */
export const filterDismissedNotifications = (notifications) => {
  if (!Array.isArray(notifications)) return [];
  
  const dismissedSet = getDismissedNotifications();
  return notifications.filter(notification => {
    const notificationId = getNotificationId(notification);
    return !dismissedSet.has(notificationId);
  });
};

/**
 * Removes a notification from the dismissed list (un-dismiss)
 * @param {Object|string} notification - Notification object or ID string
 * @returns {boolean} Success status
 */
export const undismissNotification = (notification) => {
  try {
    const dismissedSet = getDismissedNotifications();
    const notificationId = typeof notification === 'string' 
      ? notification 
      : getNotificationId(notification);
    
    dismissedSet.delete(notificationId);
    
    localStorage.setItem(
      DISMISSED_NOTIFICATIONS_KEY,
      JSON.stringify([...dismissedSet])
    );
    return true;
  } catch (error) {
    console.error('Error un-dismissing notification:', error);
    return false;
  }
};

/**
 * Clears all dismissed notifications from localStorage
 * Useful for testing or user settings (e.g., "Show all notifications again")
 * @returns {boolean} Success status
 */
export const clearDismissedNotifications = () => {
  try {
    localStorage.removeItem(DISMISSED_NOTIFICATIONS_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing dismissed notifications:', error);
    return false;
  }
};

/**
 * Gets the count of dismissed notifications
 * @returns {number} Number of dismissed notifications
 */
export const getDismissedNotificationsCount = () => {
  return getDismissedNotifications().size;
};
