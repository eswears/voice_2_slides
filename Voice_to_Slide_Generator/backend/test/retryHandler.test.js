/**
 * Unit Tests for RetryHandler and CircuitBreaker
 * Tests error handling, retry logic, and circuit breaker patterns
 */

const { RetryHandler, CircuitBreaker } = require('../utils/retryHandler');

describe('RetryHandler', () => {
    let retryHandler;

    beforeEach(() => {
        retryHandler = new RetryHandler();
    });

    describe('Constructor', () => {
        test('should initialize with default options', () => {
            const config = retryHandler.getConfig();
            
            expect(config.maxRetries).toBe(3);
            expect(config.initialDelay).toBe(1000);
            expect(config.maxDelay).toBe(30000);
            expect(config.backoffFactor).toBe(2);
            expect(Array.isArray(config.retryableErrors)).toBe(true);
        });

        test('should accept custom options', () => {
            const customHandler = new RetryHandler({
                maxRetries: 5,
                initialDelay: 2000,
                maxDelay: 60000
            });
            
            const config = customHandler.getConfig();
            expect(config.maxRetries).toBe(5);
            expect(config.initialDelay).toBe(2000);
            expect(config.maxDelay).toBe(60000);
        });
    });

    describe('execute', () => {
        test('should execute function successfully on first try', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');
            
            const result = await retryHandler.execute(mockFn);
            
            expect(result).toBe('success');
            expect(mockFn).toHaveBeenCalledTimes(1);
        });

        test('should retry on retryable errors', async () => {
            const mockFn = jest.fn()
                .mockRejectedValueOnce(new Error('rate_limit_exceeded'))
                .mockRejectedValueOnce(new Error('timeout'))
                .mockResolvedValue('success');
            
            const result = await retryHandler.execute(mockFn);
            
            expect(result).toBe('success');
            expect(mockFn).toHaveBeenCalledTimes(3);
        });

        test('should not retry on non-retryable errors', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('invalid api key'));
            
            await expect(retryHandler.execute(mockFn)).rejects.toThrow('invalid api key');
            expect(mockFn).toHaveBeenCalledTimes(1);
        });

        test('should throw error after max retries exceeded', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('rate_limit_exceeded'));
            
            await expect(retryHandler.execute(mockFn)).rejects.toThrow('rate_limit_exceeded');
            expect(mockFn).toHaveBeenCalledTimes(4); // Initial + 3 retries
        });

        test('should apply exponential backoff delay', async () => {
            const delays = [];
            const originalSleep = retryHandler.sleep;
            retryHandler.sleep = jest.fn().mockImplementation((ms) => {
                delays.push(ms);
                return Promise.resolve();
            });
            
            const mockFn = jest.fn()
                .mockRejectedValueOnce(new Error('timeout'))
                .mockRejectedValueOnce(new Error('timeout'))
                .mockResolvedValue('success');
            
            await retryHandler.execute(mockFn);
            
            expect(delays.length).toBe(2);
            expect(delays[1]).toBeGreaterThan(delays[0]); // Exponential increase
            
            retryHandler.sleep = originalSleep;
        });

        test('should respect maximum delay', async () => {
            const shortDelayHandler = new RetryHandler({
                maxRetries: 10,
                initialDelay: 1000,
                maxDelay: 5000
            });
            
            const delays = [];
            shortDelayHandler.sleep = jest.fn().mockImplementation((ms) => {
                delays.push(ms);
                return Promise.resolve();
            });
            
            const mockFn = jest.fn()
                .mockRejectedValue(new Error('timeout'));
            
            try {
                await shortDelayHandler.execute(mockFn);
            } catch (error) {
                // Expected to fail after retries
            }
            
            // Check that no delay exceeds maxDelay
            delays.forEach(delay => {
                expect(delay).toBeLessThanOrEqual(5000);
            });
        });
    });

    describe('isRetryableError', () => {
        test('should identify retryable errors', () => {
            const retryableErrors = [
                new Error('ECONNRESET'),
                new Error('rate_limit_exceeded'),
                new Error('service_unavailable'),
                new Error('timeout occurred'),
                { status: 429 }, // Rate limit status
                { status: 503 }, // Service unavailable
                { statusCode: 500 } // Internal server error
            ];
            
            retryableErrors.forEach(error => {
                expect(retryHandler.isRetryableError(error)).toBe(true);
            });
        });

        test('should identify non-retryable errors', () => {
            const nonRetryableErrors = [
                new Error('invalid api key'),
                new Error('unauthorized'),
                new Error('file not found'),
                { status: 401 }, // Unauthorized
                { status: 403 }, // Forbidden
                { statusCode: 404 } // Not found
            ];
            
            nonRetryableErrors.forEach(error => {
                expect(retryHandler.isRetryableError(error)).toBe(false);
            });
        });

        test('should handle OpenAI specific errors', () => {
            const openAIRetryableErrors = [
                new Error('rate limit exceeded'),
                new Error('server is overloaded'),
                new Error('that model is currently overloaded')
            ];
            
            openAIRetryableErrors.forEach(error => {
                expect(retryHandler.isRetryableError(error)).toBe(true);
            });
        });

        test('should default to retryable for unknown errors', () => {
            const unknownError = new Error('some unknown error');
            expect(retryHandler.isRetryableError(unknownError)).toBe(true);
        });
    });

    describe('calculateDelay', () => {
        test('should calculate exponential backoff', () => {
            const config = { initialDelay: 1000, backoffFactor: 2, maxDelay: 30000 };
            
            const delay1 = retryHandler.calculateDelay(0, config);
            const delay2 = retryHandler.calculateDelay(1, config);
            const delay3 = retryHandler.calculateDelay(2, config);
            
            expect(delay1).toBeGreaterThanOrEqual(750); // ~1000 with jitter
            expect(delay1).toBeLessThanOrEqual(1250);
            expect(delay2).toBeGreaterThan(delay1);
            expect(delay3).toBeGreaterThan(delay2);
        });

        test('should respect maximum delay', () => {
            const config = { initialDelay: 1000, backoffFactor: 2, maxDelay: 5000 };
            
            const largeAttemptDelay = retryHandler.calculateDelay(10, config);
            
            expect(largeAttemptDelay).toBeLessThanOrEqual(5000);
        });

        test('should have minimum delay', () => {
            const config = { initialDelay: 50, backoffFactor: 1, maxDelay: 1000 };
            
            const minDelay = retryHandler.calculateDelay(0, config);
            
            expect(minDelay).toBeGreaterThanOrEqual(100); // Minimum 100ms
        });
    });

    describe('wrap', () => {
        test('should create retryable version of function', async () => {
            const originalFn = jest.fn()
                .mockRejectedValueOnce(new Error('timeout'))
                .mockResolvedValue('success');
            
            const retryableFn = retryHandler.wrap(originalFn);
            const result = await retryableFn('arg1', 'arg2');
            
            expect(result).toBe('success');
            expect(originalFn).toHaveBeenCalledTimes(2);
            expect(originalFn).toHaveBeenCalledWith('arg1', 'arg2');
        });

        test('should use custom options for wrapped function', async () => {
            const originalFn = jest.fn().mockRejectedValue(new Error('timeout'));
            
            const retryableFn = retryHandler.wrap(originalFn, { maxRetries: 1 });
            
            try {
                await retryableFn();
            } catch (error) {
                // Expected to fail
            }
            
            expect(originalFn).toHaveBeenCalledTimes(2); // Original + 1 retry
        });
    });

    describe('sleep', () => {
        test('should resolve after specified time', async () => {
            const startTime = Date.now();
            await retryHandler.sleep(100);
            const endTime = Date.now();
            
            expect(endTime - startTime).toBeGreaterThanOrEqual(90); // Allow for timing variance
        });
    });

    describe('updateConfig', () => {
        test('should update configuration', () => {
            retryHandler.updateConfig({ maxRetries: 5, customOption: 'test' });
            const config = retryHandler.getConfig();
            
            expect(config.maxRetries).toBe(5);
            expect(config.customOption).toBe('test');
            expect(config.initialDelay).toBe(1000); // Should preserve existing
        });
    });
});

