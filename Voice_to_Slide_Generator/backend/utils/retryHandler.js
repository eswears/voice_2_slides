/**
 * Retry Handler for API calls with exponential backoff
 * Optimized for OpenAI API rate limits and transient failures
 */

class RetryHandler {
    constructor(options = {}) {
        this.defaultOptions = {
            maxRetries: 3,
            initialDelay: 1000, // 1 second
            maxDelay: 30000,    // 30 seconds
            backoffFactor: 2,   // Exponential backoff
            retryableErrors: [
                'ECONNRESET',
                'ENOTFOUND', 
                'ECONNREFUSED',
                'ETIMEDOUT',
                'rate_limit_exceeded',
                'service_unavailable',
                'internal_server_error'
            ]
        };
        
        this.options = { ...this.defaultOptions, ...options };
    }

    /**
     * Execute function with retry logic
     * @param {Function} fn - Async function to execute
     * @param {Object} options - Retry options for this specific call
     * @returns {Promise} Result of the function
     */
    async execute(fn, options = {}) {
        const config = { ...this.options, ...options };
        let lastError;
        
        for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
            try {
                console.log(`Attempt ${attempt + 1}/${config.maxRetries + 1}`);
                const result = await fn();
                
                if (attempt > 0) {
                    console.log(`Success on attempt ${attempt + 1}`);
                }
                
                return result;
                
            } catch (error) {
                lastError = error;
                
                console.log(`Attempt ${attempt + 1} failed:`, error.message);
                
                // Check if error is retryable
                if (!this.isRetryableError(error)) {
                    console.log('Error is not retryable, stopping attempts');
                    throw error;
                }
                
                // If this was the last attempt, throw the error
                if (attempt === config.maxRetries) {
                    console.log('Max retry attempts reached');
                    throw error;
                }
                
                // Calculate delay for next attempt
                const delay = this.calculateDelay(attempt, config);
                console.log(`Waiting ${delay}ms before retry...`);
                
                await this.sleep(delay);
            }
        }
        
        throw lastError;
    }

    /**
     * Check if an error is retryable
     * @param {Error} error - The error to check
     * @returns {boolean} Whether the error should be retried
     */
    isRetryableError(error) {
        const errorMessage = error.message?.toLowerCase() || '';
        const errorCode = error.code?.toLowerCase() || '';
        const statusCode = error.status || error.statusCode;
        
        // Check for non-retryable patterns first
        const nonRetryablePatterns = [
            'invalid api key',
            'unauthorized',
            'file not found',
            'permission denied',
            'invalid request',
            'bad request'
        ];
        
        const isNonRetryable = nonRetryablePatterns.some(pattern =>
            errorMessage.includes(pattern)
        );
        
        // Non-retryable status codes
        const nonRetryableStatusCodes = [400, 401, 403, 404, 422];
        const isNonRetryableByStatus = nonRetryableStatusCodes.includes(statusCode);
        
        if (isNonRetryable || isNonRetryableByStatus) {
            return false;
        }
        
        // Check for specific retryable error codes/messages
        const isRetryableByMessage = this.options.retryableErrors.some(pattern => 
            errorMessage.includes(pattern.toLowerCase()) || 
            errorCode.includes(pattern.toLowerCase())
        );
        
        // Check for retryable HTTP status codes
        const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
        const isRetryableByStatus = retryableStatusCodes.includes(statusCode);
        
        // OpenAI specific retry logic
        const isOpenAIRetryable = this.isOpenAIRetryableError(error);
        
        // If explicitly retryable, return true
        if (isRetryableByMessage || isRetryableByStatus || isOpenAIRetryable) {
            return true;
        }
        
        // Default to retryable for unknown errors
        return true;
    }

    /**
     * Check if OpenAI specific error is retryable
     * @param {Error} error - The error to check
     * @returns {boolean} Whether the OpenAI error should be retried
     */
    isOpenAIRetryableError(error) {
        const errorMessage = error.message?.toLowerCase() || '';
        
        // OpenAI specific retryable patterns
        const openAIRetryablePatterns = [
            'rate limit exceeded',
            'server is overloaded',
            'that model is currently overloaded',
            'timeout',
            'connection',
            'network',
            'temporary'
        ];
        
        return openAIRetryablePatterns.some(pattern => 
            errorMessage.includes(pattern)
        );
    }

    /**
     * Calculate delay with exponential backoff and jitter
     * @param {number} attempt - Current attempt number (0-based)
     * @param {Object} config - Retry configuration
     * @returns {number} Delay in milliseconds
     */
    calculateDelay(attempt, config) {
        // Exponential backoff: delay = initialDelay * (backoffFactor ^ attempt)
        let delay = config.initialDelay * Math.pow(config.backoffFactor, attempt);
        
        // Cap at maximum delay
        delay = Math.min(delay, config.maxDelay);
        
        // Add jitter (±25% random variation) to avoid thundering herd
        const jitter = delay * 0.25 * (Math.random() - 0.5) * 2;
        delay += jitter;
        
        // Ensure delay doesn't exceed maxDelay even with jitter
        delay = Math.min(delay, config.maxDelay);
        
        return Math.max(Math.round(delay), 100); // Minimum 100ms delay
    }

    /**
     * Sleep for specified milliseconds
     * @param {number} ms - Milliseconds to sleep
     * @returns {Promise} Promise that resolves after delay
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Create a retryable version of an async function
     * @param {Function} fn - Async function to make retryable
     * @param {Object} options - Default retry options for this function
     * @returns {Function} Retryable version of the function
     */
    wrap(fn, options = {}) {
        return (...args) => {
            return this.execute(() => fn(...args), options);
        };
    }

    /**
     * Get current retry configuration
     * @returns {Object} Current options
     */
    getConfig() {
        return { ...this.options };
    }

    /**
     * Update retry configuration
     * @param {Object} newOptions - New options to merge
     */
    updateConfig(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
}

