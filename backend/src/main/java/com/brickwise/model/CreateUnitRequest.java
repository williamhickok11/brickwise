package com.brickwise.model;

public class CreateUnitRequest {
    private String name;
    private double bedrooms;
    private double bathrooms;
    private double sizeSqft;
    private double monthlyRent;
    private double deposit;
    private Integer leaseLengthMonths;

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
    public Integer getLeaseLengthMonths() { return leaseLengthMonths; }
    public void setLeaseLengthMonths(Integer leaseLengthMonths) { this.leaseLengthMonths = leaseLengthMonths; }
}
