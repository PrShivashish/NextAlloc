package in.nextalloc.web;

import in.nextalloc.service.RegistrationService;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

@RestController
@ConditionalOnProperty(name = "nextalloc.public-demo", havingValue = "true")
public class RegistrationController {
    private final RegistrationService registration;

    public RegistrationController(RegistrationService registration) {
        this.registration = registration;
    }

    public record Registration(String username, String password, String role) {}

    @PostMapping("/api/auth/register")
    public Map<String, Object> register(@RequestBody Registration request) {
        var result = registration.register(request.username(), request.password(), request.role());
        return Map.of("token", result.token(), "user", result.user());
    }
}
