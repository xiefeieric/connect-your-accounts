package io.github.xiefeieric.connectaccounts.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.xiefeieric.connectaccounts.FixedClockConfig;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Drives the real application through HTTP. The seed data gives the client four providers:
 * Barclays (Uploaded), HSBC (Missing), Vanguard (Outdated) and Fidelity (Uploaded).
 *
 * <p>The data lives in memory, so every test gets a fresh application context.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FixedClockConfig.class)
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class AccountsApiTest {

  @Autowired private MockMvc mvc;

  @Test
  @DisplayName("GET /api/accounts returns each provider with its status, and the readiness")
  void listsAccountsWithStatusAndReadiness() throws Exception {
    mvc.perform(get("/api/accounts"))
        .andExpect(status().isOk())
        .andExpect(
            jsonPath("$.accounts[*].providerId", contains("barclays", "hsbc", "vanguard", "fidelity")))
        .andExpect(
            jsonPath("$.accounts[*].status", contains("UPLOADED", "MISSING", "OUTDATED", "UPLOADED")))
        .andExpect(jsonPath("$.accounts[0].providerName").value("Barclays"))
        .andExpect(jsonPath("$.accounts[0].statement.fileName").value("barclays_statement.pdf"))
        .andExpect(jsonPath("$.accounts[0].statement.statementDate").value("2026-11-13"))
        .andExpect(jsonPath("$.accounts[1].statement").isEmpty())
        .andExpect(jsonPath("$.readiness.ready").value(2))
        .andExpect(jsonPath("$.readiness.total").value(4))
        .andExpect(jsonPath("$.readiness.canSubmit").value(false))
        .andExpect(jsonPath("$.readiness.blocking[*].providerId", contains("hsbc", "vanguard")))
        .andExpect(jsonPath("$.readiness.blocking[*].status", contains("MISSING", "OUTDATED")))
        .andExpect(jsonPath("$.submittedAt").isEmpty());
  }

  @Test
  @DisplayName("GET /api/providers lists every known provider")
  void listsKnownProviders() throws Exception {
    mvc.perform(get("/api/providers"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(20)))
        .andExpect(jsonPath("$[*].id", hasItem("barclays")))
        .andExpect(jsonPath("$[?(@.id == 'monzo')].name", contains("Monzo")));
  }

  @Test
  @DisplayName("GET /api/providers?available=true leaves out the providers the client has added")
  void availableProvidersLeaveOutAddedOnes() throws Exception {
    mvc.perform(get("/api/providers").param("available", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(16)))
        .andExpect(jsonPath("$[*].id", hasItem("monzo")))
        .andExpect(jsonPath("$[*].id", not(hasItem("barclays"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("hsbc"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("vanguard"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("fidelity"))));
  }
}
