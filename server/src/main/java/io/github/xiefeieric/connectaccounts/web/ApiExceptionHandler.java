package io.github.xiefeieric.connectaccounts.web;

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
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns an error raised while Spring handles a request into a problem detail (RFC 9457): a JSON
 * body with {@code status}, {@code title} and a {@code detail} sentence that the screen can show to
 * the client.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler(NotFoundException.class)
  ProblemDetail handleNotFound(NotFoundException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
  }

  @ExceptionHandler(ProviderAlreadyAddedException.class)
  ProblemDetail handleAlreadyAdded(ProviderAlreadyAddedException ex) {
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
