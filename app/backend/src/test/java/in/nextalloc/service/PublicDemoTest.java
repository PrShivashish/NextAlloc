package in.nextalloc.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "nextalloc.public-demo=true",
    "nextalloc.jwt.secret=integration-test-only-do-not-deploy-this-test-value-0123456789",
    "spring.datasource.url=jdbc:h2:mem:practice;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE"
})
@AutoConfigureMockMvc(printOnlyOnFailure = false, print = org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint.NONE)
class PublicDemoTest {
    @Autowired MockMvc http;
    @Autowired ObjectMapper mapper;

    @Test
    void practiceAccountsHaveSeparateWorkspaces() throws Exception {
        String password = UUID.randomUUID().toString();
        for (String role : new String[]{"CANDIDATE", "PROVIDER"}) {
            boolean candidate = role.equals("CANDIDATE");
            String name = candidate ? "river_27" : "pluto_10";
            String body = mapper.writeValueAsString(Map.of("username", name, "password", password, "role", role));
            String result = http.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value(role))
                .andReturn().getResponse().getContentAsString();
            String bearer = "Bearer " + mapper.readTree(result).get("token").asText();
            String profile = "/api/candidates/me/profile";
            String org = "/api/providers/me";
            http.perform(get(candidate ? profile : org).header("Authorization", bearer)).andExpect(status().isOk());
            http.perform(get(candidate ? org : profile).header("Authorization", bearer)).andExpect(status().isForbidden());
            http.perform(get("/api/admin/scenarios").header("Authorization", bearer)).andExpect(status().isForbidden());
            http.perform(post("/api/candidates/me/resume").header("Authorization", bearer)).andExpect(status().isForbidden());
            http.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
            http.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("email", name + "@mock.invalid", "password", password))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value(role));
        }
        http.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(Map.of("username","visitor","role","ADMIN","password",password))))
            .andExpect(status().isBadRequest());
        http.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(Map.of("email","admin@nextalloc.in","password",password))))
            .andExpect(status().isBadRequest());
    }
}
