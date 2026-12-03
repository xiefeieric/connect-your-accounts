package io.github.xiefeieric.connectaccounts.infrastructure;

import io.github.xiefeieric.connectaccounts.application.AccountRepository;
import io.github.xiefeieric.connectaccounts.domain.Account;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Keeps the one client's accounts in memory. A restart puts the starting accounts back.
 *
 * <p>Each method is synchronized, so one call never sees another call half done. A use case that
 * needs several calls to agree with each other holds its own lock: see {@code AccountsService}.
 */
public class InMemoryAccountRepository implements AccountRepository {

  private final Map<String, Account> accountsByProviderId = new LinkedHashMap<>();
  private Instant submittedAt;

  public InMemoryAccountRepository(List<Account> startingAccounts) {
    startingAccounts.forEach(this::save);
  }

  @Override
  public synchronized List<Account> findAll() {
    return List.copyOf(accountsByProviderId.values());
  }

  @Override
  public synchronized Optional<Account> findByProviderId(String providerId) {
    return Optional.ofNullable(accountsByProviderId.get(providerId));
  }

  @Override
  public synchronized void save(Account account) {
    accountsByProviderId.put(account.provider().id(), account);
  }

  @Override
  public synchronized void deleteByProviderId(String providerId) {
    accountsByProviderId.remove(providerId);
  }

  @Override
  public synchronized Optional<Instant> findSubmittedAt() {
    return Optional.ofNullable(submittedAt);
  }

  @Override
  public synchronized void saveSubmittedAt(Instant submittedAt) {
    this.submittedAt = submittedAt;
  }
}
