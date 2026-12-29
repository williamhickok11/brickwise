package com.brickwise.service;

import com.brickwise.error.ApiException;
import com.brickwise.model.CreateResidenceRequest;
import com.brickwise.model.Residence;
import com.brickwise.model.UpdateResidenceRequest;
import com.brickwise.model.Unit;
import com.brickwise.repository.PropertyRepository;
import com.brickwise.repository.ResidenceRepository;
import com.brickwise.validation.DomainValidator;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

/**
 * Residences are the tenant/occupant history for a property.
 *
 * <p>There is no separate Tenant entity yet — this mirrors the Go API. Soft move-out uses
 * {@code is_active=false} plus an optional {@code end_date}.
 */
@Service
public class ResidenceService {
    private final ResidenceRepository repo;
    private final PropertyRepository propertyRepo;
    private final UnitService unitService;

    public ResidenceService(ResidenceRepository repo, PropertyRepository propertyRepo, UnitService unitService) {
        this.repo = repo;
        this.propertyRepo = propertyRepo;
        this.unitService = unitService;
    }

    public Residence create(CreateResidenceRequest req) {
        DomainValidator.validateResidence(req);
        propertyRepo.findById(req.getPropertyId()).orElseThrow(ApiException::notFound);
        return repo.create(fromRequest(req));
    }

    public Residence get(int id) {
        return repo.findById(id).orElseThrow(ApiException::notFound);
    }

    public List<Residence> list(Integer propertyId, Boolean isActive) {
        return repo.findAll(propertyId, isActive);
    }

    public Residence update(int id, UpdateResidenceRequest req) {
        DomainValidator.validateResidence(req);
        propertyRepo.findById(req.getPropertyId()).orElseThrow(ApiException::notFound);
        Residence existing = get(id);
        if (req.getUnitId() == null) {
            req.setUnitId(existing.getUnitId());
        }
        Residence r = fromRequest(req);
        r.setId(id);
        try {
            repo.update(r);
        } catch (IllegalStateException e) {
            throw ApiException.notFound();
        }
        return get(id);
    }

    private Residence fromRequest(CreateResidenceRequest req) {
        Unit unit = unitService.requireOnProperty(req.getPropertyId(), req.getUnitId());
        Residence r = new Residence();
        r.setPropertyId(req.getPropertyId());
        r.setUnitId(unit.getId());
        r.setName(req.getName());
        r.setPhone(req.getPhone() == null ? "" : req.getPhone());
        r.setEmail(req.getEmail() == null ? "" : req.getEmail());
        r.setStartDate(LocalDate.parse(req.getStartDate()));
        if (req.getEndDate() != null && !req.getEndDate().isBlank()) {
            r.setEndDate(LocalDate.parse(req.getEndDate()));
        }
        r.setActive(req.isActive());
        r.setMinor(req.isMinor());
        r.setMonthlyRent(req.getMonthlyRent());
        return r;
    }
}
