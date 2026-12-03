package io.github.xiefeieric.connectaccounts.web;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.xiefeieric.connectaccounts.application.AccountRepository;
import io.github.xiefeieric.connectaccounts.domain.Account;
import io.github.xiefeieric.connectaccounts.infrastructure.InMemoryAccountRepository;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** An error that nobody planned for must not tell the client what broke. */
@SpringBootTest
@AutoConfigureMockMvc
class UnexpectedErrorApiTest {

  private static final String INTERNAL_DETAIL = "Connection to accounts-db.internal:5432 refused";

  @TestConfiguration
  static class StorageThatFails {

    @Bean
    @Primary
    AccountRepository failingRepository() {
      return new InMemoryAccountRepository(List.of()) {
        @Override
        public List<Account> findAll() {
          throw new IllegalStateException(INTERNAL_DETAIL);
        }
      };
    }
  }

  @Autowired private MockMvc mvc;

  @Test
  @DisplayName("an unexpected error answers 500 with a general message and no internal detail")
  void hidesTheInternalDetail() throws Exception {
    mvc.perform(get("/api/accounts"))
        .andExpect(status().isInternalServerError())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(
            jsonPath("$.detail").value("Something went wrong on our side. Please try again."))
        .andExpect(content().string(not(containsString("accounts-db.internal"))))
        .andExpect(content().string(not(containsString("IllegalStateException"))));
  }
}
