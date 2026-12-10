package com.employeedirectory.api;

import com.employeedirectory.api.security.FirebaseTokenVerifier;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
class EmployeeDirectoryApiApplicationTests {

	@MockitoBean
	private FirebaseTokenVerifier firebaseTokenVerifier;

	@Test
	void contextLoads() {
	}

}
