package com.brickwise.web;

import com.brickwise.model.CreateUnitRequest;
import com.brickwise.model.Unit;
import com.brickwise.service.UnitService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Units nested under a property, same pattern as mortgage and photos.
 *
 * <p><b>C# analogy:</b> {@code [Route("api/v1/properties/{propertyId}/units")]}.
 */
@RestController
@RequestMapping("/api/v1/properties/{propertyId}/units")
public class UnitController {
    private final UnitService service;

    public UnitController(UnitService service) {
        this.service = service;
    }

    @GetMapping
    public List<Unit> list(@PathVariable int propertyId) {
        return service.list(propertyId);
    }

    @GetMapping("/{unitId}")
    public Unit get(@PathVariable int propertyId, @PathVariable int unitId) {
        return service.get(propertyId, unitId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Unit create(@PathVariable int propertyId, @RequestBody CreateUnitRequest req) {
        return service.create(propertyId, req);
    }

    @PutMapping("/{unitId}")
    public Unit update(
            @PathVariable int propertyId,
            @PathVariable int unitId,
            @RequestBody CreateUnitRequest req) {
        return service.update(propertyId, unitId, req);
    }

    @DeleteMapping("/{unitId}")
    public ResponseEntity<Void> delete(@PathVariable int propertyId, @PathVariable int unitId) {
        service.delete(propertyId, unitId);
        return ResponseEntity.noContent().build();
    }
}
