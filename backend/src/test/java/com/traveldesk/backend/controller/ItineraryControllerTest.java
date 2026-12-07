package com.traveldesk.backend.controller;

import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Destination;
import com.traveldesk.backend.entity.ItineraryEntry;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.TravelPackage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.DestinationRepository;
import com.traveldesk.backend.repository.ItineraryEntryRepository;
import com.traveldesk.backend.repository.RoleRepository;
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
import java.time.LocalTime;
import java.util.concurrent.atomic.AtomicLong;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ItineraryControllerTest {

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
    private ItineraryEntryRepository itineraryEntryRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void customerCanCreateReadUpdateAndDeleteAnEntryForTheirBooking()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer);

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                1,
                                booking.getTravelDate(),
                                "Museum Visit",
                                "09:00",
                                "10:30"
                        )))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        org.hamcrest.Matchers.startsWith(
                                "/api/bookings/" + booking.getId() + "/itinerary/")))
                .andExpect(jsonPath("$.bookingId").value(booking.getId()))
                .andExpect(jsonPath("$.dayNumber").value(1))
                .andExpect(jsonPath("$.activityTitle").value("Museum Visit"))
                .andExpect(jsonPath("$.location").value("Kyoto Museum"))
                .andExpect(jsonPath("$.scheduledDate").value(
                        booking.getTravelDate().toString()))
                .andExpect(jsonPath("$.startTime")
                        .value(org.hamcrest.Matchers.startsWith("09:00")))
                .andExpect(jsonPath("$.endTime")
                        .value(org.hamcrest.Matchers.startsWith("10:30")));

        ItineraryEntry entry = itineraryEntryRepository
                .findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(booking.getId())
                .get(0);

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].activityTitle").value("Museum Visit"));

        mockMvc.perform(put("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                2,
                                booking.getTravelDate().plusDays(1),
                                "Updated Visit",
                                "11:00",
                                "12:00"
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dayNumber").value(2))
                .andExpect(jsonPath("$.activityTitle").value("Updated Visit"));

        mockMvc.perform(delete("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void customersCannotAccessAnotherCustomersBookingOrEntries()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User bookingOwner = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(bookingOwner);
        ItineraryEntry entry = saveEntry(booking);

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                1, booking.getTravelDate(), "Updated", null, null
                        )))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void managersCanManageAcrossBookingsAndSupportStaffCannot()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User agent = saveUser(RoleName.TRAVEL_AGENT);
        User admin = saveUser(RoleName.ADMIN);
        User support = saveUser(RoleName.SUPPORT_STAFF);
        Booking booking = saveBooking(customer);

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(agent, "ROLE_TRAVEL_AGENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                1, booking.getTravelDate(), "Agent entry", null, null
                        )))
                .andExpect(status().isCreated());

        ItineraryEntry entry = itineraryEntryRepository
                .findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(booking.getId())
                .get(0);

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].activityTitle").value("Agent entry"));

        mockMvc.perform(put("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                1, booking.getTravelDate(), "Admin entry", null, null
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activityTitle").value("Admin entry"));

        mockMvc.perform(delete("/api/bookings/{bookingId}/itinerary/{entryId}",
                                booking.getId(), entry.getId())
                        .with(user(authenticatedUser(agent, "ROLE_TRAVEL_AGENT"))))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/bookings/{bookingId}/itinerary", booking.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void validatesRequiredFieldsDayNumberDateAndTimeRange() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer);

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "dayNumber": 0,
                                  "activityTitle": " ",
                                  "scheduledDate": "%s"
                                }
                                """.formatted(booking.getTravelDate())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                2,
                                booking.getTravelDate(),
                                "Wrong date",
                                null,
                                null
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Scheduled date must match the booking travel date and day number"));

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                1,
                                booking.getTravelDate(),
                                "Invalid time",
                                "11:00",
                                "10:00"
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "End time must be later than start time"));

        mockMvc.perform(post("/api/bookings/{bookingId}/itinerary", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(entryJson(
                                6,
                                booking.getTravelDate().plusDays(5),
                                "Beyond duration",
                                null,
                                null
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Day number must be within the package duration"));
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
        user.setLastName("Itinerary");
        user.setEmail("itinerary-" + SEQUENCE.incrementAndGet() + "@example.com");
        user.setPassword("unused");
        user.setIsActive(true);
        return userRepository.save(user);
    }

    private Booking saveBooking(User customer) {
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
        booking.setNumberOfTravellers(1);
        booking.setTotalAmount(travelPackage.getBasePrice());
        booking.setBookingStatus(BookingStatus.PENDING);
        return bookingRepository.save(booking);
    }

    private ItineraryEntry saveEntry(Booking booking) {
        ItineraryEntry entry = new ItineraryEntry();
        entry.setBooking(booking);
        entry.setDayNumber(1);
        entry.setActivityTitle("Museum Visit");
        entry.setScheduledDate(booking.getTravelDate());
        entry.setStartTime(LocalTime.of(9, 0));
        entry.setEndTime(LocalTime.of(10, 0));
        return itineraryEntryRepository.save(entry);
    }

    private UserDetails authenticatedUser(User user, String authority) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("unused")
                .authorities(authority)
                .build();
    }

    private String entryJson(
            int dayNumber,
            LocalDate scheduledDate,
            String activityTitle,
            String startTime,
            String endTime) {
        String timeFields = startTime == null
                ? ""
                : """
                    ,
                    "startTime": "%s",
                    "endTime": "%s"
                """.formatted(startTime, endTime);
        return """
                {
                  "dayNumber": %d,
                  "activityTitle": "%s",
                  "description": "Visit highlights",
                  "location": "Kyoto Museum",
                  "scheduledDate": "%s"%s
                }
                """.formatted(dayNumber, activityTitle, scheduledDate, timeFields);
    }
}
