package io.github.xiefeieric.connectaccounts.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.xiefeieric.connectaccounts.FixedClockConfig;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Requests that the web app never sends. The server must reject each one with a 400 problem detail
 * and change nothing.
 *
 * <p>Today is 3 December 2026. The client starts with four providers, and HSBC is Missing.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FixedClockConfig.class)
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class RequestValidationApiTest {

  private static final int LONGEST_FILE_NAME = 255;
  private static final int LONGEST_PROVIDER_ID = 64;
  private static final int MOST_PROVIDERS_IN_ONE_REQUEST = 50;

  @Autowired private MockMvc mvc;

  private ApiDriver api;

  @BeforeEach
  void setUp() {
    api = new ApiDriver(mvc);
  }

  @ParameterizedTest(name = "upload with {0}")
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          no body                    | ''
          malformed JSON             | {
          no fields                  | {}
          no statement date          | {"fileName": "hsbc.pdf"}
          a null statement date      | {"fileName": "hsbc.pdf", "statementDate": null}
          a date that does not exist | {"fileName": "hsbc.pdf", "statementDate": "2026-02-30"}
          a date in another format   | {"fileName": "hsbc.pdf", "statementDate": "28/11/2026"}
          a null file name           | {"fileName": null, "statementDate": "2026-11-28"}
          """)
  @DisplayName("a bad upload body is rejected and the provider stays Missing")
  void rejectsABadUploadBody(String description, String body) throws Exception {
    api.uploadStatementWithBody("hsbc", body)
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));

    api.overview().andExpect(jsonPath("$.accounts[1].status").value("MISSING"));
  }

  // A browser's date field accepts a year with five digits, so a client can send that one by a
  // slip of the finger. The screen shows `detail` as it is.
  @ParameterizedTest(name = "upload with {0}")
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          no body                    | ''
          malformed JSON             | {
          a date that does not exist | {"fileName": "hsbc.pdf", "statementDate": "2026-02-30"}
          a date in another format   | {"fileName": "hsbc.pdf", "statementDate": "28/11/2026"}
          a year with five digits    | {"fileName": "hsbc.pdf", "statementDate": "20261-01-01"}
          """)
  @DisplayName("a body that cannot be read gets a sentence for the client, not the framework's text")
  void explainsABodyThatCannotBeRead(String description, String body) throws Exception {
    api.uploadStatementWithBody("hsbc", body)
        .andExpect(status().isBadRequest())
        .andExpect(
            jsonPath("$.detail")
                .value("We could not read that request. Check what you entered and try again."));
  }

  @ParameterizedTest(name = "add with {0}")
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          no body             | ''
          malformed JSON      | {"providerIds": [
          no fields           | {}
          a null list         | {"providerIds": null}
          an empty list       | {"providerIds": []}
          a blank provider id | {"providerIds": ["monzo", " "]}
          a null provider id  | {"providerIds": ["monzo", null]}
          """)
  @DisplayName("a bad add body is rejected and nothing is added")
  void rejectsABadAddBody(String description, String body) throws Exception {
    api.addProvidersWithBody(body)
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(4)));
  }

  @Test
  @DisplayName("a provider id that is too long is rejected and is not sent back in the message")
  void rejectsAProviderIdThatIsTooLong() throws Exception {
    String tooLong = "x".repeat(LONGEST_PROVIDER_ID + 1);

    api.addProviders(tooLong)
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("A provider id is too long")))
        .andExpect(jsonPath("$.detail", not(containsString(tooLong))));
  }

  @Test
  @DisplayName("too many providers in one request is rejected")
  void rejectsTooManyProvidersInOneRequest() throws Exception {
    String[] tooMany =
        IntStream.rangeClosed(1, MOST_PROVIDERS_IN_ONE_REQUEST + 1)
            .mapToObj(number -> "provider-" + number)
            .toArray(String[]::new);

    api.addProviders(tooMany)
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("Choose at most 50 providers")));
  }

  @Test
  @DisplayName("the same provider twice in one request is added once")
  void addsARepeatedProviderOnce() throws Exception {
    api.addProviders("monzo", "monzo")
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$[*].providerId", contains("monzo")));

    api.overview().andExpect(jsonPath("$.accounts", hasSize(5)));
  }

  @Test
  @DisplayName("the longest file name allowed is accepted")
  void acceptsTheLongestFileName() throws Exception {
    api.uploadStatement("hsbc", "a".repeat(LONGEST_FILE_NAME), "2026-11-28")
        .andExpect(status().isOk());
  }

  @Test
  @DisplayName("a file name one character longer than allowed is rejected")
  void rejectsAFileNameThatIsTooLong() throws Exception {
    api.uploadStatement("hsbc", "a".repeat(LONGEST_FILE_NAME + 1), "2026-11-28")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail", containsString("The file name is too long")));
  }

  @Test
  @DisplayName("a file name is stored as the client typed it, without the spaces around it")
  void storesTheFileNameAsTyped() throws Exception {
    // The server does not change markup characters. The screen must show the name as text.
    api.uploadStatementWithBody(
            "hsbc",
            """
            {"fileName": "  Relevé <b>\\"final\\"</b> & co.pdf  ", "statementDate": "2026-11-28"}
            """)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.statement.fileName").value("Relevé <b>\"final\"</b> & co.pdf"));
  }
}
