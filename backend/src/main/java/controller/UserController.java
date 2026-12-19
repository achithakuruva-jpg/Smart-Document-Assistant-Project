package com.smartdoc.smartdocumentassistant.controller;

import com.smartdoc.smartdocumentassistant.entity.User;
import com.smartdoc.smartdocumentassistant.repository.UserRepository;
import com.smartdoc.smartdocumentassistant.dto.LoginRequest;
import com.smartdoc.smartdocumentassistant.dto.LoginResponse;
import com.smartdoc.smartdocumentassistant.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // Registration API
    @PostMapping("/register")
    public ResponseEntity<String> registerUser(@RequestBody User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
            return ResponseEntity.badRequest()
                    .body("Email already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        userRepository.save(user);

        return ResponseEntity.ok("User registered successfully!");
    }

    // Login API with JWT
    @PostMapping("/login")
    public ResponseEntity<?> loginUser(
            @RequestBody LoginRequest loginRequest) {

        User user = userRepository.findByEmail(loginRequest.getEmail());

        if (user == null) {
            return ResponseEntity.badRequest()
                    .body("Email not registered");
        }

        if (!passwordEncoder.matches(
                loginRequest.getPassword(), user.getPassword())) {

            return ResponseEntity.badRequest()
                    .body("Incorrect password");
        }

        String token = jwtService.generateToken(user.getEmail());

        LoginResponse response = new LoginResponse(
                "Login successful!",
                token
        );

        return ResponseEntity.ok(response);
    }
}