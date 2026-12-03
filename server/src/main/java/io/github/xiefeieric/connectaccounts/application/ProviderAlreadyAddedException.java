package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Provider;
import java.util.List;
import java.util.stream.Collectors;

public class ProviderAlreadyAddedException extends RuntimeException {

  public ProviderAlreadyAddedException(List<Provider> alreadyAdded) {
    super("Already in your list: " + names(alreadyAdded) + ".");
  }

  private static String names(List<Provider> providers) {
    return providers.stream().map(Provider::name).collect(Collectors.joining(", "));
  }
}
