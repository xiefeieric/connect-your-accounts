package io.github.xiefeieric.connectaccounts.infrastructure;

import io.github.xiefeieric.connectaccounts.application.ProviderCatalogue;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

public class InMemoryProviderCatalogue implements ProviderCatalogue {

  private final List<Provider> providersByName;

  public InMemoryProviderCatalogue(List<Provider> providers) {
    this.providersByName =
        providers.stream()
            .sorted(Comparator.comparing(Provider::name, String.CASE_INSENSITIVE_ORDER))
            .toList();
  }

  @Override
  public List<Provider> findAll() {
    return providersByName;
  }

  @Override
  public Optional<Provider> findById(String providerId) {
    return providersByName.stream().filter(provider -> provider.id().equals(providerId)).findFirst();
  }
}
