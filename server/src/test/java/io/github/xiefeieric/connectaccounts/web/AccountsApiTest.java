package io.github.xiefeieric.connectaccounts.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.xiefeieric.connectaccounts.FixedClockConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Starts the whole application and sends it requests through MockMvc, which calls Spring directly
 * without a network port. Only the clock is replaced: today is 3 December 2026 (see {@link
 * FixedClockConfig}). The seed data gives the client four providers: Barclays (Uploaded), HSBC
 * (Missing), Vanguard (Outdated) and Fidelity (Uploaded).
 *
 * <p>The data lives in memory, so every test gets a fresh application context.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FixedClockConfig.class)
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class AccountsApiTest {

  @Autowired private MockMvc mvc;

  private ApiDriver api;

  @BeforeEach
  void setUp() {
    api = new ApiDriver(mvc);
  }

  @Test
  @DisplayName("GET /api/accounts returns each provider with its status, and the readiness")
  void listsAccountsWithStatusAndReadiness() throws Exception {
    api.overview()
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
    api.availableProviders()
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(16)))
        .andExpect(jsonPath("$[*].id", hasItem("monzo")))
        .andExpect(jsonPath("$[*].id", not(hasItem("barclays"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("hsbc"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("vanguard"))))
        .andExpect(jsonPath("$[*].id", not(hasItem("fidelity"))));
  }

  @Test
  @DisplayName("adding several providers at once puts each in the list as Missing")
  void addsSeveralProvidersAtOnce() throws Exception {
    api.addProviders("monzo", "nest")
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$[*].providerId", contains("monzo", "nest")))
        .andExpect(jsonPath("$[*].status", contains("MISSING", "MISSING")));

    api.overview()
        .andExpect(
            jsonPath(
                "$.accounts[*].providerId",
                contains("barclays", "hsbc", "vanguard", "fidelity", "monzo", "nest")))
        .andExpect(jsonPath("$.readiness.total").value(6));
    api.availableProviders().andExpect(jsonPath("$[*].id", not(hasItem("monzo"))));
  }

  @Test
  @DisplayName("adding a provider the client already has is rejected, and nothing is added")
  void rejectsAProviderThatIsAlreadyAdded() throws Exception {
    api.addProviders("monzo", "barclays")
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.detail", containsString("Barclays")));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("adding a provider that is not a known provider is rejected")
  void rejectsAnUnknownProvider() throws Exception {
    api.addProviders("not-a-provider")
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.detail", containsString("not-a-provider")));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("adding with an empty list of providers is rejected")
  void rejectsAnEmptyListOfProviders() throws Exception {
    api.addProviders()
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("Choose at least one provider")));
  }

  @Test
  @DisplayName("removing a provider takes it out of the list and makes it available again")
  void removesAProvider() throws Exception {
    api.removeProvider("hsbc").andExpect(status().isNoContent());

    api.overview()
        .andExpect(jsonPath("$.accounts[*].providerId", contains("barclays", "vanguard", "fidelity")))
        .andExpect(jsonPath("$.readiness.blocking[*].providerId", contains("vanguard")));
    api.availableProviders().andExpect(jsonPath("$[*].id", hasItem("hsbc")));
  }

  @Test
  @DisplayName("removing a provider the client has not added is rejected")
  void rejectsRemovingAProviderThatIsNotAdded() throws Exception {
    api.removeProvider("monzo")
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.detail", containsString("monzo")));
  }

  @Test
  @DisplayName("uploading a recent statement turns a Missing provider into Uploaded")
  void uploadsAStatement() throws Exception {
    api.uploadStatement("hsbc", "hsbc_november.pdf", "2026-11-28")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.providerId").value("hsbc"))
        .andExpect(jsonPath("$.status").value("UPLOADED"))
        .andExpect(jsonPath("$.statement.fileName").value("hsbc_november.pdf"))
        .andExpect(jsonPath("$.statement.statementDate").value("2026-11-28"));

    api.overview()
        .andExpect(jsonPath("$.accounts[1].status").value("UPLOADED"))
        .andExpect(jsonPath("$.readiness.ready").value(3));
  }

  @Test
  @DisplayName("uploading again replaces the statement: an Outdated provider becomes Uploaded")
  void replacesAnOutdatedStatement() throws Exception {
    api.uploadStatement("vanguard", "vanguard_new.pdf", "2026-12-01")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("UPLOADED"));

    api.overview()
        .andExpect(jsonPath("$.accounts[2].statement.fileName").value("vanguard_new.pdf"))
        .andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("a statement more than 3 months old is accepted, and the provider is Outdated")
  void acceptsAnOldStatementAsOutdated() throws Exception {
    api.uploadStatement("hsbc", "hsbc_june.pdf", "2026-06-30")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("OUTDATED"));
  }

  @Test
  @DisplayName("a statement dated today is accepted")
  void acceptsAStatementDatedToday() throws Exception {
    api.uploadStatement("hsbc", "hsbc_today.pdf", "2026-12-03")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("UPLOADED"));
  }

  @Test
  @DisplayName("a statement dated in the future is rejected, and the provider stays Missing")
  void rejectsAStatementDatedInTheFuture() throws Exception {
    api.uploadStatement("hsbc", "hsbc_tomorrow.pdf", "2026-12-04")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("future")));

    api.overview().andExpect(jsonPath("$.accounts[1].status").value("MISSING"));
  }

  // A date before year 0 is written as "-0001-01-01". If the server stored one, the web app could
  // not read the client's accounts again.
  @ParameterizedTest(name = "a statement dated {0}")
  @ValueSource(strings = {"1899-12-31", "0000-01-01", "-0001-01-01"})
  @DisplayName("a statement dated before 1900 is rejected, and the provider stays Missing")
  void rejectsAStatementDatedBefore1900(String statementDate) throws Exception {
    api.uploadStatement("hsbc", "hsbc_old.pdf", statementDate)
        .andExpect(status().isBadRequest())
        .andExpect(
            jsonPath("$.detail").value("The statement date cannot be before 1 January 1900."));

    api.overview().andExpect(jsonPath("$.accounts[1].status").value("MISSING"));
  }

  @Test
  @DisplayName("a statement dated 1 January 1900 is accepted, and the provider is Outdated")
  void acceptsAStatementDatedOnTheEarliestDay() throws Exception {
    api.uploadStatement("hsbc", "hsbc_1900.pdf", "1900-01-01")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("OUTDATED"));
  }

  @Test
  @DisplayName("a statement without a file name is rejected")
  void rejectsAStatementWithoutAFileName() throws Exception {
    api.uploadStatement("hsbc", "  ", "2026-11-28")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("Enter a file name")));
  }

  @Test
  @DisplayName("uploading for a provider the client has not added is rejected")
  void rejectsAStatementForAProviderThatIsNotAdded() throws Exception {
    api.uploadStatement("monzo", "monzo.pdf", "2026-11-28")
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.detail", containsString("monzo")));
  }
}
