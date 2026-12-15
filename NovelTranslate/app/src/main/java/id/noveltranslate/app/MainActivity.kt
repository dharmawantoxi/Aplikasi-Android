package id.noveltranslate.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.lifecycleScope
import com.google.android.material.button.MaterialButton
import com.google.android.material.progressindicator.LinearProgressIndicator
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.TextRecognizer
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions
import com.google.mlkit.vision.text.japanese.JapaneseTextRecognizerOptions
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.InputStreamReader

class MainActivity : AppCompatActivity() {
    private data class LanguageChoice(val name: String, val code: String)

    private val languages = listOf(
        LanguageChoice("Bahasa Indonesia", "id"),
        LanguageChoice("English (Inggris)", "en"),
        LanguageChoice("日本語 · Jepang", "ja"),
        LanguageChoice("简体中文 · Mandarin", "zh"),
        LanguageChoice("한국어 · Korea", "ko"),
        LanguageChoice("Español · Spanyol", "es"),
        LanguageChoice("Français · Prancis", "fr"),
        LanguageChoice("Deutsch · Jerman", "de"),
        LanguageChoice("Português · Portugis", "pt"),
        LanguageChoice("Русский · Rusia", "ru"),
        LanguageChoice("ไทย · Thai", "th"),
        LanguageChoice("Tiếng Việt · Vietnam", "vi")
    )

    private lateinit var titleInput: EditText
    private lateinit var sourceInput: EditText
    private lateinit var resultText: TextView
    private lateinit var sourceButton: MaterialButton
    private lateinit var targetButton: MaterialButton
    private lateinit var translateButton: MaterialButton
    private lateinit var importButton: MaterialButton
    private lateinit var screenshotButton: MaterialButton
    private lateinit var outputActions: LinearLayout
    private lateinit var applyToSourceButton: MaterialButton
    private lateinit var progress: LinearProgressIndicator
    private var processTextRequest = false
    private var isBusy = false
    private lateinit var statusText: TextView
    private lateinit var countText: TextView
    private lateinit var providerBadge: TextView
    private var sourceLanguage = languages[1]
    private var targetLanguage = languages[0]
    private var translated = ""
    private var geminiApiKey: String? = null

