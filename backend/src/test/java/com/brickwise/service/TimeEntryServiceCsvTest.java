package com.brickwise.service;

import com.brickwise.model.TimeEntry;
import com.brickwise.repository.PropertyRepository;
import com.brickwise.repository.TimeEntryRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class TimeEntryServiceCsvTest {
    @Test
    void toCsv_includesHeaderAndQuotedFields() {
        TimeEntryService service = new TimeEntryService(
                mock(TimeEntryRepository.class),
                mock(PropertyRepository.class),
                mock(RepsLocalBackupService.class));
        TimeEntry e = new TimeEntry();
        e.setDate(LocalDate.of(2026, 3, 15));
        e.setCategory("Property Management");
        e.setDescription("Checked unit \"A\" and porch");
        e.setHours(2.5);
        e.setNotes("ok");
        e.setMileage(10.0);
        e.setPropertyId(7);

        TimeEntry e2 = new TimeEntry();
        e2.setId(2);
        e2.setDate(LocalDate.of(2026, 3, 16));
        e2.setCategory("Accounting & Admin");
        e2.setDescription("Books");
        e2.setHours(1.5);
        e2.setNotes("");
        e2.setMileage(0.0);
        e2.setPropertyId(null);
        e.setId(1);

        String csv = service.toCsv(List.of(e2, e)); // out of order on purpose
        assertTrue(csv.startsWith(
                "Date,Activity Category,Description,Time Spent (hrs),Cumulative Hours,Notes,Mileage,Property ID\n"));
        assertTrue(csv.contains("\"Checked unit \"\"A\"\" and porch\""));
        assertTrue(csv.contains(",7\n"));
        // Cumulative is computed at export time: 2.5 then 4.0
        assertTrue(csv.contains(",2.5,2.5,"));
        assertTrue(csv.contains(",1.5,4,"));
    }
}
