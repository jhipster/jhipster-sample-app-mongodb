package io.github.jhipster.sample.service;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jhipster.sample.IntegrationTest;
import io.github.jhipster.sample.domain.User;
import io.github.jhipster.sample.repository.UserRepository;
import io.github.jhipster.sample.service.dto.AdminUserDTO;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.apache.commons.lang3.RandomStringUtils;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * Integration tests for {@link RegistrationService}.
 */
@IntegrationTest
class RegistrationServiceIT {

    private static final String DEFAULT_LOGIN = "johndoe_registration";

    private static final String DEFAULT_EMAIL = "johndoe_registration@localhost";

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private RegistrationService registrationService;

    private User user;

    private Long numberOfUsers;

    @BeforeEach
    void init() {
        numberOfUsers = userRepository.count();
        user = new User();
        user.setLogin(DEFAULT_LOGIN);
        user.setPassword(RandomStringUtils.insecure().nextAlphanumeric(60));
        user.setActivated(true);
        user.setEmail(DEFAULT_EMAIL);
        user.setFirstName("john");
        user.setLastName("doe");
        user.setLangKey("dummy");
    }

    @AfterEach
    void cleanupAndCheck() {
        userService.deleteUser(DEFAULT_LOGIN);
        assertThat(userRepository.count()).isEqualTo(numberOfUsers);
        numberOfUsers = null;
    }

    @Test
    void assertThatNotActivatedUsersWithNotNullActivationKeyCreatedBefore3DaysAreDeleted() {
        Instant now = Instant.now();
        user.setActivated(false);
        user.setActivationKey(RandomStringUtils.insecure().nextAlphanumeric(20));
        User dbUser = userRepository.save(user);
        dbUser.setCreatedDate(now.minus(4, ChronoUnit.DAYS));
        userRepository.save(user);
        Instant threeDaysAgo = now.minus(3, ChronoUnit.DAYS);
        List<User> users = userRepository.findAllByActivatedIsFalseAndActivationKeyIsNotNullAndCreatedDateBefore(threeDaysAgo);
        assertThat(users).isNotEmpty();
        registrationService.removeNotActivatedUsers();
        users = userRepository.findAllByActivatedIsFalseAndActivationKeyIsNotNullAndCreatedDateBefore(threeDaysAgo);
        assertThat(users).isEmpty();
    }

    @Test
    void assertThatNotActivatedUsersWithNullActivationKeyCreatedBefore3DaysAreNotDeleted() {
        Instant now = Instant.now();
        user.setActivated(false);
        User dbUser = userRepository.save(user);
        dbUser.setCreatedDate(now.minus(4, ChronoUnit.DAYS));
        userRepository.save(user);
        Instant threeDaysAgo = now.minus(3, ChronoUnit.DAYS);
        List<User> users = userRepository.findAllByActivatedIsFalseAndActivationKeyIsNotNullAndCreatedDateBefore(threeDaysAgo);
        assertThat(users).isEmpty();
        registrationService.removeNotActivatedUsers();
        Optional<User> maybeDbUser = userRepository.findById(dbUser.getId());
        assertThat(maybeDbUser).contains(dbUser);
    }

    // Not generated for reactive apps: the default locale is global, so it would also reach the R2DBC driver.
    @Test
    void assertThatRegisterUserLowercasesLoginAndEmailWhateverTheDefaultLocale() {
        AdminUserDTO userDTO = new AdminUserDTO();
        userDTO.setLogin(DEFAULT_LOGIN.toUpperCase(Locale.ENGLISH));
        userDTO.setEmail(DEFAULT_EMAIL.toUpperCase(Locale.ENGLISH));
        userDTO.setLangKey("en");

        Locale defaultLocale = Locale.getDefault();
        // In Turkish, "I".toLowerCase() is a dotless "ı", which the login pattern rejects.
        Locale.setDefault(Locale.forLanguageTag("tr-TR"));
        User registeredUser;
        try {
            registeredUser = registrationService.registerUser(userDTO, RandomStringUtils.insecure().nextAlphanumeric(60));
        } finally {
            Locale.setDefault(defaultLocale);
        }

        assertThat(registeredUser.getLogin()).isEqualTo(DEFAULT_LOGIN);
        assertThat(registeredUser.getEmail()).isEqualTo(DEFAULT_EMAIL);
    }
}
