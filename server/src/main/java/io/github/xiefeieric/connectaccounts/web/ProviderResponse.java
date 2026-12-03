package io.github.xiefeieric.connectaccounts.web;

import io.github.xiefeieric.connectaccounts.domain.Provider;

public record ProviderResponse(String id, String name) {

  public static ProviderResponse from(Provider provider) {
    return new ProviderResponse(provider.id(), provider.name());
  }
}
