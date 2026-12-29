package com.brickwise.model;

import java.time.Instant;

/**
 * A rentable space inside a property (a duplex side, a rented room, or the whole house).
 *
 * <p>Any property type can have one or more units. Residences (leases) attach to a unit,
 * so a residential duplex does not need a special property type.
 */
public class Unit {
    private int id;
    private int propertyId;
    private String name;
    private double bedrooms;
    private double bathrooms;
    private double sizeSqft;
    private double monthlyRent;
    private double deposit;
    private int leaseLengthMonths;
    private Instant createdAt;
    private Instant updatedAt;

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public int getPropertyId() { return propertyId; }
    public void setPropertyId(int propertyId) { this.propertyId = propertyId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getBedrooms() { return bedrooms; }
    public void setBedrooms(double bedrooms) { this.bedrooms = bedrooms; }
    public double getBathrooms() { return bathrooms; }
    public void setBathrooms(double bathrooms) { this.bathrooms = bathrooms; }
    public double getSizeSqft() { return sizeSqft; }
    public void setSizeSqft(double sizeSqft) { this.sizeSqft = sizeSqft; }
    public double getMonthlyRent() { return monthlyRent; }
    public void setMonthlyRent(double monthlyRent) { this.monthlyRent = monthlyRent; }
    public double getDeposit() { return deposit; }
    public void setDeposit(double deposit) { this.deposit = deposit; }
    public int getLeaseLengthMonths() { return leaseLengthMonths; }
    public void setLeaseLengthMonths(int leaseLengthMonths) { this.leaseLengthMonths = leaseLengthMonths; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
