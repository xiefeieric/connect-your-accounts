package io.github.xiefeieric.connectaccounts.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ReadinessTest {

  private static final LocalDate TODAY = LocalDate.of(2026, 12, 3);
  private static final Statement RECENT = new Statement("recent.pdf", TODAY.minusDays(10));
  private static final Statement OLD = new Statement("old.pdf", TODAY.minusMonths(5));

  private static final Account BARCLAYS_UPLOADED = account("barclays", "Barclays", RECENT);
  private static final Account HSBC_MISSING = account("hsbc", "HSBC", null);
  private static final Account VANGUARD_OUTDATED = account("vanguard", "Vanguard", OLD);
  private static final Account FIDELITY_UPLOADED = account("fidelity", "Fidelity", RECENT);

  @Test
  @DisplayName("the client can submit when every provider is Uploaded")
  void allUploaded_canSubmit() {
    Readiness readiness = Readiness.of(List.of(BARCLAYS_UPLOADED, FIDELITY_UPLOADED), TODAY);

    assertThat(readiness.canSubmit()).isTrue();
    assertThat(readiness.ready()).isEqualTo(2);
    assertThat(readiness.total()).isEqualTo(2);
    assertThat(readiness.blocking()).isEmpty();
  }

  @Test
  @DisplayName("Missing and Outdated providers block the submit and are named in order")
  void missingOrOutdated_blocksSubmit() {
    Readiness readiness =
        Readiness.of(
            List.of(BARCLAYS_UPLOADED, HSBC_MISSING, VANGUARD_OUTDATED, FIDELITY_UPLOADED), TODAY);

    assertThat(readiness.canSubmit()).isFalse();
    assertThat(readiness.ready()).isEqualTo(2);
    assertThat(readiness.total()).isEqualTo(4);
    assertThat(readiness.blocking())
        .containsExactly(
            new Readiness.Blocker(HSBC_MISSING.provider(), StatementStatus.MISSING),
            new Readiness.Blocker(VANGUARD_OUTDATED.provider(), StatementStatus.OUTDATED));
  }

  @Test
  @DisplayName("a client with no providers cannot submit")
  void noProviders_cannotSubmit() {
    Readiness readiness = Readiness.of(List.of(), TODAY);

    assertThat(readiness.canSubmit()).isFalse();
    assertThat(readiness.total()).isZero();
    assertThat(readiness.blocking()).isEmpty();
  }

  @Test
  @DisplayName("a statement that was Uploaded becomes a blocker once it is more than 3 months old")
  void readinessChangesWithTheDate() {
    List<Account> accounts = List.of(BARCLAYS_UPLOADED);

    assertThat(Readiness.of(accounts, TODAY).canSubmit()).isTrue();
    assertThat(Readiness.of(accounts, TODAY.plusMonths(4)).canSubmit()).isFalse();
  }

  private static Account account(String id, String name, Statement statement) {
    return new Account(new Provider(id, name), statement);
  }
}
