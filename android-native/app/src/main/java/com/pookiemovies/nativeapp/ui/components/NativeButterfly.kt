package com.pookiemovies.nativeapp.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Exact native Jetpack Compose 3D hinged-wing PookieM Rose butterfly matching
 * PookieBowSvg + TravelingBow on web:
 * - True 3D perspective rotationY() wing hinges
 * - Veined plum/rose/pearl radial gradient wings & warm gold antennae
 * - Follows scroll progress smoothly along a curved upright sway path
 */
@Composable
fun NativeTravelingButterfly(
    scrollProgress: Float, // 0f at hero M, 0..1 across feed
    isScrolling: Boolean,
    modifier: Modifier = Modifier,
) {
    val config = LocalConfiguration.current
    val density = LocalDensity.current
    val screenW = with(density) { config.screenWidthDp.dp.toPx() }
    val screenH = with(density) { config.screenHeightDp.dp.toPx() }

    val inf = rememberInfiniteTransition(label = "pkmBf")
    val flapAngle by inf.animateFloat(
        initialValue = 10f,
        targetValue = 70f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = if (isScrolling) 190 else 1450, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "wingFlap",
    )
    val idleTime by inf.animateFloat(
        initialValue = 0f,
        targetValue = (2 * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 3800, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "idleWobble",
    )

    val p = scrollProgress.coerceIn(0f, 1f)
    // Smooth detach from hero M right above the hero banner
    val detachT = ((p - 0.01f) / 0.14f).coerceIn(0f, 1f)
    val smoothDetach = detachT * detachT * (3f - 2f * detachT)

    val heroX = screenW * 0.5f + with(density) { 80.dp.toPx() }
    val heroY = with(density) { 88.dp.toPx() }

    val swayAmp = minOf(screenW * 0.28f, with(density) { 120.dp.toPx() })
    val flightX = screenW * 0.5f + sin(p * PI * 3.5).toFloat() * swayAmp + sin(idleTime) * 10f * smoothDetach
    val flightY = (screenH * 0.22f) + (screenH * 0.34f * p) + cos(p * PI * 7.0).toFloat() * 14f + cos(idleTime) * 8f * smoothDetach

    val x = heroX + (flightX - heroX) * smoothDetach
    val y = heroY + (flightY - heroY) * smoothDetach
    val tiltDeg = if (smoothDetach < 0.05f) 18f else (cos(p * PI * 3.5).toFloat() * 20f + sin(idleTime) * 5f)
    val sizePx = with(density) { 42.dp.toPx() }

    Box(
        modifier = modifier
            .offset { IntOffset((x - sizePx / 2f).roundToInt(), (y - sizePx / 2f).roundToInt()) }
            .size(42.dp)
            .graphicsLayer {
                rotationZ = tiltDeg
                val s = 0.92f + smoothDetach * 0.22f
                scaleX = s
                scaleY = s
            },
    ) {
        // Left 3D hinged wing
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    transformOrigin = TransformOrigin(0.5f, 0.5f)
                    rotationY = flapAngle
                    cameraDistance = 10f * density.density
                    scaleX = -1f
                },
        ) {
            drawHalfWing()
        }

        // Right 3D hinged wing
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    transformOrigin = TransformOrigin(0.5f, 0.5f)
                    rotationY = -flapAngle
                    cameraDistance = 10f * density.density
                },
        ) {
            drawHalfWing()
        }

        // Center body + curved gold antennae
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            drawOval(
                color = Color(0xFF1B0A12),
                topLeft = Offset(w * 0.468f, h * 0.31f),
                size = androidx.compose.ui.geometry.Size(w * 0.064f, h * 0.46f),
            )
            drawCircle(
                color = Color(0xFF1B0A12),
                radius = w * 0.042f,
                center = Offset(w * 0.5f, h * 0.30f),
            )
            val antL = Path().apply {
                moveTo(w * 0.49f, h * 0.28f)
                quadraticBezierTo(w * 0.44f, h * 0.14f, w * 0.36f, h * 0.11f)
            }
            val antR = Path().apply {
                moveTo(w * 0.51f, h * 0.28f)
                quadraticBezierTo(w * 0.56f, h * 0.14f, w * 0.64f, h * 0.11f)
            }
            drawPath(antL, Color(0xFFF4C76B), style = Stroke(width = w * 0.02f, cap = StrokeCap.Round))
            drawPath(antR, Color(0xFFF4C76B), style = Stroke(width = w * 0.02f, cap = StrokeCap.Round))
            drawCircle(Color(0xFFF4C76B), radius = w * 0.017f, center = Offset(w * 0.36f, h * 0.11f))
            drawCircle(Color(0xFFF4C76B), radius = w * 0.017f, center = Offset(w * 0.64f, h * 0.11f))
        }
    }
}

private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawHalfWing() {
    val w = size.width
    val h = size.height
    val cx = w * 0.5f
    val halfW = w * 0.5f

    fun px(x: Float) = cx + (x / 50f) * halfW
    fun py(y: Float) = (y / 100f) * h

    val upper = Path().apply {
        moveTo(px(1f), py(48f))
        cubicTo(px(6f), py(20f), px(26f), py(4f), px(47f), py(8f))
        cubicTo(px(53f), py(24f), px(40f), py(47f), px(1f), py(52f))
        close()
    }
    val lower = Path().apply {
        moveTo(px(1f), py(51f))
        cubicTo(px(28f), py(46f), px(48f), py(62f), px(40f), py(78f))
        cubicTo(px(34f), py(97f), px(9f), py(90f), px(1f), py(58f))
        close()
    }

    val brush = Brush.radialGradient(
        colors = listOf(Color(0xFF3C0E24), Color(0xFFFF4D7C), Color(0xFFFFE4EF)),
        center = Offset(cx, h * 0.5f),
        radius = halfW * 1.15f,
    )
    drawPath(upper, brush = brush)
    drawPath(lower, brush = brush)
    drawPath(
        upper,
        color = Color(0xFF1B0A12),
        style = Stroke(width = w * 0.032f, join = StrokeJoin.Round),
    )
    drawPath(
        lower,
        color = Color(0xFF1B0A12),
        style = Stroke(width = w * 0.032f, join = StrokeJoin.Round),
    )

    // Delicate wing veins
    val veinColor = Color(0xA61B0A12)
    val vw = w * 0.012f
    drawLine(veinColor, Offset(px(2f), py(49f)), Offset(px(38f), py(16f)), strokeWidth = vw)
    drawLine(veinColor, Offset(px(2f), py(49f)), Offset(px(42f), py(31f)), strokeWidth = vw)
    drawLine(veinColor, Offset(px(2f), py(54f)), Offset(px(34f), py(76f)), strokeWidth = vw)
    drawLine(veinColor, Offset(px(2f), py(54f)), Offset(px(18f), py(82f)), strokeWidth = vw)

    // Pearl spots
    drawCircle(Color(0xFFFFFAFC), radius = w * 0.022f, center = Offset(px(42f), py(14f)))
    drawCircle(Color(0xFFFFFAFC), radius = w * 0.015f, center = Offset(px(44f), py(22f)))
    drawCircle(Color(0xFFFFFAFC), radius = w * 0.02f, center = Offset(px(35f), py(83f)))
}
