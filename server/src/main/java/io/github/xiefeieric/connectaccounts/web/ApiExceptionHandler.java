package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.application.AlreadySubmittedException;
import io.github.xiefeieric.connectaccounts.application.IncompleteSubmissionException;
import io.github.xiefeieric.connectaccounts.application.InvalidStatementException;
import io.github.xiefeieric.connectaccounts.application.NotFoundException;
import io.github.xiefeieric.connectaccounts.application.ProviderAlreadyAddedException;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns an error raised while Spring handles a request into a problem detail (RFC 9457): a JSON
 * body with {@code status}, {@code title} and {@code detail}.
 *
 * <p>For every error that the screen can cause, {@code detail} is a sentence that the screen can
 * show to the client. For a request that the screen cannot send (an unknown URL, a query value of
 * the wrong type), {@code detail} is Spring's own short text.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  private static final String UNREADABLE_REQUEST =
      "We could not read that request. Check what you entered and try again.";

  @ExceptionHandler(NotFoundException.class)
  ProblemDetail handleNotFound(NotFoundException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
  }

  @ExceptionHandler(ProviderAlreadyAddedException.class)
  ProblemDetail handleAlreadyAdded(ProviderAlreadyAddedException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
  }

  @ExceptionHandler(AlreadySubmittedException.class)
  ProblemDetail handleAlreadySubmitted(AlreadySubmittedException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
  }

  @ExceptionHandler(InvalidStatementException.class)
  ProblemDetail handleInvalidStatement(InvalidStatementException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
  }

  /** An incomplete set: say so, and list the providers that are still Missing or Outdated. */
  @ExceptionHandler(IncompleteSubmissionException.class)
  ProblemDetail handleIncompleteSubmission(IncompleteSubmissionException ex) {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, ex.getMessage());
    problem.setProperty("blocking", ReadinessResponse.blockers(ex.readiness()));
    return problem;
  }

  @ExceptionHandler(Exception.class)
  ProblemDetail handleUnexpected(Exception ex) {
    log.error("Unexpected error while handling a request", ex);
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong on our side. Please try again.");
  }

  /**
   * A body that is not JSON, or a value that cannot be read: for example a date with a year of five
   * digits, which a browser's date field accepts. Spring's own text is "Failed to read request".
   */
  @Override
  protected ResponseEntity<Object> handleHttpMessageNotReadable(
      HttpMessageNotReadableException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, UNREADABLE_REQUEST);
    return handleExceptionInternal(ex, problem, headers, status, request);
  }

  /** A request body that fails validation: put the validation messages into {@code detail}. */
  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    String messages =
        ex.getBindingResult().getAllErrors().stream()
            .map(DefaultMessageSourceResolvable::getDefaultMessage)
            .collect(Collectors.joining(" "));
    ex.getBody().setDetail(messages);
    return super.handleMethodArgumentNotValid(ex, headers, status, request);
  }
}
