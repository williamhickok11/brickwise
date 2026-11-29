package com.brickwise.service;

import com.brickwise.config.BrickwiseProperties;
import com.brickwise.error.ApiException;
import com.brickwise.model.TimeEntry;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Append-only local IRS backup for REPS time entries (JSON Lines).
 *
 * <p><b>C# analogy:</b> Like writing an immutable audit log file with
 * {@code File.AppendAllText} after a successful SQL insert — never rewrite the file.
 * Failures are surfaced so a silent backup miss cannot go unnoticed.
 */
@Service
public class RepsLocalBackupService {
    private static final Logger log = LoggerFactory.getLogger(RepsLocalBackupService.class);

    private final Path logPath;
    private final ObjectMapper objectMapper;
    private final Object lock = new Object();

    public RepsLocalBackupService(BrickwiseProperties props, ObjectMapper objectMapper) {
        this.logPath = Path.of(props.getRepsLogPath()).toAbsolutePath().normalize();
        this.objectMapper = objectMapper;
    }

    public Path getLogPath() {
        return logPath;
    }

    /**
     * Append one JSON object as a single line. Never truncates or rewrites the file.
     *
     * @param action {@code create}, {@code update}, or {@code delete}
     */
    public void append(String action, TimeEntry entry) {
        Map<String, Object> record = new LinkedHashMap<>();
        record.put("logged_at", Instant.now().toString());
        record.put("action", action);
        record.put("source", "brickwise-api");
        record.put("entry", entry);

        synchronized (lock) {
            try {
                Path parent = logPath.getParent();
                if (parent != null) {
                    Files.createDirectories(parent);
                }
                String line = objectMapper.writeValueAsString(record) + "\n";
                Files.writeString(
                        logPath,
                        line,
                        StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.WRITE,
                        StandardOpenOption.APPEND);
                log.debug("Appended REPS {} to local backup {}", action, logPath);
            } catch (IOException e) {
                log.error("Failed to append REPS backup to {}", logPath, e);
                throw ApiException.internal(
                        "REPS saved to database but local IRS backup failed (" + logPath + "): " + e.getMessage());
            }
        }
    }

    /** Append a delete tombstone when the row is already removed from the DB. */
    public void appendDelete(int id) {
        ObjectNode entry = objectMapper.createObjectNode();
        entry.put("id", id);
        Map<String, Object> record = new LinkedHashMap<>();
        record.put("logged_at", Instant.now().toString());
        record.put("action", "delete");
        record.put("source", "brickwise-api");
        record.put("entry", entry);

        synchronized (lock) {
            try {
                Path parent = logPath.getParent();
                if (parent != null) {
                    Files.createDirectories(parent);
                }
                String line = objectMapper.writeValueAsString(record) + "\n";
                Files.writeString(
                        logPath,
                        line,
                        StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.WRITE,
                        StandardOpenOption.APPEND);
            } catch (IOException e) {
                log.error("Failed to append REPS delete backup to {}", logPath, e);
                throw ApiException.internal(
                        "REPS deleted in database but local IRS backup failed (" + logPath + "): " + e.getMessage());
            }
        }
    }
}
