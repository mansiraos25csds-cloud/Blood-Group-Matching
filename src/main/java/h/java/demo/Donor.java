package h.java.demo;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Entity
@Table(name = "donors")
public class Donor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(name = "blood_group")
    private String bloodGroup;

    private String city;
    private String phone;
    private Integer age;
    private Double weight;

    @Column(name = "last_donation_date")
    private LocalDate lastDonationDate;

    @Column(name = "is_available")
    private Boolean isAvailable = true;

    // Checks Age (18-65), Weight (>=50kg), and 90-day cooldown
    public boolean isEligible() {
        if (age != null && (age < 18 || age > 65)) return false;
        if (weight != null && weight < 50.0) return false;
        if (lastDonationDate != null && ChronoUnit.DAYS.between(lastDonationDate, LocalDate.now()) < 90) {
            return false;
        }
        return Boolean.TRUE.equals(isAvailable);
    }

    // Existing Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public Boolean getIsAvailable() { return isAvailable; }
    public void setIsAvailable(Boolean isAvailable) { this.isAvailable = isAvailable; }

    // New Getters & Setters
    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }
    public Double getWeight() { return weight; }
    public void setWeight(Double weight) { this.weight = weight; }
    public LocalDate getLastDonationDate() { return lastDonationDate; }
    public void setLastDonationDate(LocalDate lastDonationDate) { this.lastDonationDate = lastDonationDate; }
}
