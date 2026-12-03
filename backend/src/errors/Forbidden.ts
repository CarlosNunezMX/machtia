import { HttpError } from "./shared/Error";

export default class ForbiddenError extends HttpError {
  constructor(message = "Forbidden") {
    super(403, message);
  }
}
