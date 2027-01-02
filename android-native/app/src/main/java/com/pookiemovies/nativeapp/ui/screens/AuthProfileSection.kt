package com.pookiemovies.nativeapp.ui.screens

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Logout
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pookiemovies.nativeapp.data.AppPreferences
import com.pookiemovies.nativeapp.data.AuthUser
import com.pookiemovies.nativeapp.data.PookieApi
import com.pookiemovies.nativeapp.ui.theme.DisplayFont
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette
import com.pookiemovies.nativeapp.ui.theme.MonoFont
import com.pookiemovies.nativeapp.ui.theme.SansFont
import kotlinx.coroutines.launch

@Composable
fun AuthProfileCard() {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var user by remember { mutableStateOf<AuthUser?>(null) }
    var checking by remember { mutableStateOf(true) }
    var mode by remember { mutableStateOf("signin") } // signin | signup | otp
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var otpCode by remember { mutableStateOf("") }
    var otpToken by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        user = PookieApi.fetchMe()
        checking = false
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedContainerColor = palette.surfaceMuted,
        unfocusedContainerColor = palette.surfaceMuted,
        focusedBorderColor = palette.accent,
        unfocusedBorderColor = palette.border,
        focusedTextColor = palette.ink,
        unfocusedTextColor = palette.ink,
    )

    Surface(
        shape = RoundedCornerShape(24.dp),
        color = palette.surface,
        border = BorderStroke(2.dp, palette.cardBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (checking) {
                Box(modifier = Modifier.fillMaxWidth().padding(18.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = palette.accent, modifier = Modifier.size(26.dp))
                }
            } else if (user != null) {
                val u = user!!
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .clip(CircleShape)
                            .background(palette.accent),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = u.name.take(1).uppercase(),
                            fontFamily = DisplayFont,
                            fontSize = 26.sp,
                            color = Color.White,
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(u.name, fontFamily = SansFont, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = palette.ink)
                        Text(u.email, fontFamily = MonoFont, fontSize = 11.sp, color = palette.inkMuted)
                        Text("Cloud Watchlist · ${u.watchlistCount} saved", fontFamily = MonoFont, fontSize = 10.sp, color = palette.accent)
                    }
                }

                OutlinedButton(
                    onClick = {
                        scope.launch {
                            PookieApi.logout()
                            AppPreferences.setSessionCookie(context, "")
                            user = null
                            Toast.makeText(context, "Signed out", Toast.LENGTH_SHORT).show()
                        }
                    },
                    shape = CircleShape,
                    border = BorderStroke(1.dp, palette.border),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Rounded.Logout, null, tint = palette.ink, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.size(6.dp))
                    Text("Sign Out", fontFamily = SansFont, color = palette.ink, fontWeight = FontWeight.Bold)
                }
            } else {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("signin" to "Sign In", "signup" to "Create Account").forEach { (id, label) ->
                        val active = mode == id || (mode == "otp" && id == "signup")
                        Surface(
                            shape = CircleShape,
                            color = if (active) palette.accent else palette.surfaceMuted,
                            modifier = Modifier.clickable {
                                mode = id
                                errorMsg = ""
                            },
                        ) {
                            Text(
                                text = label,
                                fontFamily = SansFont,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (active) Color.White else palette.ink,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                            )
                        }
                    }
                }

                if (mode == "otp") {
                    Text(
                        text = "Enter the 6-digit verification code sent to $email",
                        fontFamily = SansFont,
                        fontSize = 12.5.sp,
                        color = palette.inkMuted,
                    )
                    OutlinedTextField(
                        value = otpCode,
                        onValueChange = { otpCode = it.filter(Char::isDigit).take(6) },
                        label = { Text("6-digit OTP code", fontFamily = SansFont) },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        enabled = !busy && otpCode.length == 6,
                        onClick = {
                            scope.launch {
                                busy = true
                                errorMsg = ""
                                val (u, err) = PookieApi.verifySignupOtp(email, otpCode, otpToken)
                                if (u != null) {
                                    AppPreferences.setSessionCookie(context, PookieApi.activeSessionCookie)
                                    user = u
                                    Toast.makeText(context, "Welcome, ${u.name}!", Toast.LENGTH_SHORT).show()
                                } else {
                                    errorMsg = err
                                }
                                busy = false
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        shape = CircleShape,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(if (busy) "Verifying…" else "Verify & Continue", fontFamily = SansFont, fontWeight = FontWeight.Bold)
                    }
                } else {
                    if (mode == "signup") {
                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it },
                            label = { Text("Name", fontFamily = SansFont) },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            colors = fieldColors,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email", fontFamily = SansFont) },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Password", fontFamily = SansFont) },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        enabled = !busy && email.isNotBlank() && password.length >= 6 && (mode == "signin" || name.length >= 2),
                        onClick = {
                            scope.launch {
                                busy = true
                                errorMsg = ""
                                if (mode == "signin") {
                                    val (u, err) = PookieApi.loginWithPassword(email, password)
                                    if (u != null) {
                                        AppPreferences.setSessionCookie(context, PookieApi.activeSessionCookie)
                                        user = u
                                        Toast.makeText(context, "Signed in as ${u.name}", Toast.LENGTH_SHORT).show()
                                    } else {
                                        errorMsg = err
                                    }
                                } else {
                                    val (tok, err) = PookieApi.sendSignupOtp(name, email, password)
                                    if (err.isBlank()) {
                                        otpToken = tok
                                        mode = "otp"
                                    } else {
                                        errorMsg = err
                                    }
                                }
                                busy = false
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        shape = CircleShape,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = when {
                                busy -> "Please wait…"
                                mode == "signin" -> "Sign In"
                                else -> "Send Verification Code"
                            },
                            fontFamily = SansFont,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                if (errorMsg.isNotBlank()) {
                    Text(errorMsg, fontFamily = SansFont, fontSize = 12.sp, color = Color(0xFFFF6B8A))
                }
            }
        }
    }
}