    private val openTextFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) readText(uri)
    }
    private val openScreenshot = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) recognizeScreenshot(uri)
    }
    private val saveTextFile = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        if (uri != null) writeText(uri)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }
        geminiApiKey = ApiKeyVault.load(this)
        buildScreen()
        handleIncomingText(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingText(intent)
    }

    private fun handleIncomingText(intent: Intent?) {
        if (intent == null) return
        if (intent.action == Intent.ACTION_SEND && intent.type?.startsWith("image/") == true) {
            val imageUri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                ?: intent.clipData?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.uri
            if (imageUri != null) {
                processTextRequest = false
                applyToSourceButton.visibility = View.GONE
                recognizeScreenshot(imageUri)
                return
            }
        }
        processTextRequest = intent.action == Intent.ACTION_PROCESS_TEXT &&
            !intent.getBooleanExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, false)
        val sharedText = when (intent.action) {
            Intent.ACTION_SEND -> intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
                ?: intent.clipData?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString()
            Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
            else -> null
        }?.trim()
        if (sharedText.isNullOrEmpty()) return
        applyToSourceButton.visibility = if (processTextRequest) View.VISIBLE else View.GONE

        sourceInput.setText(sharedText)
        sourceInput.setSelection(sourceInput.length())
        val incomingTitle = intent.getStringExtra(Intent.EXTRA_TITLE)?.trim().orEmpty()
        if (incomingTitle.isNotEmpty() && titleInput.text.isNullOrBlank()) titleInput.setText(incomingTitle)
        statusText.text = if (sharedText.length > MAX_CHARS) {
            "Teks diterima dari aplikasi novel, tetapi melebihi batas satu bab ${MAX_CHARS / 1000} ribu karakter. Pilih dan bagikan satu bab atau bagian yang lebih pendek."
        } else {
            "Teks diterima dari aplikasi lain. Pilih bahasa, lalu terjemahkan."
        }
    }

    private fun buildScreen() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(color(PAPER))
            clipToPadding = false
        }
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val safeArea = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(safeArea.left, safeArea.top, safeArea.right, safeArea.bottom)
            insets
        }
        val scroll = ScrollView(this).apply {
            isFillViewport = true
            clipToPadding = false
            setPadding(dp(20), dp(12), dp(20), dp(30))
            isVerticalScrollBarEnabled = false
        }
        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)

        val header = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val logo = ImageView(this).apply {
            setImageResource(R.mipmap.ic_launcher)
            scaleType = ImageView.ScaleType.CENTER_CROP
            background = rounded(PINE, 15)
            clipToOutline = true
            contentDescription = "Ikon NovelTranslate"
        }
        header.addView(logo, LinearLayout.LayoutParams(dp(46), dp(46)))
        val brand = column().apply { setPadding(dp(11), 0, 0, 0) }
        brand.addView(label("NovelTranslate", 17f, INK, true))
        brand.addView(label("RUANG BACA • TERJEMAHAN NOVEL", 9f, MUTED, true).apply { letterSpacing = .08f })
        header.addView(brand, LinearLayout.LayoutParams(0, -2, 1f))
        providerBadge = label(if (geminiApiKey == null) "ATUR AI ONLINE" else "GEMINI SIAP", 9f, PINE, true).apply {
            background = rounded(MINT, 20)
            setPadding(dp(10), dp(7), dp(10), dp(7))
            isClickable = true
            isFocusable = true
            contentDescription = "Pengaturan layanan terjemahan online"
            setOnClickListener { configureGemini() }
        }
        header.addView(providerBadge)
        content.addView(header)

        val hero = column().apply {
            background = gradient(INK, PINE, 26)
            setPadding(dp(22), dp(21), dp(22), dp(20))
        }
        val heroEyebrow = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        heroEyebrow.addView(label("NOVELTRANSLATE  /  AI READER", 9f, color(LIME), true).apply {
            letterSpacing = .1f
        }, LinearLayout.LayoutParams(0, -2, 1f))
        heroEyebrow.addView(label("12 BAHASA", 9f, INK, true).apply {
            background = rounded(LIME, 20)
            setPadding(dp(9), dp(6), dp(9), dp(6))
        })
        hero.addView(heroEyebrow)
        hero.addView(label("Cerita mengalir.\nNuansa tetap terasa.", 27f, Color.WHITE, true).apply {
            typeface = Typeface.create("serif", Typeface.BOLD)
            setLineSpacing(dp(2).toFloat(), 1f)
            setPadding(0, dp(12), 0, dp(7))
        })
        hero.addView(label("Terjemahkan bab novel dengan gaya yang lebih alami, tanpa kehilangan suara tokohnya.", 13f, 0xFFE1EAE3.toInt()).apply {
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        val heroFooter = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        heroFooter.addView(label("✦  TERJEMAHAN SASTRA", 9f, 0xFFDDEB9A.toInt(), true))
        heroFooter.addView(label("   •   OCR SCREENSHOT", 9f, 0xFFB7C9BD.toInt(), true))
        hero.addView(heroFooter, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(16) })
        content.addView(hero, margin(top = 17, bottom = 22))

        val chapterRow = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        chapterRow.addView(label("01   NASKAH BAB", 12f, INK, true), LinearLayout.LayoutParams(0, -2, 1f))
        importButton = button("Buka file TXT", outlined = true).apply {
            textSize = 12f
            minHeight = dp(40)
            setOnClickListener { openTextFile.launch(arrayOf("text/plain", "text/*")) }
        }
        chapterRow.addView(importButton)
        screenshotButton = button("OCR gambar", outlined = true).apply {
            textSize = 12f
            minHeight = dp(40)
            setOnClickListener { openScreenshot.launch(arrayOf("image/*")) }
        }
        chapterRow.addView(screenshotButton, LinearLayout.LayoutParams(-2, dp(40)).apply { leftMargin = dp(6) })
        content.addView(chapterRow)

        titleInput = EditText(this).apply {
            hint = "Judul novel atau bab (opsional)"
            textSize = 14f
            setSingleLine(true)
            setTextColor(color(INK))
            setHintTextColor(color(MUTED))
            setPadding(dp(15), 0, dp(15), 0)
            background = rounded(Color.WHITE, 14, LINE)
        }
        content.addView(titleInput, LinearLayout.LayoutParams(-1, dp(50)).apply { topMargin = dp(9) })

        val languageCard = column().apply {
            background = rounded(Color.WHITE, 20, LINE)
            setPadding(dp(16), dp(15), dp(16), dp(15))
            elevation = dp(1).toFloat()
        }
        languageCard.addView(label("ARAH TERJEMAHAN", 10f, MUTED, true).apply { letterSpacing = .08f })
        val langRow = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(9), 0, 0)
        }
        sourceButton = languageButton(sourceLanguage.name)
        targetButton = languageButton(targetLanguage.name)
        sourceButton.setOnClickListener { chooseLanguage(true) }
        targetButton.setOnClickListener { chooseLanguage(false) }
        val sourceLanguageColumn = column()
        sourceLanguageColumn.addView(label("DARI", 9f, MUTED, true).apply { letterSpacing = .08f })
        sourceLanguageColumn.addView(sourceButton, LinearLayout.LayoutParams(-1, dp(48)).apply { topMargin = dp(4) })
        langRow.addView(sourceLanguageColumn, LinearLayout.LayoutParams(0, -2, 1f))
        val swap = TextView(this).apply {
            text = "⇄"
            textSize = 21f
            gravity = Gravity.CENTER
            setTextColor(color(PINE))
            contentDescription = "Tukar bahasa"
            isClickable = true
            isFocusable = true
            background = rounded(MINT, 14)
            setOnClickListener {
                val previous = sourceLanguage
                sourceLanguage = targetLanguage
                targetLanguage = previous
                updateLanguageButtons()
            }
        }
        langRow.addView(swap, LinearLayout.LayoutParams(dp(38), dp(38)).apply { leftMargin = dp(8); rightMargin = dp(8) })
        val targetLanguageColumn = column()
        targetLanguageColumn.addView(label("KE", 9f, MUTED, true).apply { letterSpacing = .08f })
        targetLanguageColumn.addView(targetButton, LinearLayout.LayoutParams(-1, dp(48)).apply { topMargin = dp(4) })
        langRow.addView(targetLanguageColumn, LinearLayout.LayoutParams(0, -2, 1f))
        languageCard.addView(langRow)
        content.addView(languageCard, margin(top = 14, bottom = 14))

        val sourceCard = column().apply {
            background = rounded(Color.WHITE, 20, LINE)
            setPadding(dp(17), dp(15), dp(17), dp(14))
            elevation = dp(1).toFloat()
        }
        val sourceHead = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        sourceHead.addView(label("TEKS ASLI", 10f, PINE, true), LinearLayout.LayoutParams(0, -2, 1f))
        countText = label("0 karakter", 10f, MUTED, true).apply {
            background = rounded(PAPER, 20)
            setPadding(dp(9), dp(5), dp(9), dp(5))
        }
        sourceHead.addView(countText)
        sourceCard.addView(sourceHead)
        sourceInput = EditText(this).apply {
            hint = "Tempel teks bab, masukkan tautan, atau impor screenshot untuk mulai membaca…"
            textSize = 15f
            setTextColor(color(INK))
            setHintTextColor(color(0xFF9AA69E.toInt()))
            gravity = Gravity.TOP or Gravity.START
            minLines = 6
            maxLines = 14
            setPadding(0, dp(11), 0, dp(6))
            background = null
            setLineSpacing(dp(3).toFloat(), 1f)
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                    val chars = s?.length ?: 0
                    countText.text = "%s karakter".format(chars)
                    val isLink = NovelPageFetcher.isHttpsUrl(s?.toString()?.trim().orEmpty())
                    translateButton.isEnabled = !isBusy && chars > 0 && chars <= MAX_CHARS
                    translateButton.text = if (isBusy) "Sedang memproses…" else if (isLink) "Ambil isi dari link  →" else "Terjemahkan bab  →"
                    translateButton.alpha = if (translateButton.isEnabled) 1f else .55f
                    if (chars > MAX_CHARS) statusText.text = "Batas bab ${MAX_CHARS / 1000} ribu karakter. Bagi novel menjadi beberapa bab."
                    else if (isLink && !isBusy) statusText.text = "Tautan halaman terdeteksi. Ketuk tombol untuk mengambil isi bab, lalu periksa sebelum menerjemahkan."
                    else if (statusText.text.startsWith("Batas bab") || statusText.text.startsWith("Tautan halaman")) statusText.text = "Bab akan dikirim ke Gemini untuk diterjemahkan dengan gaya prosa yang lebih alami."
                }
                override fun afterTextChanged(s: Editable?) = Unit
            })
        }
        sourceCard.addView(sourceInput, LinearLayout.LayoutParams(-1, -2))
        content.addView(sourceCard)

        translateButton = button("Terjemahkan bab  →", primary = true).apply {
            isEnabled = false
            alpha = .55f
            setOnClickListener { translateChapter() }
        }
        content.addView(translateButton, LinearLayout.LayoutParams(-1, dp(54)).apply { topMargin = dp(13) })
        progress = LinearProgressIndicator(this).apply {
            isIndeterminate = true
            visibility = View.GONE
            trackColor = color(MINT)
            setIndicatorColor(color(PINE))
        }
        content.addView(progress, LinearLayout.LayoutParams(-1, dp(4)).apply { topMargin = dp(9) })
        statusText = label("Bab dikirim ke Gemini untuk diterjemahkan. Teks akan diproses oleh layanan online.", 11f, MUTED).apply {
            setPadding(dp(2), dp(5), dp(2), dp(2))
        }
        content.addView(statusText)

        val resultCard = column().apply {
            background = rounded(MINT, 20)
            setPadding(dp(18), dp(16), dp(18), dp(16))
            elevation = dp(1).toFloat()
        }
        val resultHead = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val resultTitles = column()
        resultTitles.addView(label("02   HASIL TERJEMAHAN", 10f, PINE, true).apply { letterSpacing = .06f })
        resultTitles.addView(label(targetLanguage.name, 12f, MUTED).apply { setPadding(0, dp(3), 0, 0) })
        resultHead.addView(resultTitles, LinearLayout.LayoutParams(0, -2, 1f))
        resultCard.addView(resultHead)
        resultText = label("Teks hasil akan muncul di sini setelah bab selesai diterjemahkan. Periksa nama tokoh, dialog, dan nuansa cerita sebelum menyimpannya.", 15f, MUTED).apply {
            setTextIsSelectable(true)
            setLineSpacing(dp(4).toFloat(), 1f)
            setPadding(0, dp(14), 0, dp(8))
        }
        resultCard.addView(resultText)
        content.addView(resultCard, margin(top = 16))

        outputActions = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            visibility = View.GONE
        }
        val resultActionRow = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        resultActionRow.addView(button("Salin", outlined = true).apply {
            setOnClickListener { copyResult() }
        }, LinearLayout.LayoutParams(0, dp(46), 1f))
        resultActionRow.addView(button("Simpan TXT", outlined = true).apply {
            textSize = 12f
            setOnClickListener { saveResult() }
        }, LinearLayout.LayoutParams(0, dp(46), 1f).apply { leftMargin = dp(8) })
        resultActionRow.addView(button("Bagikan", outlined = true).apply {
            setOnClickListener { shareResult() }
        }, LinearLayout.LayoutParams(0, dp(46), 1f).apply { leftMargin = dp(8) })
        outputActions.addView(resultActionRow)
        applyToSourceButton = button("Kembalikan teks ke aplikasi novel", outlined = true).apply {
            visibility = View.GONE
            textSize = 12f
            setOnClickListener { returnTranslationToSource() }
        }
        outputActions.addView(applyToSourceButton, LinearLayout.LayoutParams(-1, dp(44)).apply { topMargin = dp(8) })
        content.addView(outputActions, margin(top = 10))

        val note = label("Privasi: teks bab dan pilihan bahasa dikirim ke Google Gemini melalui internet. API key disimpan terenkripsi di Android Keystore. Kuota atau biaya layanan dapat berlaku. Periksa kembali hasil AI sebelum diterbitkan.", 11f, MUTED).apply {
            setLineSpacing(dp(3).toFloat(), 1f)
            setPadding(dp(3), dp(18), dp(3), 0)
        }
        content.addView(note)
    }

    private fun fetchNovelPage(url: String) {
        outputActions.visibility = View.GONE
        setBusy(true, "Mengambil isi halaman novel…")
        lifecycleScope.launch {
            try {
                val page = withContext(Dispatchers.IO) { NovelPageFetcher.fetch(url) }
                val tooLong = page.text.length > MAX_CHARS
                val text = page.text.take(MAX_CHARS)
                sourceInput.setText(text)
                sourceInput.setSelection(sourceInput.length())
                if (titleInput.text.isNullOrBlank() && page.title.isNotBlank()) titleInput.setText(page.title)
                statusText.text = if (tooLong) {
                    "Teks halaman melebihi batas bab; bagian awal dimuat. Periksa lalu bagi menjadi beberapa bagian."
                } else {
                    "Isi halaman berhasil diambil. Periksa naskah, lalu tekan Terjemahkan bab."
                }
            } catch (e: Exception) {
                val detail = e.localizedMessage?.takeIf { it.isNotBlank() }
                    ?: "Situs mungkin memerlukan login atau memblokir akses otomatis."
                statusText.text = "Isi halaman tidak dapat diambil."
                resultText.text = "Buka halaman di browser lalu salin teksnya, atau gunakan OCR screenshot. $detail"
                resultText.setTextColor(color(MUTED))
                toast("Gagal mengambil isi halaman: $detail")
            } finally {
                setBusy(false, statusText.text.toString())
            }
        }
    }

    private fun configureGemini() {
        val form = column().apply { setPadding(dp(20), dp(18), dp(20), dp(8)) }

        val hero = column().apply {
            background = gradient(INK, PINE, 20)
            setPadding(dp(17), dp(16), dp(17), dp(16))
        }
        val heroTop = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        heroTop.addView(label("AI", 12f, INK, true).apply {
            gravity = Gravity.CENTER
            background = rounded(LIME, 13)
        }, LinearLayout.LayoutParams(dp(38), dp(38)))
        val heroLabels = column().apply { setPadding(dp(11), 0, 0, 0) }
        heroLabels.addView(label("NOVELTRANSLATE  /  GEMINI", 9f, color(LIME), true).apply {
            letterSpacing = .08f
        })
        heroLabels.addView(label("Hubungkan penerjemah AI", 17f, Color.WHITE, true).apply {
            setPadding(0, dp(3), 0, 0)
        })
        heroTop.addView(heroLabels, LinearLayout.LayoutParams(0, -2, 1f))
        hero.addView(heroTop)
        hero.addView(label(
            "Masukkan API key Gemini untuk mulai menerjemahkan bab novel.",
            12f, 0xFFE1EAE3.toInt()
        ).apply {
            setLineSpacing(dp(2).toFloat(), 1f)
            setPadding(0, dp(12), 0, 0)
        })
        form.addView(hero)

        form.addView(label("API KEY GEMINI", 10f, MUTED, true).apply {
            letterSpacing = .08f
            setPadding(0, dp(20), 0, dp(8))
        })
        val keyInput = EditText(this).apply {
            hint = if (geminiApiKey == null) "Tempel API key di sini" else "Key sudah tersimpan · isi untuk mengganti"
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
            imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_DONE
            setSingleLine(true)
            textSize = 14f
            setTextColor(color(INK))
            setHintTextColor(color(MUTED))
            typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            setPadding(dp(13), 0, dp(5), 0)
            background = null
        }
        val keyEntry = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            background = rounded(Color.WHITE, 14, LINE)
            setPadding(dp(4), dp(3), dp(9), dp(3))
        }
        keyEntry.addView(keyInput, LinearLayout.LayoutParams(0, dp(48), 1f))
        val reveal = TextView(this).apply {
            text = "Lihat"
            textSize = 11f
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            setTextColor(color(PINE))
            gravity = Gravity.CENTER
            isClickable = true
            isFocusable = true
            setPadding(dp(10), dp(9), dp(8), dp(9))
            contentDescription = "Tampilkan API key"
        }
        reveal.setOnClickListener {
            val visible = keyInput.inputType == (android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD)
            val cursor = keyInput.selectionStart.coerceAtLeast(0)
            keyInput.inputType = if (visible) {
                android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
            } else {
                android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            }
            keyInput.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            keyInput.setSelection(cursor.coerceAtMost(keyInput.length()))
            reveal.text = if (visible) "Lihat" else "Sembunyi"
            reveal.contentDescription = if (visible) "Tampilkan API key" else "Sembunyikan API key"
        }
        keyEntry.addView(reveal, LinearLayout.LayoutParams(-2, -2))
        form.addView(keyEntry)

        if (geminiApiKey != null) {
            form.addView(label("✓  KEY TERSIMPAN DI PERANGKAT", 10f, PINE, true).apply {
                setPadding(dp(2), dp(8), 0, 0)
            })
        }

        val secureNote = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            background = rounded(MINT, 15)
            setPadding(dp(12), dp(11), dp(12), dp(11))
        }
        secureNote.addView(label("✓", 12f, Color.WHITE, true).apply {
            gravity = Gravity.CENTER
            background = rounded(PINE, 12)
        }, LinearLayout.LayoutParams(dp(24), dp(24)))
        secureNote.addView(label(
            "Key dienkripsi di perangkat. Saat menerjemahkan, teks bab dan pilihan bahasa dikirim ke Google; kuota atau biaya dapat berlaku.",
            11f, INK
        ).apply { setLineSpacing(dp(2).toFloat(), 1f) }, LinearLayout.LayoutParams(0, -2, 1f))
        form.addView(secureNote, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(16) })

        val getKey = button("Buka Google AI Studio", outlined = true).apply {
            textSize = 13f
            minHeight = dp(44)
            setOnClickListener {
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://aistudio.google.com/app/apikey"))) }
                    .onFailure { toast("Browser tidak tersedia untuk membuka Google AI Studio.") }
            }
        }
        form.addView(getKey, LinearLayout.LayoutParams(-1, dp(46)).apply { topMargin = dp(12) })

        val scroll = ScrollView(this).apply {
            isFillViewport = false
            isVerticalScrollBarEnabled = false
            addView(form, android.widget.FrameLayout.LayoutParams(-1, -2))
        }
        val builder = AlertDialog.Builder(this)
            .setView(scroll, dp(20), 0, dp(20), dp(4))
            .setPositiveButton("Simpan key", null)
            .setNegativeButton("Batal", null)
        if (geminiApiKey != null) builder.setNeutralButton("Hapus key", null)
        val dialog = builder.create()
        dialog.setOnShowListener {
            dialog.window?.setBackgroundDrawable(rounded(Color.WHITE, 24))
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).apply {
                setTextColor(color(PINE))
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            }
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setTextColor(color(MUTED))
            if (geminiApiKey != null) dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setTextColor(0xFF9C463F.toInt())
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val newKey = keyInput.text?.toString()?.trim().orEmpty()
                if (newKey.isBlank()) {
                    toast("Tempel API key Gemini, atau pilih Batal.")
                } else {
                    try {
                        ApiKeyVault.save(this, newKey)
                        geminiApiKey = newKey
                        providerBadge.text = "GEMINI SIAP"
                        dialog.dismiss()
                        toast("API key tersimpan terenkripsi di perangkat.")
                    } catch (e: Exception) {
                        toast("API key tidak dapat disimpan dengan aman: ${e.localizedMessage ?: "coba lagi"}")
                    }
                }
            }
            if (geminiApiKey != null) {
                dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener {
                    runCatching { ApiKeyVault.save(this, null) }
                        .onSuccess {
                            geminiApiKey = null
                            providerBadge.text = "ATUR AI ONLINE"
                            dialog.dismiss()
                            toast("API key dihapus dari perangkat.")
                        }
                        .onFailure { toast("API key tidak dapat dihapus saat ini.") }
                }
            }
        }
        dialog.show()
    }

    private fun translateChapter() {
        val original = sourceInput.text?.toString()?.trimEnd().orEmpty()
        if (original.isBlank()) {
            toast("Masukkan teks bab yang ingin diterjemahkan.")
            return
        }
        if (original.length > MAX_CHARS) {
            toast("Bab terlalu panjang. Batasnya ${MAX_CHARS / 1000} ribu karakter.")
            return
        }
        if (NovelPageFetcher.isHttpsUrl(original)) {
            fetchNovelPage(original)
            return
        }
        if (original.startsWith("http://", ignoreCase = true)) {
            toast("Tautan halaman harus menggunakan HTTPS.")
            return
        }
        if (sourceLanguage.code == targetLanguage.code) {
            toast("Pilih dua bahasa yang berbeda.")
            return
        }
        val apiKey = geminiApiKey
        if (apiKey.isNullOrBlank()) {
            configureGemini()
            toast("Atur API key Gemini terlebih dahulu.")
            return
        }

        outputActions.visibility = View.GONE
        resultText.text = ""
        resultText.setTextColor(color(INK))
        translated = ""
        setBusy(true, "Mengirim bab ke Google Gemini. Teks diproses secara online…")
        val selectedSource = sourceLanguage.name
        val selectedTarget = targetLanguage.name
        lifecycleScope.launch {
            try {
                val result = withContext(Dispatchers.IO) {
                    GeminiNovelTranslator.translate(apiKey, original, selectedSource, selectedTarget)
                }
                translated = result
                resultText.text = result
                resultText.setTextColor(color(INK))
                outputActions.visibility = View.VISIBLE
                statusText.text = "Selesai · ${translated.length} karakter. Periksa kembali gaya dan makna hasil AI."
            } catch (e: Exception) {
                val detail = e.localizedMessage?.takeIf { it.isNotBlank() }
                    ?: "Periksa koneksi internet, API key, kuota, lalu coba lagi."
                statusText.text = "Terjemahan online gagal."
                resultText.text = "Belum ada hasil. $detail"
                resultText.setTextColor(color(MUTED))
                toast("Terjemahan gagal: $detail")
            } finally {
                setBusy(false, statusText.text.toString())
            }
        }
    }

    private fun chooseLanguage(isSource: Boolean) {
        val current = if (isSource) sourceLanguage else targetLanguage
        AlertDialog.Builder(this)
            .setTitle(if (isSource) "Bahasa teks asli" else "Bahasa terjemahan")
            .setSingleChoiceItems(languages.map { it.name }.toTypedArray(), languages.indexOf(current)) { dialog, which ->
                if (isSource) sourceLanguage = languages[which] else targetLanguage = languages[which]
                updateLanguageButtons()
                dialog.dismiss()
            }
            .setNegativeButton("Batal", null)
            .show()
    }

    private fun updateLanguageButtons() {
        sourceButton.text = sourceLanguage.name
        targetButton.text = targetLanguage.name
        val resultColumn = (resultText.parent as? LinearLayout)
        val header = resultColumn?.getChildAt(0) as? LinearLayout
        val titleColumn = header?.getChildAt(0) as? LinearLayout
        (titleColumn?.getChildAt(1) as? TextView)?.text = targetLanguage.name
    }

    private fun readText(uri: Uri) {
        lifecycleScope.launch {
            try {
                statusText.text = "Membuka naskah…"
                val text = withContext(Dispatchers.IO) {
                    contentResolver.openInputStream(uri)?.use { stream ->
                        BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).readText()
                    } ?: error("File tidak dapat dibuka")
                }
                if (text.length > MAX_CHARS) {
                    sourceInput.setText(text.take(MAX_CHARS))
                    statusText.text = "File lebih panjang dari batas satu bab; bagian awal dimuat. Pisahkan naskah menjadi beberapa bab."
                } else {
                    sourceInput.setText(text)
                    statusText.text = "Naskah TXT berhasil dibuka."
                }
                titleInput.setText(uri.lastPathSegment?.substringAfterLast('/')?.substringBeforeLast('.') ?: "")
            } catch (e: Exception) {
                statusText.text = "Tidak dapat membuka file TXT."
                toast(e.localizedMessage ?: "File tidak dapat dibuka.")
            }
        }
    }

    private fun recognizeScreenshot(uri: Uri) {
        val recognizer: TextRecognizer = when (sourceLanguage.code) {
            "ja" -> TextRecognition.getClient(JapaneseTextRecognizerOptions.Builder().build())
            "zh" -> TextRecognition.getClient(ChineseTextRecognizerOptions.Builder().build())
            "ko" -> TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())
            else -> TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        }
        val ocrScript = when (sourceLanguage.code) {
            "ja" -> "Jepang"
            "zh" -> "Mandarin"
            "ko" -> "Korea"
            else -> "Latin (termasuk Inggris dan Indonesia)"
        }
        setBusy(true, "Membaca screenshot dengan OCR $ocrScript… Periksa hasilnya sebelum menerjemahkan.")
        lifecycleScope.launch {
            try {
                val image = withContext(Dispatchers.IO) { InputImage.fromFilePath(this@MainActivity, uri) }
                val recognized = recognizer.process(image).await().text.trim()
                if (recognized.isBlank()) {
                    statusText.text = "Teks tidak terdeteksi. Coba screenshot yang lebih tajam atau pilih bahasa OCR yang sesuai."
                    toast("Tidak ada teks yang dapat dibaca dari gambar.")
                    return@launch
                }
                val existing = sourceInput.text?.toString()?.trimEnd().orEmpty()
                val combined = if (existing.isBlank()) recognized else "$existing\n\n$recognized"
                if (combined.length > MAX_CHARS) {
                    statusText.text = "Hasil OCR melebihi batas satu bab. Hapus sebagian teks atau proses screenshot lebih sedikit."
                    toast("Teks hasil OCR melebihi batas ${MAX_CHARS / 1000} ribu karakter.")
                    return@launch
                }
                sourceInput.setText(combined)
                sourceInput.setSelection(sourceInput.length())
                statusText.text = "OCR selesai. Periksa dan rapikan teks hasil baca sebelum menerjemahkan."
            } catch (e: Exception) {
                statusText.text = "Screenshot tidak dapat dibaca. Pastikan gambar dapat dibuka dan coba lagi."
                toast(e.localizedMessage ?: "OCR screenshot gagal.")
            } finally {
                recognizer.close()
                setBusy(false, statusText.text.toString())
            }
        }
    }

    private fun saveResult() {
        if (translated.isBlank()) return
        val base = titleInput.text?.toString()?.trim().orEmpty().ifBlank { "novel" }
            .replace(Regex("[^A-Za-z0-9._-]"), "_").take(60)
        saveTextFile.launch("${base}_translated.txt")
    }

    private fun writeText(uri: Uri) {
        lifecycleScope.launch {
            try {
                withContext(Dispatchers.IO) {
                    contentResolver.openOutputStream(uri, "wt")?.bufferedWriter(Charsets.UTF_8)?.use { it.write(translated) }
                        ?: error("File tujuan tidak dapat ditulis")
                }
                toast("Terjemahan disimpan sebagai TXT.")
            } catch (e: Exception) {
                toast("Gagal menyimpan: ${e.localizedMessage ?: "coba lokasi lain"}")
            }
        }
    }

    private fun copyResult() {
        if (translated.isBlank()) return
        val clipboard = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("Terjemahan novel", translated))
        toast("Hasil disalin.")
    }

    private fun shareResult() {
        if (translated.isBlank()) return
        val share = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, titleInput.text?.toString()?.ifBlank { "Terjemahan novel" })
            putExtra(Intent.EXTRA_TEXT, translated)
        }
        startActivity(Intent.createChooser(share, "Bagikan terjemahan"))
    }

    private fun returnTranslationToSource() {
        if (!processTextRequest || translated.isBlank()) return
        setResult(android.app.Activity.RESULT_OK, Intent().putExtra(Intent.EXTRA_PROCESS_TEXT, translated))
        finish()
    }

    private fun setBusy(busy: Boolean, message: String) {
        isBusy = busy
        translateButton.isEnabled = !busy && sourceInput.text?.isNotEmpty() == true && sourceInput.length() <= MAX_CHARS
        translateButton.text = if (busy) "Sedang memproses…" else if (NovelPageFetcher.isHttpsUrl(sourceInput.text?.toString()?.trim().orEmpty())) "Ambil isi dari link  →" else "Terjemahkan bab  →"
        translateButton.alpha = if (translateButton.isEnabled) 1f else .55f
        importButton.isEnabled = !busy
        screenshotButton.isEnabled = !busy
        sourceInput.isEnabled = !busy
        sourceButton.isEnabled = !busy
        targetButton.isEnabled = !busy
        progress.visibility = if (busy) View.VISIBLE else View.GONE
        statusText.text = message
    }

    private fun languageButton(textValue: String) = MaterialButton(this).apply {
        text = textValue
        isAllCaps = false
        textSize = 11f
        insetTop = 0
        insetBottom = 0
        cornerRadius = dp(13)
        setPadding(dp(4), dp(2), dp(4), dp(2))
        setTextColor(color(PINE))
        backgroundTintList = android.content.res.ColorStateList.valueOf(color(MINT))
        maxLines = 2
    }

    private fun button(textValue: String, primary: Boolean = false, outlined: Boolean = false) = MaterialButton(this).apply {
        text = textValue
        isAllCaps = false
        textSize = 14f
        cornerRadius = dp(15)
        insetTop = 0
        insetBottom = 0
        minHeight = dp(46)
        setTextColor(color(if (primary) Color.WHITE else PINE))
        backgroundTintList = android.content.res.ColorStateList.valueOf(color(if (primary) PINE else Color.WHITE))
        if (outlined) strokeColor = android.content.res.ColorStateList.valueOf(color(LINE))
        strokeWidth = if (outlined) dp(1) else 0
    }

    private fun column() = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

    private fun label(value: String, size: Float, colorValue: Int, bold: Boolean = false) = TextView(this).apply {
        text = value
        textSize = size
        setTextColor(color(colorValue))
        typeface = Typeface.create(if (bold) "sans-serif-medium" else "sans-serif", Typeface.NORMAL)
        includeFontPadding = true
    }

    private fun rounded(fill: Int, radiusDp: Int, stroke: Int? = null) = GradientDrawable().apply {
        setColor(color(fill))
        cornerRadius = dp(radiusDp).toFloat()
        if (stroke != null) setStroke(dp(1), color(stroke))
    }

    private fun gradient(start: Int, end: Int, radiusDp: Int) =
        GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(color(start), color(end))).apply {
            cornerRadius = dp(radiusDp).toFloat()
        }

    private fun margin(top: Int = 0, bottom: Int = 0) = LinearLayout.LayoutParams(-1, -2).apply {
        if (top > 0) topMargin = dp(top)
        if (bottom > 0) bottomMargin = dp(bottom)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density + .5f).toInt()
    private fun color(value: Int) = if (value == PAPER || value == PINE || value == INK || value == MUTED || value == LINE || value == MINT || value == LIME) getColor(value) else value
    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    companion object {
        private const val MAX_CHARS = 80_000
        private val PAPER = R.color.paper
        private val PINE = R.color.pine
        private val INK = R.color.ink
        private val MUTED = R.color.muted
        private val LINE = R.color.line
        private val MINT = R.color.mint
        private val LIME = R.color.lime
    }
}
