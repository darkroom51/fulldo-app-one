/**
 * Errors thrown by business logic. They know nothing about HTTP;
 * the error handler middleware decides which status code each one maps to.
 */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}
