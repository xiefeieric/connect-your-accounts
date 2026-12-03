package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Readiness;

/** The client tried to submit a set that is not complete. Carries what is still wrong. */
public class IncompleteSubmissionException extends RuntimeException {

  private final transient Readiness readiness;

  public IncompleteSubmissionException(Readiness readiness) {
    super(describe(readiness));
    this.readiness = readiness;
  }

  public Readiness readiness() {
    return readiness;
  }

  private static String describe(Readiness readiness) {
    if (readiness.total() == 0) {
      return "Add at least one provider before you submit.";
    }
    int blocking = readiness.blocking().size();
    return blocking == 1
        ? "You cannot submit yet: 1 provider still needs a recent statement."
        : "You cannot submit yet: " + blocking + " providers still need a recent statement.";
  }
}
