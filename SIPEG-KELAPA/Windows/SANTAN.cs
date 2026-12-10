// Single-file Windows launcher. Web app data remains in Google Sheets/Drive.
// The bundled guide and PowerShell launcher are extracted only for each run.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

internal static class SantanLauncher
{
    private const string Title = "SANTAN KELAPA";
    private static readonly string[,] Files = {
        {"launcher.ps1", "Windows\\launcher.ps1"},
        {"Code.gs", "Code.gs"}, {"setup.gs", "setup.gs"},
        {"index.html", "index.html"}, {"appsscript.json", "appsscript.json"}
    };

    [STAThread]
    private static int Main(string[] args)
    {
        bool windowTest = args.Length == 1 && args[0] == "--selftest-window";
        bool test = windowTest || (args.Length == 1 && args[0] == "--selftest");
        try
        {
            if (test)
            {
                if (!ShouldCloseLauncher(10) || ShouldCloseLauncher(0) || ShouldCloseLauncher(1)) return 1;
                if (windowTest) return TestWindowLifecycle() == 0 ? RunLauncher("-SelfTestProfileWindow", true) : 1;
                return RunLauncher("-SelfTest", true);
            }
            if (args.Length != 0) throw new ArgumentException("Argumen tidak dikenal.");
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            // Show the profile picker immediately, without a dashboard behind it.
            // On cancellation or failure retain the dashboard for retry/settings.
            try { if (ShouldCloseLauncher(RunLauncher("-ChooseProfile", false))) return 0; }
            catch (Exception ex) { MessageBox.Show("Tidak dapat membuka pemilih profil: " + ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error); }
            Application.Run(CreateWindow(delegate(bool configure) { return RunLauncher(configure ? "-Configure" : "-ChooseProfile", false); }));
            return 0;
        }
        catch (Exception ex)
        {
            if (test) { Console.Error.WriteLine(ex.Message); return 1; }
            MessageBox.Show("SANTAN KELAPA tidak dapat dimulai: " + ex.Message, Title,
                MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static Form CreateWindow(Func<bool, int> launchChild)
    {
        Form form = new Form();
        form.Text = Title;
        form.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        form.StartPosition = FormStartPosition.CenterScreen;
        form.ClientSize = new Size(480, 265);
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.MaximizeBox = false;
        form.Font = new Font("Segoe UI", 10);
        form.BackColor = Color.White;
        Label heading = new Label();
        heading.Text = "SANTAN KELAPA";
        heading.Font = new Font("Segoe UI", 17, FontStyle.Bold);
        heading.Location = new Point(22, 18);
        heading.AutoSize = true;
        form.Controls.Add(heading);
        Label description = new Label();
        description.Text = "Buka aplikasi atau ubah URL deployment dari satu tempat. Internet dan Google Chrome diperlukan.";
        description.Location = new Point(25, 68);
        description.Size = new Size(425, 56);
        form.Controls.Add(description);
        Button open = new Button();
        open.Name = "open";
        open.Text = "Buka Aplikasi";
        open.Location = new Point(25, 145);
        open.Size = new Size(190, 44);
        Button settings = new Button();
        settings.Name = "settings";
        settings.Text = "Pengaturan dan Panduan";
        settings.Location = new Point(230, 145);
        settings.Size = new Size(220, 44);
        Label note = new Label();
        note.Text = "URL untuk HP dapat disalin dari menu di dalam aplikasi setelah login.";
        note.Location = new Point(25, 205);
        note.Size = new Size(425, 40);
        form.Controls.Add(note);
        form.Controls.Add(open);
        form.Controls.Add(settings);
        form.AcceptButton = open;
        EventHandler launch = delegate(object sender, EventArgs e) {
            open.Enabled = false; settings.Enabled = false;
            try {
                int result = launchChild(sender == settings);
                if (ShouldCloseLauncher(result)) form.Close();
            }
            catch (Exception ex) { MessageBox.Show("Tidak dapat membuka peluncur: " + ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error); }
            finally { if (!form.IsDisposed) { open.Enabled = true; settings.Enabled = true; } }
        };
        open.Click += launch;
        settings.Click += launch;
        return form;
    }

    // Windows CI exercises the real form buttons with a stub child process;
    // no browser, Google account or stored configuration is opened or modified.
    private static int TestWindowLifecycle()
    {
        Application.EnableVisualStyles();
        foreach (bool configure in new bool[] { false, true })
        {
            foreach (int response in new int[] { 0, 10 })
            {
                bool? called = null;
                using (Form form = CreateWindow(delegate(bool settings) { called = settings; return response; }))
                {
                    form.Show();
                    Application.DoEvents();
                    string buttonName = configure ? "settings" : "open";
                    Button button = (Button)form.Controls[buttonName];
                    if (button == null) return 1;
                    button.PerformClick();
                    Application.DoEvents();
                    if (called != configure || form.IsDisposed != ShouldCloseLauncher(response)) return 1;
                }
            }
        }
        return 0;
    }

    // Close only when the child reports a successful dispatch. Cancel and
    // failures leave the dashboard available; other Chrome windows are untouched.
    private static bool ShouldCloseLauncher(int exitCode) { return exitCode == 10; }

    private static int RunLauncher(string mode, bool test)
    {
        // A fresh unpredictable directory avoids using stale files left by an
        // earlier version. It is removed after the child exits; no passwords stored.
        string parent = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SIPEG-KELAPA", "runtime");
        string root = Path.Combine(parent, Guid.NewGuid().ToString("N"));
        try
        {
            Directory.CreateDirectory(root);
            Assembly assembly = Assembly.GetExecutingAssembly();
            for (int i = 0; i < Files.GetLength(0); i++)
            {
                string destination = Path.Combine(root, Files[i, 1]);
                Directory.CreateDirectory(Path.GetDirectoryName(destination));
                using (Stream input = assembly.GetManifestResourceStream(Files[i, 0]))
                {
                    if (input == null) throw new InvalidOperationException("Berkas bawaan tidak ditemukan: " + Files[i, 0]);
                    using (FileStream output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                    {
                        // Windows PowerShell 5.1 reads UTF-8 correctly with a BOM.
                        if (Files[i, 0] == "launcher.ps1") { byte[] bom = new UTF8Encoding(true).GetPreamble(); output.Write(bom, 0, bom.Length); }
                        input.CopyTo(output);
                    }
                }
            }
            string shell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell\\v1.0\\powershell.exe");
            if (!File.Exists(shell)) throw new FileNotFoundException("Windows PowerShell tidak ditemukan.");
            ProcessStartInfo info = new ProcessStartInfo();
            info.FileName = shell;
            info.Arguments = "-NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File \"" + Path.Combine(root, "Windows\\launcher.ps1") + "\" " + mode + (test ? "" : " -ReportLaunch");
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            info.EnvironmentVariables["SANTAN_EXE_PATH"] = Application.ExecutablePath;
            using (Process process = Process.Start(info))
            {
                if (process == null) throw new InvalidOperationException("Windows PowerShell gagal dimulai.");
                process.WaitForExit();
                if (process.ExitCode != 0 && !test && !ShouldCloseLauncher(process.ExitCode)) throw new InvalidOperationException("Peluncur berhenti dengan kode " + process.ExitCode + ".");
                return process.ExitCode;
            }
        }
        finally
        {
            try { if (Directory.Exists(root)) Directory.Delete(root, true); } catch { /* Do not erase user data. */ }
        }
    }
}
