/**
 * Navigation throttling utility to prevent browser throttling errors
 * Fixes: "Throttling navigation to prevent the browser from hanging"
 */

class NavigationThrottle {
  constructor() {
    this.lastNavigationTime = 0;
    this.navigationQueue = [];
    this.isProcessing = false;
    this.MIN_NAVIGATION_INTERVAL = 100; // Minimum 100ms between navigations
  }

  /**
   * Throttled navigation function
   * @param {Function} navigationFn - The navigation function to call
   * @param {number} delay - Optional delay in milliseconds
   */
  async navigate(navigationFn, delay = 0) {
    const now = Date.now();
    const timeSinceLastNavigation = now - this.lastNavigationTime;
    
    // If enough time has passed, navigate immediately
    if (timeSinceLastNavigation >= this.MIN_NAVIGATION_INTERVAL) {
      this.lastNavigationTime = now;
      setTimeout(() => {
        navigationFn();
      }, delay);
    } else {
      // Queue the navigation
      this.navigationQueue.push({ fn: navigationFn, delay });
      this.processQueue();
    }
  }

  /**
   * Process the navigation queue
   */
  async processQueue() {
    if (this.isProcessing || this.navigationQueue.length === 0) {
      return;
    }

    this.isProcessing = true;
    
    while (this.navigationQueue.length > 0) {
      const { fn, delay } = this.navigationQueue.shift();
      const now = Date.now();
      const timeSinceLastNavigation = now - this.lastNavigationTime;
      
      if (timeSinceLastNavigation >= this.MIN_NAVIGATION_INTERVAL) {
        this.lastNavigationTime = now;
        setTimeout(() => {
          fn();
        }, delay);
      } else {
        // Put it back in the queue and wait
        this.navigationQueue.unshift({ fn, delay });
        await new Promise(resolve => setTimeout(resolve, this.MIN_NAVIGATION_INTERVAL - timeSinceLastNavigation));
      }
    }
    
    this.isProcessing = false;
  }

  /**
   * Clear the navigation queue
   */
  clearQueue() {
    this.navigationQueue = [];
    this.isProcessing = false;
  }
}

// Create a singleton instance
const navigationThrottle = new NavigationThrottle();

export default navigationThrottle;