/**
 * Create a circuit breaker pattern for frequently failing operations
 */
class CircuitBreaker {
    constructor(options = {}) {
        this.options = {
            failureThreshold: 5,    // Number of failures before opening circuit
            resetTimeout: 60000,    // Time before attempting reset (1 minute)
            monitoringPeriod: 60000, // Time window for failure counting
            ...options
        };
        
        this.state = 'CLOSED';  // CLOSED, OPEN, HALF_OPEN
        this.failures = [];
        this.lastFailureTime = null;
        this.nextAttemptTime = null;
    }

    /**
     * Execute function with circuit breaker protection
     * @param {Function} fn - Function to execute
     * @returns {Promise} Result or throws circuit breaker error
     */
    async execute(fn) {
        // Check if circuit is open
        if (this.state === 'OPEN') {
            if (Date.now() < this.nextAttemptTime) {
                throw new Error('Circuit breaker is OPEN - service temporarily unavailable');
            }
            
            // Try to transition to half-open
            this.state = 'HALF_OPEN';
            console.log('Circuit breaker transitioning to HALF_OPEN');
        }

        try {
            const result = await fn();
            
            // Success - reset circuit if it was half-open
            if (this.state === 'HALF_OPEN') {
                this.reset();
                console.log('Circuit breaker reset to CLOSED after successful call');
            }
            
            return result;
            
        } catch (error) {
            this.recordFailure();
            
            // Check if we should open the circuit
            if (this.shouldOpenCircuit()) {
                this.open();
                console.log('Circuit breaker opened due to repeated failures');
            }
            
            throw error;
        }
    }

    /**
     * Record a failure
     */
    recordFailure() {
        const now = Date.now();
        this.failures.push(now);
        this.lastFailureTime = now;
        
        // Clean old failures outside monitoring period
        this.failures = this.failures.filter(
            time => now - time <= this.options.monitoringPeriod
        );
    }

    /**
     * Check if circuit should be opened
     * @returns {boolean} Whether to open circuit
     */
    shouldOpenCircuit() {
        return this.failures.length >= this.options.failureThreshold;
    }

    /**
     * Open the circuit
     */
    open() {
        this.state = 'OPEN';
        this.nextAttemptTime = Date.now() + this.options.resetTimeout;
    }

    /**
     * Reset the circuit
     */
    reset() {
        this.state = 'CLOSED';
        this.failures = [];
        this.lastFailureTime = null;
        this.nextAttemptTime = null;
    }

    /**
     * Get current circuit state
     * @returns {Object} Circuit status
     */
    getStatus() {
        return {
            state: this.state,
            failures: this.failures.length,
            lastFailureTime: this.lastFailureTime,
            nextAttemptTime: this.nextAttemptTime
        };
    }
}

module.exports = {
    RetryHandler,
    CircuitBreaker
};