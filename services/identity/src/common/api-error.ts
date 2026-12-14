import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

export const ApiErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  FIXTURE_AUTH_DISABLED: 'FIXTURE_AUTH_DISABLED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  SESSION_AUDIENCE_MISMATCH: 'SESSION_AUDIENCE_MISMATCH',
  PLATFORM_ROLE_REQUIRED: 'PLATFORM_ROLE_REQUIRED',
  INSTITUTION_ACCESS_DENIED: 'INSTITUTION_ACCESS_DENIED',
  INSTITUTION_SCOPE_REQUIRED: 'INSTITUTION_SCOPE_REQUIRED',
  MEMBERSHIP_SUSPENDED: 'MEMBERSHIP_SUSPENDED',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  INSTITUTION_SLUG_CONFLICT: 'INSTITUTION_SLUG_CONFLICT',
  INSTITUTION_SUSPENDED: 'INSTITUTION_SUSPENDED',
  ROLE_ALREADY_ASSIGNED: 'ROLE_ALREADY_ASSIGNED',
  DUPLICATE_PENDING_REQUEST: 'DUPLICATE_PENDING_REQUEST',
  REQUEST_NOT_PENDING: 'REQUEST_NOT_PENDING',
  LAST_SYSTEM_ADMIN_GUARD: 'LAST_SYSTEM_ADMIN_GUARD',
  LAST_INSTITUTION_ADMIN_GUARD: 'LAST_INSTITUTION_ADMIN_GUARD',
  ACCOUNT_PROVISIONING_DETAILS_REQUIRED: 'ACCOUNT_PROVISIONING_DETAILS_REQUIRED',
  NOT_FOUND: 'NOT_FOUND',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
} as const;

export type ApiErrorCodeValue =
  (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

export interface ApiErrorBody {
  error: {
    code: ApiErrorCodeValue;
    message: string;
    details?: Record<string, unknown>;
  };
}

export class ApiHttpException extends HttpException {
  constructor(
    public readonly code: ApiErrorCodeValue,
    message: string,
    status: HttpStatus,
    public readonly details?: Record<string, unknown>,
  ) {
    const body: ApiErrorBody = {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    };
    super(body, status);
  }
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof ApiHttpException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code =
        status === HttpStatus.NOT_FOUND
          ? ApiErrorCode.NOT_FOUND
          : status === HttpStatus.UNAUTHORIZED
            ? ApiErrorCode.UNAUTHENTICATED
            : status === HttpStatus.BAD_REQUEST
              ? ApiErrorCode.VALIDATION_ERROR
              : ApiErrorCode.INTERNAL_SERVER_ERROR;

      response.status(status).json({
        error: {
          code,
          message: exception.message,
        },
      } satisfies ApiErrorBody);
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: ApiErrorCode.INTERNAL_SERVER_ERROR,
        message: 'An unexpected error occurred.',
      },
    } satisfies ApiErrorBody);
  }
}
