package h.java.demo;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class BloodController {

    private final DonorRepository donorRepo;
    private final RequestRepository requestRepo;

    public BloodController(DonorRepository donorRepo, RequestRepository requestRepo) {
        this.donorRepo = donorRepo;
        this.requestRepo = requestRepo;
    }

    // 1. Register a new donor (with Age & Weight validation)
    @PostMapping("/donors")
    public ResponseEntity<?> addDonor(@RequestBody Donor donor) {
        if (donor.getAge() != null && (donor.getAge() < 18 || donor.getAge() > 65)) {
            return ResponseEntity.badRequest().body("Donor age must be between 18 and 65.");
        }
        if (donor.getWeight() != null && donor.getWeight() < 50.0) {
            return ResponseEntity.badRequest().body("Donor weight must be at least 50 kg.");
        }
        donor.setBloodGroup(donor.getBloodGroup().toUpperCase().trim());
        donor.setIsAvailable(true);
        return ResponseEntity.ok(donorRepo.save(donor));
    }

    // 2. Smart Compatibility + Eligibility Search
    @GetMapping("/donors/match")
    public List<Donor> findMatchingDonors(
            @RequestParam String bloodGroup,
            @RequestParam(required = false) String city) {

        List<String> compatible = getCompatibleDonorGroups(bloodGroup.toUpperCase().trim());

        List<Donor> matches = (city != null && !city.trim().isEmpty())
                ? donorRepo.findByBloodGroupInAndCityIgnoreCaseAndIsAvailableTrue(compatible, city.trim())
                : donorRepo.findByBloodGroupInAndIsAvailableTrue(compatible);

        // Filter out donors in 90-day cooldown or ineligible
        return matches.stream()
                .filter(Donor::isEligible)
                .collect(Collectors.toList());
    }

    // 3. Log a Donation (Triggers 90-day cooldown)
    @PutMapping("/donors/{id}/donate")
    public ResponseEntity<Donor> recordDonation(@PathVariable Long id) {
        Donor donor = donorRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Donor not found"));
        donor.setLastDonationDate(LocalDate.now());
        return ResponseEntity.ok(donorRepo.save(donor));
    }

    // 4. Post an urgent blood request
    @PostMapping("/requests")
    public BloodRequest addRequest(@RequestBody BloodRequest req) {
        req.setRequiredBloodGroup(req.getRequiredBloodGroup().toUpperCase().trim());
        return requestRepo.save(req);
    }

    // 5. Get all urgent blood requests
    @GetMapping("/requests")
    public List<BloodRequest> getAllRequests() {
        return requestRepo.findAll();
    }

    // Medical Blood Compatibility Logic
    private List<String> getCompatibleDonorGroups(String recipient) {
        return switch (recipient) {
            case "O-"  -> List.of("O-");
            case "O+"  -> List.of("O-", "O+");
            case "A-"  -> List.of("O-", "A-");
            case "A+"  -> List.of("O-", "O+", "A-", "A+");
            case "B-"  -> List.of("O-", "B-");
            case "B+"  -> List.of("O-", "O+", "B-", "B+");
            case "AB-" -> List.of("O-", "A-", "B-", "AB-");
            case "AB+" -> List.of("O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+");
            default    -> List.of(recipient);
        };
    }
}
