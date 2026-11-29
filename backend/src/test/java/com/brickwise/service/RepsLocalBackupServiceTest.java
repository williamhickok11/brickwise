package com.brickwise.service;

import com.brickwise.config.BrickwiseProperties;
import com.brickwise.model.TimeEntry;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RepsLocalBackupServiceTest {
    @TempDir
    Path tempDir;

    @Test
    void append_isAppendOnlyAndGrows() throws Exception {
        Path log = tempDir.resolve("reps-log.jsonl");
        BrickwiseProperties props = new BrickwiseProperties();
        props.setRepsLogPath(log.toString());
        ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());
        RepsLocalBackupService backup = new RepsLocalBackupService(props, mapper);

        TimeEntry a = sample(1, "First");
        TimeEntry b = sample(2, "Second");
        backup.append("create", a);
        backup.append("create", b);

        List<String> lines = Files.readAllLines(log);
        assertEquals(2, lines.size());
        assertTrue(lines.get(0).contains("\"action\":\"create\""));
        assertTrue(lines.get(0).contains("First"));
        assertTrue(lines.get(1).contains("Second"));
        // File must not have been truncated between writes
        assertTrue(Files.size(log) > lines.get(0).length());
    }

    private static TimeEntry sample(int id, String description) {
        TimeEntry t = new TimeEntry();
        t.setId(id);
        t.setDate(LocalDate.of(2026, 5, 1));
        t.setCategory("Accounting & Admin");
        t.setDescription(description);
        t.setHours(1.0);
        t.setNotes("");
        t.setMileage(0);
        t.setFullDrive(false);
        return t;
    }
}
