package com.traveldesk.backend.controller;

import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Destination;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.Traveller;
import com.traveldesk.backend.entity.TravelPackage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.enums.TravellerGender;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.DestinationRepository;
import com.traveldesk.backend.repository.RoleRepository;
import com.traveldesk.backend.repository.TravellerRepository;
import com.traveldesk.backend.repository.TravelPackageRepository;
import com.traveldesk.backend.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicLong;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TravellerControllerTest {

    private static final AtomicLong SEQUENCE = new AtomicLong();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private DestinationRepository destinationRepository;

    @Autowired
    private TravelPackageRepository travelPackageRepository;

    @Autowired
    private TravellerRepository travellerRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void customerCanAddAndListTravellerDetailsForTheirBooking() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer, 2);

        mockMvc.perform(post("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTravellerJson("Taylor Jordan")))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        org.hamcrest.Matchers.startsWith(
                                "/api/bookings/" + booking.getId() + "/travellers/")))
                .andExpect(jsonPath("$.bookingId").value(booking.getId()))
                .andExpect(jsonPath("$.fullName").value("Taylor Jordan"))
                .andExpect(jsonPath("$.gender").value("OTHER"))
                .andExpect(jsonPath("$.passportNumber").value("P1234567"));

        mockMvc.perform(get("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fullName").value("Taylor Jordan"));
    }

    @Test
    void customersCannotViewOrUpdateTravellersForAnotherCustomersBooking()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User bookingOwner = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(bookingOwner, 2);
        Traveller traveller = saveTraveller(booking);

        mockMvc.perform(get("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/bookings/{bookingId}/travellers/{travellerId}",
                                booking.getId(), traveller.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTravellerJson("Morgan Riley")))
                .andExpect(status().isNotFound());
    }

    @Test
    void customerCannotAddTravellerDetailsBeyondBookingCount() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer, 1);
        saveTraveller(booking);

        mockMvc.perform(post("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTravellerJson("Morgan Riley")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(
                        "Traveller details cannot exceed the booking traveller count"));
    }

    @Test
    void rejectsInvalidTravellerFields() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer, 2);

        mockMvc.perform(post("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": " ",
                                  "dateOfBirth": "%s",
                                  "gender": "OTHER"
                                }
                                """.formatted(LocalDate.now().minusDays(1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Taylor Jordan",
                                  "dateOfBirth": "%s",
                                  "gender": "OTHER"
                                }
                                """.formatted(LocalDate.now().plusDays(1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Taylor Jordan",
                                  "dateOfBirth": "%s"
                                }
                                """.formatted(LocalDate.now().minusDays(1))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void managersCanManageTravellerDetailsAndOtherRolesAreForbidden()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User agent = saveUser(RoleName.TRAVEL_AGENT);
        User admin = saveUser(RoleName.ADMIN);
        User support = saveUser(RoleName.SUPPORT_STAFF);
        Booking booking = saveBooking(customer, 2);
        Traveller traveller = saveTraveller(booking);

        mockMvc.perform(put("/api/bookings/{bookingId}/travellers/{travellerId}",
                                booking.getId(), traveller.getId())
                        .with(user(authenticatedUser(agent, "ROLE_TRAVEL_AGENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTravellerJson("Morgan Riley")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Morgan Riley"));

        mockMvc.perform(get("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fullName").value("Morgan Riley"));

        mockMvc.perform(get("/api/bookings/{bookingId}/travellers", booking.getId())
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/bookings/{bookingId}/travellers", booking.getId()))
                .andExpect(status().isUnauthorized());
    }

    private User saveUser(RoleName roleName) {
        Role role = roleRepository.findByName(roleName).orElseGet(() -> {
            Role newRole = new Role();
            newRole.setName(roleName);
            return roleRepository.save(newRole);
        });
        User user = new User();
        user.setRole(role);
        user.setFirstName("Test");
        user.setLastName("Traveller");
        user.setEmail("traveller-" + SEQUENCE.incrementAndGet() + "@example.com");
        user.setPassword("unused");
        user.setIsActive(true);
        return userRepository.save(user);
    }

    private Booking saveBooking(User customer, int travellerCount) {
        Destination destination = new Destination();
        destination.setName("Kyoto " + SEQUENCE.incrementAndGet());
        destination.setCity("Kyoto");
        destination.setCountry("Japan");
        destination.setIsActive(true);
        destination = destinationRepository.save(destination);

        TravelPackage travelPackage = new TravelPackage();
        travelPackage.setDestination(destination);
        travelPackage.setTitle("Temple Walk " + SEQUENCE.incrementAndGet());
        travelPackage.setDescription("Guided visit");
        travelPackage.setDurationDays(5);
        travelPackage.setBasePrice(new BigDecimal("250.00"));
        travelPackage.setMaxCapacity(10);
        travelPackage.setIsActive(true);
        travelPackage = travelPackageRepository.save(travelPackage);

        Booking booking = new Booking();
        booking.setBookingReference("TD-" + java.util.UUID.randomUUID()
                .toString().replace("-", "").toUpperCase());
        booking.setCustomer(customer);
        booking.setTravelPackage(travelPackage);
        booking.setTravelDate(LocalDate.now().plusDays(30));
        booking.setNumberOfTravellers(travellerCount);
        booking.setTotalAmount(
                travelPackage.getBasePrice().multiply(BigDecimal.valueOf(travellerCount))
        );
        booking.setBookingStatus(BookingStatus.PENDING);
        return bookingRepository.save(booking);
    }

    private Traveller saveTraveller(Booking booking) {
        Traveller traveller = new Traveller();
        traveller.setBooking(booking);
        traveller.setFirstName("Taylor");
        traveller.setLastName("Jordan");
        traveller.setDateOfBirth(LocalDate.of(1990, 5, 10));
        traveller.setGender(TravellerGender.OTHER);
        traveller.setPassportNumber("P1234567");
        return travellerRepository.save(traveller);
    }

    private UserDetails authenticatedUser(User user, String authority) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("unused")
                .authorities(authority)
                .build();
    }

    private String validTravellerJson(String fullName) {
        return """
                {
                  "fullName": "%s",
                  "dateOfBirth": "1990-05-10",
                  "gender": "OTHER",
                  "passportNumber": "P1234567"
                }
                """.formatted(fullName);
    }
}
