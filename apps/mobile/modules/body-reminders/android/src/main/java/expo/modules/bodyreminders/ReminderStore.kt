package expo.modules.bodyreminders

import android.content.Context
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject

// What the reminders keep on the phone, readable with the app closed.
class ReminderStore(context: Context) {
  private val prefs = context.getSharedPreferences("hevier_reminders", Context.MODE_PRIVATE)

  // ReminderPlan in types/body.ts
  var plan: JSONObject
    get() = JSONObject(prefs.getString("plan", null) ?: """{"items":[]}""")
    set(value) = prefs.edit(commit = true) { putString("plan", value.toString()) }

  // Reminders up to this time were shown.
  var shownAt: Long
    get() = prefs.getLong("shownAt", 0)
    set(value) = prefs.edit(commit = true) { putLong("shownAt", value) }

  // When "Tomorrow instead" put the measures, as the times of the plan; null: it wasn't tapped.
  var later: String?
    get() = prefs.getString("later", null)
    set(value) = prefs.edit(commit = true) { putString("later", value) }

  // WeightReply[] in types/body.ts: typed, not in the database yet.
  var replies: JSONArray
    get() = JSONArray(prefs.getString("replies", null) ?: "[]")
    set(value) = prefs.edit(commit = true) { putString("replies", value.toString()) }

  // The last weight, {value, day}: a reply not in the database yet, else the plan's.
  fun lastWeight(): JSONObject? {
    val all = replies
    if (all.length() == 0) return plan.optJSONObject("last")
    val reply = all.getJSONObject(all.length() - 1)
    return JSONObject().put("value", reply.getDouble("value")).put("day", ReminderText.dayKey(reply.getLong("at")))
  }
}
