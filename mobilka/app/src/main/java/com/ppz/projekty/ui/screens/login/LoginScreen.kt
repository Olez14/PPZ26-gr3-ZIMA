package com.ppz.projekty.ui.screens.login

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.ppz.projekty.R
import com.ppz.projekty.ui.components.FlameBackground
import com.ppz.projekty.ui.components.GlassCard
import com.ppz.projekty.ui.theme.Orange500
import com.ppz.projekty.ui.theme.ProjektYTheme
import com.ppz.projekty.ui.theme.avatarGradient
import com.ppz.projekty.ui.theme.primaryGradient


@Composable
fun LoginScreen(
    uiState: LoginUiState,
    onPasswordChange: (String) -> Unit,
    onConfirmPasswordChange: (String) -> Unit,
    onUsernameChange: (String) -> Unit,
    onModeChange: (isRegister: Boolean) -> Unit,
    onSubmit: () -> Unit
){
    val buttonShape = RoundedCornerShape(12.dp)

    FlameBackground(
        modifier = Modifier.imePadding(),
        contentAlignment = Alignment.Center
    ){
        GlassCard(
            modifier = Modifier.padding(horizontal = 16.dp),
            shape = RoundedCornerShape(28.dp)
        ){
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ){
                Box(
                    modifier = Modifier
                        .shadow(24.dp, RoundedCornerShape(18.dp), ambientColor = Orange500, spotColor = Orange500)
                        .background(avatarGradient(), RoundedCornerShape(18.dp))
                        .size(56.dp),
                    contentAlignment = Alignment.Center
                ){
                    Icon(painterResource(R.drawable.baseline_local_fire_department_24), null, tint = Color.White)
                }
                Text(stringResource(R.string.app_name), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ){
                    Icon(painterResource(R.drawable.outline_lock_24), null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(14.dp))
                    Text("Szyfrowany komunikator", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
                }


                AuthTabSwitcher(selectedTab = if (uiState.isRegister) 1 else 0, onTabSelected = { onModeChange(it == 1) })

                AuthTextField(label = "Nazwa Użytkownika", value = uiState.username, onValueChange = onUsernameChange)

                AuthTextField(label = "Hasło", value = uiState.password, onValueChange = onPasswordChange, KeyboardType.Password, isPassword = true)

                if(uiState.isRegister) {
                    AuthTextField(label = "Powtórz hasło", value = uiState.confirmPassword, onValueChange = onConfirmPasswordChange, KeyboardType.Password, isPassword = true)
                }

                if (uiState.errorMessage != null) {
                    Text(
                        text = uiState.errorMessage,
                        color = MaterialTheme.colorScheme.error,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Button(
                    onClick = onSubmit,
                    enabled = !uiState.isLoading,
                    shape = buttonShape,
                    colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                    modifier = Modifier
                        .fillMaxWidth()
                        .shadow(24.dp, RoundedCornerShape(12.dp), ambientColor = Orange500, spotColor = Orange500)
                        .background(primaryGradient(), buttonShape)
                ){
                    if (uiState.isLoading){
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                    } else {
                        Text(if (uiState.isRegister) "Załóż konto" else "Zaloguj się", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun AuthTabSwitcher(
    selectedTab: Int,
    onTabSelected: (Int) -> Unit
){
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(
                MaterialTheme.colorScheme.onSurface.copy(alpha = 0.05f),
                RoundedCornerShape(16.dp)
            )
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            .padding(4.dp)
    ){
        AuthTab(
            text = "Logowanie",
            selected = selectedTab == 0,
            onClick = { onTabSelected(0) },
            modifier = Modifier.weight(1f)
        )
        AuthTab(
            text = "Rejestracja",
            selected = selectedTab == 1,
            onClick = { onTabSelected(1) },
            modifier = Modifier.weight(1f)
        )
    }
}
@Composable
private fun AuthTab(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tabShape = RoundedCornerShape(12.dp)

    val gradientAlpha by animateFloatAsState(
        targetValue = if (selected) 1f else 0f,
        label = "tabGradient"
    )
    val textColor by animateColorAsState(
        targetValue = if (selected) MaterialTheme.colorScheme.onPrimary
        else MaterialTheme.colorScheme.onSurfaceVariant,
        label = "tabText"
    )

    Box(
        modifier = modifier
            .clip(tabShape)
            .background(
                brush = primaryGradient(),
                shape = tabShape,
                alpha = gradientAlpha
            )
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            color = textColor,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.SemiBold
        )
    }
}

@Composable
private fun AuthTextField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    keyboardType: KeyboardType = KeyboardType.Text,
    isPassword: Boolean = false
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            shape = RoundedCornerShape(12.dp),
            visualTransformation = if (isPassword) PasswordVisualTransformation() else VisualTransformation.None,
            keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
            colors = OutlinedTextFieldDefaults.colors(
                unfocusedContainerColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.05f),
                focusedContainerColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.05f),
                unfocusedBorderColor = MaterialTheme.colorScheme.outline,
                focusedBorderColor = MaterialTheme.colorScheme.primary
            )
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun LoginScreenPreview(){
    ProjektYTheme {
        LoginScreen(
            uiState = LoginUiState(errorMessage = "Podaj poprawny adres e-mail"), onPasswordChange = { }, onConfirmPasswordChange = { }, onUsernameChange = { },
            onModeChange = { }, onSubmit = { }
        )
    }
}

