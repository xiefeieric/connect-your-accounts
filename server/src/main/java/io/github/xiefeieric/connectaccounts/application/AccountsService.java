package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.domain.Readiness;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** The use cases of the "Connect your accounts" screen. */
@Service
public class AccountsService {

  private final ProviderCatalogue catalogue;
  private final AccountRepository accounts;
  private final Clock clock;

  public AccountsService(ProviderCatalogue catalogue, AccountRepository accounts, Clock clock) {
    this.catalogue = catalogue;
    this.accounts = accounts;
    this.clock = clock;
  }

  public AccountsOverview overview() {
    List<Account> clientAccounts = accounts.findAll();
    LocalDate today = today();
    List<AccountSnapshot> snapshots =
        clientAccounts.stream().map(account -> AccountSnapshot.of(account, today)).toList();
    return new AccountsOverview(
        snapshots, Readiness.of(clientAccounts, today), accounts.findSubmittedAt().orElse(null));
  }

  public List<Provider> knownProviders() {
    return catalogue.findAll();
  }

  /** The known providers that the client has not added yet. */
  public List<Provider> availableProviders() {
    Set<String> addedIds =
        accounts.findAll().stream()
            .map(account -> account.provider().id())
            .collect(Collectors.toSet());
    return catalogue.findAll().stream()
        .filter(provider -> !addedIds.contains(provider.id()))
        .toList();
  }

  private LocalDate today() {
    return LocalDate.now(clock);
  }
}
