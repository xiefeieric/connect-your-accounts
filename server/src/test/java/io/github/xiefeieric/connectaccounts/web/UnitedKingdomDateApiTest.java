package io.github.xiefeieric.connectaccounts.web;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * "Today" is the date in the United Kingdom, wherever the server runs.
 *
 * <p>The clock here stands at 23:30 UTC on 30 June 2026. The United Kingdom is one hour ahead of
 * UTC in summer, so there it is already 00:30 on 1 July.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class UnitedKingdomDateApiTest {

  @TestConfiguration
  static class HalfPastMidnightInTheUnitedKingdom {

    @Bean
    @Primary
    Clock clockThatStillSays30JuneInUtc() {
      return Clock.fixed(Instant.parse("2026-06-30T23:30:00Z"), ZoneOffset.UTC);
    }
  }

  @Autowired private MockMvc mvc;

  private ApiDriver api;

  @BeforeEach
  void setUp() {
    api = new ApiDriver(mvc);
  }

  @Test
  @DisplayName("a statement dated today in the United Kingdom is accepted, not called a future date")
  void acceptsAStatementDatedTodayInTheUnitedKingdom() throws Exception {
    api.uploadStatement("hsbc", "hsbc_july.pdf", "2026-07-01")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("UPLOADED"));
  }

  @Test
  @DisplayName("the starting statements are dated back from the United Kingdom date")
  void datesTheStartingStatementsFromTheUnitedKingdomDate() throws Exception {
    // Barclays starts with a statement dated 20 days before today: 1 July minus 20 days.
    api.overview()
        .andExpect(jsonPath("$.accounts[0].statement.statementDate").value("2026-06-11"));
  }
}
