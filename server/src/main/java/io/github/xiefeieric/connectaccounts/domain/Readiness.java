package io.github.xiefeieric.connectaccounts.domain;

import java.time.LocalDate;
import java.util.List;

/**
 * The answer to "am I ready to submit?" for the client's accounts on a given day.
 *
 * @param ready how many providers are Uploaded
 * @param total how many providers the client has added
 * @param blocking the providers that are Missing or Outdated, in the client's order
 */
public record Readiness(int ready, int total, List<Blocker> blocking) {

  /** A provider that stops the client from submitting, and why. */
  public record Blocker(Provider provider, StatementStatus status) {}

  public static Readiness of(List<Account> accounts, LocalDate today) {
    List<Blocker> blocking =
        accounts.stream()
            .map(account -> new Blocker(account.provider(), account.statusOn(today)))
            .filter(blocker -> blocker.status() != StatementStatus.UPLOADED)
            .toList();
    int total = accounts.size();
    return new Readiness(total - blocking.size(), total, blocking);
  }

  /** An empty set is not a complete set: the client needs at least one provider. */
  public boolean canSubmit() {
    return total > 0 && blocking.isEmpty();
  }
}
