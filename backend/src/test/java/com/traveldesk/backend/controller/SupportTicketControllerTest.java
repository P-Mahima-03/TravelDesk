package com.traveldesk.backend.controller;

import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.SupportTicket;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.RoleRepository;
import com.traveldesk.backend.repository.SupportTicketRepository;
import com.traveldesk.backend.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SupportTicketControllerTest {

    private static final AtomicLong SEQUENCE = new AtomicLong();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private SupportTicketRepository supportTicketRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void customerCreatesPrivateTicketAndCanReadAndReplyToIt() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User support = saveUser(RoleName.SUPPORT_STAFF);

        mockMvc.perform(post("/api/support/tickets")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ticketJson(
                                "  Booking issue  ",
                                "  I need help changing my travel date.  ",
                                " booking ",
                                "HIGH"
                        )))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        startsWith("/api/support/tickets/")))
                .andExpect(jsonPath("$.ticketReference", startsWith("TD-SUP-")))
                .andExpect(jsonPath("$.customerId").value(customer.getId()))
                .andExpect(jsonPath("$.customerName").value("Test CUSTOMER"))
                .andExpect(jsonPath("$.subject").value("Booking issue"))
                .andExpect(jsonPath("$.category").value("BOOKING"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.status").value("OPEN"));

        SupportTicket ticket = supportTicketRepository.findAll().get(0);
        mockMvc.perform(get("/api/support/tickets/my")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(ticket.getId()))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(post("/api/support/tickets/{ticketId}/messages", ticket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":"I can share my booking reference."}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorRole").value("CUSTOMER"))
                .andExpect(jsonPath("$.message").value(
                        "I can share my booking reference."));

        mockMvc.perform(post("/api/support/tickets/{ticketId}/messages", ticket.getId())
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":"We can help update that date."}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorRole").value("SUPPORT_STAFF"));

        mockMvc.perform(get("/api/support/tickets/{ticketId}", ticket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ticket.ticketReference")
                        .value(ticket.getTicketReference()))
                .andExpect(jsonPath("$.messages.length()").value(2))
                .andExpect(jsonPath("$.messages[0].authorRole").value("CUSTOMER"))
                .andExpect(jsonPath("$.messages[1].authorRole").value("SUPPORT_STAFF"));
    }

    @Test
    void customerCannotListOrReadAnotherCustomersTickets() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User otherCustomer = saveUser(RoleName.CUSTOMER);
        SupportTicket ownTicket = saveTicket(customer, "BOOKING", SupportTicketPriority.HIGH);
        SupportTicket otherTicket = saveTicket(
                otherCustomer,
                "PAYMENT",
                SupportTicketPriority.MEDIUM
        );

        mockMvc.perform(get("/api/support/tickets/my")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(ownTicket.getId()));

        mockMvc.perform(get("/api/support/tickets/{ticketId}", otherTicket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/support/tickets/{ticketId}/messages", otherTicket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":"This should not be visible."}
                                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void staffCanFilterAndPaginateAllTicketsButOtherRolesCannot() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User support = saveUser(RoleName.SUPPORT_STAFF);
        User travelAgent = saveUser(RoleName.TRAVEL_AGENT);
        SupportTicket first = saveTicket(
                customer,
                "BOOKING",
                SupportTicketPriority.HIGH
        );
        saveTicket(customer, "BOOKING", SupportTicketPriority.HIGH);
        saveTicket(customer, "PAYMENT", SupportTicketPriority.LOW);

        mockMvc.perform(get("/api/support/tickets")
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF")))
                        .param("status", "OPEN")
                        .param("priority", "HIGH")
                        .param("category", "booking")
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].category").value("BOOKING"))
                .andExpect(jsonPath("$.content[0].priority").value("HIGH"));

        mockMvc.perform(get("/api/support/tickets/{ticketId}", first.getId())
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ticket.id").value(first.getId()));

        mockMvc.perform(get("/api/support/tickets")
                        .with(user(authenticatedUser(travelAgent, "ROLE_TRAVEL_AGENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/support/tickets")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffCanUpdateStatusesOnlyThroughAllowedTransitions() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User admin = saveUser(RoleName.ADMIN);
        SupportTicket ticket = saveTicket(
                customer,
                "BOOKING",
                SupportTicketPriority.MEDIUM
        );

        mockMvc.perform(patch("/api/support/tickets/{ticketId}/status", ticket.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"IN_PROGRESS"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(patch("/api/support/tickets/{ticketId}/status", ticket.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"RESOLVED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));

        mockMvc.perform(patch("/api/support/tickets/{ticketId}/status", ticket.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"CLOSED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));

        mockMvc.perform(patch("/api/support/tickets/{ticketId}/status", ticket.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"OPEN"}
                                """))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/support/tickets/{ticketId}/messages", ticket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":"A reply after closure"}
                                """))
                .andExpect(status().isConflict());

        mockMvc.perform(patch("/api/support/tickets/{ticketId}/status", ticket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"OPEN"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void validatesTicketAndMessageFieldsAndPagination() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        SupportTicket ticket = saveTicket(
                customer,
                "BOOKING",
                SupportTicketPriority.LOW
        );

        mockMvc.perform(post("/api/support/tickets")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/support/tickets")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ticketJson(
                                "S".repeat(151),
                                "Description",
                                "BOOKING",
                                "LOW"
                        )))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/support/tickets")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ticketJson(
                                "Subject",
                                "D".repeat(5001),
                                "BOOKING",
                                "LOW"
                        )))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/support/tickets/{ticketId}/messages", ticket.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":" "}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/support/tickets/my")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .param("size", "101"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/support/tickets/my")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .param("priority", "URGENT"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requiresAuthenticationForTicketEndpoints() throws Exception {
        mockMvc.perform(get("/api/support/tickets/my"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/support/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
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
        user.setLastName(roleName.name());
        user.setEmail("ticket-" + SEQUENCE.incrementAndGet() + "@example.com");
        user.setPassword("unused");
        user.setIsActive(true);
        return userRepository.save(user);
    }

    private SupportTicket saveTicket(
            User customer,
            String category,
            SupportTicketPriority priority) {
        SupportTicket ticket = new SupportTicket();
        ticket.setTicketReference("TD-SUP-" + UUID.randomUUID()
                .toString().replace("-", "").toUpperCase());
        ticket.setCustomer(customer);
        ticket.setSubject("Test support ticket");
        ticket.setDescription("A test ticket description.");
        ticket.setCategory(category);
        ticket.setPriority(priority);
        ticket.setStatus(SupportTicketStatus.OPEN);
        return supportTicketRepository.saveAndFlush(ticket);
    }

    private UserDetails authenticatedUser(User user, String authority) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("unused")
                .authorities(authority)
                .build();
    }

    private String ticketJson(
            String subject,
            String description,
            String category,
            String priority) {
        return """
                {
                  "subject": "%s",
                  "description": "%s",
                  "category": "%s",
                  "priority": "%s"
                }
                """.formatted(subject, description, category, priority);
    }
}
