package io.github.xiefeieric.connectaccounts.infrastructure;

import io.github.xiefeieric.connectaccounts.application.AccountRepository;
import io.github.xiefeieric.connectaccounts.application.BusinessDate;
import io.github.xiefeieric.connectaccounts.application.ProviderCatalogue;
import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class InfrastructureConfig {

  /** The source of the current instant. {@link BusinessDate} turns an instant into "today". */
  @Bean
  Clock clock() {
    return Clock.systemUTC();
  }

  @Bean
  ProviderCatalogue providerCatalogue() {
    return new InMemoryProviderCatalogue(SeedData.KNOWN_PROVIDERS);
  }

  @Bean
  AccountRepository accountRepository(Clock clock) {
    return new InMemoryAccountRepository(SeedData.startingAccounts(BusinessDate.today(clock)));
  }
}