describe('CircuitBreaker', () => {
    let circuitBreaker;

    beforeEach(() => {
        circuitBreaker = new CircuitBreaker();
    });

    describe('Constructor', () => {
        test('should initialize with default options', () => {
            const status = circuitBreaker.getStatus();
            
            expect(status.state).toBe('CLOSED');
            expect(status.failures).toBe(0);
        });

        test('should accept custom options', () => {
            const customBreaker = new CircuitBreaker({
                failureThreshold: 3,
                resetTimeout: 30000
            });
            
            expect(customBreaker.options.failureThreshold).toBe(3);
            expect(customBreaker.options.resetTimeout).toBe(30000);
        });
    });

    describe('execute', () => {
        test('should execute function successfully when closed', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');
            
            const result = await circuitBreaker.execute(mockFn);
            
            expect(result).toBe('success');
            expect(mockFn).toHaveBeenCalledTimes(1);
        });

        test('should record failures and open circuit', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('service error'));
            const failureThreshold = circuitBreaker.options.failureThreshold;
            
            // Execute enough failures to open circuit
            for (let i = 0; i < failureThreshold; i++) {
                try {
                    await circuitBreaker.execute(mockFn);
                } catch (error) {
                    // Expected to fail
                }
            }
            
            const status = circuitBreaker.getStatus();
            expect(status.state).toBe('OPEN');
            expect(status.failures).toBe(failureThreshold);
        });

        test('should reject calls when circuit is open', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('service error'));
            
            // Open the circuit
            circuitBreaker.state = 'OPEN';
            circuitBreaker.nextAttemptTime = Date.now() + 60000; // 1 minute in future
            
            await expect(circuitBreaker.execute(mockFn))
                .rejects.toThrow('Circuit breaker is OPEN');
            
            expect(mockFn).not.toHaveBeenCalled();
        });

        test('should transition to half-open after timeout', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');
            
            // Set circuit to open but with past timeout
            circuitBreaker.state = 'OPEN';
            circuitBreaker.nextAttemptTime = Date.now() - 1000; // 1 second ago
            
            const result = await circuitBreaker.execute(mockFn);
            
            expect(result).toBe('success');
            expect(circuitBreaker.state).toBe('CLOSED'); // Should reset to closed
            expect(mockFn).toHaveBeenCalledTimes(1);
        });

        test('should reset circuit on successful call from half-open', async () => {
            const mockFn = jest.fn().mockResolvedValue('success');
            
            circuitBreaker.state = 'HALF_OPEN';
            
            const result = await circuitBreaker.execute(mockFn);
            
            expect(result).toBe('success');
            expect(circuitBreaker.state).toBe('CLOSED');
            expect(circuitBreaker.failures.length).toBe(0);
        });
    });

    describe('recordFailure', () => {
        test('should record failure timestamps', () => {
            const initialFailures = circuitBreaker.failures.length;
            
            circuitBreaker.recordFailure();
            
            expect(circuitBreaker.failures.length).toBe(initialFailures + 1);
            expect(circuitBreaker.lastFailureTime).toBeDefined();
        });

        test('should clean old failures outside monitoring period', () => {
            const oldTime = Date.now() - circuitBreaker.options.monitoringPeriod - 1000;
            circuitBreaker.failures = [oldTime];
            
            circuitBreaker.recordFailure();
            
            // Old failure should be removed, new one added
            expect(circuitBreaker.failures.length).toBe(1);
            expect(circuitBreaker.failures[0]).toBeGreaterThan(oldTime);
        });
    });

    describe('shouldOpenCircuit', () => {
        test('should return true when threshold reached', () => {
            const threshold = circuitBreaker.options.failureThreshold;
            circuitBreaker.failures = new Array(threshold).fill(Date.now());
            
            expect(circuitBreaker.shouldOpenCircuit()).toBe(true);
        });

        test('should return false when below threshold', () => {
            const threshold = circuitBreaker.options.failureThreshold;
            circuitBreaker.failures = new Array(threshold - 1).fill(Date.now());
            
            expect(circuitBreaker.shouldOpenCircuit()).toBe(false);
        });
    });

    describe('open', () => {
        test('should set state to open and calculate next attempt time', () => {
            const beforeTime = Date.now();
            
            circuitBreaker.open();
            
            expect(circuitBreaker.state).toBe('OPEN');
            expect(circuitBreaker.nextAttemptTime).toBeGreaterThan(beforeTime);
        });
    });

    describe('reset', () => {
        test('should reset circuit to initial state', () => {
            // Set circuit to open with failures
            circuitBreaker.state = 'OPEN';
            circuitBreaker.failures = [Date.now(), Date.now()];
            circuitBreaker.lastFailureTime = Date.now();
            circuitBreaker.nextAttemptTime = Date.now() + 60000;
            
            circuitBreaker.reset();
            
            expect(circuitBreaker.state).toBe('CLOSED');
            expect(circuitBreaker.failures).toEqual([]);
            expect(circuitBreaker.lastFailureTime).toBeNull();
            expect(circuitBreaker.nextAttemptTime).toBeNull();
        });
    });

    describe('getStatus', () => {
        test('should return current circuit status', () => {
            circuitBreaker.state = 'OPEN';
            circuitBreaker.failures = [Date.now()];
            circuitBreaker.lastFailureTime = Date.now();
            
            const status = circuitBreaker.getStatus();
            
            expect(status.state).toBe('OPEN');
            expect(status.failures).toBe(1);
            expect(status.lastFailureTime).toBeDefined();
        });
    });

    describe('Integration with RetryHandler', () => {
        test('should work together for robust error handling', async () => {
            const retryHandler = new RetryHandler({ 
                maxRetries: 2, // Increase retries to handle 3 total calls
                initialDelay: 10,
                maxDelay: 50
            });
            const circuitBreaker = new CircuitBreaker({ 
                failureThreshold: 5,
                resetTimeout: 100
            });
            
            let callCount = 0;
            const mockFn = jest.fn().mockImplementation(async () => {
                callCount++;
                if (callCount < 3) {
                    throw new Error('service temporarily unavailable');
                }
                return 'success';
            });
            
            // Wrap the function with retry handler
            const retryableFn = () => retryHandler.execute(mockFn);
            
            // First call should succeed after retries
            const result = await circuitBreaker.execute(retryableFn);
            expect(result).toBe('success');
            
            // Circuit should still be closed
            expect(circuitBreaker.getStatus().state).toBe('CLOSED');
            expect(mockFn).toHaveBeenCalledTimes(3); // Initial + 2 retries = success on 3rd call
        });
    });
});