package com.brickwise.service;

import com.brickwise.error.ApiException;
import com.brickwise.model.CreateUnitRequest;
import com.brickwise.model.Unit;
import com.brickwise.repository.PropertyRepository;
import com.brickwise.repository.UnitRepository;
import com.brickwise.validation.DomainValidator;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Units belong to a property. A new property always starts with one default unit
 * so existing single-lease workflows keep working.
 */
@Service
public class UnitService {
    public static final String DEFAULT_UNIT_NAME = "Unit 1";

    private final UnitRepository repo;
    private final PropertyRepository propertyRepo;

    public UnitService(UnitRepository repo, PropertyRepository propertyRepo) {
        this.repo = repo;
        this.propertyRepo = propertyRepo;
    }

    public List<Unit> list(int propertyId) {
        propertyRepo.findById(propertyId).orElseThrow(ApiException::notFound);
        ensureDefaultUnit(propertyId);
        return repo.findByPropertyId(propertyId);
    }

    public Unit get(int propertyId, int unitId) {
        propertyRepo.findById(propertyId).orElseThrow(ApiException::notFound);
        Unit unit = repo.findById(unitId).orElseThrow(ApiException::notFound);
        if (unit.getPropertyId() != propertyId) throw ApiException.notFound();
        return unit;
    }

    public Unit create(int propertyId, CreateUnitRequest req) {
        propertyRepo.findById(propertyId).orElseThrow(ApiException::notFound);
        DomainValidator.validateUnit(req);
        return repo.create(fromRequest(propertyId, req));
    }

    public Unit update(int propertyId, int unitId, CreateUnitRequest req) {
        DomainValidator.validateUnit(req);
        Unit existing = get(propertyId, unitId);
        Unit unit = fromRequest(propertyId, req);
        unit.setId(existing.getId());
        try {
            repo.update(unit);
        } catch (IllegalStateException e) {
            throw ApiException.notFound();
        }
        return get(propertyId, unitId);
    }

    public void delete(int propertyId, int unitId) {
        get(propertyId, unitId);
        if (repo.countByPropertyId(propertyId) <= 1) {
            throw ApiException.invalidInput("A property must keep at least one unit");
        }
        if (repo.countActiveResidences(unitId) > 0) {
            throw ApiException.invalidInput("Move out current residents before removing this unit");
        }
        try {
            repo.delete(propertyId, unitId);
        } catch (IllegalStateException e) {
            throw ApiException.notFound();
        }
    }

    /** Called after a property is created, and as a safety net when listing units. */
    public Unit ensureDefaultUnit(int propertyId) {
        return repo.findDefaultForProperty(propertyId).orElseGet(() -> {
            Unit unit = new Unit();
            unit.setPropertyId(propertyId);
            unit.setName(DEFAULT_UNIT_NAME);
            unit.setLeaseLengthMonths(12);
            return repo.create(unit);
        });
    }

    public Unit requireOnProperty(int propertyId, Integer unitId) {
        if (unitId == null || unitId <= 0) {
            return ensureDefaultUnit(propertyId);
        }
        return get(propertyId, unitId);
    }

    private static Unit fromRequest(int propertyId, CreateUnitRequest req) {
        Unit unit = new Unit();
        unit.setPropertyId(propertyId);
        unit.setName(req.getName().trim());
        unit.setBedrooms(req.getBedrooms());
        unit.setBathrooms(req.getBathrooms());
        unit.setSizeSqft(req.getSizeSqft());
        unit.setMonthlyRent(req.getMonthlyRent());
        unit.setDeposit(req.getDeposit());
        unit.setLeaseLengthMonths(req.getLeaseLengthMonths() == null ? 12 : req.getLeaseLengthMonths());
        return unit;
    }
}
