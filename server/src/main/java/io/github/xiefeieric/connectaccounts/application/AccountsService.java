package io.github.xiefeieric.connectaccounts.application;

import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.domain.Readiness;
import io.github.xiefeieric.connectaccounts.domain.Statement;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * The use cases of the "Connect your accounts" screen.
 *
 * <p>Every change is "check, then write", and a read takes more than one call to the repository.
 * The methods that touch the client's accounts are synchronized, so one request finishes before
 * the next one starts: a change cannot interleave with another change, and a read never sees half
 * of a change. With a database, a transaction and a unique constraint would do this job.
 *
 * <p>A submit locks the set. After it, every change and a second submit are refused, so nobody can
 * change a set that was accepted. Time still passes: a statement in a submitted set becomes
 * Outdated on its day, and a read then shows it so.
 */
@Service
public class AccountsService {

  private static final LocalDate EARLIEST_STATEMENT_DATE = LocalDate.of(1900, 1, 1);

  private final ProviderCatalogue catalogue;
  private final AccountRepository accounts;
  private final Clock clock;

  public AccountsService(ProviderCatalogue catalogue, AccountRepository accounts, Clock clock) {
    this.catalogue = catalogue;
    this.accounts = accounts;
    this.clock = clock;
  }

  public synchronized AccountsOverview overview() {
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
  public synchronized List<Provider> availableProviders() {
    Set<String> addedIds =
        accounts.findAll().stream()
            .map(account -> account.provider().id())
            .collect(Collectors.toSet());
    return catalogue.findAll().stream()
        .filter(provider -> !addedIds.contains(provider.id()))
        .toList();
  }

  /**
   * Adds several providers at once, each without a statement. If any provider is unknown or
   * already added, none is added.
   */
  public synchronized List<AccountSnapshot> addProviders(List<String> providerIds) {
    requireNotSubmitted();
    List<Provider> providers = providerIds.stream().distinct().map(this::knownProvider).toList();
    List<Provider> alreadyAdded =
        providers.stream()
            .filter(provider -> accounts.findByProviderId(provider.id()).isPresent())
            .toList();
    if (!alreadyAdded.isEmpty()) {
      throw new ProviderAlreadyAddedException(alreadyAdded);
    }

    List<Account> added = providers.stream().map(Account::withoutStatement).toList();
    added.forEach(accounts::save);
    LocalDate today = today();
    return added.stream().map(account -> AccountSnapshot.of(account, today)).toList();
  }

  public synchronized void removeProvider(String providerId) {
    requireNotSubmitted();
    Account account = clientAccount(providerId);
    accounts.deleteByProviderId(account.provider().id());
  }

  /**
   * Stores the statement for a provider, replacing any earlier one. A statement that is more than
   * 3 months old is stored too: the provider is then Outdated, and the client can see why.
   *
   * <p>A date in the future or before 1900 cannot be the date of a real statement. The lower limit
   * also keeps every stored date in the four-digit-year form that the web app reads.
   */
  public synchronized AccountSnapshot uploadStatement(
      String providerId, String fileName, LocalDate statementDate) {
    requireNotSubmitted();
    Account account = clientAccount(providerId);
    LocalDate today = today();
    if (statementDate.isAfter(today)) {
      throw new InvalidStatementException("The statement date cannot be in the future.");
    }
    if (statementDate.isBefore(EARLIEST_STATEMENT_DATE)) {
      throw new InvalidStatementException("The statement date cannot be before 1 January 1900.");
    }

    Account updated = account.withStatement(new Statement(fileName.strip(), statementDate));
    accounts.save(updated);
    return AccountSnapshot.of(updated, today);
  }

  /**
   * Accepts the client's set only when it is complete. This check does not rely on the screen: it
   * runs the same readiness rule that the screen shows, on the server, at the moment of the submit.
   *
   * @return the time of the submit
   * @throws IncompleteSubmissionException when a provider is Missing or Outdated, or there is none
   * @throws AlreadySubmittedException when the client has submitted before
   */
  public synchronized Instant submit() {
    requireNotSubmitted();
    Readiness readiness = Readiness.of(accounts.findAll(), today());
    if (!readiness.canSubmit()) {
      throw new IncompleteSubmissionException(readiness);
    }

    Instant submittedAt = clock.instant();
    accounts.saveSubmittedAt(submittedAt);
    return submittedAt;
  }

  private void requireNotSubmitted() {
    if (accounts.findSubmittedAt().isPresent()) {
      throw new AlreadySubmittedException();
    }
  }

  private Provider knownProvider(String providerId) {
    return catalogue
        .findById(providerId)
        .orElseThrow(() -> NotFoundException.unknownProvider(providerId));
  }

  private Account clientAccount(String providerId) {
    return accounts
        .findByProviderId(providerId)
        .orElseThrow(() -> NotFoundException.notInTheClientsList(providerId));
  }

  private LocalDate today() {
    return BusinessDate.today(clock);
  }
}
