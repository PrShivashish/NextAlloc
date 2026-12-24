package in.nextalloc.service;

import in.nextalloc.common.ApiException;
import in.nextalloc.domain.CandidateProfile;
import in.nextalloc.domain.Provider;
import in.nextalloc.domain.User;
import in.nextalloc.domain.enums.Role;
import in.nextalloc.repo.CandidateProfileRepository;
import in.nextalloc.repo.ProviderRepository;
import in.nextalloc.repo.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RegistrationService {
    private final UserRepository users;
    private final CandidateProfileRepository candidates;
    private final ProviderRepository providers;
    private final PasswordEncoder encoder;
    private final AuthService auth;

    public RegistrationService(UserRepository users, CandidateProfileRepository candidates,
                               ProviderRepository providers, PasswordEncoder encoder, AuthService auth) {
        this.users = users;
        this.candidates = candidates;
        this.providers = providers;
        this.encoder = encoder;
        this.auth = auth;
    }

    @Transactional
    public AuthService.LoginResult register(String username, String password, String role) {
        if (username == null || !username.matches("[a-zA-Z][a-zA-Z0-9_]{2,23}")) {
            throw ApiException.badRequest("Use 3 to 24 letters, numbers or underscores. Start with a letter.");
        }
        if (!"CANDIDATE".equals(role) && !"PROVIDER".equals(role)) {
            throw ApiException.badRequest("Choose Candidate or Provider.");
        }
        if (password == null || password.isBlank() || password.length() < 12
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.badRequest("Use at least 12 characters and at most 72 bytes.");
        }
        User user = new User();
        // The internal identifier cannot receive email. Never solicit real contact details.
        user.email = username.toLowerCase(Locale.ROOT) + "@mock.invalid";
        user.name = username;
        user.role = Role.valueOf(role);
        if (users.findByEmail(user.email).isPresent()) throw taken();
        user.passwordHash = encoder.encode(password);
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException duplicate) {
            throw taken();
        }
        if (user.role == Role.CANDIDATE) {
            CandidateProfile profile = new CandidateProfile();
            profile.userId = user.id;
            profile.fullName = username;
            candidates.save(profile);
        } else {
            Provider provider = new Provider();
            provider.userId = user.id;
            provider.orgName = "Demo team " + username;
            provider.orgType = "Mock";
            providers.save(provider);
        }
        return auth.login(user.email, password);
    }

    private ApiException taken() {
        return ApiException.badRequest("That demo username is taken. Try another.");
    }
}
