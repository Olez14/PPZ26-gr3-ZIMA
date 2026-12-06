package com.ppz.projekty.ui.theme

import androidx.compose.material3.MaterialTheme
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

fun avatarGradient() = Brush.linearGradient(
    listOf(Orange400, Orange500, Red700)
)