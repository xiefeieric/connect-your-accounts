package io.github.xiefeieric.connectaccounts.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.xiefeieric.connectaccounts.FixedClockConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The rule the whole screen exists for: an incomplete set must never be accepted, even when the
 * request does not come from the screen. These tests call the API directly, as a client who found
 * a way around the screen would.
 *
 * <p>Nobody may change a set that was accepted, so a submit locks it: after a submit the server
 * refuses every change and a second submit.
 *
 * <p>Today is 3 December 2026. The client starts with Barclays (Uploaded), HSBC (Missing),
 * Vanguard (Outdated) and Fidelity (Uploaded).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FixedClockConfig.class)
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class SubmissionApiTest {

  private static final String ALREADY_SUBMITTED =
      "Your statements are already submitted and can no longer be changed.";

  @Autowired private MockMvc mvc;

  private ApiDriver api;

  @BeforeEach
  void setUp() {
    api = new ApiDriver(mvc);
  }

  @Test
  @DisplayName("an incomplete set is rejected, the response names what is wrong, nothing is recorded")
  void rejectsAnIncompleteSet() throws Exception {
    api.submit()
        .andExpect(status().isUnprocessableContent())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.detail", containsString("2 providers")))
        .andExpect(jsonPath("$.blocking[*].providerId", contains("hsbc", "vanguard")))
        .andExpect(jsonPath("$.blocking[*].providerName", contains("HSBC", "Vanguard")))
        .andExpect(jsonPath("$.blocking[*].status", contains("MISSING", "OUTDATED")));

    api.overview().andExpect(jsonPath("$.submittedAt").isEmpty());
  }

  @Test
  @DisplayName("a complete set is accepted and the time of the submit is recorded")
  void acceptsACompleteSet() throws Exception {
    api.uploadStatement("hsbc", "hsbc_november.pdf", "2026-11-28");
    api.uploadStatement("vanguard", "vanguard_november.pdf", "2026-11-30");

    api.submit()
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.submittedAt").value(FixedClockConfig.NOW));

    api.overview()
        .andExpect(jsonPath("$.readiness.canSubmit").value(true))
        .andExpect(jsonPath("$.submittedAt").value(FixedClockConfig.NOW));
  }

  @Test
  @DisplayName("one Outdated statement is enough to reject the submit")
  void rejectsWhenOnlyOneProviderIsOutdated() throws Exception {
    api.uploadStatement("hsbc", "hsbc_november.pdf", "2026-11-28");

    api.submit()
        .andExpect(status().isUnprocessableContent())
        .andExpect(jsonPath("$.blocking[*].providerId", contains("vanguard")))
        .andExpect(jsonPath("$.blocking[*].status", contains("OUTDATED")));
  }

  @Test
  @DisplayName("a client with no providers cannot submit")
  void rejectsAnEmptySet() throws Exception {
    api.removeProvider("barclays");
    api.removeProvider("hsbc");
    api.removeProvider("vanguard");
    api.removeProvider("fidelity");

    api.submit()
        .andExpect(status().isUnprocessableContent())
        .andExpect(jsonPath("$.detail", containsString("Add at least one provider")));

    api.overview().andExpect(jsonPath("$.submittedAt").isEmpty());
  }

  @Test
  @DisplayName("after a submit, an upload is refused and the statement stays as it was")
  void refusesAnUploadAfterASubmit() throws Exception {
    submitACompleteSet();

    api.uploadStatement("barclays", "barclays_2025.pdf", "2025-01-01")
        .andExpect(status().isConflict())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.detail").value(ALREADY_SUBMITTED));

    api.overview()
        .andExpect(jsonPath("$.accounts[0].statement.fileName").value("barclays_statement.pdf"))
        .andExpect(jsonPath("$.readiness.canSubmit").value(true));
  }

  @Test
  @DisplayName("after a submit, a provider cannot be added")
  void refusesAnAddAfterASubmit() throws Exception {
    submitACompleteSet();

    api.addProviders("monzo")
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.detail").value(ALREADY_SUBMITTED));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("after a submit, a provider cannot be removed")
  void refusesARemoveAfterASubmit() throws Exception {
    submitACompleteSet();

    api.removeProvider("fidelity")
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.detail").value(ALREADY_SUBMITTED));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("a second submit is refused, and the set stays submitted")
  void refusesASecondSubmit() throws Exception {
    submitACompleteSet();

    api.submit()
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.detail").value(ALREADY_SUBMITTED));

    api.overview().andExpect(jsonPath("$.submittedAt").value(FixedClockConfig.NOW));
  }

  private void submitACompleteSet() throws Exception {
    api.uploadStatement("hsbc", "hsbc_november.pdf", "2026-11-28");
    api.uploadStatement("vanguard", "vanguard_november.pdf", "2026-11-30");
    api.submit().andExpect(status().isCreated());
  }
}
