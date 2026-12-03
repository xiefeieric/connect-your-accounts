package io.github.xiefeieric.connectaccounts.infrastructure;

import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.domain.Provider;
import io.github.xiefeieric.connectaccounts.domain.Statement;
import java.time.LocalDate;
import java.util.List;

/** Mock data to work against: the known providers, and the accounts the client starts with. */
final class SeedData {

  private static final Provider BARCLAYS = new Provider("barclays", "Barclays");
  private static final Provider HSBC = new Provider("hsbc", "HSBC");
  private static final Provider VANGUARD = new Provider("vanguard", "Vanguard");
  private static final Provider FIDELITY = new Provider("fidelity", "Fidelity");

  static final List<Provider> KNOWN_PROVIDERS =
      List.of(
          BARCLAYS,
          HSBC,
          VANGUARD,
          FIDELITY,
          new Provider("aj-bell", "AJ Bell"),
          new Provider("aviva", "Aviva"),
          new Provider("hargreaves-lansdown", "Hargreaves Lansdown"),
          new Provider("interactive-investor", "interactive investor"),
          new Provider("legal-and-general", "Legal & General"),
          new Provider("lloyds", "Lloyds Bank"),
          new Provider("monzo", "Monzo"),
          new Provider("nationwide", "Nationwide"),
          new Provider("natwest", "NatWest"),
          new Provider("nest", "Nest Pensions"),
          new Provider("pensionbee", "PensionBee"),
          new Provider("royal-london", "Royal London"),
          new Provider("santander", "Santander"),
          new Provider("scottish-widows", "Scottish Widows"),
          new Provider("standard-life", "Standard Life"),
          new Provider("starling", "Starling Bank"));

  private SeedData() {}

  /**
   * The accounts the client starts with: Uploaded, Missing, Outdated, Uploaded.
   *
   * <p>The statement dates are relative to today. A fixed date would be recent now and Outdated
   * three months later.
   */
  static List<Account> startingAccounts(LocalDate today) {
    return List.of(
        new Account(BARCLAYS, new Statement("barclays_statement.pdf", today.minusDays(20))),
        Account.withoutStatement(HSBC),
        new Account(VANGUARD, new Statement("vanguard_statement.pdf", today.minusMonths(5))),
        new Account(FIDELITY, new Statement("fidelity_statement.pdf", today.minusMonths(2))));
  }
}
