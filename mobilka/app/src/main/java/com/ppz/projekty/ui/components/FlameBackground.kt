package com.ppz.projekty.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

@Composable
fun FlameBackground(
    modifier: Modifier = Modifier,
    contentAlignment: Alignment = Alignment.TopStart,
    content: @Composable BoxScope.() -> Unit
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .drawBehind {
                fun glow(color: Color, x: Float, y: Float, r: Float) = drawRect(
                    Brush.radialGradient(
                        colors = listOf(color, Color.Transparent),
                        center = Offset(size.width * x, size.height * y),
                        radius = size.width * r
                    )
                )
                glow(Color(0xFFF59E0B).copy(alpha = 0.45f), 0.0f, 0.15f, 1.1f)  // bursztyn, lewa góra
                glow(Color(0xFFF97316).copy(alpha = 0.6f), 0.3f, 0.75f, 1.3f)   // pomarańcz, lewy dół
                glow(Color(0xFFDC2626).copy(alpha = 0.25f), 1.0f, 0.5f, 0.9f)   // czerwień, prawa
                drawRect(Color(0xFF060505).copy(alpha = 0.35f))
                drawRect(
                    Brush.radialGradient(
                        0.15f to Color.Transparent,
                        1.0f to Color(0xFF050404).copy(alpha = 0.6f),
                        center = center,
                        radius = size.maxDimension * 0.7f
                    )
                )
            },
        contentAlignment = contentAlignment,
        content = content
    )
}