package io.github.xiefeieric.connectaccounts.application;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.infrastructure.InMemoryAccountRepository;
import io.github.xiefeieric.connectaccounts.infrastructure.InMemoryProviderCatalogue;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Two requests at the same time. A read must show the list as it was before a change or as it is
 * after the change, never half of the change.
 */
class AccountsServiceConsistencyTest {

  private static final Clock CLOCK =
      Clock.fixed(Instant.parse("2026-12-03T10:00:00Z"), ZoneOffset.UTC);
  private static final List<Provider> KNOWN_PROVIDERS =
      List.of(new Provider("monzo", "Monzo"), new Provider("nest", "Nest Pensions"));

  /** Much longer than a read takes when nothing makes it wait. */
  private static final Duration HEAD_START = Duration.ofMillis(300);

  private static final Duration LONG_ENOUGH_TO_FINISH = Duration.ofSeconds(5);

  private final ExecutorService secondRequest = Executors.newSingleThreadExecutor();

  @AfterEach
  void stopTheSecondRequest() {
    secondRequest.shutdownNow();
  }

  @Test
  @DisplayName("a read that arrives while two providers are being added sees both, not one")
  void aReadNeverSeesHalfOfAnAdd() throws Exception {
    RepositoryWithAReadInTheMiddle repository = new RepositoryWithAReadInTheMiddle();
    AccountsService service =
        new AccountsService(new InMemoryProviderCatalogue(KNOWN_PROVIDERS), repository, CLOCK);
    repository.service = service;

    service.addProviders(List.of("monzo", "nest"));

    AccountsOverview seenByTheRead =
        repository.read.get(LONG_ENOUGH_TO_FINISH.toMillis(), TimeUnit.MILLISECONDS);
    assertThat(seenByTheRead.accounts())
        .extracting(snapshot -> snapshot.account().provider().id())
        .containsExactly("monzo", "nest");
  }

  /** Starts a second request that reads the list right after the first of several saves. */
  private final class RepositoryWithAReadInTheMiddle extends InMemoryAccountRepository {

    private AccountsService service;
    private Future<AccountsOverview> read;

    RepositoryWithAReadInTheMiddle() {
      super(List.of());
    }

    @Override
    public void save(Account account) {
      super.save(account);
      if (read == null) {
        read = secondRequest.submit(service::overview);
        letItRunFor(HEAD_START, read);
      }
    }
  }

  /** Waits for the task, but no longer than the given time. */
  private static void letItRunFor(Duration time, Future<?> task) {
    try {
      task.get(time.toMillis(), TimeUnit.MILLISECONDS);
    } catch (TimeoutException stillWaiting) {
      // Correct behaviour: the read waits until the add has finished.
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException("Interrupted while the second request was reading", e);
    } catch (ExecutionException e) {
      throw new IllegalStateException("The second request failed", e);
    }
  }
}
