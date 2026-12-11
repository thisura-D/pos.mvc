/** A rule was broken (out of stock, duplicate code, ...). The message is shown to the user as-is. */
export class BusinessError extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
    this.name = 'BusinessError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
