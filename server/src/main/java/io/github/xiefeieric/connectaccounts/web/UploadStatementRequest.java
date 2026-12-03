package io.github.xiefeieric.connectaccounts.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** There is no real file handling: an upload is a file name and the date of the statement. */
public record UploadStatementRequest(
    @NotBlank(message = "Enter a file name.")
        @Size(max = MAX_FILE_NAME_LENGTH, message = "The file name is too long.")
        String fileName,
    @NotNull(message = "Enter the statement date.") LocalDate statementDate) {

  static final int MAX_FILE_NAME_LENGTH = 255;
}
