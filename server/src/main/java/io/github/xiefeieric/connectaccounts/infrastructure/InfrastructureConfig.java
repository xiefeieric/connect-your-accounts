package io.github.xiefeieric.connectaccounts.infrastructure;

import io.github.xiefeieric.connectaccounts.application.AccountRepository;
import io.github.xiefeieric.connectaccounts.application.ProviderCatalogue;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class InfrastructureConfig {

  /** "Today" for a statement's age is the date in the United Kingdom. */
  private static final ZoneId BUSINESS_ZONE = ZoneId.of("Europe/London");

  @Bean
  Clock clock() {
    return Clock.system(BUSINESS_ZONE);
  }

  @Bean
  ProviderCatalogue providerCatalogue() {
    return new InMemoryProviderCatalogue(SeedData.KNOWN_PROVIDERS);
  }

  @Bean
  AccountRepository accountRepository(Clock clock) {
    return new InMemoryAccountRepository(SeedData.startingAccounts(LocalDate.now(clock)));
  }
}
