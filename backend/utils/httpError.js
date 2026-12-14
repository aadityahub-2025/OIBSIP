export class HttpError extends Error {
  constructor(status, message, code = "REQUEST_ERROR", { expose = false } = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.expose = expose;
  }
}

export function createHttpError(status, message, code, options) {
  return new HttpError(status, message, code, options);
}
