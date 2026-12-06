package com.ppz.projekty.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

@Composable
fun primaryGradient() = Brush.horizontalGradient(
    listOf(
        MaterialTheme.colorScheme.primary,
        MaterialTheme.colorScheme.primaryContainer,
        MaterialTheme.colorScheme.secondary
    )
)

fun glassBackground() = Brush.linearGradient(
    listOf(Color.White.copy(alpha = 0.1f), Color(0xFF0C0908).copy(alpha = 0.5f))
)

@Composable
fun glassBorder() = Brush.verticalGradient(
    listOf(
        Color.White.copy(alpha = 0.28f),
        Color.White.copy(alpha = 0.1f),
        MaterialTheme.colorScheme.primary.copy(alpha = 0.25f)
    )
)

private val avatarPalettes = listOf(
    listOf(Orange400, Orange500, Red700),
    listOf(Color(0xFFF87171), Color(0xFFDC2626)),
    listOf(Color(0xFFFBBF24), Color(0xFFD97706)),
    listOf(Color(0xFFFB7185), Color(0xFFE11D48)),
    listOf(Orange600, Color(0xFF9A3412)),
    listOf(Color(0xFFF472B6), Orange500)
)

val avatarColorCount: Int = avatarPalettes.size

fun avatarGradient(index: Int = 0) = Brush.linearGradient(
    avatarPalettes.getOrElse(index) { avatarPalettes[0] }
)

@Composable
fun glassTextFieldColors() = OutlinedTextFieldDefaults.colors(
    unfocusedContainerColor = Color.Black.copy(alpha = 0.3f),
    focusedContainerColor = Color.Black.copy(alpha = 0.3f),
    unfocusedBorderColor = MaterialTheme.colorScheme.outline,
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedLeadingIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
    focusedLeadingIconColor = MaterialTheme.colorScheme.primary
)