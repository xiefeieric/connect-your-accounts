package io.github.xiefeieric.connectaccounts.application;

/** A change, or a second submit, after the client has submitted. A submit locks the set. */
public class AlreadySubmittedException extends RuntimeException {

  public AlreadySubmittedException() {
    super("Your statements are already submitted and can no longer be changed.");
  }
}
