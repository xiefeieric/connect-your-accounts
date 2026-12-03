package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Provider;
import java.util.List;
import java.util.Optional;

/** The known providers: the full set a client could hold money with. */
public interface ProviderCatalogue {

  /** Every known provider, ordered by name. */
  List<Provider> findAll();

  Optional<Provider> findById(String providerId);
}
