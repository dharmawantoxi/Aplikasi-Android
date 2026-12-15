package id.noveltranslate.app

import org.jsoup.Jsoup
import org.jsoup.nodes.Document
import org.jsoup.nodes.Element
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URI

/** Downloads a public HTTPS chapter page and extracts its readable body text. */
internal object NovelPageFetcher {
    data class ChapterPage(val title: String, val text: String)

    private const val MAX_PAGE_BYTES = 5 * 1024 * 1024
    private const val MAX_REDIRECTS = 5
    private const val USER_AGENT = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
    private val contentSelectors = listOf(
        "[itemprop=articleBody]", ".chapter-content", "#chapter-content", ".chapter-body",
        ".chapter-text", ".reading-content", ".reader-content", ".novel-content",
        ".entry-content", ".post-content", "#chapter", ".chapter"
    )

    fun isHttpsUrl(value: String): Boolean = try {
        val uri = URI(value.trim())
        uri.scheme.equals("https", ignoreCase = true) && !uri.host.isNullOrBlank() &&
            uri.rawUserInfo == null && value.trim().none { it.isWhitespace() }
    } catch (_: Exception) {
        false
    }

    fun fetch(rawUrl: String): ChapterPage {
        require(isHttpsUrl(rawUrl)) { "Masukkan tautan HTTPS publik ke halaman bab." }
        var current = URI(rawUrl.trim()).normalize()

        for (attempt in 0..MAX_REDIRECTS) {
            require(current.scheme.equals("https", ignoreCase = true) && !current.host.isNullOrBlank()) {
                "Tautan dialihkan ke alamat yang tidak aman. Hanya HTTPS yang didukung."
            }
            val connection = current.toURL().openConnection() as HttpURLConnection
            connection.connectTimeout = 20_000
            connection.readTimeout = 30_000
            connection.instanceFollowRedirects = false
            connection.setRequestProperty("User-Agent", USER_AGENT)
            connection.setRequestProperty("Accept", "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5")
            try {
                val status = connection.responseCode
                if (status in REDIRECT_CODES) {
                    if (attempt == MAX_REDIRECTS) throw IllegalStateException("Tautan terlalu banyak dialihkan.")
                    val location = connection.getHeaderField("Location")
                        ?: throw IllegalStateException("Situs mengirim pengalihan tanpa alamat tujuan.")
                    current = current.resolve(location).normalize()
                    continue
                }
                if (status !in 200..299) {
                    throw IllegalStateException("Situs menolak permintaan (HTTP $status). Coba buka halaman di browser lalu salin teks atau gunakan screenshot OCR.")
                }
                val contentType = connection.contentType.orEmpty()
                if (contentType.isNotBlank() && !contentType.contains("html", ignoreCase = true) &&
                    !contentType.contains("text/plain", ignoreCase = true)) {
                    throw IllegalStateException("Tautan tidak mengarah ke halaman HTML yang dapat dibaca.")
                }
                val bytes = connection.inputStream.use(::readLimited)
                val document = Jsoup.parse(bytes.inputStream(), null, current.toString())
                val extracted = extractChapterText(document)
                if (extracted.length < MIN_CHAPTER_CHARS) {
                    throw IllegalStateException("Isi bab tidak ditemukan. Halaman mungkin memerlukan login, memakai proteksi anti-bot, atau dimuat dengan JavaScript. Coba salin teks atau gunakan screenshot OCR.")
                }
                return ChapterPage(document.title().trim(), extracted)
            } finally {
                connection.disconnect()
            }
        }
        throw IllegalStateException("Tautan tidak dapat dibuka.")
    }

    private fun extractChapterText(document: Document): String {
        document.select("script, style, noscript, svg, nav, header, footer, aside, form, button, iframe, .ads, .advertisement, .comments, .comment, .pagination, .navigation").remove()

        val preferred = contentSelectors.flatMap { selector -> document.select(selector) }
            .distinct()
        val candidates = preferred.ifEmpty {
            document.select("article, main").toList().ifEmpty { listOfNotNull(document.body()) }
        }
        val body = candidates.maxByOrNull(::contentScore) ?: document.body() ?: return ""
        val paragraphs = body.select("p").map { it.text().trim() }.filter { it.isNotBlank() }
        val paragraphText = paragraphs.joinToString("\n\n")
        val rawText = if (paragraphText.length >= MIN_PARAGRAPH_TEXT) paragraphText else body.wholeText()
        return rawText
            .replace('\u00a0', ' ')
            .replace(Regex("[\\t ]+\\n"), "\n")
            .replace(Regex("\\n[\\t ]+"), "\n")
            .replace(Regex("\\n{3,}"), "\n\n")
            .trim()
    }

    private fun contentScore(element: Element): Int {
        val paragraphChars = element.select("p").sumOf { it.text().trim().length }
        return paragraphChars * 2 + element.text().length
    }

    private fun readLimited(input: InputStream): ByteArray {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(8 * 1024)
        var total = 0
        while (true) {
            val count = input.read(buffer)
            if (count < 0) break
            total += count
            if (total > MAX_PAGE_BYTES) throw IllegalStateException("Halaman terlalu besar untuk diimpor (maksimum 5 MB).")
            output.write(buffer, 0, count)
        }
        return output.toByteArray()
    }

    private const val MIN_CHAPTER_CHARS = 180
    private const val MIN_PARAGRAPH_TEXT = 120
    private val REDIRECT_CODES = setOf(301, 302, 303, 307, 308)
}
