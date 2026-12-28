package expo.modules.pixelfire

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.Shader
import android.os.SystemClock
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.views.ExpoView
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin
import kotlin.random.Random

// Plays a sprite sheet from assets/fire (made by scripts/design/bake-fire.ts) with hard-edged blocks.

class FireClip : Record {
  @Field val sheet: String = ""
  @Field val w: Int = 1
  @Field val h: Int = 1
  @Field val frames: Int = 1
  @Field val columns: Int = 1
  @Field val ms: Double = 33.0
  @Field val loop: Boolean = false
  @Field val glow: Double = 0.0 // ms of one breath of the light behind it; 0 = no light
}

// Opened sheets stay open: about 7 MB for all of them.
private object Sheets {
  private val open = ConcurrentHashMap<String, Bitmap>()

  fun get(context: Context, name: String): Bitmap? =
    open[name]
      ?: context.assets.open("fire/$name.png").use { BitmapFactory.decodeStream(it) }?.also { open[name] = it }
}

class PixelFireView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val paint = Paint().apply { isFilterBitmap = false }
  private val light = Paint(Paint.ANTI_ALIAS_FLAG)
  private val from = Rect()
  private val to = Rect()
  private var clip: FireClip? = null
  private var sheet: Bitmap? = null
  private var startedAt = 0L

  init {
    setWillNotDraw(false)
  }

  fun play(next: FireClip) {
    clip = next
    sheet = runCatching { Sheets.get(context, next.sheet) }.getOrNull()
    startedAt = 0
    invalidate()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (w == 0 || h == 0) return
    val white = intArrayOf(Color.argb(200, 255, 255, 255), Color.argb(90, 255, 255, 255), Color.TRANSPARENT)
    light.shader = RadialGradient(w / 2f, h / 2f, min(w, h) / 2f, white, floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val clip = clip ?: return
    val sheet = sheet ?: return
    val now = SystemClock.uptimeMillis()
    // From the first picture drawn, not from mounting. A loop starts anywhere, so two flames never move together.
    if (startedAt == 0L) startedAt = if (clip.loop) now - (Random.nextDouble() * clip.frames * clip.ms).toLong() else now
    val passed = now - startedAt
    val count = (passed / clip.ms).toInt()
    if (!clip.loop && count >= clip.frames) return
    if (clip.glow > 0) {
      light.alpha = (170 + 85 * sin(passed / clip.glow * 2 * PI)).toInt()
      canvas.drawCircle(width / 2f, height / 2f, min(width, height) / 2f, light)
    }
    val frame = count % clip.frames
    val left = frame % clip.columns * clip.w
    val top = frame / clip.columns * clip.h
    from.set(left, top, left + clip.w, top + clip.h)
    to.set(0, 0, width, height)
    canvas.drawBitmap(sheet, from, to, paint)
    postInvalidateDelayed(((count + 1) * clip.ms - passed).toLong().coerceAtLeast(1))
  }
}

class PixelFireModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PixelFire")

    // Off the main thread, so the first show doesn't wait for its pictures.
    AsyncFunction("open") { names: List<String> ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      names.forEach { Sheets.get(context, it) }
    }

    View(PixelFireView::class) {
      Prop("clip") { view: PixelFireView, clip: FireClip -> view.play(clip) }
    }
  }
}
