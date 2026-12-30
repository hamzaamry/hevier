package expo.modules.bodyreminders

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToLong

// The words of the reminders, in the app's own style (lib/format/date.ts, lib/body/day.ts againstLast).
object ReminderText {
  private fun format(pattern: String) = SimpleDateFormat(pattern, Locale.US)

  // "2026-11-29"
  fun dayKey(at: Long): String = format("yyyy-MM-dd").format(Date(at))

  // "2026-11-29T08:00", in the time zone the phone is in now
  fun millis(localTime: String): Long = format("yyyy-MM-dd'T'HH:mm").parse(localTime)!!.time

  // "Nov 29", or "Nov 29, 2025" when it isn't this year.
  private fun date(day: String): String {
    val then = format("yyyy-MM-dd").parse(day) ?: return day
    val thisYear = Calendar.getInstance().get(Calendar.YEAR).toString() == day.take(4)
    return format(if (thisYear) "MMM d" else "MMM d, yyyy").format(then)
  }

  fun rounded(value: Double) = (value * 10).roundToLong() / 10.0

  // "81.9", "82"
  fun number(value: Double): String {
    val n = rounded(value)
    return if (n % 1.0 == 0.0) n.toLong().toString() else n.toString()
  }

  fun lastTime(last: JSONObject?, unit: String) =
    if (last == null) "Your first weigh-in" else "Last time: ${number(last.getDouble("value"))} $unit, ${date(last.getString("day"))}"

  // "0.4 kg over Nov 29"
  fun against(last: JSONObject?, value: Double, unit: String): String {
    if (last == null) return "Your first weigh-in"
    val change = rounded(value - rounded(last.getDouble("value")))
    val date = date(last.getString("day"))
    return if (change == 0.0) "Same as $date" else "${number(abs(change))} $unit ${if (change > 0) "over" else "under"} $date"
  }

  // "81,9", "81.9 kg"; null when it is no weight.
  fun parse(text: String, unit: String, min: Double, max: Double): Double? {
    val value = text.trim().lowercase(Locale.US).removeSuffix(unit).trim().replace(',', '.').toDoubleOrNull() ?: return null
    return rounded(value).takeIf { it in min..max }
  }
}
