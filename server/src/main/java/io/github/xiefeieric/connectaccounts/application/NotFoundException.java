package io.github.xiefeieric.connectaccounts.application;

public class NotFoundException extends RuntimeException {

  private NotFoundException(String message) {
    super(message);
  }

  static NotFoundException unknownProvider(String providerId) {
    return new NotFoundException("Unknown provider: " + providerId + ".");
  }

  static NotFoundException notInTheClientsList(String providerId) {
    return new NotFoundException("The provider '" + providerId + "' is not in your list.");
  }
}
