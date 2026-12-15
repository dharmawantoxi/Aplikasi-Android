package id.noveltranslate.app

import android.animation.ValueAnimator
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.View
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class SplashActivity : Activity() {
    private val handler = Handler(Looper.getMainLooper())
    private var animation: ValueAnimator? = null
    private lateinit var progress: ProgressBar
    private var deadline: Long = 0

    private val openHome = Runnable {
        if (!isFinishing && !isDestroyed) {
            startActivity(Intent(this, MainActivity::class.java))
            overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out)
            finish()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val restored = savedInstanceState?.getLong(STATE_DEADLINE, 0L) ?: 0L
        deadline = SplashTiming.deadline(SystemClock.elapsedRealtime(), restored)
        buildScreen()
    }

    override fun onResume() {
        super.onResume()
        handler.removeCallbacks(openHome)
        val remaining = SplashTiming.remaining(SystemClock.elapsedRealtime(), deadline)
        if (remaining == 0L) {
            handler.post(openHome)
            return
        }
        progress.progress = SplashTiming.progress(remaining)
        animation?.cancel()
        animation = ValueAnimator.ofInt(progress.progress, 100).apply {
            duration = remaining
            interpolator = LinearInterpolator()
            addUpdateListener { progress.progress = it.animatedValue as Int }
            start()
        }
        handler.postDelayed(openHome, remaining)
    }

    override fun onPause() {
        handler.removeCallbacks(openHome)
        animation?.cancel()
        animation = null
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putLong(STATE_DEADLINE, deadline)
        super.onSaveInstanceState(outState)
    }

    override fun onDestroy() {
        handler.removeCallbacks(openHome)
        animation?.cancel()
        super.onDestroy()
    }

    private fun buildScreen() {
        val root = FrameLayout(this)
        val frame = GradientDrawable().apply {
            setColor(Color.BLACK)
            setStroke(dp(2), BLUE)
        }
        root.background = frame
        setupDarkWindow(root)

        val scroll = ScrollView(this).apply {
            isFillViewport = true
            isVerticalScrollBarEnabled = false
            clipToPadding = false
        }
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(24), dp(16), dp(24), dp(16))
        }
        scroll.addView(content, FrameLayout.LayoutParams(-1, -2))
        root.addView(scroll, FrameLayout.LayoutParams(-1, -1))

        val config = resources.configuration
        val logoSize = minOf(300, maxOf(96, minOf(config.screenWidthDp - 48, config.screenHeightDp - 230)))
        val logo = ImageView(this).apply {
            setImageResource(R.drawable.splash_logo)
            scaleType = ImageView.ScaleType.FIT_CENTER
            contentDescription = getString(R.string.splash_logo_description)
        }
        content.addView(logo, LinearLayout.LayoutParams(dp(logoSize), dp(logoSize)))

        val title = TextView(this).apply {
            text = getString(R.string.app_name)
            textSize = 19f
            setTextColor(Color.WHITE)
            typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL)
            gravity = Gravity.CENTER
        }
        content.addView(title, LinearLayout.LayoutParams(-1, -2))

        val version = try {
            val info = packageManager.getPackageInfo(packageName, 0)
            info.versionName?.takeIf { it.isNotBlank() }?.let { getString(R.string.splash_version, it) }.orEmpty()
        } catch (_: PackageManager.NameNotFoundException) {
            ""
        }
        val versionLabel = TextView(this).apply {
            text = version
            textSize = 13f
            setTextColor(SECONDARY_TEXT)
            gravity = Gravity.CENTER
            setPadding(0, dp(4), 0, 0)
        }
        content.addView(versionLabel, LinearLayout.LayoutParams(-1, -2))

        val loading = TextView(this).apply {
            text = getString(R.string.splash_loading)
            textSize = 14f
            setTextColor(BLUE)
            gravity = Gravity.CENTER
            setPadding(0, dp(16), 0, dp(8))
        }
        content.addView(loading, LinearLayout.LayoutParams(-1, -2))

        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            isIndeterminate = false
            progressTintList = android.content.res.ColorStateList.valueOf(BLUE)
            progressBackgroundTintList = android.content.res.ColorStateList.valueOf(TRACK)
            contentDescription = getString(R.string.splash_progress_description)
        }
        content.addView(progress, LinearLayout.LayoutParams(-1, dp(8)))

        val copyright = TextView(this).apply {
            text = getString(R.string.splash_copyright)
            textSize = 11f
            setTextColor(SECONDARY_TEXT)
            gravity = Gravity.CENTER
            setPadding(0, dp(22), 0, 0)
        }
        content.addView(copyright, LinearLayout.LayoutParams(-1, -2))
        setContentView(root)
    }

    private fun setupDarkWindow(root: View) {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.BLACK
        window.navigationBarColor = Color.BLACK
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density + 0.5f).toInt()

    companion object {
        private const val STATE_DEADLINE = "splash_deadline"
        private val BLUE = 0xFF1E88E5.toInt()
        private val TRACK = 0xFF1A1A1A.toInt()
        private val SECONDARY_TEXT = 0xFF888888.toInt()
    }
}
