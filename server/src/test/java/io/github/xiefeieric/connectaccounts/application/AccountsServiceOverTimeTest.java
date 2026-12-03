package io.github.xiefeieric.connectaccounts.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.infrastructure.InMemoryAccountRepository;
import io.github.xiefeieric.connectaccounts.infrastructure.InMemoryProviderCatalogue;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Time passes between two requests. Each test has one store of accounts and two services that
 * share it: one whose clock says 3 December 2026, and one whose clock says a later time.
 */
class AccountsServiceOverTimeTest {

  private static final Instant THIRD_OF_DECEMBER = Instant.parse("2026-12-03T10:00:00Z");
  private static final Instant AN_HOUR_LATER = Instant.parse("2026-12-03T11:00:00Z");
  private static final Instant IN_MARCH = Instant.parse("2027-03-15T10:00:00Z");
  private static final List<Provider> KNOWN_PROVIDERS = List.of(new Provider("monzo", "Monzo"));

  private final AccountRepository accounts = new InMemoryAccountRepository(List.of());
  private final AccountsService onThirdOfDecember = serviceAt(THIRD_OF_DECEMBER);

  @Test
  @DisplayName("a statement that counted when it was uploaded blocks the submit once it is too old")
  void anUploadedStatementBecomesOutdated() {
    addMonzoWithAStatementFromNovember();
    assertThat(onThirdOfDecember.overview().readiness().canSubmit()).isTrue();
    AccountsService inMarch = serviceAt(IN_MARCH);

    assertThat(inMarch.overview().readiness().canSubmit()).isFalse();
    assertThatThrownBy(inMarch::submit).isInstanceOf(IncompleteSubmissionException.class);
    assertThat(inMarch.overview().submittedAt()).isNull();
  }

  @Test
  @DisplayName("a second submit at a later time is refused, and the time of the first submit stays")
  void aSecondSubmitDoesNotReplaceTheFirst() {
    addMonzoWithAStatementFromNovember();
    Instant firstSubmit = onThirdOfDecember.submit();
    AccountsService anHourLater = serviceAt(AN_HOUR_LATER);

    assertThatThrownBy(anHourLater::submit).isInstanceOf(AlreadySubmittedException.class);
    assertThat(anHourLater.overview().submittedAt()).isEqualTo(firstSubmit);
  }

  private void addMonzoWithAStatementFromNovember() {
    onThirdOfDecember.addProviders(List.of("monzo"));
    onThirdOfDecember.uploadStatement("monzo", "monzo_november.pdf", LocalDate.of(2026, 11, 28));
  }

  private AccountsService serviceAt(Instant now) {
    return new AccountsService(
        new InMemoryProviderCatalogue(KNOWN_PROVIDERS), accounts, Clock.fixed(now, ZoneOffset.UTC));
  }
}
