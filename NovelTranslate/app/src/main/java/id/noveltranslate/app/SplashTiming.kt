package id.noveltranslate.app

internal object SplashTiming {
    const val DURATION_MS = 3_000L

    fun deadline(now: Long, restored: Long): Long =
        if (restored > 0 && restored <= now + DURATION_MS) restored else now + DURATION_MS

    fun remaining(now: Long, deadline: Long): Long =
        (deadline - now).coerceIn(0L, DURATION_MS)

    fun progress(remaining: Long): Int {
        val bounded = remaining.coerceIn(0L, DURATION_MS)
        return ((DURATION_MS - bounded) * 100 / DURATION_MS).toInt()
    }
}
