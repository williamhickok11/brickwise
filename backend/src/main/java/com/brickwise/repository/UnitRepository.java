package com.brickwise.repository;

import com.brickwise.config.JdbcSupport;
import com.brickwise.model.Unit;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;

/**
 * Unit persistence with {@link JdbcTemplate}.
 *
 * <p><b>C# analogy:</b> A Dapper repository. {@code Optional<Unit>} is the Java stand-in for
 * a nullable lookup ({@code Unit?} / {@code FirstOrDefault}).
 */
@Repository
public class UnitRepository {
    private final JdbcTemplate jdbc;
    private final boolean postgres;

    private static final RowMapper<Unit> MAPPER = (rs, i) -> {
        Unit u = new Unit();
        u.setId(rs.getInt("id"));
        u.setPropertyId(rs.getInt("property_id"));
        u.setName(rs.getString("name"));
        u.setBedrooms(rs.getDouble("bedrooms"));
        u.setBathrooms(rs.getDouble("bathrooms"));
        u.setSizeSqft(rs.getDouble("size_sqft"));
        u.setMonthlyRent(rs.getDouble("monthly_rent"));
        u.setDeposit(rs.getDouble("deposit"));
        u.setLeaseLengthMonths(rs.getInt("lease_length_months"));
        u.setCreatedAt(JdbcSupport.instant(rs, "created_at"));
        u.setUpdatedAt(JdbcSupport.instant(rs, "updated_at"));
        return u;
    };

    private static final String SELECT = """
            SELECT id, property_id, name, bedrooms, bathrooms, size_sqft, monthly_rent, deposit,
                   lease_length_months, created_at, updated_at
            FROM units
            """;

    public UnitRepository(JdbcTemplate jdbc, @Qualifier("usingPostgres") boolean usingPostgres) {
        this.jdbc = jdbc;
        this.postgres = usingPostgres;
    }

    public Unit create(Unit unit) {
        if (postgres) {
            return jdbc.queryForObject("""
                    INSERT INTO units (property_id, name, bedrooms, bathrooms, size_sqft, monthly_rent, deposit, lease_length_months)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    RETURNING id, property_id, name, bedrooms, bathrooms, size_sqft, monthly_rent, deposit,
                              lease_length_months, created_at, updated_at
                    """, MAPPER,
                    unit.getPropertyId(), unit.getName(), unit.getBedrooms(), unit.getBathrooms(),
                    unit.getSizeSqft(), unit.getMonthlyRent(), unit.getDeposit(), unit.getLeaseLengthMonths());
        }
        KeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement("""
                    INSERT INTO units (property_id, name, bedrooms, bathrooms, size_sqft, monthly_rent, deposit, lease_length_months)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            ps.setInt(1, unit.getPropertyId());
            ps.setString(2, unit.getName());
            ps.setDouble(3, unit.getBedrooms());
            ps.setDouble(4, unit.getBathrooms());
            ps.setDouble(5, unit.getSizeSqft());
            ps.setDouble(6, unit.getMonthlyRent());
            ps.setDouble(7, unit.getDeposit());
            ps.setInt(8, unit.getLeaseLengthMonths());
            return ps;
        }, keys);
        return findById(keys.getKey().intValue()).orElseThrow();
    }

    public Optional<Unit> findById(int id) {
        try {
            return Optional.ofNullable(jdbc.queryForObject(SELECT + " WHERE id = ?", MAPPER, id));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public List<Unit> findByPropertyId(int propertyId) {
        return jdbc.query(SELECT + " WHERE property_id = ? ORDER BY id", MAPPER, propertyId);
    }

    public int countByPropertyId(int propertyId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM units WHERE property_id = ?", Integer.class, propertyId);
        return n == null ? 0 : n;
    }

    public Optional<Unit> findDefaultForProperty(int propertyId) {
        List<Unit> units = findByPropertyId(propertyId);
        return units.isEmpty() ? Optional.empty() : Optional.of(units.get(0));
    }

    public void update(Unit unit) {
        int n = jdbc.update("""
                UPDATE units
                SET name = ?, bedrooms = ?, bathrooms = ?, size_sqft = ?, monthly_rent = ?, deposit = ?,
                    lease_length_months = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND property_id = ?
                """,
                unit.getName(), unit.getBedrooms(), unit.getBathrooms(), unit.getSizeSqft(),
                unit.getMonthlyRent(), unit.getDeposit(), unit.getLeaseLengthMonths(),
                unit.getId(), unit.getPropertyId());
        if (n == 0) throw new IllegalStateException("unit not found");
    }

    public void delete(int propertyId, int unitId) {
        int n = jdbc.update("DELETE FROM units WHERE id = ? AND property_id = ?", unitId, propertyId);
        if (n == 0) throw new IllegalStateException("unit not found");
    }

    public int countActiveResidences(int unitId) {
        Integer n = jdbc.queryForObject(
                "SELECT COUNT(*) FROM residences WHERE unit_id = ? AND is_active = TRUE",
                Integer.class, unitId);
        return n == null ? 0 : n;
    }
}
