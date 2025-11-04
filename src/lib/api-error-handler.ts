import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  timestamp: number;
  requestId?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: {
    requestId: string;
    timestamp: number;
    version: string;
  };
}

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: any;

  constructor(
    message: string,
    code: string = 'INTERNAL_ERROR',
    statusCode: number = 500,
    isOperational: boolean = true,
    details?: any
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, true, details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTHENTICATION_ERROR', 401, true);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 'AUTHORIZATION_ERROR', 403, true);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 'NOT_FOUND', 404, true);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409, true);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 'RATE_LIMIT_EXCEEDED', 429, true);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'DATABASE_ERROR', 500, true, details);
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message: string, details?: any) {
    super(`${service} service error: ${message}`, 'EXTERNAL_SERVICE_ERROR', 502, true, details);
  }
}

export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function createApiResponse<T>(
  data: T,
  requestId?: string
): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      requestId: requestId || generateRequestId(),
      timestamp: Date.now(),
      version: '1.0.0',
    },
  };
}

export function createErrorResponse(
  error: AppError | Error,
  requestId?: string
): ApiResponse {
  const apiError: ApiError = {
    code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
    message: error.message,
    details: error instanceof AppError ? error.details : undefined,
    timestamp: Date.now(),
    requestId: requestId || generateRequestId(),
  };

  return {
    success: false,
    error: apiError,
    meta: {
      requestId: apiError.requestId!,
      timestamp: apiError.timestamp,
      version: '1.0.0',
    },
  };
}

export function handleApiError(
  error: unknown,
  requestId?: string
): NextResponse {
  let appError: AppError;

  if (error instanceof AppError) {
    appError = error;
  } else if (error instanceof ZodError) {
    appError = new ValidationError('Validation failed', {
      issues: error.issues,
    });
  } else if (error instanceof Error) {
    // Log unexpected errors
    console.error('Unexpected error:', error);
    appError = new AppError(
      process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : error.message,
      'INTERNAL_ERROR',
      500,
      false
    );
  } else {
    console.error('Unknown error type:', error);
    appError = new AppError(
      'An unknown error occurred',
      'UNKNOWN_ERROR',
      500,
      false
    );
  }

  const response = createErrorResponse(appError, requestId);

  // Log operational errors in development
  if (process.env.NODE_ENV === 'development' && appError.isOperational) {
    console.warn('API Error:', {
      code: appError.code,
      message: appError.message,
      statusCode: appError.statusCode,
      details: appError.details,
    });
  }

  // Log non-operational errors always
  if (!appError.isOperational) {
    console.error('Critical API Error:', {
      code: appError.code,
      message: appError.message,
      statusCode: appError.statusCode,
      stack: appError.stack,
    });
  }

  return NextResponse.json(response, { 
    status: appError.statusCode,
    headers: {
      'X-Request-ID': response.meta!.requestId,
      'X-Error-Code': appError.code,
    },
  });
}

export function withErrorHandler<T extends any[], R>(
  handler: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R> => {
    const requestId = generateRequestId();
    
    try {
      return await handler(...args);
    } catch (error) {
      throw error; // Re-throw to be handled by the route handler
    }
  };
}

export function validateGuestAccess(isGuestUser: boolean, operation: string) {
  if (isGuestUser) {
    throw new AuthorizationError(
      `Operation '${operation}' is not available in guest mode. Please sign up for full access.`
    );
  }
}

export function validateAuthentication(userId?: string | null) {
  if (!userId) {
    throw new AuthenticationError('Authentication required to access this resource');
  }
}

export function validateOwnership(resourceUserId: string, currentUserId: string) {
  if (resourceUserId !== currentUserId) {
    throw new AuthorizationError('You do not have permission to access this resource');
  }
}

// Retry mechanism for external services
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      const waitTime = delay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  throw new ExternalServiceError(
    'Retry',
    `Operation failed after ${maxRetries} attempts: ${lastError!.message}`,
    { attempts: maxRetries, lastError: lastError!.message }
  );
}

// Circuit breaker pattern for external services
class CircuitBreaker {
  private failures: number = 0;
  private lastFailureTime: number = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private threshold: number = 5,
    private timeout: number = 60000 // 1 minute
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new ExternalServiceError(
          'CircuitBreaker',
          'Service is currently unavailable (circuit breaker open)'
        );
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}

export const circuitBreaker = new CircuitBreaker();

// Health check utilities
export interface HealthCheck {
  service: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  responseTime?: number;
  error?: string;
  timestamp: number;
}

export async function checkServiceHealth(
  serviceName: string,
  healthCheckFn: () => Promise<void>
): Promise<HealthCheck> {
  const startTime = Date.now();
  
  try {
    await healthCheckFn();
    return {
      service: serviceName,
      status: 'healthy',
      responseTime: Date.now() - startTime,
      timestamp: Date.now(),
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      service: serviceName,
      status: responseTime > 5000 ? 'degraded' : 'unhealthy',
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: Date.now(),
    };
  }
}