package com.ppz.projekty.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.unit.dp
import com.ppz.projekty.ui.theme.glassBackground
import com.ppz.projekty.ui.theme.glassBorder

@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(16.dp),
    highlighted: Boolean = false,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
){
    val accent = MaterialTheme.colorScheme.primary
    val border = if (highlighted) SolidColor(accent.copy(alpha = 0.6f)) else glassBorder()

    Column(
        modifier = modifier
            .clip(shape)
            .background(glassBackground(), shape)
            .then(if (highlighted) Modifier.background(accent.copy(alpha = 0.12f), shape) else Modifier)
            .border(1.dp, border, shape)
            .then(
                if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier
            ),
        content = content
    )
}