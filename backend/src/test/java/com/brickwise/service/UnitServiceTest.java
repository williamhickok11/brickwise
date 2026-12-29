package com.brickwise.service;

import com.brickwise.error.ApiException;
import com.brickwise.model.CreateUnitRequest;
import com.brickwise.model.Property;
import com.brickwise.model.Unit;
import com.brickwise.repository.PropertyRepository;
import com.brickwise.repository.UnitRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UnitServiceTest {

    @Mock
    UnitRepository repo;

    @Mock
    PropertyRepository propertyRepo;

    @InjectMocks
    UnitService service;

    @Test
    void createUnitOnResidentialProperty() {
        Property property = new Property();
        property.setId(4);
        property.setPropertyType("residential");
        when(propertyRepo.findById(4)).thenReturn(Optional.of(property));
        when(repo.create(any(Unit.class))).thenAnswer(inv -> {
            Unit u = inv.getArgument(0);
            u.setId(9);
            return u;
        });

        CreateUnitRequest req = new CreateUnitRequest();
        req.setName("Side B");
        req.setBedrooms(2);
        req.setBathrooms(1);
        req.setMonthlyRent(1400);

        Unit created = service.create(4, req);
        assertEquals(9, created.getId());
        assertEquals("Side B", created.getName());
        assertEquals(4, created.getPropertyId());
    }

    @Test
    void cannotDeleteLastUnit() {
        Property property = new Property();
        property.setId(4);
        when(propertyRepo.findById(4)).thenReturn(Optional.of(property));
        Unit unit = new Unit();
        unit.setId(1);
        unit.setPropertyId(4);
        when(repo.findById(1)).thenReturn(Optional.of(unit));
        when(repo.countByPropertyId(4)).thenReturn(1);

        ApiException ex = assertThrows(ApiException.class, () -> service.delete(4, 1));
        assertEquals("INVALID_INPUT", ex.getCode());
        verify(repo, never()).delete(4, 1);
    }
}
